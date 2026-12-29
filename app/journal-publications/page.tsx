import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { RepositoryBrowser } from '@/components/RepositoryBrowser';

export const metadata: Metadata = {
  title: 'Journal Publications (external) — OBRC Repository',
  description:
    'Archived records linking to articles published in external journals. OBRC is a repository and is not the publisher.',
};

export default function JournalPublicationsPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading external journal publications…</div>}>
      <RepositoryBrowser
        title="Journal Publications (external)"
        lockState="journal_publication"
        introText="This record links to an article published in a journal. OBRC is a repository and is not the publisher."
        noticeText="OBRC archives external bibliographic links and metadata verified during repository curation. OBRC does not operate a journal and does not provide peer review."
      />
    </Suspense>
  );
}
