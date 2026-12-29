import type { Metadata } from 'next';
import { RevisionForm } from '@/components/RevisionForm';

export const metadata: Metadata = {
  title: 'Submit Revision — OBRC',
  description: 'Submit point-by-point responses and revised manuscript files for editorial review.',
};

export default async function ReviseSubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RevisionForm submissionId={decodeURIComponent(id)} />;
}
