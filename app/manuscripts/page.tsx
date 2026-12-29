import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { RepositoryBrowser } from '@/components/RepositoryBrowser';

export const metadata: Metadata = {
  title: 'Manuscripts — OBRC Repository',
  description:
    'Browse research manuscripts archived on OBRC after repository deposit review. OBRC does not operate a journal and does not provide peer review.',
};

export default function ManuscriptsPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading manuscripts…</div>}>
      <RepositoryBrowser
        title="Manuscripts"
        lockState="manuscript"
        introText="OBRC is a repository platform for research manuscripts. It archives and displays manuscript records; it does not operate a journal and does not provide peer review."
        noticeText="Manuscripts are released to the public repository by OBRC curators after repository deposit review. Authors may deposit private submissions through the manuscript submission window."
      />
    </Suspense>
  );
}
