'use client';

import React, { useEffect, useState } from 'react';
import { Advisor } from '@/lib/types';
import Link from 'next/link';
import { PersonDetailHeader } from './PersonDetailHeader';

export function AdvisorDetailView({ slug }: { slug: string }) {
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    fetch('/api/advisors', { cache: 'no-store' }).then(r => r.json()).then(data => {
      const mapped = (data.profiles || []).map((p: any): Advisor => ({ id:p.id, slug:p.slug, fullName:p.full_name, roleType:p.role_type, institution:p.institution, department:p.department || undefined, country:p.country, termStart:p.term_start, termEnd:p.term_end || undefined, photoUrl:p.photo_url, photoAlt:p.photo_alt, bio:p.bio, statement:p.statement || '', publicLinks:p.public_links || [], published:p.published, order:p.display_order }));
      setAdvisors(mapped);
    }).catch(() => setAdvisors([])).finally(() => setHydrated(true));
  }, []);

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading profile…
      </div>
    );
  }

  const person = advisors.find(a => a.published && a.slug.toLowerCase() === decodeURIComponent(slug).trim().toLowerCase());

  if (!person) {
    return (
      <div className="obrc-container py-10 max-w-[72ch]">
        <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Listing not found</h1>
        <p className="text-[14px] text-[#555555] mb-4">
          This listing does not exist or is not currently published.
        </p>
        <Link href="/advisors" className="obrc-btn">
          &larr; Back to Honorary Advisors and Presidents
        </Link>
      </div>
    );
  }

  const roleTitle = person.roleType === 'president' ? 'President' : 'Honorary Advisor';

  return (
    <div className="obrc-container obrc-person-detail py-8 max-w-[1040px]">
      <div className="obrc-person-detail-overview">
      <PersonDetailHeader
        backHref="/advisors"
        backLabel="Back to Honorary Advisors and Presidents"
        name={person.fullName}
        roleTitle={roleTitle}
        institution={person.institution}
        location={person.country}
        photoUrl={person.photoUrl}
        photoAlt={person.photoAlt}
        isSample={person.isSample}
      />

        <div className="obrc-person-detail-below">
        <section aria-labelledby="advisor-details-heading">
          <h2 id="advisor-details-heading" className="text-[17px] font-bold text-[#1A1A1A] mb-2">
            Appointment details
          </h2>
          <table className="obrc-table text-[13px]">
            <tbody>
              <tr>
                <th className="w-[180px]">Title</th>
                <td>{roleTitle}</td>
              </tr>
              <tr>
                <th>Institution</th>
                <td>{person.institution}</td>
              </tr>
              {person.department && (
                <tr>
                  <th>Department</th>
                  <td>{person.department}</td>
                </tr>
              )}
              <tr>
                <th>Country</th>
                <td>{person.country}</td>
              </tr>
              <tr>
                <th>Term</th>
                <td className="tabular-nums">
                  {person.termStart}
                  {person.termEnd ? ` to ${person.termEnd}` : ' – present'}
                </td>
              </tr>
              {person.publicLinks.length > 0 && (
                <tr>
                  <th>Public links</th>
                  <td>
                    <ul className="space-y-1">
                      {person.publicLinks.map((lnk, i) => (
                        <li key={`${lnk.url}-${i}`}>
                          <a
                            href={lnk.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="obrc-link"
                          >
                            {lnk.label || lnk.url}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
        </div>
      </div>

      <div className="obrc-person-detail-content">


        {person.bio && (
          <section aria-labelledby="advisor-bio-heading">
            <h2 id="advisor-bio-heading" className="text-[17px] font-bold text-[#1A1A1A] mb-1.5">
              Biography
            </h2>
            <p className="text-[14px] text-[#1A1A1A] whitespace-pre-wrap leading-relaxed">
              {person.bio}
            </p>
          </section>
        )}

        {person.statement && (
          <section aria-labelledby="advisor-statement-heading">
            <h2
              id="advisor-statement-heading"
              className="text-[17px] font-bold text-[#1A1A1A] mb-1.5"
            >
              Statement of role
            </h2>
            <p className="text-[14px] text-[#1A1A1A] whitespace-pre-wrap leading-relaxed">
              {person.statement}
            </p>
          </section>
        )}

        <section
          aria-labelledby="advisor-recognition-note"
          className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] p-4 text-[13px]"
        >
          <h2 id="advisor-recognition-note" className="text-[14px] font-bold text-[#1A1A1A] mb-1">
            Recognition note
          </h2>
          <p>
            Honorary Advisors and Presidents are appointed by OBRC administrators in
            recognition of guidance and leadership. They are listed for recognition only
            and do not hold editorial, peer-review, or journal publication authority.
          </p>
        </section>
      </div>
    </div>
  );
}
