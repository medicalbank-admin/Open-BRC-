import type { Metadata } from 'next';
import { INITIAL_RECORDS } from '@/lib/mock-data';
import { getAbstractPlainText } from '@/lib/citations';
import { STATE_LABELS } from '@/lib/types';
import { RecordDetailClient } from '@/components/RecordDetailClient';

type PageProps = {
  params: Promise<{ obrcId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { obrcId } = await params;
  const decoded = decodeURIComponent(obrcId).toUpperCase();
  const record = INITIAL_RECORDS.find((r) => r.obrcId.toUpperCase() === decoded);

  if (!record) {
    return {
      title: `Record ${decoded} — OBRC`,
      description: 'Open BioMedical Research Circle (OBRC) repository record.',
    };
  }

  const [firstPage, lastPage] = (record.pages || '').split('-');
  const other: Record<string, string | string[]> = {
    citation_title: record.title,
    citation_author: record.authors.map((a) => a.name),
    citation_publication_date: (record.publishedAt || record.depositedAt).replace(/-/g, '/'),
    citation_online_date: (record.publishedAt || record.depositedAt).replace(/-/g, '/'),
    citation_publisher:
      record.state === 'journal_publication'
        ? record.journalName || 'OBRC Journal of BioMedical Research'
        : 'Open BioMedical Research Circle (OBRC)',
    citation_keywords: record.keywords.join('; '),
    citation_public_url: `https://obrc-repository.org/records/${record.obrcId}`,
  };

  if (record.state === 'journal_publication') {
    other.citation_journal_title =
      record.journalName || 'OBRC Journal of BioMedical Research';
    if (record.volume) other.citation_volume = record.volume;
    if (record.issue) other.citation_issue = record.issue;
    if (firstPage) other.citation_firstpage = firstPage;
    if (lastPage) other.citation_lastpage = lastPage;
  } else {
    other.citation_technical_report_institution = 'Open BioMedical Research Circle';
    other.citation_technical_report_number = record.obrcId;
  }
  if (record.doi) other.citation_doi = record.doi;
  if (record.files[0]) {
    other.citation_pdf_url = `https://obrc-repository.org/files/${record.files[0].filename}`;
  }

  const desc = getAbstractPlainText(record).slice(0, 158);

  return {
    title: `${record.title.slice(0, 60)} — ${record.obrcId} | OBRC`,
    description: desc || `${STATE_LABELS[record.state]} ${record.obrcId} on OBRC.`,
    openGraph: {
      title: `${record.title} (${record.obrcId})`,
      description: desc,
      type: 'article',
    },
    other,
  };
}

export default async function RecordDetailPage({ params }: PageProps) {
  const { obrcId } = await params;
  return <RecordDetailClient obrcId={decodeURIComponent(obrcId)} />;
}
