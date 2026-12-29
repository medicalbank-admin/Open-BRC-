import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { RepositoryBrowser } from '@/components/RepositoryBrowser';

export const metadata: Metadata = {
  title: 'Manuscripts — OBRC Repository',
  description: 'Browse repository manuscripts curated and published by OBRC administrators and editors.',
};

export default function ManuscriptsPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading manuscripts…</div>}>
      <RepositoryBrowser
        title="Manuscripts"
        lockState="manuscript"
        introText="Repository manuscripts published by OBRC as archival records. Manuscripts have not completed formal journal peer review and are not journal publications."
        noticeText="Manuscripts and journal publications are published by OBRC administrators/editors. Public submission is not available."
      />
    </Suspense>
  );
}
