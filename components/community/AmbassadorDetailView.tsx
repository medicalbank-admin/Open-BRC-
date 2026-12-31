'use client';

import React from 'react';
import Link from 'next/link';
import { getAmbassadorBySlug } from '@/lib/community-api';
import { useApp } from '@/components/AppContext';
import { PersonDetailHeader } from './PersonDetailHeader';

export function AmbassadorDetailView({ slug }: { slug: string }) {
  const { ambassadors, hydrated } = useApp();

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading ambassador profile…
      </div>
    );
  }

  const amb = getAmbassadorBySlug(ambassadors, slug);

  if (!amb) {
    return (
      <div className="obrc-container py-10 max-w-[72ch]">
        <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">
          Ambassador profile not found
        </h1>
        <p className="text-[14px] text-[#555555] mb-4">
          This ambassador profile does not exist or is not currently published.
        </p>
        <Link href="/ambassadors" className="obrc-btn">
          &larr; Back to Ambassador Wall
        </Link>
      </div>
    );
  }

  return (
    <div className="obrc-container obrc-person-detail py-8 max-w-[1040px]">
      <div className="obrc-person-detail-overview">
      <PersonDetailHeader
        backHref="/ambassadors"
        backLabel="Back to Ambassador Wall"
        name={amb.displayName}
        roleTitle={amb.title || 'OBRC Ambassador'}
        statusLabel={amb.active ? 'Active Ambassador' : 'Inactive'}
        statusActive={amb.active}
        institution={amb.institution}
        location={[amb.region, amb.country].filter(Boolean).join(', ')}
        photoUrl={amb.photoUrl}
        photoAlt={amb.photoAlt}
        isSample={amb.isSample}
      />

        <div className="obrc-person-detail-below">
        <section aria-labelledby="amb-details-heading">
          <h2 id="amb-details-heading" className="text-[17px] font-bold text-[#1A1A1A] mb-2">
            Profile details
          </h2>
          <table className="obrc-table text-[13px]">
            <tbody>
              <tr>
                <th className="w-[190px]">Institution</th>
                <td>{amb.institution}</td>
              </tr>
              {amb.department && (
                <tr>
                  <th>Department</th>
                  <td>{amb.department}</td>
                </tr>
              )}
              {amb.position && (
                <tr>
                  <th>Position</th>
                  <td>{amb.position}</td>
                </tr>
              )}
              <tr>
                <th>Country / region</th>
                <td>{[amb.region, amb.country].filter(Boolean).join(', ')}</td>
              </tr>
              {amb.languages.length > 0 && (
                <tr>
                  <th>Languages</th>
                  <td>{amb.languages.join(', ')}</td>
                </tr>
              )}
              {amb.focusAreas.length > 0 && (
                <tr>
                  <th>Focus areas</th>
                  <td>{amb.focusAreas.join(', ')}</td>
                </tr>
              )}
              <tr>
                <th>Appointed date</th>
                <td className="tabular-nums">{amb.appointedAt}</td>
              </tr>
              {amb.termEnd && (
                <tr>
                  <th>Term</th>
                  <td className="tabular-nums">
                    {amb.appointedAt} to {amb.termEnd}
                  </td>
                </tr>
              )}
              {amb.publicEmail && (
                <tr>
                  <th>Public contact email</th>
                  <td>
                    <a href={`mailto:${amb.publicEmail}`} className="obrc-link">
                      {amb.publicEmail}
                    </a>
                  </td>
                </tr>
              )}
              {amb.orcid && (
                <tr>
                  <th>ORCID</th>
                  <td className="tabular-nums">{amb.orcid}</td>
                </tr>
              )}
              {amb.profileUrl && (
                <tr>
                  <th>Professional profile</th>
                  <td>
                    <a
                      href={amb.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="obrc-link"
                    >
                      {amb.profileUrl}
                    </a>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
        </div>
      </div>

      <div className="obrc-person-detail-content">


        {amb.bio && (
          <section aria-labelledby="amb-bio-heading">
            <h2 id="amb-bio-heading" className="text-[17px] font-bold text-[#1A1A1A] mb-1.5">
              Biography
            </h2>
            <p className="text-[14px] text-[#1A1A1A] whitespace-pre-wrap leading-relaxed">
              {amb.bio}
            </p>
          </section>
        )}

        {amb.activities && (
          <section aria-labelledby="amb-act-heading">
            <h2 id="amb-act-heading" className="text-[17px] font-bold text-[#1A1A1A] mb-1.5">
              Outreach activities
            </h2>
            <p className="text-[14px] text-[#1A1A1A] whitespace-pre-wrap leading-relaxed">
              {amb.activities}
            </p>
          </section>
        )}

        <section
          aria-labelledby="about-role-heading"
          className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] p-4 text-[13px]"
        >
          <h2 id="about-role-heading" className="text-[14px] font-bold text-[#1A1A1A] mb-1">
            About this role
          </h2>
          <p>
            OBRC Ambassadors represent and promote the repository platform within their
            institutions and regions. Ambassadors are not editors, peer reviewers, or
            journal representatives, and ambassadorship confers no editorial or publication
            authority.
          </p>
        </section>
      </div>
    </div>
  );
}
