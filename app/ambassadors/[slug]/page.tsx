import type { Metadata } from 'next';
import { AmbassadorDetailView } from '@/components/community/AmbassadorDetailView';

export const metadata: Metadata = {
  title: 'OBRC Ambassador Profile — OBRC',
  description: 'Public profile for an appointed OBRC Ambassador.',
};

export default async function AmbassadorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AmbassadorDetailView slug={decodeURIComponent(slug)} />;
}
