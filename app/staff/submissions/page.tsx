import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { AdminSubmissionsQueue } from '@/components/AdminSubmissionsQueue';

export const metadata: Metadata = {
  title: 'Submissions Queue — OBRC Staff Console',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function StaffSubmissionsPage() {
  return (
    <StaffShell>
      <div className="obrc-container py-6">
        <div className="border-b border-[#D7DBE0] pb-3 mb-4">
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A]">
            Submissions Queue
          </h1>
          <p className="text-[13px] text-[#555555]">
            Private repository deposit review and editorial curation queue.
          </p>
        </div>
        <Suspense fallback={<div className="py-6 text-[14px] text-[#555555]">Loading queue…</div>}>
          <AdminSubmissionsQueue />
        </Suspense>
      </div>
    </StaffShell>
  );
}
