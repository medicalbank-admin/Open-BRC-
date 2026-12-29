import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AmbassadorApplicationForm } from '@/components/community/AmbassadorApplicationForm';

export const metadata: Metadata = {
  title: 'Apply to become an OBRC Ambassador — OBRC',
  description:
    'Apply to represent and promote the OBRC repository platform within your institution or region.',
};

export default function AmbassadorApplyPage() {
  return (
    <Suspense
      fallback={
        <div className="obrc-container py-8 text-[14px] text-[#555555]">
          Loading ambassador application…
        </div>
      }
    >
      <AmbassadorApplicationForm />
    </Suspense>
  );
}
