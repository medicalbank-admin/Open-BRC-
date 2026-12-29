'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function SearchStripForm({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const cleaned = String(formData.get('q') || '').trim();
    if (cleaned) {
      router.push(`/records?q=${encodeURIComponent(cleaned)}`);
    } else {
      router.push('/records');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap sm:flex-nowrap items-stretch gap-2 max-w-[780px]"
    >
      <label htmlFor="obrc-global-search" className="sr-only">
        Search OBRC records
      </label>
      <input
        id="obrc-global-search"
        name="q"
        type="search"
        defaultValue={initialQuery}
        placeholder="Search research manuscripts, protocols, and archived records"
        className="obrc-input flex-1 min-w-[200px] h-[36px] text-[14px]"
      />
      <button type="submit" className="obrc-btn h-[36px] px-5 font-bold">
        Search
      </button>
    </form>
  );
}

export function SearchStrip() {
  const searchParams = useSearchParams();
  const currentQuery = searchParams.get('q') || '';

  return (
    <div
      role="search"
      aria-label="Search OBRC repository"
      className="bg-[#F7F8FA] border-b border-[#D7DBE0]"
    >
      <div className="obrc-container py-3">
        <SearchStripForm key={currentQuery} initialQuery={currentQuery} />
      </div>
    </div>
  );
}
