import type { Metadata } from 'next';
import { StaffApplicationDetail } from '@/components/community/StaffApplicationDetail';

export const metadata: Metadata = {
  title: 'Application Review — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default async function StaffApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StaffApplicationDetail id={decodeURIComponent(id)} />;
}
