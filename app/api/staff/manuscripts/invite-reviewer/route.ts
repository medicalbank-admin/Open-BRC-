import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { data: actor } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!actor || !['admin', 'editor'].includes(actor.role)) return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.manuscriptId !== 'string' || typeof body.reviewerName !== 'string' || typeof body.reviewerEmail !== 'string' || !body.reviewerName.trim() || !body.reviewerEmail.trim()) {
    return NextResponse.json({ error: 'Manuscript, reviewer name, and reviewer email are required.' }, { status: 400 });
  }
  const email = body.reviewerEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid reviewer email address.' }, { status: 400 });
  const { data: manuscript } = await supabase.from('manuscripts').select('id, manuscript_code, status').eq('id', body.manuscriptId).maybeSingle();
  if (!manuscript) return NextResponse.json({ error: 'Manuscript not found.' }, { status: 404 });
  if (['draft', 'withdrawn', 'rejected', 'published'].includes(manuscript.status)) return NextResponse.json({ error: 'This manuscript is not eligible for reviewer invitations.' }, { status: 409 });

  const { data: invitation, error } = await supabase.from('reviewer_invitations').upsert({
    manuscript_id: manuscript.id,
    reviewer_name: body.reviewerName.trim().slice(0, 160),
    reviewer_email: email,
    affiliation: typeof body.affiliation === 'string' ? body.affiliation.trim().slice(0, 240) : null,
    due_at: body.dueDate || null,
    invited_by: user.id,
    status: 'pending_delivery',
  }, { onConflict: 'manuscript_id,reviewer_email' }).select('id, reviewer_name, reviewer_email, due_at, status').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from('submission_events').insert({
    manuscript_id: manuscript.id, actor_id: user.id, event_type: 'reviewer_invitation_recorded',
    details: { reviewer_invitation_id: invitation.id, reviewer_name: invitation.reviewer_name, reviewer_email: invitation.reviewer_email, due_at: invitation.due_at, delivery_status: invitation.status },
  });
  return NextResponse.json({ success: true, invitation, delivery: 'pending_configuration' });
}
