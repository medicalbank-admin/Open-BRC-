'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { STATE_LABELS } from '@/lib/types';
import { useApp } from './AppContext';
import { RecordRow } from './RecordRow';

export function HomeView() {
  const { records } = useApp();

  const publishedRecords = useMemo(
    () => records
      .filter((r) => r.status === 'published')
      .sort((a, b) => (b.publishedAt || b.depositedAt).localeCompare(a.publishedAt || a.depositedAt)),
    [records]
  );

  const counts = useMemo(() => {
    const c = { protocol: 0, manuscript: 0, journal_publication: 0 };
    for (const r of publishedRecords) c[r.state] += 1;
    return c;
  }, [publishedRecords]);

  const recentRecords = publishedRecords.slice(0, 5);

  return (
    <div className="obrc-home">
      <section className="obrc-home-hero">
        <div className="obrc-home-hero-inner">
          <div className="obrc-home-hero-copy">
            <p className="obrc-home-eyebrow">OPEN BIOMEDICAL RESEARCH COLLABORATIVE</p>
            <h1>Research grows<br /><em>when knowledge is shared.</em></h1>
            <p className="obrc-home-lead">
              An open, collaborative space for biomedical researchers to register study protocols,
              make research records discoverable, develop skills and build meaningful connections.
            </p>
            <div className="obrc-home-actions">
              <Link href="/records" className="obrc-home-primary">Explore the repository <span aria-hidden="true">→</span></Link>
              <Link href="/membership" className="obrc-home-secondary">Become part of OBRC</Link>
            </div>
            <p className="obrc-home-note">Independent research collaboration • Open access to published repository records</p>
          </div>
          <div className="obrc-home-hero-art" aria-hidden="true">
            <div className="obrc-home-orbit obrc-home-orbit-one" />
            <div className="obrc-home-orbit obrc-home-orbit-two" />
            <div className="obrc-home-art-core">
              <span className="obrc-home-art-mark">OBRC</span>
              <span className="obrc-home-art-rule" />
              <span className="obrc-home-art-caption">OPEN SCIENCE<br />SHARED PURPOSE</span>
            </div>
            <span className="obrc-home-art-dot obrc-home-dot-one" />
            <span className="obrc-home-art-dot obrc-home-dot-two" />
            <span className="obrc-home-art-dot obrc-home-dot-three" />
          </div>
        </div>
        <div className="obrc-home-hero-foot">
          <span>DISCOVER</span><span>CONTRIBUTE</span><span>COLLABORATE</span><span>LEARN</span>
        </div>
      </section>

      <section className="obrc-home-stats" aria-label="Repository overview">
        <div><strong>{publishedRecords.length}</strong><span>Public repository records</span></div>
        <div><strong>{counts.protocol}</strong><span>Registered protocols</span></div>
        <div><strong>{counts.manuscript}</strong><span>Archived manuscripts</span></div>
        <div><strong>{counts.journal_publication}</strong><span>External journal links</span></div>
      </section>

      <section className="obrc-home-section obrc-home-pathways">
        <div className="obrc-home-section-heading">
          <div><p className="obrc-home-eyebrow">A PLACE TO BEGIN</p><h2>Move your research forward.</h2></div>
          <p>Whether you are planning a study, sharing completed work or looking to strengthen your research practice, there is a way to take part.</p>
        </div>
        <div className="obrc-home-path-grid">
          <Link href="/register-protocol" className="obrc-home-path">
            <span className="obrc-home-path-number">01 / REGISTER</span>
            <h3>Start with a protocol</h3>
            <p>Register a study plan and create a persistent OBRC protocol record. Protocols are self-deposited and are not peer reviewed.</p>
            <span className="obrc-home-path-link">Register a protocol <b>↗</b></span>
          </Link>
          <Link href="/submit-manuscript" className="obrc-home-path">
            <span className="obrc-home-path-number">02 / DEPOSIT</span>
            <h3>Share your research</h3>
            <p>Submit a manuscript package for repository deposit review and potential archival release.</p>
            <span className="obrc-home-path-link">Submit a manuscript <b>↗</b></span>
          </Link>
          <Link href="/records" className="obrc-home-path">
            <span className="obrc-home-path-number">03 / DISCOVER</span>
            <h3>Explore the repository</h3>
            <p>Find published protocols, archived manuscripts and links to research published in external journals.</p>
            <span className="obrc-home-path-link">Browse records <b>↗</b></span>
          </Link>
        </div>
      </section>

      <section className="obrc-home-about">
        <div className="obrc-home-about-label"><span>OUR PURPOSE</span><i /></div>
        <div className="obrc-home-about-copy">
          <h2>Making biomedical research more accessible, collaborative and achievable.</h2>
          <p>OBRC brings together students, graduates and early-career researchers around a shared commitment to responsible research practice. We create pathways to discover work, contribute research, learn methods and connect with a wider research community.</p>
          <Link href="/about" className="obrc-home-text-link">Learn about OBRC <span>→</span></Link>
        </div>
        <div className="obrc-home-about-aside">
          <span>OUR APPROACH</span>
          <p>Open knowledge.</p><p>Responsible records.</p><p>Shared learning.</p><p>Collaborative progress.</p>
        </div>
      </section>

      <section className="obrc-home-section obrc-home-community">
        <div className="obrc-home-section-heading">
          <div><p className="obrc-home-eyebrow">BEYOND THE REPOSITORY</p><h2>Build skills. Find your people.</h2></div>
          <p>Research is strengthened by thoughtful learning and supportive collaboration. Explore the wider OBRC community.</p>
        </div>
        <div className="obrc-home-community-grid">
          <article><span>01</span><h3>Learning Circle</h3><p>Structured courses designed to help learners build knowledge through lessons, summaries and assessments.</p><Link href="/learning">Explore learning <b>→</b></Link></article>
          <article><span>02</span><h3>Membership</h3><p>Join a community committed to accessible biomedical research, peer learning and collaboration.</p><Link href="/membership">Explore membership <b>→</b></Link></article>
          <article><span>03</span><h3>Research community</h3><p>Meet OBRC ambassadors and honorary advisors supporting the collaborative community.</p><Link href="/ambassadors">Meet the community <b>→</b></Link></article>
        </div>
      </section>

      <section className="obrc-home-records">
        <div className="obrc-home-records-heading">
          <div><p className="obrc-home-eyebrow">FROM THE REPOSITORY</p><h2>Recently released records</h2></div>
          <Link href="/records" className="obrc-home-text-link">View repository <span>→</span></Link>
        </div>
        {recentRecords.length > 0 ? (
          <div className="obrc-home-record-list">
            {recentRecords.map((record, i) => <RecordRow key={record.obrcId} record={record} index={i + 1} format="summary" />)}
          </div>
        ) : (
          <div className="obrc-home-empty">
            <p>New records will appear here as they are released to the public repository.</p>
            <Link href="/records">Explore the repository <span>→</span></Link>
          </div>
        )}
      </section>

      <section className="obrc-home-disclaimer">
        <strong>Understanding the OBRC repository</strong>
        <p>OBRC is an independent research repository and collaborative community, not a journal publisher. Protocol registration does not constitute peer review or study approval. Manuscript deposit review concerns repository requirements and is not scientific peer review. Journal publication records refer to work published by external journals.</p>
        <Link href="/scope">Read our scope and policies <span>→</span></Link>
      </section>

      <section className="obrc-home-final">
        <p className="obrc-home-eyebrow">YOUR NEXT STEP STARTS HERE</p>
        <h2>Be part of a more connected research community.</h2>
        <p>Discover research, share your work or join others building a stronger culture of biomedical inquiry.</p>
        <div className="obrc-home-actions">
          <Link href="/membership" className="obrc-home-primary">Join the community <span>→</span></Link>
          <Link href="/contact" className="obrc-home-secondary">Contact OBRC</Link>
        </div>
      </section>
    </div>
  );
}
