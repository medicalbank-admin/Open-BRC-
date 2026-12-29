import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.invitationId !== 'string' || typeof body.accept !== 'boolean') {
    return NextResponse.json({ error: 'Invitation ID and an accept/decline response are required.' }, { status: 400 });
  }

  const { data, error } = await supabase.rpc('respond_to_reviewer_invitation', {
    p_invitation_id: body.invitationId,
    p_accept: body.accept,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, result: data });
}
