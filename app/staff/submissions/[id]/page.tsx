import React from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { AdminSubmissionDetail } from '@/components/AdminSubmissionDetail';

export const metadata: Metadata = {
  title: 'Deposit Review — OBRC Staff Console',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function StaffSubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <StaffShell>
      <AdminSubmissionDetail submissionId={decodeURIComponent(id)} />
    </StaffShell>
  );
}
