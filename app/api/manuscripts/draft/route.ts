import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  const draft = body.draft;
  if (!draft || typeof draft !== 'object') return NextResponse.json({ error: 'Draft data is required.' }, { status: 400 });
  if (typeof draft.title !== 'string' || draft.title.length > 1000) return NextResponse.json({ error: 'Invalid manuscript title.' }, { status: 400 });

  const { data: profile } = await supabase.from('profiles').select('id, full_name, email').eq('id', user.id).maybeSingle();
  if (!profile) return NextResponse.json({ error: 'Your author profile is not ready. Confirm your email and sign in again.' }, { status: 409 });

  const metadata = {
    submission: {
      submissionId: draft.submissionId,
      correspondingAuthor: draft.correspondingAuthor,
      coAuthors: draft.coAuthors,
      abstractMode: draft.abstractMode,
      structuredAbstract: draft.structuredAbstract,
      unstructuredAbstract: draft.unstructuredAbstract,
      highlights: draft.highlights,
      coverLetter: draft.coverLetter,
      suggestedReviewers: draft.suggestedReviewers,
      opposedReviewers: draft.opposedReviewers,
      declarations: draft.declarations,
      checklists: draft.checklists,
      editorialHistory: draft.editorialHistory,
    },
  };

  const record = {
    title: draft.title.trim() || 'Untitled manuscript draft',
    running_title: typeof draft.runningTitle === 'string' ? draft.runningTitle.slice(0, 50) : null,
    abstract: draft.abstractMode === 'structured'
      ? Object.entries(draft.structuredAbstract || {}).map(([k,v]) => k + ': ' + String(v || '')).join('\n')
      : String(draft.unstructuredAbstract || ''),
    article_type: String(draft.articleType || 'Original Research').slice(0, 100),
    section: String(draft.section || '').slice(0, 150),
    language: String(draft.language || 'English').slice(0, 40),
    keywords: Array.isArray(draft.keywords) ? draft.keywords.filter((x: unknown) => typeof x === 'string').slice(0, 8) : [],
    status: 'draft',
    corresponding_author_id: user.id,
    metadata,
    updated_at: new Date().toISOString(),
  };

  const existingId = typeof body.manuscriptId === 'string' ? body.manuscriptId : null;
  let result;
  if (existingId) {
    result = await supabase.from('manuscripts').update(record).eq('id', existingId).eq('corresponding_author_id', user.id).eq('status', 'draft').select('id, manuscript_code, status').single();
  } else {
    result = await supabase.from('manuscripts').insert(record).select('id, manuscript_code, status').single();
  }
  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });

  await supabase.from('submission_events').insert({
    manuscript_id: result.data.id,
    actor_id: user.id,
    event_type: existingId ? 'draft_updated' : 'draft_created',
    details: { title: record.title },
  });

  return NextResponse.json({ manuscript: result.data }, { status: existingId ? 200 : 201 });
}
