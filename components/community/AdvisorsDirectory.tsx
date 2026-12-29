'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Advisor } from '@/lib/types';
import { PersonCard } from './PersonCard';

export function AdvisorsDirectory() {
  const [advisors, setAdvisors] = useState<Advisor[]>([]);\n  const [hydrated, setHydrated] = useState(false);\n  useEffect(() => {\n    fetch('/api/advisors', { cache: 'no-store' }).then(r => r.json()).then(data => {\n      const mapped = (data.profiles || []).map((p: any): Advisor => ({ id:p.id, slug:p.slug, fullName:p.full_name, roleType:p.role_type, institution:p.institution, department:p.department || undefined, country:p.country, termStart:p.term_start, termEnd:p.term_end || undefined, photoUrl:p.photo_url, photoAlt:p.photo_alt, bio:p.bio, statement:p.statement || '', publicLinks:p.public_links || [], published:p.published, order:p.display_order }));\n      setAdvisors(mapped);\n    }).catch(() => setAdvisors([])).finally(() => setHydrated(true));\n  }, []);
  const [view, setView] = useState<'all' | 'president' | 'honorary_advisor'>('all');

  const presidents = useMemo(() => advisors.filter(a => a.roleType === 'president').sort((a,b) => a.order-b.order), [advisors]);
  const honoraryAdvisors = useMemo(
    () => advisors.filter(a => a.roleType === 'honorary_advisor').sort((a,b) => a.order-b.order),
    [advisors]
  );

  const showPresidents = view === 'all' || view === 'president';
  const showAdvisors = view === 'all' || view === 'honorary_advisor';

  return (
    <div className="obrc-container py-6 space-y-6">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] leading-tight">
          Honorary Advisors and Presidents
        </h1>
        <p className="mt-1.5 text-[14px] text-[#1A1A1A] max-w-[78ch]">
          Honorary Advisors and Presidents are appointed by OBRC administrators in
          recognition of guidance and leadership. They are listed for recognition only.
        </p>
        <p className="mt-1 text-[13px] text-[#555555] max-w-[78ch]">
          These are honorary governance and recognition listings, not editorial,
          peer-review, or journal publication roles.
        </p>
      </div>

      {/* Plain section tabs */}
      <div
        role="tablist"
        aria-label="Filter recognition listings"
        className="flex flex-wrap border-b border-[#D7DBE0] text-[13px]"
      >
        {(
          [
            { id: 'all', label: `All (${presidents.length + honoraryAdvisors.length})` },
            { id: 'president', label: `Presidents (${presidents.length})` },
            {
              id: 'honorary_advisor',
              label: `Honorary Advisors (${honoraryAdvisors.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            onClick={() => setView(tab.id)}
            className={`px-4 py-2 border border-b-0 mr-1 cursor-pointer ${
              view === tab.id
                ? 'bg-white border-[#244B73] font-bold text-[#1A1A1A]'
                : 'bg-[#F7F8FA] border-[#D7DBE0] text-[#1A5FB4] hover:underline'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!hydrated ? (
        <div className="py-4 text-[14px] text-[#555555]">Loading listings…</div>
      ) : (
        <div className="space-y-8">
          {showPresidents && (
            <section aria-labelledby="presidents-heading" className="space-y-3">
              <h2
                id="presidents-heading"
                className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1.5"
              >
                Presidents
              </h2>
              {presidents.length === 0 ? (
                <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555] max-w-[72ch]">
                  No Presidents are currently listed.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {presidents.map((person) => (
                    <PersonCard
                      key={person.id}
                      href={`/advisors/${encodeURIComponent(person.slug)}`}
                      name={person.fullName}
                      roleTitle="President"
                      institution={person.institution}
                      location={person.country}
                      secondaryLine={`Term: ${person.termStart}${
                        person.termEnd ? ` to ${person.termEnd}` : ' – present'
                      }`}
                      photoUrl={person.photoUrl}
                      photoAlt={person.photoAlt}
                      isSample={person.isSample}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {showAdvisors && (
            <section aria-labelledby="honorary-advisors-heading" className="space-y-3">
              <h2
                id="honorary-advisors-heading"
                className="text-[18px] font-bold text-[#1A1A1A] border-b border-[#D7DBE0] pb-1.5"
              >
                Honorary Advisors
              </h2>
              {honoraryAdvisors.length === 0 ? (
                <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555] max-w-[72ch]">
                  No Honorary Advisors are currently listed.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {honoraryAdvisors.map((person) => (
                    <PersonCard
                      key={person.id}
                      href={`/advisors/${encodeURIComponent(person.slug)}`}
                      name={person.fullName}
                      roleTitle="Honorary Advisor"
                      institution={person.institution}
                      location={person.country}
                      secondaryLine={`Term: ${person.termStart}${
                        person.termEnd ? ` to ${person.termEnd}` : ' – present'
                      }`}
                      photoUrl={person.photoUrl}
                      photoAlt={person.photoAlt}
                      isSample={person.isSample}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
