import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { RepositoryBrowser } from '@/components/RepositoryBrowser';

export const metadata: Metadata = {
  title: 'Journal Publications — OBRC Repository',
  description: 'Browse peer-reviewed journal publications curated and accepted through OBRC editorial workflows.',
};

export default function JournalPublicationsPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading journal publications…</div>}>
      <RepositoryBrowser
        title="Journal Publications"
        lockState="journal_publication"
        introText="Peer-reviewed articles that have completed journal peer review and editorial acceptance, complete with citation metadata, DOIs, and editorial decision records."
        noticeText="Manuscripts and journal publications are published by OBRC administrators/editors. Public submission is not available."
      />
    </Suspense>
  );
}
