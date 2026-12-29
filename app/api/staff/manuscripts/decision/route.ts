import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const DECISIONS: Record<string, { db: string; status: string }> = {
  'Minor Revision': { db: 'revision_requested', status: 'revision_requested' },
  'Major Revision': { db: 'revision_requested', status: 'revision_requested' },
  Accept: { db: 'accepted', status: 'accepted' },
  Reject: { db: 'rejected', status: 'rejected' },
  'Desk Reject': { db: 'rejected', status: 'rejected' },
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { data: actor } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!actor || !['admin', 'editor'].includes(actor.role)) return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.manuscriptId !== 'string' || typeof body.decision !== 'string' || typeof body.letter !== 'string' || !body.letter.trim()) {
    return NextResponse.json({ error: 'Manuscript, decision, and decision letter are required.' }, { status: 400 });
  }
  const selected = DECISIONS[body.decision];
  if (!selected) return NextResponse.json({ error: 'Unsupported editorial decision.' }, { status: 400 });
  if (['Minor Revision', 'Major Revision'].includes(body.decision) && (!body.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate))) {
    return NextResponse.json({ error: 'A valid revision due date is required.' }, { status: 400 });
  }

  const { data: manuscript } = await supabase.from('manuscripts').select('id, manuscript_code, status, title, corresponding_author_id').eq('id', body.manuscriptId).maybeSingle();
  if (!manuscript) return NextResponse.json({ error: 'Manuscript not found.' }, { status: 404 });
  if (['draft', 'withdrawn', 'published'].includes(manuscript.status)) return NextResponse.json({ error: 'This manuscript cannot receive an editorial decision in its current state.' }, { status: 409 });

  const { error: decisionError } = await supabase.from('editorial_decisions').insert({
    manuscript_id: manuscript.id, editor_id: user.id, decision: selected.db, decision_letter: body.letter.trim(),
  });
  if (decisionError) return NextResponse.json({ error: decisionError.message }, { status: 400 });

  const { error: updateError } = await supabase.from('manuscripts').update({
    status: selected.status, updated_at: new Date().toISOString(),
  }).eq('id', manuscript.id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });

  await supabase.from('submission_events').insert({
    manuscript_id: manuscript.id, actor_id: user.id, event_type: 'editorial_decision_recorded',
    details: { decision: body.decision, previous_status: manuscript.status, status: selected.status, due_date: body.dueDate || null, decision_letter: body.letter.trim() },
  });
  return NextResponse.json({ success: true, status: selected.status, decision: selected.db });
}
