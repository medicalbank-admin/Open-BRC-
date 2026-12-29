import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const manuscriptId = body?.manuscriptId;
  if (typeof manuscriptId !== 'string') return NextResponse.json({ error: 'Manuscript ID is required.' }, { status: 400 });

  const { data: manuscript, error: readError } = await supabase.from('manuscripts').select('id,status,title,metadata').eq('id', manuscriptId).eq('corresponding_author_id', user.id).single();
  if (readError || !manuscript || manuscript.status !== 'draft') return NextResponse.json({ error: 'Draft not found or already submitted.' }, { status: 404 });

  const { data: files, error: filesError } = await supabase.from('manuscript_files').select('id,file_role').eq('manuscript_id', manuscriptId).eq('uploaded_by', user.id);
  if (filesError) return NextResponse.json({ error: filesError.message }, { status: 400 });
  const roles = new Set((files || []).map(f => f.file_role));
  if (!roles.has('manuscript') || !roles.has('cover_letter')) return NextResponse.json({ error: 'Upload the blinded main manuscript and cover letter before submitting.' }, { status: 422 });

  const { data: updated, error } = await supabase.from('manuscripts').update({ status: 'submitted', submitted_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', manuscriptId).eq('corresponding_author_id', user.id).eq('status', 'draft').select('id, manuscript_code, status, submitted_at').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from('submission_events').insert({ manuscript_id: manuscriptId, actor_id: user.id, event_type: 'manuscript_submitted', details: { title: manuscript.title } });
  return NextResponse.json({ manuscript: updated });
}
