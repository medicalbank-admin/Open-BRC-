'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { getMySubmissions } from '@/lib/submissions-api';
import {
  ARTICLE_TYPES,
  ArticleType,
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_DESCRIPTIONS,
  SubmissionStatus,
} from '@/lib/types';
import { useApp } from './AppContext';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';

export function MySubmissionsDashboard() {
  const { user, submissions, hydrated, withdrawMySubmission, showNotice } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ArticleType>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState<string | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');

  const mine = useMemo(() => {
    if (!user) return [];
    const list = getMySubmissions(submissions, user.id);
    const emailMatches = submissions.filter(
      (s) =>
        s.userId !== user.id &&
        s.correspondingAuthor.email.toLowerCase() === user.email.toLowerCase()
    );
    const merged = [...list];
    for (const em of emailMatches) {
      if (!merged.some((m) => m.submissionId === em.submissionId)) {
        merged.push(em);
      }
    }
    return merged.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [submissions, user]);

  const filtered = useMemo(
    () =>
      mine.filter((s) => {
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        if (typeFilter !== 'all' && s.articleType !== typeFilter) return false;
        const refDate = s.submittedAt || s.updatedAt;
        if (dateFrom && refDate < dateFrom) return false;
        if (dateTo && refDate > dateTo) return false;
        return true;
      }),
    [mine, statusFilter, typeFilter, dateFrom, dateTo]
  );

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading submissions…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">My Submissions</h1>
        <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] p-5 space-y-3 text-[14px]">
          <p className="font-bold text-[#1A1A1A]">Author sign in required</p>
          <p className="text-[13px]">
            Manuscript submissions are private deposit records. Sign in with an author
            account to view drafts, active submissions, revision requests, and deposit
            review decisions.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/login" className="obrc-btn obrc-btn-primary">
              Author sign in
            </Link>
            <Link href="/signup" className="obrc-btn">
              Author registration
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const confirmWithdraw = async () => {
    if (!withdrawTarget) return;
    const target = mine.find((item) => item.submissionId === withdrawTarget);
    if (!target?.backendId) {
      showNotice('This submission is not linked to a secure database record.');
      return;
    }
    try {
      const response = await fetch('/api/manuscripts/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manuscriptId: target.backendId, reason: withdrawReason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Withdrawal failed.');
      showNotice(`Submission ${withdrawTarget} withdrawn.`);
      window.location.reload();
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Withdrawal failed.');
    }
  };

  return (
    <div className="obrc-container py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#D7DBE0] pb-3 mb-4">
        <div>
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A]">
            My Manuscript Submissions
          </h1>
          <p className="text-[13px] text-[#555555]">
            Author workspace for <strong>{user.name}</strong> ({user.email})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/submit-manuscript" className="obrc-btn obrc-btn-primary">
            Start new manuscript submission
          </Link>
          <Link href="/account" className="obrc-btn">
            Account &amp; Registered Protocols
          </Link>
        </div>
      </div>

      {/* Required privacy notice */}
      <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] px-3.5 py-2.5 mb-5 text-[13px] text-[#1A1A1A]">
        Submitted manuscripts are private editorial submissions. They are not public records
        unless accepted and published by OBRC editors.
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border border-[#D7DBE0] bg-[#F7F8FA] p-3 mb-4 text-[12px]">
        <div>
          <label htmlFor="mysub-status" className="block font-bold mb-1">
            Status
          </label>
          <select
            id="mysub-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | SubmissionStatus)}
            className="obrc-select w-full text-[13px]"
          >
            <option value="all">All statuses ({mine.length})</option>
            {SUBMISSION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mysub-type" className="block font-bold mb-1">
            Article type
          </label>
          <select
            id="mysub-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ArticleType)}
            className="obrc-select w-full text-[13px]"
          >
            <option value="all">All article types</option>
            {ARTICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mysub-from" className="block font-bold mb-1">
            Date from
          </label>
          <input
            id="mysub-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="obrc-input w-full text-[13px]"
          />
        </div>

        <div>
          <label htmlFor="mysub-to" className="block font-bold mb-1">
            Date to
          </label>
          <input
            id="mysub-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="obrc-input w-full text-[13px]"
          />
        </div>
      </div>

      {/* Inline Withdraw confirmation */}
      {withdrawTarget && (
        <div
          role="dialog"
          aria-labelledby="withdraw-box-title"
          className="border border-[#8B1E1E] bg-[#FBEAEA] p-4 mb-4 space-y-2.5 text-[13px]"
        >
          <h2 id="withdraw-box-title" className="font-bold text-[#7A1C1C]">
            Withdraw submission {withdrawTarget}?
          </h2>
          <div>
            <label htmlFor="withdraw-reason" className="block font-semibold mb-1">
              Optional withdrawal reason
            </label>
            <input
              id="withdraw-reason"
              type="text"
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
              placeholder="e.g., Submitting updated dataset separately"
              className="obrc-input w-full max-w-[520px] text-[13px]"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={confirmWithdraw} className="obrc-btn obrc-btn-danger obrc-btn-sm">
              Confirm withdrawal
            </button>
            <button
              type="button"
              onClick={() => {
                setWithdrawTarget(null);
                setWithdrawReason('');
              }}
              className="obrc-btn obrc-btn-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Submissions Table */}
      {mine.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-white p-8 text-[14px] space-y-3">
          <p className="font-bold text-[#1A1A1A]">No manuscript submissions yet.</p>
          <p className="text-[#555555]">
            Start a private draft to submit an Original Research article, Review, Methods
            Article, Case Report, or other manuscript type for OBRC editorial review.
          </p>
          <Link href="/submit-manuscript" className="obrc-btn obrc-btn-primary">
            Start new manuscript submission
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-white p-6 text-[13px] space-y-2">
          <p>No submissions match the selected filters.</p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setTypeFilter('all');
              setDateFrom('');
              setDateTo('');
            }}
            className="obrc-btn obrc-btn-sm"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto mb-6">
          <table className="obrc-table text-[13px]">
            <thead>
              <tr>
                <th className="w-[140px]">Submission ID</th>
                <th>Title</th>
                <th className="w-[145px]">Article Type</th>
                <th className="w-[155px]">Status</th>
                <th className="w-[105px]">Submitted</th>
                <th className="w-[105px]">Last Updated</th>
                <th className="w-[235px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const canWithdraw =
                  s.status !== 'Published' &&
                  s.status !== 'Rejected' &&
                  s.status !== 'Withdrawn';
                return (
                  <tr key={s.submissionId}>
                    <td className="font-semibold tabular-nums whitespace-nowrap">
                      {s.submissionId}
                    </td>
                    <td>
                      <Link
                        href={`/submissions/${encodeURIComponent(s.submissionId)}`}
                        className="obrc-link font-semibold"
                      >
                        {s.title || '(Untitled draft)'}
                      </Link>
                      {s.publishedRecordId && (
                        <div className="text-[12px] text-[#555555] mt-0.5">
                          Published as:{' '}
                          <Link
                            href={`/records/${encodeURIComponent(s.publishedRecordId)}`}
                            className="obrc-link font-semibold"
                          >
                            {s.publishedRecordId}
                          </Link>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">{s.articleType}</td>
                    <td>
                      <SubmissionStatusBadge status={s.status} />
                    </td>
                    <td className="tabular-nums whitespace-nowrap">
                      {s.submittedAt || '—'}
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{s.updatedAt}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {s.status === 'Draft' ? (
                          <Link
                            href={`/submit-manuscript?draft=${encodeURIComponent(s.submissionId)}`}
                            prefetch={false}
                            className="obrc-btn obrc-btn-primary obrc-btn-sm"
                          >
                            Continue draft
                          </Link>
                        ) : (
                          <Link
                            href={`/submissions/${encodeURIComponent(s.submissionId)}`}
                            className="obrc-btn obrc-btn-sm"
                          >
                            View submission
                          </Link>
                        )}
                        {s.status === 'Revision Requested' && (
                          <Link
                            href={`/submissions/${encodeURIComponent(s.submissionId)}/revise`}
                            prefetch={false}
                            className="obrc-btn obrc-btn-primary obrc-btn-sm"
                          >
                            Submit revision
                          </Link>
                        )}
                        {canWithdraw && (
                          <button
                            type="button"
                            onClick={() => setWithdrawTarget(s.submissionId)}
                            className="obrc-btn obrc-btn-danger obrc-btn-sm"
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Clear Status Descriptions reference */}
      <section aria-labelledby="status-defs-heading" className="mt-6">
        <h2
          id="status-defs-heading"
          className="text-[16px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1 mb-2"
        >
          Submission status definitions
        </h2>
        <table className="obrc-table text-[12px]">
          <thead>
            <tr>
              <th className="w-[180px]">Status</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            {SUBMISSION_STATUSES.map((st) => (
              <tr key={st}>
                <td>
                  <SubmissionStatusBadge status={st} />
                </td>
                <td>{SUBMISSION_STATUS_DESCRIPTIONS[st]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
