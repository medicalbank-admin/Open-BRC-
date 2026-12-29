'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { staffGetApplication } from '@/lib/community-api';
import { ApplicationStatus, MEMBERSHIP_CATEGORIES } from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';

function getCategoryLabel(id: string): string {
  return MEMBERSHIP_CATEGORIES.find((c) => c.id === id)?.label || id;
}

export function StaffApplicationDetail({ id }: { id: string }) {
  const {
    staffUser,
    staffRole,
    hydrated,
    membershipApplications,
    ambassadorApplications,
    staffUpdateCommunityAppStatus,
    staffApproveAmbassadorApp,
    showNotice,
  } = useApp();

  const [noteText, setNoteText] = useState('');
  const [visibleToApplicant, setVisibleToApplicant] = useState(true);

  const app = useMemo(() => {
    if (!staffUser || !staffRole) return undefined;
    return staffGetApplication(
      membershipApplications,
      ambassadorApplications,
      id,
      staffUser
    );
  }, [membershipApplications, ambassadorApplications, id, staffUser, staffRole]);

  if (!hydrated) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }

  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  if (!app) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Application not found</h1>
        <Link href="/staff/community" className="obrc-btn">
          &larr; Back to Community Management
        </Link>
      </div>
    );
  }

  const handleDecision = (status: ApplicationStatus) => {
    staffUpdateCommunityAppStatus(app.applicationId, status, noteText, visibleToApplicant);
    setNoteText('');
    showNotice(`Updated ${app.applicationId} to ${status}.`);
  };

  const handleApproveAmbassador = () => {
    const res = staffApproveAmbassadorApp(app.applicationId, noteText);
    setNoteText('');
    showNotice(`Approved ${res.ambassador.displayName} (draft profile ready under Ambassadors).`);
  };

  return (
    <div className="obrc-container py-6 max-w-[960px] space-y-6">
      <div className="border-b border-[#D7DBE0] pb-3">
        <div className="mb-2">
          <Link href="/staff/community" className="obrc-link text-[13px]">
            &larr; Back to Community Management
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">
            {app.type === 'membership' ? 'Membership Application' : 'Ambassador Application'}
          </h1>
          <ApplicationStatusBadge status={app.status} />
        </div>
        <p className="text-[13px] text-[#555555] mt-1">
          ID: <code className="font-semibold text-[#1A1A1A]">{app.applicationId}</code> · Submitted:{' '}
          <span className="tabular-nums">{app.submittedAt || '—'}</span>
        </p>
      </div>

      {/* Full submitted data */}
      <table className="obrc-table text-[13px]">
        <tbody>
          <tr>
            <th className="w-[220px]">Applicant</th>
            <td>
              <strong>{app.fullName}</strong> ({app.email})
            </td>
          </tr>
          <tr>
            <th>Institution / Position</th>
            <td>
              {app.affiliation} — {app.position}
            </td>
          </tr>
          <tr>
            <th>Country</th>
            <td>{app.country}</td>
          </tr>
          {app.orcid && (
            <tr>
              <th>ORCID</th>
              <td className="tabular-nums">{app.orcid}</td>
            </tr>
          )}
          {app.type === 'membership' ? (
            <>
              <tr>
                <th>Phone (private)</th>
                <td>{app.phone || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Category</th>
                <td className="font-bold">{getCategoryLabel(app.category)}</td>
              </tr>
              <tr>
                <th>Motivation</th>
                <td className="whitespace-pre-wrap">{app.motivation}</td>
              </tr>
              <tr>
                <th>Intended contribution</th>
                <td className="whitespace-pre-wrap">{app.intendedContribution}</td>
              </tr>
              <tr>
                <th>Relevant experience</th>
                <td className="whitespace-pre-wrap">{app.relevantExperience || '—'}</td>
              </tr>
              <tr>
                <th>Declarations</th>
                <td>
                  Accurate info: {app.declarations.accurateInfo ? 'Yes' : 'No'} · Policies:{' '}
                  {app.declarations.agreePolicies ? 'Yes' : 'No'} · Contact consent:{' '}
                  {app.declarations.consentContact ? 'Yes' : 'No'}
                </td>
              </tr>
            </>
          ) : (
            <>
              <tr>
                <th>Profile photo</th>
                <td>
                  {app.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={app.photoUrl}
                      alt={app.photoAlt || `Photo of ${app.fullName}`}
                      className="w-[100px] h-[100px] object-cover border border-[#D7DBE0]"
                    />
                  ) : (
                    'None uploaded'
                  )}
                </td>
              </tr>
              <tr>
                <th>Proposed scope / region</th>
                <td>{app.proposedScope}</td>
              </tr>
              <tr>
                <th>Languages</th>
                <td>{app.languages.join(', ')}</td>
              </tr>
              <tr>
                <th>Outreach activities</th>
                <td>
                  {app.outreachActivities.join(', ')}
                  {app.otherActivity ? ` (${app.otherActivity})` : ''}
                </td>
              </tr>
              <tr>
                <th>Previous experience</th>
                <td className="whitespace-pre-wrap">{app.previousExperience || '—'}</td>
              </tr>
              <tr>
                <th>Motivation</th>
                <td className="whitespace-pre-wrap">{app.motivation}</td>
              </tr>
              <tr>
                <th>12-month plan</th>
                <td className="whitespace-pre-wrap">{app.proposedPlan12Months}</td>
              </tr>
              <tr>
                <th>Time commitment</th>
                <td>{app.expectedTimeCommitment}</td>
              </tr>
              <tr>
                <th>Referees (private)</th>
                <td>
                  {app.referees.length === 0 ? (
                    'None provided'
                  ) : (
                    <ul className="space-y-1">
                      {app.referees.map((r) => (
                        <li key={r.id}>
                          <strong>{r.name}</strong> ({r.role}) — {r.email} [{r.relationship}]
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
              </tr>
              <tr>
                <th>Declarations</th>
                <td>
                  Accurate: {app.declarations.accurateInfo ? 'Yes' : 'No'} · Code of conduct:{' '}
                  {app.declarations.agreeCodeOfConduct ? 'Yes' : 'No'} · Public listing:{' '}
                  {app.declarations.consentPublicListing ? 'Yes' : 'No'} · Photo use:{' '}
                  {app.declarations.consentPhotoUse ? 'Yes' : 'No'} · Repository role:{' '}
                  {app.declarations.acknowledgeRepositoryRole ? 'Yes' : 'No'}
                </td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      {/* Staff decision panel */}
      <section className="border border-[#244B73] bg-[#F7F8FA] p-4 space-y-3">
        <h2 className="text-[16px] font-bold">Staff decision &amp; notes</h2>
        <div>
          <label htmlFor="st-app-note" className="block text-[13px] font-bold mb-1">
            Note (optional)
          </label>
          <textarea
            id="st-app-note"
            rows={3}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Record decision rationale, internal review notes, or info requested from applicant."
            className="obrc-textarea w-full bg-white"
          />
        </div>
        <label className="flex items-center gap-2 text-[13px] cursor-pointer">
          <input
            type="checkbox"
            checked={visibleToApplicant}
            onChange={(e) => setVisibleToApplicant(e.target.checked)}
          />
          <span>Share this note with applicant (unchecked = internal staff only)</span>
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleDecision('Under Review')}
            className="obrc-btn"
          >
            Mark Under Review
          </button>
          <button
            type="button"
            onClick={() => handleDecision('Additional Information Requested')}
            className="obrc-btn"
          >
            Request More Information
          </button>
          {app.type === 'ambassador' ? (
            <button
              type="button"
              onClick={handleApproveAmbassador}
              className="obrc-btn obrc-btn-primary"
            >
              Approve &amp; Create Ambassador Draft
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleDecision('Approved')}
              className="obrc-btn obrc-btn-primary"
            >
              Approve Membership
            </button>
          )}
          <button
            type="button"
            onClick={() => handleDecision('Declined')}
            className="obrc-btn obrc-btn-danger"
          >
            Decline
          </button>
        </div>
      </section>

      {/* Notes log (shows internal + applicant-visible clearly marked) */}
      {app.adminNotes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-[16px] font-bold">Notes log</h2>
          {app.adminNotes.map((n) => (
            <div key={n.id} className="border border-[#D7DBE0] bg-white p-3 text-[13px]">
              <div className="text-[12px] text-[#555555] mb-1">
                <strong>{n.author}</strong> · {n.timestamp} ·{' '}
                <strong className="text-[#1A1A1A]">
                  {n.visibleToApplicant ? 'Visible to applicant' : 'Internal only'}
                </strong>
              </div>
              <p className="whitespace-pre-wrap">{n.text}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
