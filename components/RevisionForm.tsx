'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Plus, Trash2 } from 'lucide-react';
import { createMockChecksum } from '@/lib/api';
import { getSubmission } from '@/lib/submissions-api';
import { PointByPointResponse, SubmissionFile } from '@/lib/types';
import { useApp } from './AppContext';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';

export function RevisionForm({ submissionId }: { submissionId: string }) {
  const { submissions, user, hydrated, submitAuthorRevision, showNotice } = useApp();
  const router = useRouter();

  const submission = useMemo(
    () => getSubmission(submissions, submissionId),
    [submissions, submissionId]
  );

  const openRound = useMemo(() => {
    if (!submission) return undefined;
    const last = submission.revisionRounds[submission.revisionRounds.length - 1];
    return last && !last.submittedAt ? last : undefined;
  }, [submission]);

  const roundNumber = openRound
    ? openRound.roundNumber
    : (submission?.revisionRounds.length || 0) + 1;

  const [authorResponse, setAuthorResponse] = useState(openRound?.authorResponse || '');
  const [rows, setRows] = useState<PointByPointResponse[]>(() =>
    openRound && openRound.responseToReviewers.length > 0
      ? openRound.responseToReviewers
      : [
          {
            id: `pbr-${Date.now()}`,
            reviewerLabel: 'Reviewer 1',
            comment: '',
            response: '',
          },
        ]
  );
  const [cleanFile, setCleanFile] = useState<SubmissionFile | undefined>(undefined);
  const [trackedFile, setTrackedFile] = useState<SubmissionFile | undefined>(undefined);
  const [updatedDeclarations, setUpdatedDeclarations] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading revision window…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Submit Revision</h1>
        <p className="text-[14px] mb-3">Log in to respond to revision requests.</p>
        <Link href="/login" className="obrc-btn obrc-btn-primary">
          Log in
        </Link>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Submission not found</h1>
        <Link href="/submissions" className="obrc-btn">
          Back to My Submissions
        </Link>
      </div>
    );
  }

  const makeFile = (f: File, tag: string): SubmissionFile => ({
    id: `sf-rev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    submissionId: submission.submissionId,
    category: 'main_manuscript',
    filename: `${submission.submissionId}_R${roundNumber}_${tag}_${f.name}`,
    originalFilename: f.name,
    mimeType: f.type || 'application/pdf',
    sizeBytes: f.size,
    uploadStatus: 'verified',
    checksum: createMockChecksum(`${f.name}:${f.size}`),
    uploadedAt: new Date().toISOString().slice(0, 10),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!authorResponse.trim()) {
      setError('Provide a cover response summary addressing the revision request.');
      return;
    }
    if (!rows.some((r) => r.response.trim().length > 0)) {
      setError('Enter at least one point-by-point response to reviewer/editor comments.');
      return;
    }
    if (!cleanFile) {
      setError('Upload the revised clean manuscript file (PDF or DOCX).');
      return;
    }
    if (!trackedFile) {
      setError('Upload the tracked-changes manuscript file (PDF or DOCX).');
      return;
    }

    submitAuthorRevision(submission.submissionId, {
      authorResponse: authorResponse.trim(),
      responseToReviewers: rows,
      cleanManuscriptFile: cleanFile,
      trackedChangesFile: trackedFile,
      updatedDeclarations: updatedDeclarations.trim() || undefined,
    });
    showNotice(`Submitted revision round ${roundNumber} for ${submission.submissionId}.`);
    router.push(`/submissions/${encodeURIComponent(submission.submissionId)}`);
  };

  const latestDecision = submission.decisionLetters[submission.decisionLetters.length - 1];

  return (
    <div className="obrc-container py-6 max-w-[920px] space-y-5">
      <Link
        href={`/submissions/${encodeURIComponent(submission.submissionId)}`}
        className="obrc-link inline-flex items-center gap-1 text-[13px]"
      >
        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to submission {submission.submissionId}
      </Link>

      <div className="border-b border-[#D7DBE0] pb-3">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">
            Submit Revision — Round {roundNumber}
          </h1>
          <SubmissionStatusBadge status={submission.status} />
        </div>
        <p className="text-[13px] text-[#555555]">
          <strong>{submission.submissionId}</strong> · {submission.title}
          {openRound?.dueDate ? ` · Revision due: ${openRound.dueDate}` : ''}
        </p>
      </div>

      {latestDecision && (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px]">
          <div className="font-bold mb-1">
            Latest editorial decision: {latestDecision.decision} ({latestDecision.decidedBy},{' '}
            {latestDecision.decidedAt})
          </div>
          <p className="whitespace-pre-wrap">{latestDecision.decisionLetter}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="border border-[#D7DBE0] bg-white p-5 space-y-5">
        {error && (
          <div
            role="alert"
            className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="rev-cover" className="block text-[13px] font-bold mb-1">
            Overall response letter to editor <span className="text-[#8B1E1E]">*</span>
          </label>
          <textarea
            id="rev-cover"
            rows={3}
            value={authorResponse}
            onChange={(e) => setAuthorResponse(e.target.value)}
            placeholder="Summarize key changes made in this revision round."
            className="obrc-textarea w-full text-[13px]"
          />
        </div>

        {/* Point-by-point response rows */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold">Point-by-point response to reviewers</h2>
            <button
              type="button"
              onClick={() =>
                setRows((prev) => [
                  ...prev,
                  {
                    id: `pbr-${Date.now()}`,
                    reviewerLabel: `Reviewer ${prev.length + 1}`,
                    comment: '',
                    response: '',
                  },
                ])
              }
              className="obrc-btn obrc-btn-sm"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add comment/response row
            </button>
          </div>

          {rows.map((row, idx) => (
            <div key={row.id} className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label={`Reviewer label row ${idx + 1}`}
                  value={row.reviewerLabel}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.id === row.id ? { ...r, reviewerLabel: e.target.value } : r
                      )
                    )
                  }
                  className="obrc-input text-[12px] font-bold w-[240px]"
                />
                <button
                  type="button"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                  aria-label={`Remove response row ${idx + 1}`}
                  className="obrc-btn obrc-btn-danger obrc-btn-sm"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div>
                <label htmlFor={`rev-c-${row.id}`} className="block text-[12px] font-semibold mb-0.5">
                  Reviewer / editor comment
                </label>
                <textarea
                  id={`rev-c-${row.id}`}
                  rows={2}
                  value={row.comment}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, comment: e.target.value } : r))
                    )
                  }
                  className="obrc-textarea w-full text-[13px]"
                />
              </div>
              <div>
                <label htmlFor={`rev-r-${row.id}`} className="block text-[12px] font-semibold mb-0.5">
                  Author response <span className="text-[#8B1E1E]">*</span>
                </label>
                <textarea
                  id={`rev-r-${row.id}`}
                  rows={3}
                  value={row.response}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, response: e.target.value } : r))
                    )
                  }
                  className="obrc-textarea w-full text-[13px]"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Clean & Tracked-changes uploads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#D7DBE0]">
          <div className="border border-[#D7DBE0] p-3 bg-[#F7F8FA] space-y-1.5">
            <label htmlFor="rev-clean-file" className="block text-[13px] font-bold">
              Revised clean manuscript <span className="text-[#8B1E1E]">*</span>
            </label>
            <input
              id="rev-clean-file"
              type="file"
              accept=".pdf,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setCleanFile(makeFile(f, 'clean'));
              }}
              className="text-[12px] block w-full"
            />
            {cleanFile && (
              <p className="text-[12px] text-[#1E4629] font-semibold">
                Attached: {cleanFile.originalFilename}
              </p>
            )}
          </div>

          <div className="border border-[#D7DBE0] p-3 bg-[#F7F8FA] space-y-1.5">
            <label htmlFor="rev-tracked-file" className="block text-[13px] font-bold">
              Tracked-changes manuscript <span className="text-[#8B1E1E]">*</span>
            </label>
            <input
              id="rev-tracked-file"
              type="file"
              accept=".pdf,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setTrackedFile(makeFile(f, 'tracked'));
              }}
              className="text-[12px] block w-full"
            />
            {trackedFile && (
              <p className="text-[12px] text-[#1E4629] font-semibold">
                Attached: {trackedFile.originalFilename}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="rev-decl" className="block text-[13px] font-bold mb-1">
            Updated declarations (optional, only if changed)
          </label>
          <textarea
            id="rev-decl"
            rows={2}
            value={updatedDeclarations}
            onChange={(e) => setUpdatedDeclarations(e.target.value)}
            className="obrc-textarea w-full text-[13px]"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-[#D7DBE0]">
          <button type="submit" className="obrc-btn obrc-btn-primary">
            Submit Revision (Round {roundNumber})
          </button>
          <Link
            href={`/submissions/${encodeURIComponent(submission.submissionId)}`}
            className="obrc-btn"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
