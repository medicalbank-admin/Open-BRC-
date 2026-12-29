import type { Metadata } from 'next';
import { AuthorApplicationDetail } from '@/components/community/AuthorApplicationDetail';

export const metadata: Metadata = {
  title: 'My Application — OBRC Author Account',
  description: 'View the status and details of your OBRC community application.',
};

export default async function AuthorApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AuthorApplicationDetail id={decodeURIComponent(id)} />;
}
