import type { Metadata } from 'next';
import { MySubmissionsDashboard } from '@/components/MySubmissionsDashboard';

export const metadata: Metadata = {
  title: 'My Submissions — Account | OBRC',
  description: 'Manage your private manuscript drafts, active submissions, and revision requests on OBRC.',
};

export default function AccountSubmissionsPage() {
  return <MySubmissionsDashboard />;
}
