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
    .select('id,applicant_id,statement,status,application_data,created_at,updated_at,reviewed_at,reviewed_by')
    .neq('status', 'draft')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({
    applications: (data || []).map(row => ({
      id: row.id,
      applicantId: row.applicant_id,
      status: row.status,
      data: row.application_data || {},
      statement: row.statement || '',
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
  const status = typeof body?.status === 'string' ? body.status : '';
  if (!id || !['pending', 'approved', 'declined'].includes(status)) {
    return NextResponse.json({ error: 'A valid application ID and status are required.' }, { status: 400 });
  }
  const update: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
  if (status === 'approved' || status === 'declined') {
    update.reviewed_by = auth.user.id;
    update.reviewed_at = new Date().toISOString();
  }
  const { data, error } = await auth.supabase
    .from('membership_applications')
    .update(update)
    .eq('id', id)
    .eq('status', 'pending')
    .select('id,status,updated_at,reviewed_at')
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: 'Application not found or not submitted.' }, { status: 404 });
  return NextResponse.json({ application: data });
}
