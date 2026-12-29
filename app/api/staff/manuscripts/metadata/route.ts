import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function cleanString(value: unknown, max = 20000): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { data: actor } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (!actor || !['admin', 'editor'].includes(actor.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.manuscriptId !== 'string') {
    return NextResponse.json({ error: 'A manuscript identifier is required.' }, { status: 400 });
  }

  const { data: manuscript, error: fetchError } = await supabase
    .from('manuscripts')
    .select('id, title, abstract, running_title, keywords, metadata, status')
    .eq('id', body.manuscriptId)
    .maybeSingle();
  if (fetchError) return NextResponse.json({ error: fetchError.message }, { status: 400 });
  if (!manuscript) return NextResponse.json({ error: 'Manuscript not found.' }, { status: 404 });
  if (manuscript.status === 'published') {
    return NextResponse.json({ error: 'Published records are locked. Use a repository correction workflow.' }, { status: 409 });
  }

  const title = cleanString(body.title, 1000);
  const fullName = cleanString(body.correspondingAuthorName, 300);
  if (!title || !fullName) {
    return NextResponse.json({ error: 'Manuscript title and full corresponding-author name are required.' }, { status: 400 });
  }

  const nameParts = fullName.split(/\\s+/);
  const givenName = nameParts.shift() || '';
  const familyName = nameParts.join(' ');
  const oldMetadata = (manuscript.metadata && typeof manuscript.metadata === 'object') ? manuscript.metadata as Record<string, any> : {};
  const oldSubmission = oldMetadata.submission && typeof oldMetadata.submission === 'object' ? oldMetadata.submission : {};
  const oldAuthor = oldSubmission.correspondingAuthor && typeof oldSubmission.correspondingAuthor === 'object' ? oldSubmission.correspondingAuthor : {};

  let coAuthors: any[] = [];
  try {
    coAuthors = typeof body.coAuthorsJson === 'string' && body.coAuthorsJson.trim()
      ? JSON.parse(body.coAuthorsJson)
      : [];
  } catch {
    return NextResponse.json({ error: 'Co-authors must be valid JSON. Please correct the author list.' }, { status: 400 });
  }
  if (!Array.isArray(coAuthors) || coAuthors.length > 50 || coAuthors.some(author =>
    !author || typeof author !== 'object' || typeof author.givenName !== 'string' || typeof author.familyName !== 'string'
  )) {
    return NextResponse.json({ error: 'Each co-author must include givenName and familyName fields.' }, { status: 400 });
  }

  const affiliations = cleanString(body.correspondingAuthorAffiliations, 2000)
    .split(/\\r?\\n|;/).map((item: string) => item.trim()).filter(Boolean).slice(0, 20);
  const author = {
    ...oldAuthor,
    id: oldAuthor.id || user.id,
    givenName,
    familyName,
    email: cleanString(body.correspondingAuthorEmail, 320),
    affiliations,
    position: 1,
    corresponding: true,
  };
  const references = cleanString(body.referencesText, 30000)
    .split(/\\r?\\n/).map((item: string) => item.trim()).filter(Boolean).slice(0, 300);
  const nextSubmission = {
    ...oldSubmission,
    correspondingAuthor: author,
    coAuthors,
    references,
    abstractMode: 'unstructured',
    unstructuredAbstract: cleanString(body.abstract, 30000),
  };
  const nextMetadata = { ...oldMetadata, submission: nextSubmission };

  const updates = {
    title,
    running_title: cleanString(body.runningTitle, 300),
    abstract: cleanString(body.abstract, 30000),
    keywords: cleanString(body.keywordsText, 3000).split(/[;,\\n]/).map((item: string) => item.trim()).filter(Boolean).slice(0, 50),
    metadata: nextMetadata,
    updated_at: new Date().toISOString(),
  };

  const { error: updateError } = await supabase.from('manuscripts').update(updates).eq('id', manuscript.id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });

  const { error: auditError } = await supabase.from('submission_events').insert({
    manuscript_id: manuscript.id,
    actor_id: user.id,
    event_type: 'editorial_metadata_updated',
    details: {
      changed_at: new Date().toISOString(),
      previous: {
        title: manuscript.title,
        abstract: manuscript.abstract,
        running_title: manuscript.running_title,
        keywords: manuscript.keywords,
        submission: oldSubmission,
      },
      updated: {
        title: updates.title,
        corresponding_author: author,
        co_authors: coAuthors,
        references,
      },
    },
  });
  if (auditError) {
    return NextResponse.json({ error: 'Metadata was saved, but its audit event could not be recorded. Contact the system administrator.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
