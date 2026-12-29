import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffMembershipQueue } from '@/components/community/StaffMembershipQueue';

export const metadata: Metadata = {
  title: 'Membership Applications — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default function StaffMembershipAppsPage() {
  return (
    <StaffShell>
      <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>}>
        <StaffMembershipQueue />
      </Suspense>
    </StaffShell>
  );
}
