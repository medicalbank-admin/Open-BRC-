import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  try {
    const admin = createAdminClient();
    const [{ data: rows, error }, { data: retracted, error: retractedError }] = await Promise.all([
      admin.from('repository_records')
        .select('id, obrc_id, title, abstract, record_type, doi, license, published_at, metadata')
        .eq('is_public', true)
        .order('published_at', { ascending: false }),
      admin.from('repository_moderation_events')
        .select('obrc_id')
        .in('action', ['retracted', 'permanently_deleted']),
    ]);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (retractedError) return NextResponse.json({ error: retractedError.message }, { status: 400 });

    const records = (rows || []).map((row: any) => {
      const metadata = row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
        ? row.metadata
        : {};
      const state = ['protocol', 'manuscript', 'journal_publication'].includes(metadata.state)
        ? metadata.state
        : ['protocol', 'manuscript', 'journal_publication'].includes(row.record_type)
          ? row.record_type
          : 'manuscript';
      return {
        ...metadata,
        id: metadata.id || row.id,
        obrcId: row.obrc_id,
        title: row.title,
        state,
        doi: row.doi || metadata.doi || undefined,
        licence: row.license || metadata.licence || undefined,
        status: 'published',
        publishedAt: row.published_at || metadata.publishedAt,
      };
    });

    return NextResponse.json(
      { records, retractedIds: [...new Set((retracted || []).map((row: any) => row.obrc_id))] },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to load repository records.' },
      { status: 500 }
    );
  }
}
