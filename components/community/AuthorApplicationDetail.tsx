'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { getApplication } from '@/lib/community-api';
import { MEMBERSHIP_CATEGORIES } from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';

function getCategoryLabel(id: string): string {
  return MEMBERSHIP_CATEGORIES.find((c) => c.id === id)?.label || id;
}

export function AuthorApplicationDetail({ id }: { id: string }) {
  const {
    user,
    hydrated,
    membershipApplications,
    ambassadorApplications,
    members,
    ambassadors,
    withdrawMyCommunityApplication,
    submitMyApplicationInfo,
    showNotice,
  } = useApp();

  const [infoResponse, setInfoResponse] = useState('');
  const [error, setError] = useState<string | null>(null);

  const app = useMemo(
    () => getApplication(membershipApplications, ambassadorApplications, id, user),
    [membershipApplications, ambassadorApplications, id, user]
  );

  const memberRecord = useMemo(
    () =>
      app && app.type === 'membership'
        ? members.find((m) => m.membershipId === app.applicationId)
        : undefined,
    [members, app]
  );

  const ambassadorRecord = useMemo(
    () =>
      app && app.type === 'ambassador'
        ? ambassadors.find((a) => a.ambassadorId === app.applicationId)
        : undefined,
    [ambassadors, app]
  );

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading application…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[640px]">
        <h1 className="text-[24px] font-bold mb-2">Application Details</h1>
        <p className="text-[14px] mb-3">
          Author sign in is required to view your applications.
        </p>
        <Link href="/login" className="obrc-btn obrc-btn-primary">
          Author sign in
        </Link>
      </div>
    );
  }

  if (!app) {
    return (
      <div className="obrc-container py-8 max-w-[640px]">
        <h1 className="text-[24px] font-bold mb-2">Application not found</h1>
        <p className="text-[14px] text-[#555555] mb-4">
          This application does not exist under your author account.
        </p>
        <Link href="/account?tab=applications" className="obrc-btn">
          Back to My Applications
        </Link>
      </div>
    );
  }

  const canWithdraw = [
    'Draft',
    'Submitted',
    'Under Review',
    'Additional Information Requested',
  ].includes(app.status);

  const handleWithdraw = () => {
    setError(null);
    try {
      withdrawMyCommunityApplication(app.applicationId);
      showNotice(`Application ${app.applicationId} withdrawn.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to withdraw application.');
    }
  };

  const handleSubmitInfo = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      submitMyApplicationInfo(app.applicationId, infoResponse);
      setInfoResponse('');
      showNotice(`Additional information submitted for ${app.applicationId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit response.');
    }
  };

  return (
    <div className="obrc-container py-6 max-w-[920px] space-y-6">
      <div className="border-b border-[#D7DBE0] pb-3">
        <div className="mb-2">
          <Link href="/account?tab=applications" className="obrc-link text-[13px]">
            &larr; Back to My Applications
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">
            {app.type === 'membership' ? 'Membership Application' : 'Ambassador Application'}
          </h1>
          <ApplicationStatusBadge status={app.status} />
        </div>
        <p className="text-[13px] text-[#555555] mt-1">
          ID: <code className="text-[#1A1A1A] font-semibold">{app.applicationId}</code> · Last
          updated: <span className="tabular-nums">{app.updatedAt}</span>
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
        >
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        {app.status === 'Draft' && (
          <Link
            href={
              app.type === 'membership'
                ? `/membership/apply?draft=${encodeURIComponent(app.applicationId)}`
                : `/ambassadors/apply?draft=${encodeURIComponent(app.applicationId)}`
            }
            prefetch={false}
            className="obrc-btn obrc-btn-primary"
          >
            Continue draft
          </Link>
        )}
        {canWithdraw && (
          <button
            type="button"
            onClick={handleWithdraw}
            className="obrc-btn obrc-btn-danger"
          >
            Withdraw application
          </button>
        )}
      </div>

      {/* Approved outcome notices */}
      {app.type === 'membership' && app.status === 'Approved' && (
        <div className="border border-[#2B5C34] bg-[#EDF5EE] p-3.5 text-[13px]">
          <strong>Membership Approved:</strong> Your membership ID is{' '}
          <code className="font-semibold">{memberRecord?.membershipId || app.applicationId}</code>
          {memberRecord?.expiresAt ? (
            <>
              {' '}
              · Active through <span className="tabular-nums font-semibold">{memberRecord.expiresAt}</span>
            </>
          ) : null}
          .
        </div>
      )}

      {app.type === 'ambassador' && app.status === 'Approved' && (
        <div className="border border-[#2B5C34] bg-[#EDF5EE] p-3.5 text-[13px]">
          {ambassadorRecord?.published ? (
            <>
              <strong>Ambassador Profile Published:</strong> Your profile is listed on the OBRC
              Ambassador Wall.{' '}
              <Link
                href={`/ambassadors/${encodeURIComponent(ambassadorRecord.slug)}`}
                className="obrc-link font-semibold"
              >
                View public profile
              </Link>
              .
            </>
          ) : (
            <>
              <strong>Ambassador Application Approved:</strong> Your profile is approved and
              pending publication to the OBRC Ambassador Wall.
            </>
          )}
        </div>
      )}

      {app.status === 'Withdrawn' && (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[13px] text-[#555555]">
          This application has been withdrawn and is read-only.
        </div>
      )}

      {/* Additional info response form if requested */}
      {app.status === 'Additional Information Requested' && (
        <form
          onSubmit={handleSubmitInfo}
          className="border border-[#8A5A00] bg-[#FFF8E6] p-4 space-y-3"
        >
          <h2 className="text-[15px] font-bold text-[#6B4600]">
            Additional information requested
          </h2>
          <p className="text-[13px] text-[#1A1A1A]">
            Provide the requested details below. Submitting will return your application
            status to <strong>Under Review</strong>.
          </p>
          <div>
            <label htmlFor="info-response" className="block text-[13px] font-bold mb-1">
              Your response <span className="text-[#8B1E1E]">*</span>
            </label>
            <textarea
              id="info-response"
              rows={4}
              value={infoResponse}
              onChange={(e) => setInfoResponse(e.target.value)}
              className="obrc-textarea w-full bg-white"
            />
          </div>
          <button type="submit" className="obrc-btn obrc-btn-primary">
            Submit additional information
          </button>
        </form>
      )}

      {/* Read-only summary table */}
      <section aria-labelledby="app-summary-heading">
        <h2 id="app-summary-heading" className="text-[17px] font-bold mb-2">
          Submitted details
        </h2>
        <table className="obrc-table text-[13px]">
          <tbody>
            <tr>
              <th className="w-[220px]">Full name</th>
              <td>{app.fullName}</td>
            </tr>
            <tr>
              <th>Email</th>
              <td>{app.email}</td>
            </tr>
            <tr>
              <th>Affiliation</th>
              <td>{app.affiliation}</td>
            </tr>
            <tr>
              <th>Position / title</th>
              <td>{app.position}</td>
            </tr>
            <tr>
              <th>Country</th>
              <td>{app.country}</td>
            </tr>
            {app.type === 'membership' ? (
              <>
                <tr>
                  <th>Membership category</th>
                  <td>{getCategoryLabel(app.category)}</td>
                </tr>
                <tr>
                  <th>Motivation</th>
                  <td className="whitespace-pre-wrap">{app.motivation}</td>
                </tr>
                <tr>
                  <th>Intended contribution</th>
                  <td className="whitespace-pre-wrap">{app.intendedContribution}</td>
                </tr>
                {app.relevantExperience && (
                  <tr>
                    <th>Relevant experience</th>
                    <td className="whitespace-pre-wrap">{app.relevantExperience}</td>
                  </tr>
                )}
              </>
            ) : (
              <>
                <tr>
                  <th>Proposed scope</th>
                  <td>{app.proposedScope}</td>
                </tr>
                <tr>
                  <th>Languages</th>
                  <td>{app.languages.join(', ')}</td>
                </tr>
                <tr>
                  <th>Outreach activities</th>
                  <td>{app.outreachActivities.join(', ')}</td>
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
                  <th>Expected commitment</th>
                  <td>{app.expectedTimeCommitment}</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </section>

      {/* Admin notes visible to applicant ONLY */}
      {app.adminNotes.length > 0 && (
        <section aria-labelledby="app-notes-heading">
          <h2 id="app-notes-heading" className="text-[17px] font-bold mb-2">
            Messages from OBRC administrators
          </h2>
          <div className="space-y-2">
            {app.adminNotes.map((note) => (
              <div
                key={note.id}
                className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[13px]"
              >
                <div className="text-[12px] text-[#555555] mb-1">
                  <strong>{note.author}</strong> · <span className="tabular-nums">{note.timestamp}</span>
                </div>
                <p className="whitespace-pre-wrap">{note.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Timeline */}
      <section aria-labelledby="app-timeline-heading">
        <h2 id="app-timeline-heading" className="text-[17px] font-bold mb-2">
          Status timeline
        </h2>
        <table className="obrc-table text-[12px]">
          <thead>
            <tr>
              <th className="w-[140px]">Date</th>
              <th className="w-[190px]">Status</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {app.timeline.map((t) => (
              <tr key={t.id}>
                <td className="tabular-nums whitespace-nowrap">{t.timestamp}</td>
                <td>
                  <ApplicationStatusBadge status={t.status} />
                </td>
                <td>{t.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
