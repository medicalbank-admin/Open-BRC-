import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffAmbassadorDetail } from '@/components/community/StaffAmbassadorDetail';

export const metadata: Metadata = {
  title: 'Ambassador Application Detail — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default async function StaffAmbassadorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <StaffShell>
      <StaffAmbassadorDetail id={decodeURIComponent(id)} />
    </StaffShell>
  );
}
