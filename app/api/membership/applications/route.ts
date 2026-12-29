import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const categories = ['author_member','student_member','institutional_member','supporter'];

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  const data = body.data;
  const submitNow = body.submitNow === true;
  const existingId = typeof body.applicationId === 'string' ? body.applicationId : null;
  if (!data || typeof data !== 'object') return NextResponse.json({ error: 'Application data is required.' }, { status: 400 });

  const fullName = String(data.fullName || '').trim();
  const affiliation = String(data.affiliation || '').trim();
  const position = String(data.position || '').trim();
  const country = String(data.country || '').trim();
  const motivation = String(data.motivation || '').trim();
  const contribution = String(data.intendedContribution || '').trim();
  if (!fullName || !affiliation || !position || !country || !categories.includes(data.category)) {
    return NextResponse.json({ error: 'Complete the required applicant details.' }, { status: 400 });
  }
  if (submitNow && (motivation.length < 20 || contribution.length < 20 ||
      data.declarations?.accurateInfo !== true || data.declarations?.agreePolicies !== true ||
      data.declarations?.consentContact !== true)) {
    return NextResponse.json({ error: 'Complete the motivation, contribution and all declarations before submitting.' }, { status: 400 });
  }

  const record = {
    applicant_id: user.id,
    statement: motivation,
    status: submitNow ? 'pending' : 'draft',
    application_data: data,
    status_history: submitNow ? [{ id: crypto.randomUUID(), status: 'pending', actor: 'Applicant', actorId: user.id, note: 'Membership application submitted.', at: new Date().toISOString() }] : [],
    updated_at: new Date().toISOString(),
  };

  let query = supabase.from('membership_applications');
  let result;
  if (existingId) {
    result = await query.update(record).eq('id', existingId).eq('applicant_id', user.id).eq('status', 'draft').select('id,status,created_at').maybeSingle();
  } else {
    result = await query.insert(record).select('id,status,created_at').single();
  }
  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
  if (!result.data) return NextResponse.json({ error: 'Draft not found or no longer editable.' }, { status: 404 });
  return NextResponse.json({ application: result.data }, { status: submitNow ? 201 : 200 });
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 });
  const { data, error: queryError } = await supabase
    .from('membership_applications')
    .select('id,status,statement,application_data,review_notes,status_history,membership_code,membership_expires_at,created_at,updated_at,reviewed_at')
    .eq('applicant_id', user.id)
    .order('created_at', { ascending: false });
  if (queryError) return NextResponse.json({ error: queryError.message }, { status: 400 });
  return NextResponse.json({ applications: (data || []).map(row => ({ ...row, review_notes: (Array.isArray(row.review_notes) ? row.review_notes : []).filter((note: any) => note.visibility === 'applicant') })) });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const applicationId = typeof body?.applicationId === 'string' ? body.applicationId : '';
  if (!applicationId) return NextResponse.json({ error: 'Application ID is required.' }, { status: 400 });
  const { data: current, error: readError } = await supabase.from('membership_applications')
    .select('id,status,status_history')
    .eq('id', applicationId).eq('applicant_id', user.id).maybeSingle();
  if (readError) return NextResponse.json({ error: readError.message }, { status: 400 });
  if (!current || !['draft', 'pending'].includes(current.status)) {
    return NextResponse.json({ error: 'This application can no longer be withdrawn.' }, { status: 409 });
  }
  const now = new Date().toISOString();
  const history = Array.isArray(current.status_history) ? current.status_history : [];
  const { data, error } = await supabase.from('membership_applications')
    .update({
      status: 'withdrawn',
      updated_at: now,
      status_history: [...history, { id: crypto.randomUUID(), status: 'withdrawn', actor: 'Applicant', actorId: user.id, note: 'Application withdrawn by applicant.', at: now }],
    })
    .eq('id', applicationId).eq('applicant_id', user.id).in('status', ['draft', 'pending'])
    .select('id,status,updated_at').maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data) return NextResponse.json({ error: 'Application changed while processing. Refresh and try again.' }, { status: 409 });
  return NextResponse.json({ application: data });
}
