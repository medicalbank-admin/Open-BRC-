import type { Metadata } from 'next';
import { ResearchCollaborationDashboard } from '@/components/ResearchCollaborationDashboard';

export const metadata: Metadata = {
  title: 'Research Collaboration — OBRC',
  description: 'Explore research projects and manage your OBRC research collaborations.',
  robots: { index: false, follow: false },
};

export default function ResearchPage() {
  return <ResearchCollaborationDashboard />;
}
