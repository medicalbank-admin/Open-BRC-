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

  const { data: profile } = await supabase.from('profiles').select('id, full_name').eq('id', user.id).maybeSingle();
  if (!profile) return NextResponse.json({ error: 'Your author profile is not ready. Confirm your email and sign in again.' }, { status: 409 });

  // Confirm that PostgREST sees the same authenticated identity as Supabase Auth.
  const { data: databaseUserId, error: identityError } = await supabase.rpc('current_request_user_id');
  if (identityError) {
    console.error('Unable to verify manuscript draft database identity:', identityError.message);
    return NextResponse.json({ error: 'Unable to verify your secure database session. Please sign out and sign in again.' }, { status: 503 });
  }
  if (databaseUserId !== user.id || profile.id !== user.id) {
    console.error('Manuscript draft identity mismatch:', {
      authUserId: user.id,
      profileId: profile.id,
      databaseUserId,
    });
    return NextResponse.json({ error: 'Your secure database session does not match your author account. Please sign out and sign in again.' }, { status: 409 });
  }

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
  let savedManuscript: { id: string; manuscript_code: string | null; status: string } | null = null;

  if (existingId) {
    const { data, error } = await supabase
      .from('manuscripts')
      .update(record)
      .eq('id', existingId)
      .eq('corresponding_author_id', user.id)
      .eq('status', 'draft')
      .select('id, manuscript_code, status')
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    savedManuscript = data;
  } else {
    const { data, error } = await supabase.rpc('create_manuscript_draft', {
      p_title: record.title,
      p_abstract: record.abstract,
      p_article_type: record.article_type,
      p_section: record.section,
      p_running_title: record.running_title,
      p_language: record.language,
      p_keywords: record.keywords,
      p_metadata: record.metadata,
    });
    if (error) {
      console.error('Secure manuscript draft creation failed:', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    savedManuscript = data as { id: string; manuscript_code: string | null; status: string };
  }
  if (!savedManuscript) return NextResponse.json({ error: 'The manuscript draft could not be saved.' }, { status: 500 });


  await supabase.from('submission_events').insert({
    manuscript_id: savedManuscript.id,
    actor_id: user.id,
    event_type: existingId ? 'draft_updated' : 'draft_created',
    details: { title: record.title },
  });

  return NextResponse.json({ manuscript: savedManuscript }, { status: existingId ? 200 : 201 });
}
