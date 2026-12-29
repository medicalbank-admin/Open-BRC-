import type { Metadata } from 'next';
import { AdvisorDetailView } from '@/components/community/AdvisorDetailView';

export const metadata: Metadata = {
  title: 'Honorary Advisor / President Profile — OBRC',
  description: 'Recognition profile listed on OBRC.',
};

export default async function AdvisorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AdvisorDetailView slug={decodeURIComponent(slug)} />;
}
