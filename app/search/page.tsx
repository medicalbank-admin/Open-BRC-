import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { RepositoryBrowser } from '@/components/RepositoryBrowser';

export const metadata: Metadata = {
  title: 'Search Records — OBRC',
  description: 'Search the Open BioMedical Research Circle (OBRC) repository by title, author, keyword, DOI, or OBRC ID.',
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading search…</div>}>
      <RepositoryBrowser
        title="Search OBRC Records"
        introText="Use the search box above or narrow results using the left filter rail by record state, publication date, DOI, attached files, or deposit review summary availability."
      />
    </Suspense>
  );
}
