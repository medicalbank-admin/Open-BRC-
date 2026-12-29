'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ARTICLE_TYPES,
  ArticleType,
  STAFF_EDITORS,
  SUBMISSION_STATUSES,
  SubmissionStatus,
} from '@/lib/types';
import { adminListSubmissions } from '@/lib/submissions-api';
import { useApp } from './AppContext';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';

export function AdminSubmissionsQueue() {
  const { submissions, staffUser } = useApp();
  const searchParams = useSearchParams();
  const rawStatus = searchParams.get('status') || 'all';
  const initialStatus = (
    SUBMISSION_STATUSES.includes(rawStatus as SubmissionStatus) ? rawStatus : 'all'
  ) as 'all' | SubmissionStatus;

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>(initialStatus);
  const [typeFilter, setTypeFilter] = useState<'all' | ArticleType>('all');
  const [editorFilter, setEditorFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(
    () =>
      staffUser
        ? adminListSubmissions(
            submissions,
            {
              status: statusFilter,
              articleType: typeFilter,
              assignedEditorId: editorFilter,
              dateFrom: dateFrom || undefined,
              dateTo: dateTo || undefined,
              q: query,
            },
            staffUser
          )
        : [],
    [submissions, statusFilter, typeFilter, editorFilter, dateFrom, dateTo, query, staffUser]
  );

  const counts = useMemo(() => {
    const map: Record<SubmissionStatus, number> = {
      Draft: 0,
      Submitted: 0,
      'Editorial Screening': 0,
      'Under Review': 0,
      'Revision Requested': 0,
      Accepted: 0,
      Rejected: 0,
      Withdrawn: 0,
      Published: 0,
    };
    for (const s of submissions) {
      map[s.status] += 1;
    }
    return map;
  }, [submissions]);

  const hasFilters =
    query.trim() !== '' ||
    statusFilter !== 'all' ||
    typeFilter !== 'all' ||
    editorFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setEditorFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-4">
      <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#2B5C8F] bg-[#F7F8FA] px-3.5 py-2.5 text-[12px] text-[#1A1A1A]">
        <strong>Private Curation Queue:</strong> Submitted manuscripts are never displayed on
        public repository pages, search results, or listings. Only authorized staff may
        publish a cleared submission as a <strong>Manuscript</strong> (<code>OBRC-M-XXXX</code>)
        or archive an external <strong>Journal Publication (external)</strong> link (
        <code>OBRC-J-XXXX</code>).
      </div>

      {/* Compact status summary strip (clickable filters) */}
      <div className="overflow-x-auto">
        <table className="obrc-table text-[12px]">
          <thead>
            <tr>
              {SUBMISSION_STATUSES.map((st) => (
                <th key={st} className="whitespace-nowrap text-center">
                  {st}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {SUBMISSION_STATUSES.map((st) => {
                const active = statusFilter === st;
                return (
                  <td key={st} className="text-center">
                    <button
                      type="button"
                      onClick={() => setStatusFilter(active ? 'all' : st)}
                      className={`tabular-nums text-[13px] px-2 py-0.5 cursor-pointer border ${
                        active
                          ? 'bg-[#244B73] text-white border-[#244B73] font-bold'
                          : 'bg-white text-[#1A5FB4] border-transparent hover:underline font-semibold'
                      }`}
                    >
                      {counts[st]}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Filters bar */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <div className="md:col-span-2">
            <label htmlFor="sub-queue-q" className="block text-[12px] font-bold mb-1">
              Search queue
            </label>
            <input
              id="sub-queue-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Submission ID, title, author, editor"
              className="obrc-input w-full text-[13px]"
            />
          </div>

          <div>
            <label htmlFor="sub-queue-status" className="block text-[12px] font-bold mb-1">
              Status
            </label>
            <select
              id="sub-queue-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | SubmissionStatus)}
              className="obrc-select w-full text-[13px]"
            >
              <option value="all">All statuses</option>
              {SUBMISSION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sub-queue-type" className="block text-[12px] font-bold mb-1">
              Article type
            </label>
            <select
              id="sub-queue-type"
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
            <label htmlFor="sub-queue-editor" className="block text-[12px] font-bold mb-1">
              Assigned editor
            </label>
            <select
              id="sub-queue-editor"
              value={editorFilter}
              onChange={(e) => setEditorFilter(e.target.value)}
              className="obrc-select w-full text-[13px]"
            >
              <option value="all">All editors</option>
              <option value="unassigned">Unassigned</option>
              {STAFF_EDITORS.map((ed) => (
                <option key={ed.id} value={ed.id}>
                  {ed.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor="sub-queue-from" className="block text-[12px] font-bold mb-1">
                From
              </label>
              <input
                id="sub-queue-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="obrc-input w-full text-[12px]"
              />
            </div>
            <div className="flex-1 min-w-0">
              <label htmlFor="sub-queue-to" className="block text-[12px] font-bold mb-1">
                To
              </label>
              <input
                id="sub-queue-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="obrc-input w-full text-[12px]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#D7DBE0] text-[12px] text-[#555555]">
          <span>
            Showing <strong className="text-[#1A1A1A]">{filtered.length}</strong> of{' '}
            <strong className="text-[#1A1A1A]">{submissions.length}</strong> manuscript
            submissions
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#1A5FB4] hover:underline font-semibold cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Dense Queue Table */}
      <div className="overflow-x-auto">
        <table className="obrc-table text-[12px]">
          <thead>
            <tr>
              <th className="w-[140px]">Submission ID</th>
              <th>Title</th>
              <th className="w-[125px]">Article Type</th>
              <th className="w-[155px]">Corresponding Author</th>
              <th className="w-[145px]">Status</th>
              <th className="w-[95px]">Submitted</th>
              <th className="w-[155px]">Assigned Editor</th>
              <th className="w-[215px]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((sub) => {
              const authorName = `${sub.correspondingAuthor.givenName} ${sub.correspondingAuthor.familyName}`.trim();
              const detailHref = `/staff/submissions/${encodeURIComponent(sub.submissionId)}`;
              return (
                <tr key={sub.submissionId}>
                  <td className="tabular-nums font-semibold whitespace-nowrap">
                    <Link href={detailHref} className="obrc-link">
                      {sub.submissionId}
                    </Link>
                    {sub.publishedRecordId && (
                      <div className="text-[11px] font-normal text-[#143B1F] mt-0.5">
                        Public:{' '}
                        <Link
                          href={`/records/${encodeURIComponent(sub.publishedRecordId)}`}
                          className="obrc-link font-semibold"
                        >
                          {sub.publishedRecordId}
                        </Link>
                      </div>
                    )}
                  </td>
                  <td>
                    <Link href={detailHref} className="obrc-link font-semibold">
                      {sub.title || '(Untitled draft)'}
                    </Link>
                    <div className="text-[11px] text-[#555555] mt-0.5">
                      {sub.section || 'No section specified'} &middot; {sub.files.length} file
                      {sub.files.length === 1 ? '' : 's'}
                      {sub.reviewerAssignments.length > 0 &&
                        ` · ${sub.reviewerAssignments.length} reviewer${
                          sub.reviewerAssignments.length === 1 ? '' : 's'
                        }`}
                    </div>
                  </td>
                  <td>{sub.articleType}</td>
                  <td>
                    <div>{authorName || '—'}</div>
                    {sub.correspondingAuthor.email && (
                      <div className="text-[11px] text-[#555555] truncate max-w-[160px]">
                        {sub.correspondingAuthor.email}
                      </div>
                    )}
                  </td>
                  <td>
                    <SubmissionStatusBadge status={sub.status} />
                  </td>
                  <td className="tabular-nums whitespace-nowrap">
                    {sub.submittedAt || '—'}
                  </td>
                  <td>
                    {sub.assignedEditorName || (
                      <span className="text-[#555555] italic">Unassigned</span>
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      <Link href={detailHref} className="obrc-btn obrc-btn-sm">
                        View / Manage
                      </Link>
                      {sub.status === 'Submitted' && (
                        <Link
                          href={`${detailHref}#workflow-assign`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          Assign editor
                        </Link>
                      )}
                      {sub.status === 'Editorial Screening' && (
                        <Link
                          href={`${detailHref}#workflow-decision`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          Desk decision
                        </Link>
                      )}
                      {sub.status === 'Accepted' && (
                        <Link
                          href={`${detailHref}#workflow-publish`}
                          className="obrc-btn obrc-btn-primary obrc-btn-sm"
                        >
                          Publish
                        </Link>
                      )}
                      {sub.status === 'Published' && sub.publishedRecordId && (
                        <Link
                          href={`/records/${encodeURIComponent(sub.publishedRecordId)}`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          View record
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-8 text-[#555555]">
                  No manuscript submissions match the active filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
