'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { listPublishedAmbassadors } from '@/lib/community-api';
import { useApp } from '@/components/AppContext';
import { PersonCard } from './PersonCard';

export function AmbassadorWall() {
  const { ambassadors, hydrated } = useApp();
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('all');
  const [institution, setInstitution] = useState('all');
  const [focusArea, setFocusArea] = useState('all');
  const [category, setCategory] = useState('all');

  const allPublished = useMemo(() => listPublishedAmbassadors(ambassadors), [ambassadors]);

  const countries = useMemo(
    () => Array.from(new Set(allPublished.map((a) => a.country))).sort(),
    [allPublished]
  );
  const institutions = useMemo(
    () => Array.from(new Set(allPublished.map((a) => a.institution))).sort(),
    [allPublished]
  );
  const focusAreas = useMemo(
    () =>
      Array.from(new Set(allPublished.flatMap((a) => a.focusAreas))).sort(),
    [allPublished]
  );

  const filtered = useMemo(
    () =>
      listPublishedAmbassadors(ambassadors, {
        q,
        country,
        institution,
        focusArea,
      }).filter((a) => category === 'all' || (a.ambassadorType || 'research') === category),
    [ambassadors, q, country, institution, focusArea, category]
  );

  const hasActiveFilters =
    q.trim() !== '' || country !== 'all' || institution !== 'all' || focusArea !== 'all' || category !== 'all';

  return (
    <div className="obrc-container obrc-directory">
      <div className="obrc-directory-hero flex flex-wrap items-center justify-between gap-5 mb-7">
        <div>
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight">
            OBRC Ambassador Wall
          </h1>
          <p className="mt-1.5 text-[14px] text-[#1A1A1A] max-w-[76ch]">
            OBRC Ambassadors represent and promote the repository platform within their
            institutions and regions. Ambassadors are not editors, peer reviewers, or
            journal representatives.
          </p>
        </div>
        <Link href="/ambassadors/apply" className="obrc-link text-[13px] font-semibold whitespace-nowrap">
          Apply to become an OBRC Ambassador &raquo;
        </Link>
      </div>

      {/* Plain filter bar — selects and search input only, zero colored chips */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[13px]">
          <div>
            <label htmlFor="amb-filter-q" className="block text-[12px] font-bold mb-1">
              Search by name
            </label>
            <input
              id="amb-filter-q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Name or keyword"
              className="obrc-input w-full h-[34px]"
            />
          </div>

          <div>
            <label htmlFor="amb-filter-country" className="block text-[12px] font-bold mb-1">
              Country / region
            </label>
            <select
              id="amb-filter-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="obrc-select w-full h-[34px]"
            >
              <option value="all">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="amb-filter-inst" className="block text-[12px] font-bold mb-1">
              Institution
            </label>
            <select
              id="amb-filter-inst"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="obrc-select w-full h-[34px]"
            >
              <option value="all">All institutions</option>
              {institutions.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="amb-filter-category" className="block text-[12px] font-bold mb-1">Ambassador category</label>
            <select id="amb-filter-category" value={category} onChange={(e) => setCategory(e.target.value)} className="obrc-select w-full h-[34px]"><option value="all">All categories</option><option value="student">Student Ambassador</option><option value="research">Research Ambassador</option><option value="regional">Regional Ambassador</option><option value="institutional">Institutional Ambassador</option></select>
          </div>
          <div>
            <label htmlFor="amb-filter-focus" className="block text-[12px] font-bold mb-1">
              Focus area
            </label>
            <select
              id="amb-filter-focus"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              className="obrc-select w-full h-[34px]"
            >
              <option value="all">All focus areas</option>
              {focusAreas.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-2.5 flex items-center justify-between text-[12px]">
            <span className="text-[#555555]">
              Showing <strong>{filtered.length}</strong> of {allPublished.length} published
              ambassador(s)
            </span>
            <button
              type="button"
              onClick={() => {
                setQ('');
                setCountry('all');
                setInstitution('all');
                setFocusArea('all');
                setCategory('all');
              }}
              className="text-[#1A5FB4] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {!hydrated ? (
        <div className="py-6 text-[14px] text-[#555555]">Loading Ambassador Wall…</div>
      ) : allPublished.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] space-y-2 max-w-[72ch]">
          <p className="font-bold text-[#1A1A1A]">
            No OBRC Ambassadors are currently published.
          </p>
          <p className="text-[13px] text-[#555555]">
            OBRC lists only administrator-appointed and published ambassadors. Researchers
            interested in promoting the repository platform within their institution or
            region may submit an application.
          </p>
          <div className="pt-1">
            <Link href="/ambassadors/apply" className="obrc-btn obrc-btn-primary">
              Apply to become an OBRC Ambassador
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px]">
          No published ambassadors match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {filtered.map((amb) => (
            <PersonCard
              key={amb.id}
              href={`/ambassadors/${encodeURIComponent(amb.slug)}`}
              name={amb.displayName}
              roleTitle={amb.position || amb.title || 'OBRC Ambassador'}
              location={[amb.region, amb.country].filter(Boolean).join(', ')}
              photoUrl={amb.photoUrl}
              photoAlt={amb.photoAlt}
              inactive={!amb.active}
              isSample={amb.isSample}
            />
          ))}
        </div>
      )}
    </div>
  );
}
