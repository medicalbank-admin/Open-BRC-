'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { searchRecords } from '@/lib/api';
import { generatePlainCitation, generateRIS } from '@/lib/citations';
import { RecordState, STATE_LABELS } from '@/lib/types';
import { useApp } from './AppContext';
import { FilterRail } from './FilterRail';
import { RecordRow } from './RecordRow';

interface RepositoryBrowserProps {
  title: string;
  introText?: string;
  noticeText?: string;
  lockState?: RecordState;
}

export function RepositoryBrowser({
  title,
  introText,
  noticeText,
  lockState,
}: RepositoryBrowserProps) {
  const { records, showNotice } = useApp();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialStateParam = searchParams.get('state') as RecordState | null;
  const validParamState: RecordState | null =
    initialStateParam === 'protocol' ||
    initialStateParam === 'manuscript' ||
    initialStateParam === 'journal_publication'
      ? initialStateParam
      : null;

  const [stateOverride, setStateOverride] = useState<RecordState[] | null>(null);
  const [lastParamState, setLastParamState] = useState<RecordState | null>(validParamState);

  if (lastParamState !== validParamState) {
    setLastParamState(validParamState);
    setStateOverride(null);
  }

  const selectedStates: RecordState[] = lockState
    ? [lockState]
    : stateOverride ?? (validParamState ? [validParamState] : []);

  const [dateRange, setDateRange] = useState<'all' | '12m' | '5y' | 'custom'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [hasDoi, setHasDoi] = useState(false);
  const [hasFiles, setHasFiles] = useState(false);
  const [hasPeerReview, setHasPeerReview] = useState(false);
  const [sort, setSort] = useState<'relevance' | 'recent' | 'first_author'>(
    initialQuery ? 'relevance' : 'recent'
  );
  const [format, setFormat] = useState<'summary' | 'abstract'>('summary');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const result = useMemo(
    () =>
      searchRecords(records, {
        q: initialQuery,
        states: lockState ? [lockState] : selectedStates,
        dateRange,
        dateFrom,
        dateTo,
        hasDoi,
        hasFiles,
        hasPeerReview,
        sort,
        page,
        pageSize,
      }),
    [
      records,
      initialQuery,
      lockState,
      selectedStates,
      dateRange,
      dateFrom,
      dateTo,
      hasDoi,
      hasFiles,
      hasPeerReview,
      sort,
      page,
      pageSize,
    ]
  );

  const toggleState = (st: RecordState) => {
    setPage(1);
    const next = selectedStates.includes(st)
      ? selectedStates.filter((item) => item !== st)
      : [...selectedStates, st];
    setStateOverride(next);
  };

  const clearAll = () => {
    setPage(1);
    if (!lockState) setStateOverride([]);
    setDateRange('all');
    setDateFrom('');
    setDateTo('');
    setHasDoi(false);
    setHasFiles(false);
    setHasPeerReview(false);
  };

  const toggleSelectId = (obrcId: string) => {
    setSelectedIds((prev) =>
      prev.includes(obrcId) ? prev.filter((id) => id !== obrcId) : [...prev, obrcId]
    );
  };

  const handleCopySelectedCitations = async () => {
    const chosen = records.filter((r) => selectedIds.includes(r.obrcId));
    if (chosen.length === 0) return;
    const text = chosen.map((r, i) => `${i + 1}. ${generatePlainCitation(r)}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      showNotice(`Copied ${chosen.length} citation(s) to clipboard.`);
    } catch {
      showNotice(`Prepared ${chosen.length} citation(s). Clipboard access unavailable.`);
    }
  };

  const handleExportSelectedRis = () => {
    const chosen = records.filter((r) => selectedIds.includes(r.obrcId));
    if (chosen.length === 0) return;
    const content = chosen.map((r) => generateRIS(r)).join('\n\n');
    const blob = new Blob([content], { type: 'application/x-research-info-systems;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `obrc_records_${chosen.length}.ris`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Downloaded RIS file for ${chosen.length} record(s).`);
  };

  const startIndex = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const endIndex = Math.min(result.page * result.pageSize, result.total);

  return (
    <div className="obrc-container">
      <div className="obrc-two-col">
        <FilterRail
          selectedStates={selectedStates}
          onToggleState={toggleState}
          lockState={lockState}
          countsByState={result.countsByState}
          dateRange={dateRange}
          onDateRangeChange={(r) => {
            setDateRange(r);
            setPage(1);
          }}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFromChange={(v) => {
            setDateFrom(v);
            setPage(1);
          }}
          onDateToChange={(v) => {
            setDateTo(v);
            setPage(1);
          }}
          hasDoi={hasDoi}
          onToggleDoi={() => {
            setHasDoi((v) => !v);
            setPage(1);
          }}
          hasFiles={hasFiles}
          onToggleFiles={() => {
            setHasFiles((v) => !v);
            setPage(1);
          }}
          hasPeerReview={hasPeerReview}
          onTogglePeerReview={() => {
            setHasPeerReview((v) => !v);
            setPage(1);
          }}
          onClearAll={clearAll}
        />

        <div className="obrc-main-col">
          <div className="mb-3">
            <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight">
              {title}
            </h1>
            {introText && (
              <p className="mt-1.5 text-[14px] text-[#1A1A1A] max-w-[74ch]">
                {introText}
              </p>
            )}
            {noticeText && (
              <div className="mt-2.5 border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] px-3 py-2 text-[13px] text-[#1A1A1A]">
                {noticeText}
              </div>
            )}
            {initialQuery && (
              <p className="mt-2 text-[13px] text-[#555555]">
                Query: <strong className="text-[#1A1A1A]">&ldquo;{initialQuery}&rdquo;</strong>{' '}
                —{' '}
                <Link
                  href={
                    lockState
                      ? lockState === 'manuscript'
                        ? '/manuscripts'
                        : '/journal-publications'
                      : '/records'
                  }
                  className="obrc-link"
                >
                  Clear search query
                </Link>
              </p>
            )}
          </div>

          {/* Results Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-[#D7DBE0] bg-[#FFFFFF] text-[13px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums text-[#1A1A1A]">
                <strong>{result.total}</strong>{' '}
                {result.total === 1 ? 'result' : 'results'}
                {result.total > 0 && (
                  <span className="text-[#555555]">
                    {' '}
                    (showing {startIndex}–{endIndex})
                  </span>
                )}
              </span>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-[#D7DBE0]">
                  <span className="text-[12px] font-semibold">
                    {selectedIds.length} selected:
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySelectedCitations}
                    className="obrc-btn obrc-btn-sm"
                  >
                    Copy citations
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSelectedRis}
                    className="obrc-btn obrc-btn-sm"
                  >
                    Export RIS
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[12px] text-[#1A5FB4] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-[12px] text-[#555555]">
                <span>Sort by</span>
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as 'relevance' | 'recent' | 'first_author');
                    setPage(1);
                  }}
                  className="obrc-select text-[12px] py-1 px-2"
                >
                  <option value="recent">Most recent</option>
                  <option value="relevance">Best match</option>
                  <option value="first_author">First author</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[12px] text-[#555555]">
                <span>Format</span>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'summary' | 'abstract')}
                  className="obrc-select text-[12px] py-1 px-2"
                >
                  <option value="summary">Summary</option>
                  <option value="abstract">Abstract</option>
                </select>
              </label>
            </div>
          </div>

          {!lockState && selectedStates.length > 0 && (
            <div className="pt-2 text-[12px] text-[#555555]">
              Filtered by state:{' '}
              <strong className="text-[#1A1A1A]">
                {selectedStates.map((s) => STATE_LABELS[s]).join(', ')}
              </strong>
            </div>
          )}

          {result.items.length === 0 ? (
            <div className="py-10 border-b border-[#D7DBE0]">
              <p className="text-[16px] font-bold text-[#1A1A1A] mb-2">
                No records found matching your criteria.
              </p>
              <p className="text-[14px] text-[#555555] mb-4">
                Try broadening your search terms, clearing active filters, or browsing all
                published records in the repository.
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={clearAll} className="obrc-btn">
                  Reset filters
                </button>
                <Link href="/records" className="obrc-btn">
                  Browse all records
                </Link>
                <Link href="/register-protocol" className="obrc-btn">
                  Register a Protocol
                </Link>
              </div>
            </div>
          ) : (
            <div>
              {result.items.map((record, i) => (
                <RecordRow
                  key={record.obrcId}
                  record={record}
                  index={startIndex + i}
                  format={format}
                  selectable
                  selected={selectedIds.includes(record.obrcId)}
                  onToggleSelect={toggleSelectId}
                />
              ))}
            </div>
          )}

          {result.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-5 flex items-center justify-between text-[13px]"
            >
              <div className="text-[#555555] tabular-nums">
                Page {result.page} of {result.totalPages}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={result.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="obrc-btn obrc-btn-sm"
                >
                  Previous
                </button>
                {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    aria-current={p === result.page ? 'page' : undefined}
                    className={`border px-2.5 py-1 text-[12px] cursor-pointer ${
                      p === result.page
                        ? 'bg-[#244B73] text-white border-[#244B73] font-bold'
                        : 'bg-white text-[#244B73] border-[#244B73] hover:bg-[#E8EEF5]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={result.page >= result.totalPages}
                  onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
                  className="obrc-btn obrc-btn-sm"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
