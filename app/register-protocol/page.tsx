import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProtocolForm } from '@/components/ProtocolForm';

export const metadata: Metadata = {
  title: 'Register a Protocol — OBRC',
  description: 'Self-service biomedical study protocol registration with unique OBRC identifier assignment.',
};

export default function RegisterProtocolPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading registration form…</div>}>
      <ProtocolForm />
    </Suspense>
  );
}
