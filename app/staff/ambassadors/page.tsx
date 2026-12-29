import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffAmbassadorWallManager } from '@/components/community/StaffAmbassadorWallManager';

export const metadata: Metadata = {
  title: 'Ambassador Wall Management — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default function StaffAmbassadorsPage() {
  return (
    <StaffShell>
      <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>}>
        <StaffAmbassadorWallManager />
      </Suspense>
    </StaffShell>
  );
}
