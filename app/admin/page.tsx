import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminDashboard } from '@/components/AdminDashboard';

export const metadata: Metadata = {
  title: 'Admin / Editorial Dashboard — OBRC',
  description: 'Editorial management dashboard for OBRC manuscripts, journal publications, peer review workflows, and repository audit logs.',
};

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading dashboard…</div>}>
      <AdminDashboard />
    </Suspense>
  );
}
