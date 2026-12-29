import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { data: actor } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (actor?.role !== 'admin') return NextResponse.json({ error: 'Only administrators can assign handling editors.' }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.manuscriptId !== 'string' || typeof body.editorId !== 'string') {
    return NextResponse.json({ error: 'Manuscript and editor are required.' }, { status: 400 });
  }
  const [{ data: manuscript }, { data: editor }] = await Promise.all([
    supabase.from('manuscripts').select('id, manuscript_code, status, corresponding_author_id, title').eq('id', body.manuscriptId).maybeSingle(),
    supabase.from('profiles').select('id, full_name, role').eq('id', body.editorId).maybeSingle(),
  ]);
  if (!manuscript) return NextResponse.json({ error: 'Manuscript not found.' }, { status: 404 });
  if (!editor || editor.role !== 'editor') return NextResponse.json({ error: 'Select an active editor account.' }, { status: 400 });
  if (['draft', 'withdrawn', 'rejected', 'published'].includes(manuscript.status)) {
    return NextResponse.json({ error: 'This manuscript is not eligible for editor assignment.' }, { status: 409 });
  }

  const { error: assignError } = await supabase.from('editor_assignments').upsert({
    manuscript_id: manuscript.id, editor_id: editor.id, assigned_by: user.id, status: 'active',
  }, { onConflict: 'manuscript_id,editor_id' });
  if (assignError) return NextResponse.json({ error: assignError.message }, { status: 400 });

  const nextStatus = manuscript.status === 'submitted' ? 'with_editor' : manuscript.status;
  if (nextStatus !== manuscript.status) {
    const { error } = await supabase.from('manuscripts').update({ status: nextStatus, updated_at: new Date().toISOString() }).eq('id', manuscript.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  await supabase.from('submission_events').insert({ manuscript_id: manuscript.id, actor_id: user.id, event_type: 'editor_assigned', details: { editor_id: editor.id, editor_name: editor.full_name || '', previous_status: manuscript.status, status: nextStatus } });
  await supabase.from('notifications').insert({ recipient_id: editor.id, title: 'Manuscript assigned', message: 'You have been assigned to handle ' + (manuscript.manuscript_code || manuscript.title), link: '/staff/submissions/' + encodeURIComponent(manuscript.manuscript_code || manuscript.id) });
  return NextResponse.json({ success: true, status: nextStatus, editor: { id: editor.id, name: editor.full_name } });
}
