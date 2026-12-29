import type { Metadata } from 'next';
import ReviewerWorkspace from '@/components/ReviewerWorkspace';

export const metadata: Metadata = {
  title: 'Repository Curation Workspace — OBRC',
  robots: { index: false, follow: false, nocache: true },
};

export default function ReviewerWorkspacePage() {
  return <ReviewerWorkspace />;
}
