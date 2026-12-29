import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.invitationId !== 'string') {
    return NextResponse.json({ error: 'Invitation ID is required.' }, { status: 400 });
  }

  const { data: invitation, error } = await supabase
    .from('reviewer_invitations')
    .update({ status: 'sent' })
    .eq('id', body.invitationId)
    .eq('status', 'pending_delivery')
    .select('id, manuscript_id, reviewer_email, reviewer_id, status')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!invitation) return NextResponse.json({ error: 'Invitation not found or it is no longer awaiting delivery.' }, { status: 404 });

  await supabase.from('submission_events').insert({
    manuscript_id: invitation.manuscript_id,
    actor_id: user.id,
    event_type: 'reviewer_invitation_marked_sent',
    details: { invitation_id: invitation.id, reviewer_email: invitation.reviewer_email },
  });

  return NextResponse.json({ success: true, invitation });
}
