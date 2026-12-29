import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ManuscriptWizard } from '@/components/ManuscriptWizard';

export const metadata: Metadata = {
  title: 'Submit Manuscript — OBRC',
  description: 'Submit a private manuscript through the 7-step OBRC editorial intake window.',
};

export default function SubmitManuscriptPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading submission window…</div>}>
      <ManuscriptWizard />
    </Suspense>
  );
}
