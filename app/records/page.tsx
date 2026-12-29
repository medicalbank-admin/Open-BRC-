import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { RepositoryBrowser } from '@/components/RepositoryBrowser';

export const metadata: Metadata = {
  title: 'Records — OBRC Repository',
  description:
    'Search and filter registered protocols, archived manuscripts, and Journal Publications (external) in the OBRC repository.',
};

export default function RecordsPage() {
  return (
    <Suspense fallback={<div className="obrc-container py-8 text-[14px] text-[#555555]">Loading repository records…</div>}>
      <RepositoryBrowser
        title="OBRC Repository Records"
        introText="Search and filter all public Registered Protocols, archived Manuscripts, and Journal Publications (external). Select records using checkboxes to export or copy citations."
      />
    </Suspense>
  );
}
