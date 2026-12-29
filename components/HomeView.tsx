'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { STATE_LABELS } from '@/lib/types';
import { useApp } from './AppContext';
import { RecordRow } from './RecordRow';

export function HomeView() {
  const { records } = useApp();

  const publishedRecords = useMemo(
    () =>
      records
        .filter((r) => r.status === 'published')
        .sort((a, b) =>
          (b.publishedAt || b.depositedAt).localeCompare(a.publishedAt || a.depositedAt)
        ),
    [records]
  );

  const counts = useMemo(() => {
    const c = { protocol: 0, manuscript: 0, journal_publication: 0 };
    for (const r of publishedRecords) {
      c[r.state] += 1;
    }
    return c;
  }, [publishedRecords]);

  const recentRecords = publishedRecords.slice(0, 10);

  return (
    <div className="obrc-container">
      <div className="obrc-two-col">
        {/* 240px left rail — compact stats, quick browse, notices */}
        <aside className="obrc-rail-wrap" aria-label="Repository overview and navigation">
          <section className="mb-5">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2">
              Browse by Record State
            </h2>
            <ul className="space-y-1.5 text-[13px]">
              <li className="flex justify-between gap-2">
                <Link href="/records" className="obrc-link">
                  All published records
                </Link>
                <span className="text-[#555555] tabular-nums">{publishedRecords.length}</span>
              </li>
              <li className="flex justify-between gap-2">
                <Link href="/records?state=protocol" className="obrc-link">
                  {STATE_LABELS.protocol}s
                </Link>
                <span className="text-[#555555] tabular-nums">{counts.protocol}</span>
              </li>
              <li className="flex justify-between gap-2">
                <Link href="/manuscripts" className="obrc-link">
                  {STATE_LABELS.manuscript}s
                </Link>
                <span className="text-[#555555] tabular-nums">{counts.manuscript}</span>
              </li>
              <li className="flex justify-between gap-2">
                <Link href="/journal-publications" className="obrc-link">
                  {STATE_LABELS.journal_publication}
                </Link>
                <span className="text-[#555555] tabular-nums">
                  {counts.journal_publication}
                </span>
              </li>
            </ul>
          </section>

          <section className="mb-5">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2">
              Repository Statistics
            </h2>
            <table className="obrc-table text-[12px]">
              <tbody>
                <tr>
                  <th className="font-normal">Total published</th>
                  <td className="text-right font-bold tabular-nums">
                    {publishedRecords.length}
                  </td>
                </tr>
                <tr>
                  <th className="font-normal">Registered Protocols</th>
                  <td className="text-right tabular-nums">{counts.protocol}</td>
                </tr>
                <tr>
                  <th className="font-normal">Manuscripts</th>
                  <td className="text-right tabular-nums">{counts.manuscript}</td>
                </tr>
                <tr>
                  <th className="font-normal">Journal Publications (external)</th>
                  <td className="text-right tabular-nums">
                    {counts.journal_publication}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section>
            <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2">
              Quick Links
            </h2>
            <ul className="space-y-1 text-[13px]">
              <li>
                <Link href="/register-protocol" className="obrc-link">
                  Register a Protocol
                </Link>
              </li>
              <li>
                <Link href="/submit-manuscript" className="obrc-link">
                  Submit a Manuscript
                </Link>
              </li>
              <li>
                <Link href="/editorial-board" className="obrc-link">
                  Curation Advisory Board
                </Link>
              </li>
              <li>
                <Link href="/peer-review" className="obrc-link">
                  Deposit Review &amp; Curation
                </Link>
              </li>
              <li>
                <Link href="/ethics" className="obrc-link">
                  Research Ethics &amp; Integrity
                </Link>
              </li>
              <li>
                <Link href="/contact" className="obrc-link">
                  Contact OBRC
                </Link>
              </li>
            </ul>
          </section>
        </aside>

        {/* Main column — PubMed-style utilitarian home */}
        <div className="obrc-main-col">
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight mb-2.5">
            OBRC — Open BioMedical Research Circle
          </h1>
          <p className="text-[14px] text-[#1A1A1A] max-w-[78ch] mb-2 font-semibold">
            OBRC is a repository platform for research manuscripts. It archives and displays
            manuscript records; it does not operate a journal and does not provide peer review.
          </p>
          <p className="text-[14px] text-[#1A1A1A] max-w-[78ch] mb-5">
            The repository maintains three strictly separated record classes: self-deposited{' '}
            <strong>Registered Protocols</strong> (unreviewed study plans assigned an{' '}
            <code>OBRC-P-XXXX</code> identifier), archived <strong>Manuscripts</strong>{' '}
            curated through repository deposit review, and{' '}
            <strong>Journal Publications (external)</strong> that link to articles published by
            outside journals. Every record displays its status, version history, and caveat
            statement.
          </p>

          {/* How to participate & repository policy notices */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 pb-5 border-b border-[#D7DBE0]">
            <section className="border border-[#D7DBE0] bg-[#FFFFFF] p-3.5">
              <h2 className="text-[16px] font-bold text-[#1A1A1A] mb-2">
                How to participate
              </h2>
              <ol className="list-decimal list-inside space-y-1.5 text-[13px] text-[#1A1A1A]">
                <li>
                  <Link href="/register-protocol" className="obrc-link font-semibold">
                    Register a Protocol
                  </Link>{' '}
                  — self-deposit an unreviewed study plan to receive an immediate{' '}
                  <code>OBRC-P-XXXX</code> identifier.
                </li>
                <li>
                  <Link href="/submit-manuscript" className="obrc-link font-semibold">
                    Submit a Manuscript
                  </Link>{' '}
                  — send a private manuscript package for repository deposit review and
                  archival curation.
                </li>
                <li>
                  <Link href="/records" className="obrc-link font-semibold">
                    Read published records
                  </Link>{' '}
                  — search, inspect, and cite archived records in Plain, APA, BibTeX, or RIS
                  formats.
                </li>
                <li>
                  <Link href="/contact" className="obrc-link font-semibold">
                    Contact OBRC
                  </Link>{' '}
                  — reach the repository desk with questions, correction notices, or takedown
                  requests.
                </li>
              </ol>
            </section>

            <section className="border border-[#D7DBE0] bg-[#F7F8FA] p-3.5">
              <h2 className="text-[16px] font-bold text-[#1A1A1A] mb-2">
                Repository curation policy
              </h2>
              <ul className="list-disc list-inside space-y-1.5 text-[13px] text-[#1A1A1A]">
                <li>
                  <strong>Private deposit intake:</strong> Submitted manuscripts are never
                  shown in search results or public listings while under repository deposit
                  review.
                </li>
                <li>
                  <strong>Curated release only:</strong> Archived Manuscripts and external
                  Journal Publication links are released solely by repository curators after
                  deposit review.
                </li>
                <li>
                  <strong>Not a journal publisher:</strong> Records labelled{' '}
                  <em>Journal Publication (external)</em> link to external journals; OBRC is
                  not the publisher.
                </li>
              </ul>
            </section>
          </div>

          {/* Community links */}
          <section
            aria-labelledby="community-heading"
            className="mb-6 pb-5 border-b border-[#D7DBE0]"
          >
            <h2
              id="community-heading"
              className="text-[16px] font-bold text-[#1A1A1A] mb-2"
            >
              Community
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
              <li className="border border-[#D7DBE0] bg-white p-3">
                <Link href="/membership" className="obrc-link font-semibold">
                  Membership
                </Link>
                <p className="text-[12px] text-[#555555] mt-1">
                  Supports the repository platform and its author community.
                </p>
              </li>
              <li className="border border-[#D7DBE0] bg-white p-3">
                <Link href="/ambassadors" className="obrc-link font-semibold">
                  Ambassador Wall
                </Link>
                <p className="text-[12px] text-[#555555] mt-1">
                  OBRC Ambassadors represent and promote OBRC within their institutions and
                  regions.
                </p>
              </li>
              <li className="border border-[#D7DBE0] bg-white p-3">
                <Link href="/advisors" className="obrc-link font-semibold">
                  Honorary Advisors and Presidents
                </Link>
                <p className="text-[12px] text-[#555555] mt-1">
                  Appointed recognition listings — not editorial or peer-review roles.
                </p>
              </li>
            </ul>
          </section>

          {/* Most recent records */}
          <section aria-labelledby="recent-records-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#D7DBE0]">
              <h2
                id="recent-records-heading"
                className="text-[18px] md:text-[20px] font-bold text-[#1A1A1A]"
              >
                Most recent records
              </h2>
              <Link href="/records" className="obrc-link text-[13px]">
                View all {publishedRecords.length} records &raquo;
              </Link>
            </div>

            <div>
              {recentRecords.map((record, i) => (
                <RecordRow
                  key={record.obrcId}
                  record={record}
                  index={i + 1}
                  format="summary"
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
