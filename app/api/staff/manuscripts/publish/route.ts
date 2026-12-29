import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles')
    .select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.manuscriptId !== 'string' || !body.record || typeof body.record !== 'object') {
    return NextResponse.json({ error: 'A manuscript ID and publication record are required.' }, { status: 400 });
  }

  const record = body.record;
  const publishedDate = typeof record.publishedAt === 'string' ? record.publishedAt : new Date().toISOString().slice(0, 10);
  const plainAbstract = Array.isArray(record.plainAbstract)
    ? record.plainAbstract.join('\n')
    : Array.isArray(record.structuredAbstract)
      ? record.structuredAbstract.map((part: any) => part.text).filter(Boolean).join('\n\n')
      : '';

  const { data, error } = await supabase.rpc('publish_accepted_manuscript', {
    p_manuscript_id: body.manuscriptId,
    p_record_metadata: record,
    p_title: String(record.title || ''),
    p_abstract: plainAbstract,
    p_record_type: record.state === 'journal_publication' ? 'journal_publication' : 'manuscript',
    p_doi: record.doi || null,
    p_license: record.licence || null,
    p_published_at: publishedDate,
  });

  if (error) {
    const status = error.code === '42501' ? 403
      : error.code === 'P0002' ? 404
      : error.code === '55000' ? 409 : 400;
    return NextResponse.json({ error: error.message, code: error.code }, { status });
  }

  return NextResponse.json({
    success: true,
    obrcId: data.obrc_id,
    repositoryRecordId: data.repository_record_id,
    publishedAt: data.published_at,
    alreadyPublished: data.already_published,
  });
}
