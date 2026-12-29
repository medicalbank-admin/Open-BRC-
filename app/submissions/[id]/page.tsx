import type { Metadata } from 'next';
import { AuthorSubmissionDetail } from '@/components/AuthorSubmissionDetail';

export const metadata: Metadata = {
  title: 'Submission Details — OBRC',
  description: 'View private manuscript submission details, editorial timeline, and decisions.',
};

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AuthorSubmissionDetail submissionId={decodeURIComponent(id)} />;
}
