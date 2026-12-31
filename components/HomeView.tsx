'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useApp } from './AppContext';
import { RecordRow } from './RecordRow';

export function HomeView() {
  const { records } = useApp();

  const recentRecords = useMemo(
    () => records
      .filter((record) => record.status === 'published')
      .sort((a, b) =>
        (b.publishedAt || b.depositedAt).localeCompare(a.publishedAt || a.depositedAt)
      )
      .slice(0, 3),
    [records]
  );

  return (
    <main className="obrc-home obrc-home-minimal">
      <section className="obrc-home-hero obrc-home-hero-minimal">
        <div className="obrc-home-hero-inner">
          <div className="obrc-home-hero-copy">
            <p className="obrc-home-eyebrow">OPEN BIOMEDICAL RESEARCH COLLABORATIVE</p>
            <h1>Research moves forward<br /><em>when knowledge is shared.</em></h1>
            <p className="obrc-home-lead">
              An independent space to discover biomedical research, share scholarly work
              and connect with a collaborative research community.
            </p>
            <div className="obrc-home-actions">
              <Link href="/records" className="obrc-home-primary">
                Explore the repository <span aria-hidden="true">→</span>
              </Link>
              <Link href="/submit-manuscript" className="obrc-home-secondary">
                Submit research
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="obrc-home-records obrc-home-records-minimal">
        <div className="obrc-home-records-heading">
          <div>
            <p className="obrc-home-eyebrow">RESEARCH REPOSITORY</p>
            <h2>Recently released</h2>
          </div>
          <Link href="/records" className="obrc-home-text-link">
            View all records <span aria-hidden="true">→</span>
          </Link>
        </div>
        {recentRecords.length > 0 ? (
          <div className="obrc-home-record-list">
            {recentRecords.map((record, index) => (
              <RecordRow
                key={record.obrcId}
                record={record}
                index={index + 1}
                format="summary"
              />
            ))}
          </div>
        ) : (
          <p className="obrc-home-empty">
            Repository records will appear here when they are released.
          </p>
        )}
      </section>

      <nav className="obrc-home-quick-links" aria-label="Explore OBRC">
        <Link href="/about">About OBRC</Link>
        <Link href="/register-protocol">Register a protocol</Link>
        <Link href="/learning">Learning Circle</Link>
        <Link href="/membership">Membership</Link>
        <Link href="/contact">Contact</Link>
      </nav>
    </main>
  );
}
