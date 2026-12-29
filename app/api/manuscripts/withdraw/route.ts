import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const manuscriptId = body?.manuscriptId;
  const reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 2000) : '';
  if (typeof manuscriptId !== 'string') {
    return NextResponse.json({ error: 'Manuscript ID is required.' }, { status: 400 });
  }

  const { data: manuscript, error: readError } = await supabase
    .from('manuscripts')
    .select('id, manuscript_code, status, title')
    .eq('id', manuscriptId)
    .eq('corresponding_author_id', user.id)
    .single();

  if (readError || !manuscript) {
    return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  }
  if (['published', 'rejected', 'withdrawn'].includes(manuscript.status)) {
    return NextResponse.json({ error: 'This submission can no longer be withdrawn.' }, { status: 409 });
  }

  const { data: updated, error } = await supabase
    .from('manuscripts')
    .update({ status: 'withdrawn', updated_at: new Date().toISOString() })
    .eq('id', manuscriptId)
    .eq('corresponding_author_id', user.id)
    .not('status', 'in', '("published","rejected","withdrawn")')
    .select('id, manuscript_code, status, updated_at')
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message || 'Withdrawal could not be completed.' }, { status: 409 });
  }

  const { error: eventError } = await supabase.from('submission_events').insert({
    manuscript_id: manuscriptId,
    actor_id: user.id,
    event_type: 'author_withdrew_submission',
    details: { reason, previous_status: manuscript.status, title: manuscript.title },
  });
  if (eventError) {
    return NextResponse.json({ error: 'Withdrawal was recorded, but the event log could not be saved. Please contact OBRC support.' }, { status: 500 });
  }

  return NextResponse.json({ manuscript: updated });
}
