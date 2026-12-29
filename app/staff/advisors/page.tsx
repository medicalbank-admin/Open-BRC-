import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffAdvisorsManager } from '@/components/community/StaffAdvisorsManager';

export const metadata: Metadata = {
  title: 'Honorary Advisors & Presidents — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default function StaffAdvisorsPage() {
  return (
    <StaffShell>
      <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>}>
        <StaffAdvisorsManager />
      </Suspense>
    </StaffShell>
  );
}
