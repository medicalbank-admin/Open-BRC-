'use client';

import React from 'react';
import { RecordState, STATE_LABELS } from '@/lib/types';

export interface FilterRailProps {
  selectedStates: RecordState[];
  onToggleState: (state: RecordState) => void;
  lockState?: RecordState;
  countsByState: Record<RecordState, number>;
  dateRange: 'all' | '12m' | '5y' | 'custom';
  onDateRangeChange: (range: 'all' | '12m' | '5y' | 'custom') => void;
  dateFrom: string;
  dateTo: string;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  hasDoi: boolean;
  onToggleDoi: () => void;
  hasFiles: boolean;
  onToggleFiles: () => void;
  hasPeerReview: boolean;
  onTogglePeerReview: () => void;
  onClearAll: () => void;
}

const ALL_STATES: RecordState[] = ['protocol', 'manuscript', 'journal_publication'];

export function FilterRail({
  selectedStates,
  onToggleState,
  lockState,
  countsByState,
  dateRange,
  onDateRangeChange,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  hasDoi,
  onToggleDoi,
  hasFiles,
  onToggleFiles,
  hasPeerReview,
  onTogglePeerReview,
  onClearAll,
}: FilterRailProps) {
  const hasActiveFilters =
    (!lockState && selectedStates.length > 0) ||
    dateRange !== 'all' ||
    hasDoi ||
    hasFiles ||
    hasPeerReview;

  return (
    <aside className="obrc-rail-wrap" aria-label="Search filters">
      <div className="flex items-center justify-between border-b border-[#D7DBE0] pb-2 mb-4">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A]">
          Filters
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[12px] text-[#1A5FB4] hover:underline cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Record state filter */}
      {!lockState && (
        <fieldset className="mb-5">
          <legend className="text-[12px] font-bold text-[#1A1A1A] mb-2">
            Record state
          </legend>
          <div className="space-y-1.5 text-[13px]">
            {ALL_STATES.map((st) => {
              const checked = selectedStates.includes(st);
              return (
                <label
                  key={st}
                  className="flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleState(st)}
                      className="w-3.5 h-3.5 accent-[#244B73]"
                    />
                    <span className="text-[#1A1A1A]">{STATE_LABELS[st]}</span>
                  </span>
                  <span className="text-[12px] text-[#555555] tabular-nums">
                    ({countsByState[st]})
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Publication / deposit date */}
      <fieldset className="mb-5">
        <legend className="text-[12px] font-bold text-[#1A1A1A] mb-2">
          Date
        </legend>
        <div className="space-y-1.5 text-[13px]">
          {[
            { value: 'all', label: 'All dates' },
            { value: '12m', label: 'Last 12 months' },
            { value: '5y', label: 'Last 5 years' },
            { value: 'custom', label: 'Custom range' },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="obrc-date-range"
                value={opt.value}
                checked={dateRange === opt.value}
                onChange={() =>
                  onDateRangeChange(opt.value as 'all' | '12m' | '5y' | 'custom')
                }
                className="w-3.5 h-3.5 accent-[#244B73]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        {dateRange === 'custom' && (
          <div className="mt-2.5 pl-5 space-y-2 text-[12px]">
            <div>
              <label htmlFor="filter-date-from" className="block text-[#555555] mb-0.5">
                From (YYYY-MM-DD)
              </label>
              <input
                id="filter-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => onDateFromChange(e.target.value)}
                className="obrc-input w-full text-[12px] py-1"
              />
            </div>
            <div>
              <label htmlFor="filter-date-to" className="block text-[#555555] mb-0.5">
                To (YYYY-MM-DD)
              </label>
              <input
                id="filter-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => onDateToChange(e.target.value)}
                className="obrc-input w-full text-[12px] py-1"
              />
            </div>
          </div>
        )}
      </fieldset>

      {/* Availability */}
      <fieldset>
        <legend className="text-[12px] font-bold text-[#1A1A1A] mb-2">
          Availability
        </legend>
        <div className="space-y-1.5 text-[13px]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hasDoi}
              onChange={onToggleDoi}
              className="w-3.5 h-3.5 accent-[#244B73]"
            />
            <span>Has DOI</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hasFiles}
              onChange={onToggleFiles}
              className="w-3.5 h-3.5 accent-[#244B73]"
            />
            <span>Has files</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hasPeerReview}
              onChange={onTogglePeerReview}
              className="w-3.5 h-3.5 accent-[#244B73]"
            />
            <span>Has deposit review summary</span>
          </label>
        </div>
      </fieldset>
    </aside>
  );
}
