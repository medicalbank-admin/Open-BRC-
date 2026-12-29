'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Download } from 'lucide-react';
import { getSubmission } from '@/lib/submissions-api';
import { formatFileSize } from '@/lib/citations';
import { FILE_CATEGORY_META, SubmissionStatus } from '@/lib/types';
import { useApp } from './AppContext';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';

const TIMELINE_STEPS: SubmissionStatus[] = [
  'Submitted',
  'Editorial Screening',
  'Under Review',
  'Revision Requested',
  'Accepted',
  'Published',
];

export function AuthorSubmissionDetail({ submissionId }: { submissionId: string }) {
  const { submissions, user, hydrated, showNotice } = useApp();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState('');

  const submission = useMemo(
    () => getSubmission(submissions, submissionId),
    [submissions, submissionId]
  );

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading submission {submissionId}…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Private Submission</h1>
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[13px] space-y-3">
          <p>Log in to view this private editorial submission.</p>
          <Link href="/login" className="obrc-btn obrc-btn-primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="obrc-container py-8 max-w-[700px]">
        <Link href="/submissions" className="obrc-link inline-flex items-center gap-1 text-[13px] mb-3">
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to My Submissions
        </Link>
        <h1 className="text-[24px] font-bold mb-2">Submission not found</h1>
        <p className="text-[14px] text-[#555555]">
          No submission matching <strong>{submissionId}</strong> was found.
        </p>
      </div>
    );
  }

  const isOwner =
    submission.userId === user.id ||
    submission.correspondingAuthor.email.toLowerCase() === user.email.toLowerCase();

  if (!isOwner) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Access restricted</h1>
        <p className="text-[14px] text-[#555555] mb-4">
          Manuscript submissions are private to the submitting author.
        </p>
        <Link href="/submissions" className="obrc-btn">
          Return to My Submissions
        </Link>
      </div>
    );
  }

  const stepIdx = TIMELINE_STEPS.indexOf(submission.status);
  const canWithdraw =
    submission.status !== 'Published' &&
    submission.status !== 'Rejected' &&
    submission.status !== 'Withdrawn';

  const handleSecureDownload = (fileId: string, filename: string) => {
    window.location.assign(`/api/manuscripts/files/${encodeURIComponent(fileId)}/download`);
    showNotice(`Preparing secure download for ${filename}…`);
  };

  return (
    <div className="obrc-container py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/submissions" className="obrc-link inline-flex items-center gap-1 text-[13px]">
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to My Submissions
        </Link>
        <div className="flex flex-wrap gap-2">
          {submission.status === 'Draft' && (
            <Link
              href={`/submit-manuscript?draft=${encodeURIComponent(submission.submissionId)}`}
              prefetch={false}
              className="obrc-btn obrc-btn-primary obrc-btn-sm"
            >
              Continue draft
            </Link>
          )}
          {submission.status === 'Revision Requested' && (
            <Link
              href={`/submissions/${encodeURIComponent(submission.submissionId)}/revise`}
              prefetch={false}
              className="obrc-btn obrc-btn-primary obrc-btn-sm"
            >
              Submit revision
            </Link>
          )}
          {canWithdraw && (
            <button
              type="button"
              onClick={() => setWithdrawOpen(true)}
              className="obrc-btn obrc-btn-danger obrc-btn-sm"
            >
              Withdraw
            </button>
          )}
        </div>
      </div>

      {/* Header metadata block */}
      <div className="border-b border-[#D7DBE0] pb-4">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#555555] mb-1.5">
          <strong className="text-[#1A1A1A] tabular-nums">{submission.submissionId}</strong>
          <span>·</span>
          <span>{submission.articleType}</span>
          <span>·</span>
          <span>{submission.section}</span>
          <SubmissionStatusBadge status={submission.status} />
        </div>
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight mb-2">
          {submission.title || '(Untitled manuscript draft)'}
        </h1>
        <p className="text-[13px] text-[#555555]">
          {submission.status === 'Published' && submission.publishedRecordId ? (
            <>
              This submission has been published publicly as{' '}
              <Link
                href={`/records/${encodeURIComponent(submission.publishedRecordId)}`}
                className="obrc-link font-bold"
              >
                {submission.publishedRecordId}
              </Link>
              .
            </>
          ) : (
            'Private editorial submission — not publicly indexed and no public DOI or record link is assigned until accepted and published by OBRC editors.'
          )}
        </p>
      </div>

      {withdrawOpen && (
        <div className="border border-[#8B1E1E] bg-[#FBEAEA] p-4 space-y-2.5 text-[13px]">
          <p className="font-bold text-[#7A1C1C]">Confirm withdrawal of {submission.submissionId}</p>
          <input
            type="text"
            aria-label="Withdrawal reason"
            placeholder="Optional withdrawal reason"
            value={withdrawReason}
            onChange={(e) => setWithdrawReason(e.target.value)}
            className="obrc-input w-full max-w-[480px] text-[13px]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                void (async () => {
                  if (!submission.backendId) {
                    showNotice('This submission is not linked to a secure database record.');
                    return;
                  }
                  try {
                    const response = await fetch('/api/manuscripts/withdraw', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ manuscriptId: submission.backendId, reason: withdrawReason }),
                    });
                    const payload = await response.json();
                    if (!response.ok) throw new Error(payload.error || 'Withdrawal failed.');
                    setWithdrawOpen(false);
                    showNotice(`Submission ${submission.submissionId} withdrawn.`);
                    window.location.reload();
                  } catch (error) {
                    showNotice(error instanceof Error ? error.message : 'Withdrawal failed.');
                  }
                })();
              }}
              className="obrc-btn obrc-btn-danger obrc-btn-sm"
            >
              Confirm withdrawal
            </button>
            <button type="button" onClick={() => setWithdrawOpen(false)} className="obrc-btn obrc-btn-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Editorial Status Timeline */}
      <section aria-labelledby="timeline-heading">
        <h2 id="timeline-heading" className="text-[16px] font-bold mb-2">
          Editorial status timeline
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border border-[#D7DBE0] text-[12px]">
          {TIMELINE_STEPS.map((st, idx) => {
            const isCurrent = submission.status === st;
            const isPast = stepIdx !== -1 && idx < stepIdx;
            return (
              <div
                key={st}
                className={`px-2.5 py-2 border-r border-b lg:border-b-0 border-[#D7DBE0] last:border-r-0 ${
                  isCurrent
                    ? 'bg-[#244B73] text-white font-bold'
                    : isPast
                    ? 'bg-[#EAF3EC] text-[#1E4629] font-semibold'
                    : 'bg-[#F7F8FA] text-[#555555]'
                }`}
              >
                {idx + 1}. {st}
              </div>
            );
          })}
        </div>
        {(submission.status === 'Draft' ||
          submission.status === 'Rejected' ||
          submission.status === 'Withdrawn') && (
          <p className="mt-1.5 text-[12px] text-[#555555]">
            Current status: <strong>{submission.status}</strong>.
          </p>
        )}
      </section>

      {/* Authors & CRediT roles */}
      <section aria-labelledby="authors-heading">
        <h2 id="authors-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
          Authors &amp; affiliations
        </h2>
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[50px]">#</th>
                <th>Author</th>
                <th>Email / ORCID</th>
                <th>Affiliations</th>
                <th>CRediT Roles</th>
              </tr>
            </thead>
            <tbody>
              {[submission.correspondingAuthor, ...submission.coAuthors].map((a) => (
                <tr key={a.id}>
                  <td className="tabular-nums font-semibold">{a.position}</td>
                  <td>
                    <span className="font-bold">
                      {a.givenName} {a.familyName}
                    </span>
                    {a.corresponding && (
                      <div className="text-[11px] text-[#244B73] font-semibold">
                        Corresponding author
                      </div>
                    )}
                  </td>
                  <td>
                    <div>{a.email}</div>
                    {a.orcid && <div className="text-[#555555] tabular-nums">{a.orcid}</div>}
                  </td>
                  <td>{a.affiliations.filter(Boolean).join('; ') || '—'}</td>
                  <td>{a.creditRoles.join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Abstract, Keywords & Highlights */}
      <section aria-labelledby="abs-heading">
        <h2 id="abs-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
          Abstract, keywords &amp; highlights
        </h2>
        <div className="max-w-[74ch] space-y-2 text-[14px]">
          {submission.abstractMode === 'structured' ? (
            <>
              {submission.structuredAbstract.background && (
                <p><strong>Background:</strong> {submission.structuredAbstract.background}</p>
              )}
              {submission.structuredAbstract.objectives && (
                <p><strong>Objectives:</strong> {submission.structuredAbstract.objectives}</p>
              )}
              {submission.structuredAbstract.methods && (
                <p><strong>Methods:</strong> {submission.structuredAbstract.methods}</p>
              )}
              {submission.structuredAbstract.results && (
                <p><strong>Results:</strong> {submission.structuredAbstract.results}</p>
              )}
              {submission.structuredAbstract.conclusions && (
                <p><strong>Conclusions:</strong> {submission.structuredAbstract.conclusions}</p>
              )}
            </>
          ) : (
            <p>{submission.unstructuredAbstract || 'No abstract entered.'}</p>
          )}
          <p className="text-[13px] pt-2">
            <strong>Keywords:</strong> {submission.keywords.join('; ') || 'None'}
          </p>
          {submission.highlights.length > 0 && (
            <div className="pt-1">
              <div className="text-[13px] font-bold mb-1">Highlights</div>
              <ul className="list-disc list-inside text-[13px] space-y-0.5">
                {submission.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Categorized files */}
      <section aria-labelledby="files-heading">
        <h2 id="files-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
          Categorized files ({submission.files.length})
        </h2>
        {submission.files.length === 0 ? (
          <p className="text-[13px] text-[#555555]">No files uploaded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="obrc-table text-[12px]">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Filename</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {submission.files.map((f) => (
                  <tr key={f.id}>
                    <td className="font-semibold">{FILE_CATEGORY_META[f.category].label}</td>
                    <td>
                      <div>{f.originalFilename}</div>
                      <div className="text-[11px] text-[#555555]">
                        <code>{f.filename}</code>
                      </div>
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{formatFileSize(f.sizeBytes)}</td>
                    <td className="uppercase">{f.uploadStatus}</td>
                    <td className="tabular-nums whitespace-nowrap">{f.uploadedAt}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleSecureDownload(f.id, f.originalFilename)}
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

      {/* Declarations & Cover Letter */}
      <section aria-labelledby="decl-heading">
        <h2 id="decl-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
          Declarations &amp; compliance
        </h2>
        <table className="obrc-table text-[13px]">
          <tbody>
            <tr>
              <th className="w-[220px]">Running title</th>
              <td>{submission.runningTitle || '—'}</td>
            </tr>
            <tr>
              <th>Language</th>
              <td>{submission.language}</td>
            </tr>
            <tr>
              <th>Reporting guideline</th>
              <td>{submission.checklists.reportingGuideline || 'Not selected'}</td>
            </tr>
            <tr>
              <th>Funding statement</th>
              <td>{submission.declarations.fundingStatement || '—'}</td>
            </tr>
            <tr>
              <th>Conflict of interest</th>
              <td>{submission.declarations.conflictOfInterest || '—'}</td>
            </tr>
            <tr>
              <th>Ethics approval</th>
              <td>
                {submission.declarations.ethicsCommittee
                  ? `${submission.declarations.ethicsCommittee} (${
                      submission.declarations.ethicsApprovalNumber || 'no ref'
                    }, ${submission.declarations.ethicsApprovalDate || 'date n/a'})`
                  : 'Not specified'}
              </td>
            </tr>
            <tr>
              <th>Informed consent</th>
              <td>{submission.declarations.informedConsent || '—'}</td>
            </tr>
            <tr>
              <th>Data availability</th>
              <td>
                <span className="capitalize">
                  {submission.declarations.dataAvailabilityOption.replace(/_/g, ' ')}
                </span>
                {submission.declarations.dataAvailabilityStatement &&
                  ` — ${submission.declarations.dataAvailabilityStatement}`}
              </td>
            </tr>
            <tr>
              <th>Cover letter text</th>
              <td className="whitespace-pre-wrap">{submission.coverLetter || '—'}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Suggested / Opposed reviewers */}
      <section aria-labelledby="rev-pref-heading">
        <h2 id="rev-pref-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
          Suggested &amp; opposed reviewers
        </h2>
        {submission.suggestedReviewers.length === 0 ? (
          <p className="text-[13px] text-[#555555]">No suggested reviewers listed.</p>
        ) : (
          <table className="obrc-table text-[12px] mb-3">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Affiliation</th>
                <th>Email</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {submission.suggestedReviewers.map((sr) => (
                <tr key={sr.id}>
                  <td className="font-semibold">Suggested</td>
                  <td>{sr.name}</td>
                  <td>{sr.affiliation}</td>
                  <td>{sr.email}</td>
                  <td>{sr.reason || '—'}</td>
                </tr>
              ))}
              {submission.opposedReviewers.map((op) => (
                <tr key={op.id}>
                  <td className="font-semibold text-[#7A1C1C]">Opposed</td>
                  <td>{op.name}</td>
                  <td>{op.affiliation || '—'}</td>
                  <td>{op.email || '—'}</td>
                  <td>{op.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Decision Letters & Revision Rounds */}
      {submission.decisionLetters.length > 0 && (
        <section aria-labelledby="decisions-heading">
          <h2 id="decisions-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
            Editorial decision letters
          </h2>
          <div className="space-y-3">
            {submission.decisionLetters.map((d) => (
              <div key={d.id} className="border border-[#D7DBE0] bg-[#F7F8FA] p-3.5 text-[13px]">
                <div className="flex flex-wrap justify-between gap-2 font-bold mb-1.5">
                  <span>Decision: {d.decision}</span>
                  <span className="text-[12px] font-normal text-[#555555] tabular-nums">
                    {d.decidedBy} · {d.decidedAt}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{d.decisionLetter}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {submission.revisionRounds.length > 0 && (
        <section aria-labelledby="revisions-heading">
          <h2 id="revisions-heading" className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
            Revision rounds ({submission.revisionRounds.length})
          </h2>
          <div className="space-y-3">
            {submission.revisionRounds.map((rr) => (
              <div key={rr.roundNumber} className="border border-[#D7DBE0] p-3.5 text-[13px] space-y-2">
                <div className="flex flex-wrap justify-between gap-2 font-bold">
                  <span>Round {rr.roundNumber}</span>
                  <span className="text-[12px] font-normal text-[#555555] tabular-nums">
                    Requested: {rr.requestedAt}
                    {rr.dueDate ? ` · Due: ${rr.dueDate}` : ''}
                    {rr.submittedAt ? ` · Submitted: ${rr.submittedAt}` : ' · Pending author response'}
                  </span>
                </div>
                {rr.authorResponse && (
                  <p className="text-[13px]"><strong>Cover response:</strong> {rr.authorResponse}</p>
                )}
                {rr.responseToReviewers.length > 0 && (
                  <table className="obrc-table text-[12px]">
                    <thead>
                      <tr>
                        <th className="w-[160px]">Reviewer</th>
                        <th>Comment</th>
                        <th>Author Response</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rr.responseToReviewers.map((p) => (
                        <tr key={p.id}>
                          <td className="font-semibold">{p.reviewerLabel}</td>
                          <td>{p.comment}</td>
                          <td>{p.response || <span className="italic text-[#555555]">Pending</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
