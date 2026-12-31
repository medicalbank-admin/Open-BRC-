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
      const authors = Array.isArray(metadata.authors)
        ? metadata.authors.map((author: any) => ({
            name: String(author?.name || ''),
            affiliationIndices: Array.isArray(author?.affiliationIndices) ? author.affiliationIndices : [],
            ...(author?.orcid ? { orcid: author.orcid } : {}),
            ...(typeof author?.isCorresponding === 'boolean' ? { isCorresponding: author.isCorresponding } : {}),
          }))
        : [];
      const files = Array.isArray(metadata.files)
        ? metadata.files.map((file: any) => ({
            id: String(file?.id || ''),
            filename: String(file?.filename || ''),
            sizeBytes: Number(file?.sizeBytes || 0),
            mimeType: String(file?.mimeType || ''),
            label: String(file?.label || ''),
            checksumSha256: String(file?.checksumSha256 || ''),
            uploadedAt: String(file?.uploadedAt || ''),
            version: Number(file?.version || 1),
          }))
        : [];
      return {
        id: String(metadata.id || row.id),
        obrcId: row.obrc_id,
        state,
        title: row.title,
        structuredAbstract: Array.isArray(metadata.structuredAbstract) ? metadata.structuredAbstract : [],
        plainAbstract: Array.isArray(metadata.plainAbstract) ? metadata.plainAbstract : (row.abstract ? [String(row.abstract)] : undefined),
        keywords: Array.isArray(metadata.keywords) ? metadata.keywords : [],
        doi: row.doi || metadata.doi || undefined,
        sourceUrl: metadata.sourceUrl || undefined,
        journalName: metadata.journalName || undefined,
        journalCitation: metadata.journalCitation || undefined,
        volume: metadata.volume || undefined,
        issue: metadata.issue || undefined,
        pages: metadata.pages || undefined,
        year: Number(metadata.year || (row.published_at ? String(row.published_at).slice(0, 4) : new Date().getFullYear())),
        version: Number(metadata.version || 1),
        licence: row.license || metadata.licence || '',
        authors,
        affiliations: Array.isArray(metadata.affiliations) ? metadata.affiliations : [],
        files,
        reviewers: [],
        status: 'published',
        depositedAt: String(metadata.depositedAt || row.published_at || row.created_at || ''),
        publishedAt: row.published_at || metadata.publishedAt,
        updatedAt: String(metadata.updatedAt || row.published_at || row.created_at || ''),
        versionHistory: Array.isArray(metadata.versionHistory) ? metadata.versionHistory : [],
        declarations: metadata.declarations || undefined,
        hasPeerReviewReport: Boolean(metadata.hasPeerReviewReport),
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
