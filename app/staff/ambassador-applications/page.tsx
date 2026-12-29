import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffAmbassadorQueue } from '@/components/community/StaffAmbassadorQueue';

export const metadata: Metadata = {
  title: 'Ambassador Applications — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default function StaffAmbassadorAppsPage() {
  return (
    <StaffShell>
      <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>}>
        <StaffAmbassadorQueue />
      </Suspense>
    </StaffShell>
  );
}
