import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

async function staffClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }) };
  const { data: profile } = await supabase.from('profiles').select('role,full_name').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return { error: NextResponse.json({ error: 'Staff access required.' }, { status: 403 }) };
  }
  return { supabase, user, profile };
}

export async function GET() {
  const auth = await staffClient();
  if ('error' in auth) return auth.error;
  const { data, error } = await auth.supabase
    .from('membership_applications')
    .select('id,applicant_id,statement,status,application_data,status_history,membership_code,membership_expires_at,approval_documents,created_at,updated_at,reviewed_at,reviewed_by')
    .neq('status', 'draft')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (data || []).map(row => row.id);
  const { data: notes, error: notesError } = ids.length
    ? await auth.supabase.from('membership_review_notes').select('id,application_id,note,visibility,author_name,created_at').in('application_id', ids).order('created_at', { ascending: true })
    : { data: [], error: null };
  if (notesError) return NextResponse.json({ error: notesError.message }, { status: 400 });
  return NextResponse.json({
    applications: (data || []).map(row => ({
      id: row.id,
      applicantId: row.applicant_id,
      status: row.status,
      data: row.application_data || {},
      statement: row.statement || '',
      notes: (notes || []).filter(note => note.application_id === row.id).map(note => ({ id: note.id, text: note.note, visibility: note.visibility, author: note.author_name, at: note.created_at })),
      history: row.status_history || [],
      membershipCode: row.membership_code,
      membershipExpiresAt: row.membership_expires_at,
      approvalDocuments: Array.isArray(row.approval_documents) ? row.approval_documents : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      reviewedAt: row.reviewed_at,
      reviewedBy: row.reviewed_by,
    })),
  });
}

export async function PATCH(request: Request) {
  const auth = await staffClient();
  if ('error' in auth) return auth.error;
  const body = await request.json().catch(() => null);
  const id = typeof body?.applicationId === 'string' ? body.applicationId : '';
  const requestedStatus = typeof body?.status === 'string' ? body.status : '';
  const note = typeof body?.note === 'string' ? body.note.trim() : '';
  const visibility = body?.visibility === 'applicant' ? 'applicant' : 'internal';
  const isNoteOnly = body?.action === 'add_note';
  if (!id || (!isNoteOnly && !['approved', 'declined', 'withdrawn'].includes(requestedStatus)) || (isNoteOnly && !note)) {
    return NextResponse.json({ error: 'Provide a valid application ID and a status decision or non-empty note.' }, { status: 400 });
  }

  const { data: current, error: readError } = await auth.supabase
    .from('membership_applications')
    .select('id,applicant_id,status,application_data,status_history,membership_code')
    .eq('id', id)
    .maybeSingle();
  if (readError) return NextResponse.json({ error: readError.message }, { status: 400 });
  if (!current || current.status !== 'pending') {
    return NextResponse.json({ error: 'Only submitted pending applications can be updated.' }, { status: 409 });
  }

  if (!isNoteOnly && requestedStatus === 'declined' && (!note || visibility !== 'applicant')) {
    return NextResponse.json({ error: 'A decline decision requires an explanation visible to the applicant.' }, { status: 400 });
  }

  const now = new Date().toISOString();
  const update: Record<string, unknown> = { updated_at: now };
  const oldHistory = Array.isArray(current.status_history) ? current.status_history : [];
  if (note) {
    const { error: noteError } = await auth.supabase.from('membership_review_notes').insert({
      application_id: id,
      author_id: auth.user.id,
      author_name: auth.profile.full_name || auth.user.email || 'OBRC staff',
      note,
      visibility,
    });
    if (noteError) return NextResponse.json({ error: noteError.message }, { status: 400 });
  }

  if (isNoteOnly) {
    if (visibility === 'applicant') {
      await auth.supabase.from('notifications').insert({
        recipient_id: current.applicant_id,
        title: 'OBRC membership application update',
        message: 'OBRC staff added an update to your membership application.',
        link: '/account?tab=applications',
      });
    }
    return NextResponse.json({ application: { id, status: current.status, updated_at: now } });
  }

  if (!isNoteOnly) {
    update.status = requestedStatus;
    update.status_history = [...oldHistory, {
      id: crypto.randomUUID(),
      status: requestedStatus,
      actor: auth.profile.full_name || auth.user.email || 'OBRC staff',
      actorId: auth.user.id,
      note: note && visibility === 'applicant' ? note : (requestedStatus === 'approved' ? 'Membership approved.' : requestedStatus === 'declined' ? 'Membership declined.' : 'Application withdrawn by staff.'),
      at: now,
    }];
    if (requestedStatus === 'approved') {
      const category = current.application_data?.category;
      const months = category === 'institutional_member' ? 24 : 12;
      const expires = new Date();
      expires.setMonth(expires.getMonth() + months);
      update.membership_code = current.membership_code || `OBRC-MEM-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      update.membership_expires_at = expires.toISOString().slice(0, 10);
    }
    update.reviewed_by = auth.user.id;
    update.reviewed_at = now;
  }

  const { data, error } = await auth.supabase
    .from('membership_applications')
    .update(update)
    .eq('id', id)
    .eq('status', 'pending')
    .select('id,status,updated_at,reviewed_at,status_history,membership_code,membership_expires_at')
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: 'Application changed while you were reviewing it. Refresh and try again.' }, { status: 409 });

  if (!isNoteOnly && ['approved', 'declined'].includes(requestedStatus)) {
    const title = requestedStatus === 'approved' ? 'OBRC membership approved' : 'OBRC membership application update';
    const message = requestedStatus === 'approved'
      ? `Your OBRC membership application has been approved. Membership ID: ${data.membership_code}. Please sign in to view your membership details.`
      : `Your OBRC membership application has been declined. Please sign in to review the decision note.`;
    await auth.supabase.from('notifications').insert({
      recipient_id: current.applicant_id,
      title,
      message,
      link: '/account?tab=applications',
    });
  }

  return NextResponse.json({ application: data });
}
