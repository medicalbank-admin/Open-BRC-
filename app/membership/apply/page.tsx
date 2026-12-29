import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { MembershipApplicationForm } from '@/components/community/MembershipApplicationForm';

export const metadata: Metadata = {
  title: 'Apply for Membership — OBRC',
  description: 'Submit a membership application to join the OBRC repository community.',
};

export default function MembershipApplyPage() {
  return (
    <Suspense
      fallback={
        <div className="obrc-container py-8 text-[14px] text-[#555555]">
          Loading membership application…
        </div>
      }
    >
      <MembershipApplicationForm />
    </Suspense>
  );
}
