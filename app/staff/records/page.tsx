import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { AdminDashboard } from '@/components/AdminDashboard';

export const metadata: Metadata = {
  title: 'Records Management — OBRC Staff Console',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function StaffRecordsPage() {
  return (
    <StaffShell>
      <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading records…</div>}>
        <AdminDashboard defaultTab="records" />
      </Suspense>
    </StaffShell>
  );
}
