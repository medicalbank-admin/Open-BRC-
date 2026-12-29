import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffMembershipDetail } from '@/components/community/StaffMembershipDetail';

export const metadata: Metadata = {
  title: 'Membership Application Detail — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default async function StaffMembershipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <StaffShell>
      <StaffMembershipDetail id={decodeURIComponent(id)} />
    </StaffShell>
  );
}
