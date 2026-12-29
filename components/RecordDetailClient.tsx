'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  History,
  MoreHorizontal,
  Quote,
} from 'lucide-react';
import { STATE_CAVEATS, STATE_LABELS, STATUS_LABELS } from '@/lib/types';
import {
  formatFileSize,
  generateSchemaOrgJsonLd,
  getCitationSourceLine,
} from '@/lib/citations';
import { getRecordByObrcId } from '@/lib/api';
import { useApp } from './AppContext';
import { StateBadge, StatusBadge } from './StateBadge';
import { CiteModal } from './CiteModal';

interface RecordDetailClientProps {
  obrcId: string;
}

export function RecordDetailClient({ obrcId }: RecordDetailClientProps) {
  const { records, hydrated, role, user, showNotice } = useApp();
  const [affilExpanded, setAffilExpanded] = useState(false);
  const [citeOpen, setCiteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const record = useMemo(
    () => getRecordByObrcId(records, obrcId),
    [records, obrcId]
  );

  if (!record && !hydrated) {
    return (
      <div className="obrc-container py-10 text-[14px] text-[#555555]">
        Loading record {obrcId}…
      </div>
    );
  }

  if (!record) {
    return (
      <div className="obrc-container py-10 max-w-[72ch]">
        <p className="mb-3">
          <Link href="/records" className="obrc-link inline-flex items-center gap-1 text-[13px]">
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to results
          </Link>
        </p>
        <h1 className="text-[26px] font-bold text-[#1A1A1A] mb-2">
          Record not found
        </h1>
        <p className="text-[14px] text-[#555555] mb-4">
          No OBRC record matching identifier <strong>{obrcId}</strong> could be located.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/records" className="obrc-btn">
            Browse all records
          </Link>
          <Link href="/register-protocol" className="obrc-btn">
            Register a Protocol
          </Link>
        </div>
      </div>
    );
  }

  const isStaff = role === 'admin' || role === 'editor';
  const isOwner = user && record.submittedByUserId === user.id;
  const citationLine = getCitationSourceLine(record);
  const recordUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://obrc-repository.org/records/${record.obrcId}`;
  const jsonLd = generateSchemaOrgJsonLd(record, recordUrl);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(recordUrl);
      showNotice(`Copied link for ${record.obrcId}.`);
    } catch {
      showNotice(`Record link: ${recordUrl}`);
    }
    setMoreOpen(false);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: record.title,
          text: `${record.obrcId} — ${STATE_LABELS[record.state]}`,
          url: recordUrl,
        });
      } catch {
        // user canceled
      }
    } else {
      await handleCopyLink();
    }
    setMoreOpen(false);
  };

  const handleDownloadMock = (filename: string) => {
    const content = `OBRC Mock File Download\nRecord ID: ${record.obrcId}\nState: ${STATE_LABELS[record.state]}\nFile: ${filename}\n\nNote: This is a frontend-only demonstration build. Connect a backend file store to serve binary PDFs.`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.pdf') ? `${filename}.txt` : filename;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Downloaded demonstration copy for ${filename}.`);
  };

  return (
    <div className="obrc-container py-5">
      {/* Structured data JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Back to results */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          href={
            record.state === 'manuscript'
              ? '/manuscripts'
              : record.state === 'journal_publication'
              ? '/journal-publications'
              : '/records'
          }
          className="obrc-link inline-flex items-center gap-1 text-[13px]"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to results
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isOwner && record.state === 'protocol' && record.status === 'draft' && (
            <Link
              href={`/register-protocol?edit=${encodeURIComponent(record.obrcId)}`}
              prefetch={false}
              className="obrc-btn obrc-btn-sm"
            >
              Edit draft protocol
            </Link>
          )}
          {isStaff && (
            <Link
              href={`/admin?edit=${encodeURIComponent(record.obrcId)}`}
              prefetch={false}
              className="obrc-btn obrc-btn-sm"
            >
              Manage in Admin
            </Link>
          )}
        </div>
      </div>

      {/* Main PubMed-style two-column article view with compact right metadata rail on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_240px] gap-8 items-start">
        <article className="min-w-0">
          {/* PubMed-style citation line above title */}
          <p className="text-[13px] text-[#1A1A1A] mb-1.5 flex items-start gap-1">
            <ChevronRight
              className="w-3.5 h-3.5 text-[#1A5FB4] shrink-0 mt-[3px]"
              aria-hidden="true"
            />
            <span>{citationLine}</span>
          </p>

          {/* Title h1 */}
          <h1 className="text-[24px] md:text-[28px] font-bold text-[#1A1A1A] leading-[1.22] mb-2.5">
            {record.title}
          </h1>

          {/* Authors line with superscript affiliations */}
          <div className="text-[14px] leading-[1.5] mb-1.5">
            {record.authors.length === 0 ? (
              <span className="italic text-[#555555]">
                Authors not listed in source record.
              </span>
            ) : (
              record.authors.map((author, idx) => (
                <React.Fragment key={`${author.name}-${idx}`}>
                  <Link
                    href={`/records?q=${encodeURIComponent(author.name)}`}
                    className="obrc-link"
                  >
                    {author.name}
                  </Link>
                  {author.affiliationIndices.length > 0 && (
                    <sup className="text-[11px] text-[#1A5FB4] ml-[1px]">
                      {author.affiliationIndices.join(',')}
                    </sup>
                  )}
                  {idx < record.authors.length - 1 && (
                    <span className="text-[#1A1A1A]">, </span>
                  )}
                </React.Fragment>
              ))
            )}
          </div>

          {/* Affiliations expander */}
          {record.affiliations.length > 0 && (
            <div className="mb-3">
              <button
                type="button"
                onClick={() => setAffilExpanded((v) => !v)}
                aria-expanded={affilExpanded}
                aria-controls="record-affiliations-list"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#1A5FB4] hover:underline cursor-pointer"
              >
                {affilExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    Hide affiliations
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    Affiliations ({record.affiliations.length})
                  </>
                )}
              </button>
              {affilExpanded && (
                <ol
                  id="record-affiliations-list"
                  className="mt-1.5 pl-5 list-decimal text-[12px] text-[#555555] space-y-1 border-l-2 border-[#D7DBE0] ml-1"
                >
                  {record.affiliations.map((aff, i) => (
                    <li key={i}>{aff}</li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {/* Identifier block + exact state caveat */}
          <div className="border-y border-[#D7DBE0] py-2.5 mb-3 text-[13px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <span className="text-[#555555]">OBRC ID:</span>{' '}
                <strong className="font-bold text-[#1A1A1A] tabular-nums">
                  {record.obrcId}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#555555]">State:</span>
                <StateBadge state={record.state} />
              </span>
              <span>
                <span className="text-[#555555]">DOI:</span>{' '}
                {record.doi ? (
                  <a
                    href={`https://doi.org/${record.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="obrc-link inline-flex items-center gap-0.5"
                  >
                    {record.doi}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-[#555555]">Not assigned</span>
                )}
              </span>
              <span>
                <span className="text-[#555555]">
                  {record.publishedAt ? 'Published:' : 'Deposited:'}
                </span>{' '}
                <span className="tabular-nums text-[#1A1A1A]">
                  {record.publishedAt || record.depositedAt}
                </span>
              </span>
              {record.status !== 'published' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-[#555555]">Status:</span>
                  <StatusBadge status={record.status} />
                </span>
              )}
            </div>

            <p className="text-[13px] text-[#555555] italic">
              {STATE_CAVEATS[record.state]}
            </p>
          </div>

          {/* PubMed-style blue action bar (bg #2B5C8F, height 36px, square corners) */}
          <div className="obrc-action-bar mb-6 relative" role="toolbar" aria-label="Record actions">
            {record.files.length > 0 ? (
              <button
                type="button"
                onClick={() => handleDownloadMock(record.files[0].filename)}
                className="obrc-action-bar-btn"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Full text PDF
              </button>
            ) : record.sourceUrl ? (
              <a
                href={record.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="obrc-action-bar-btn"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Open source
              </a>
            ) : (
              <a href="#record-files" className="obrc-action-bar-btn">
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Files (0)
              </a>
            )}

            <button
              type="button"
              onClick={() => setCiteOpen(true)}
              className="obrc-action-bar-btn"
            >
              <Quote className="w-3.5 h-3.5" aria-hidden="true" />
              Cite
            </button>

            {record.versionHistory.length > 0 && (
              <a href="#version-history" className="obrc-action-bar-btn">
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                Version history (v{record.version})
              </a>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-label="More record actions"
                className="obrc-action-bar-btn"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
              {moreOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-[36px] w-[190px] bg-white border border-[#244B73] z-30 text-[13px] py-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleCopyLink}
                    className="w-full text-left px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline cursor-pointer"
                  >
                    Copy record link
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleShare}
                    className="w-full text-left px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline cursor-pointer"
                  >
                    Share record
                  </button>
                  <a
                    href="#version-history"
                    role="menuitem"
                    onClick={() => setMoreOpen(false)}
                    className="block px-3 py-1.5 text-[#1A5FB4] hover:bg-[#E8EEF5] hover:underline"
                  >
                    Jump to versions
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Withdrawn banner if applicable */}
          {record.status === 'withdrawn' && (
            <div className="border border-[#8B1E1E] border-l-[4px] bg-[#FBEAEA] p-3 mb-5 text-[13px] text-[#5C1212]">
              <strong>Withdrawn record:</strong>{' '}
              {record.withdrawnReason ||
                'This record has been withdrawn by the OBRC editorial office.'}
            </div>
          )}

          {/* Abstract */}
          <section aria-labelledby="abstract-heading" className="mb-6">
            <h2
              id="abstract-heading"
              className="text-[19px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-3"
            >
              Abstract
            </h2>
            {record.structuredAbstract.length > 0 ? (
              <div className="space-y-2.5 text-[14px] leading-[1.55] max-w-[74ch]">
                {record.structuredAbstract.map((sec, idx) => (
                  <p key={idx}>
                    <strong className="font-bold text-[#1A1A1A]">
                      {sec.label}:
                    </strong>{' '}
                    {sec.text}
                  </p>
                ))}
              </div>
            ) : record.plainAbstract && record.plainAbstract.length > 0 ? (
              <div className="space-y-2.5 text-[14px] leading-[1.55] max-w-[74ch]">
                {record.plainAbstract.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            ) : (
              <p className="italic text-[#555555]">No abstract provided.</p>
            )}

            {record.keywords.length > 0 && (
              <p className="mt-4 text-[13px] text-[#1A1A1A] max-w-[74ch]">
                <strong>Keywords:</strong> {record.keywords.join('; ')}.
              </p>
            )}
          </section>

          {/* Record information flat label/value table */}
          <section aria-labelledby="record-info-heading" className="mb-6">
            <h2
              id="record-info-heading"
              className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-3"
            >
              Record information
            </h2>
            <table className="obrc-table">
              <tbody>
                <tr>
                  <th className="w-[210px]">OBRC Identifier</th>
                  <td className="tabular-nums font-semibold">{record.obrcId}</td>
                </tr>
                <tr>
                  <th>Record State</th>
                  <td>
                    <StateBadge state={record.state} />
                  </td>
                </tr>
                <tr>
                  <th>Editorial Status</th>
                  <td>{STATUS_LABELS[record.status]}</td>
                </tr>
                <tr>
                  <th>DOI</th>
                  <td>
                    {record.doi ? (
                      <a
                        href={`https://doi.org/${record.doi}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="obrc-link inline-flex items-center gap-0.5"
                      >
                        {record.doi}
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ) : (
                      'Not assigned'
                    )}
                  </td>
                </tr>
                {record.state === 'journal_publication' && (
                  <>
                    <tr>
                      <th>Journal</th>
                      <td>{record.journalName || 'OBRC Journal of BioMedical Research'}</td>
                    </tr>
                    <tr>
                      <th>Citation</th>
                      <td>
                        {record.journalCitation ||
                          `${record.year}${record.volume ? `;${record.volume}` : ''}${
                            record.issue ? `(${record.issue})` : ''
                          }${record.pages ? `:${record.pages}` : ''}.`}
                      </td>
                    </tr>
                  </>
                )}
                <tr>
                  <th>Version</th>
                  <td>Version {record.version}</td>
                </tr>
                <tr>
                  <th>Deposited</th>
                  <td className="tabular-nums">{record.depositedAt}</td>
                </tr>
                {record.publishedAt && (
                  <tr>
                    <th>Published</th>
                    <td className="tabular-nums">{record.publishedAt}</td>
                  </tr>
                )}
                <tr>
                  <th>Last Updated</th>
                  <td className="tabular-nums">{record.updatedAt}</td>
                </tr>
                <tr>
                  <th>Licence</th>
                  <td>{record.licence}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Files Table */}
          <section id="record-files" aria-labelledby="files-heading" className="mb-6">
            <h2
              id="files-heading"
              className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-3"
            >
              Files
            </h2>
            {record.files.length === 0 ? (
              <p className="text-[13px] text-[#555555]">
                No downloadable files are currently attached to this record.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="obrc-table">
                  <thead>
                    <tr>
                      <th>Filename / Description</th>
                      <th>Type</th>
                      <th>Size</th>
                      <th>Uploaded</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {record.files.map((file) => (
                      <tr key={file.id}>
                        <td>
                          <div className="font-semibold text-[#1A1A1A]">
                            {file.filename}
                          </div>
                          <div className="text-[12px] text-[#555555]">
                            {file.label} · SHA-256:{' '}
                            <code className="text-[11px]">
                              {file.checksumSha256.slice(0, 16)}…
                            </code>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">{file.mimeType}</td>
                        <td className="whitespace-nowrap tabular-nums">
                          {formatFileSize(file.sizeBytes)}
                        </td>
                        <td className="whitespace-nowrap tabular-nums">
                          {file.uploadedAt}
                        </td>
                        <td className="whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleDownloadMock(file.filename)}
                            className="obrc-btn obrc-btn-sm"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Peer review & editorial history (Manuscripts & Journal Publications) */}
          {(record.state === 'manuscript' || record.state === 'journal_publication') && (
            <section aria-labelledby="peer-review-heading" className="mb-6">
              <h2
                id="peer-review-heading"
                className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-3"
              >
                Peer review &amp; editorial history
              </h2>
              <table className="obrc-table mb-3">
                <tbody>
                  <tr>
                    <th className="w-[210px]">Review Start</th>
                    <td className="tabular-nums">
                      {record.peerReviewStartDate || 'Not initiated'}
                    </td>
                  </tr>
                  <tr>
                    <th>Review Completed</th>
                    <td className="tabular-nums">
                      {record.peerReviewEndDate || 'Pending / not applicable'}
                    </td>
                  </tr>
                  {record.acceptedAt && (
                    <tr>
                      <th>Editorial Acceptance</th>
                      <td className="tabular-nums">{record.acceptedAt}</td>
                    </tr>
                  )}
                  <tr>
                    <th>Editorial Decision Note</th>
                    <td>
                      {record.decisionNotes ||
                        'No editorial decision note recorded yet.'}
                    </td>
                  </tr>
                </tbody>
              </table>

              {record.reviewers.length > 0 && (
                <div>
                  <h3 className="text-[14px] font-bold text-[#1A1A1A] mb-1.5">
                    Assigned review assessments
                  </h3>
                  <table className="obrc-table">
                    <thead>
                      <tr>
                        <th>Reviewer</th>
                        <th>Assigned</th>
                        <th>Completed</th>
                        <th>Recommendation</th>
                        <th>Summary Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.reviewers.map((rev) => (
                        <tr key={rev.id}>
                          <td>
                            <div className="font-semibold">{rev.name}</div>
                            {rev.affiliation && (
                              <div className="text-[12px] text-[#555555]">
                                {rev.affiliation}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap tabular-nums">
                            {rev.assignedAt}
                          </td>
                          <td className="whitespace-nowrap tabular-nums">
                            {rev.completedAt || 'Pending'}
                          </td>
                          <td className="capitalize">
                            {(rev.recommendation || 'pending').replace(/_/g, ' ')}
                          </td>
                          <td>{rev.summaryNote || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Version History */}
          <section id="version-history" aria-labelledby="versions-heading" className="mb-6">
            <h2
              id="versions-heading"
              className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-3"
            >
              Version history
            </h2>
            <table className="obrc-table">
              <thead>
                <tr>
                  <th className="w-[90px]">Version</th>
                  <th className="w-[120px]">Date</th>
                  <th>Summary</th>
                  <th className="w-[180px]">Updated by</th>
                </tr>
              </thead>
              <tbody>
                {record.versionHistory.map((v) => (
                  <tr key={v.version}>
                    <td className="font-semibold tabular-nums">v{v.version}</td>
                    <td className="tabular-nums">{v.date}</td>
                    <td>{v.summary}</td>
                    <td>{v.updatedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Status and limitations */}
          <section aria-labelledby="limitations-heading" className="mb-6">
            <h2
              id="limitations-heading"
              className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2"
            >
              Status and limitations
            </h2>
            <p className="text-[13px] text-[#1A1A1A] max-w-[74ch]">
              {STATE_CAVEATS[record.state]}
            </p>
          </section>

          {/* Declarations & Conflict of interest */}
          {record.declarations && (
            <section aria-labelledby="declarations-heading" className="mb-6">
              <h2
                id="declarations-heading"
                className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2"
              >
                Declarations &amp; conflict of interest
              </h2>
              <table className="obrc-table">
                <tbody>
                  {record.declarations.conflictsOfInterest && (
                    <tr>
                      <th className="w-[210px]">Conflict of interest</th>
                      <td>{record.declarations.conflictsOfInterest}</td>
                    </tr>
                  )}
                  {record.declarations.funding && (
                    <tr>
                      <th>Funding</th>
                      <td>{record.declarations.funding}</td>
                    </tr>
                  )}
                  {record.declarations.ethicsApproval && (
                    <tr>
                      <th>Ethics approval</th>
                      <td>{record.declarations.ethicsApproval}</td>
                    </tr>
                  )}
                  {record.declarations.dataAvailability && (
                    <tr>
                      <th>Data availability</th>
                      <td>{record.declarations.dataAvailability}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          )}
        </article>

        {/* Right rail: Page navigation (classic PubMed article right sidebar) */}
        <aside
          aria-label="On this page"
          className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] lg:sticky lg:top-4"
        >
          <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2">
            Page navigation
          </h2>
          <ul className="space-y-1.5 mb-4">
            <li>
              <a href="#abstract-heading" className="obrc-link">
                Abstract
              </a>
            </li>
            <li>
              <a href="#record-info-heading" className="obrc-link">
                Record information
              </a>
            </li>
            <li>
              <a href="#record-files" className="obrc-link">
                Files ({record.files.length})
              </a>
            </li>
            {(record.state === 'manuscript' || record.state === 'journal_publication') && (
              <li>
                <a href="#peer-review-heading" className="obrc-link">
                  Peer review history
                </a>
              </li>
            )}
            <li>
              <a href="#version-history" className="obrc-link">
                Version history
              </a>
            </li>
            <li>
              <a href="#limitations-heading" className="obrc-link">
                Status &amp; limitations
              </a>
            </li>
          </ul>

          <div className="border-t border-[#D7DBE0] pt-3">
            <div className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] mb-1.5">
              Actions
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setCiteOpen(true)}
                className="obrc-btn w-full"
              >
                <Quote className="w-3.5 h-3.5" aria-hidden="true" />
                Cite this record
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="obrc-btn w-full"
              >
                Copy link
              </button>
            </div>
          </div>
        </aside>
      </div>

      <CiteModal record={record} open={citeOpen} onClose={() => setCiteOpen(false)} />
    </div>
  );
}
