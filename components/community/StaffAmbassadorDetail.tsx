'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { staffGetAmbassadorApplication } from '@/lib/community-api';
import { ALLOWED_STAFF_APP_TRANSITIONS, ApplicationStatus } from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';
import { ConfirmActionModal } from './ConfirmActionModal';

export function StaffAmbassadorDetail({ id }: { id: string }) {
  const {
    staffUser,
    staffRole,
    hydrated,
    ambassadorApplications,
    ambassadors,
    staffUpdateAmbStatus,
    staffApproveAmbassadorApp,
    staffAddAmbNote,
    showNotice,
  } = useApp();

  const app = useMemo(() => {
    if (!staffUser || !staffRole) return undefined;
    return staffGetAmbassadorApplication(ambassadorApplications, id, staffUser);
  }, [ambassadorApplications, id, staffUser, staffRole]);

  const linkedAmbassador = useMemo(
    () => (app ? ambassadors.find((a) => a.ambassadorId === app.applicationId) : undefined),
    [ambassadors, app]
  );

  const [selectedTransition, setSelectedTransition] = useState<ApplicationStatus | ''>('');
  const [decisionNote, setDecisionNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [confirmDecline, setConfirmDecline] = useState(false);

  const [internalNote, setInternalNote] = useState('');
  const [internalError, setInternalError] = useState<string | null>(null);

  if (!hydrated) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }
  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }
  if (!app) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Ambassador application not found</h1>
        <Link href="/staff/ambassador-applications" className="obrc-btn">
          &larr; Back to Ambassador Applications
        </Link>
      </div>
    );
  }

  const allowed = ALLOWED_STAFF_APP_TRANSITIONS[app.status] || [];
  const internalNotes = app.adminNotes.filter((n) => !n.visibleToApplicant);
  const applicantVisibleNotes = app.adminNotes.filter((n) => n.visibleToApplicant);

  const applyStatus = (target: ApplicationStatus) => {
    setDecisionError(null);
    if (
      (target === 'Declined' || target === 'Additional Information Requested') &&
      !decisionNote.trim()
    ) {
      setDecisionError(
        `A decision note visible to the applicant is required for "${target}".`
      );
      return;
    }
    try {
      if (target === 'Approved') {
        const res = staffApproveAmbassadorApp(app.applicationId, decisionNote);
        setDecisionNote('');
        setSelectedTransition('');
        showNotice(
          `Approved ${app.applicationId}. Draft profile "${res.ambassador.displayName}" created (unpublished).`
        );
      } else {
        staffUpdateAmbStatus(app.applicationId, target, decisionNote);
        setDecisionNote('');
        setSelectedTransition('');
        setConfirmDecline(false);
        showNotice(`Ambassador application ${app.applicationId} updated to ${target}.`);
      }
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleSaveInternalNote = (e: React.FormEvent) => {
    e.preventDefault();
    setInternalError(null);
    if (!internalNote.trim()) {
      setInternalError('Enter an internal note before saving.');
      return;
    }
    try {
      staffAddAmbNote(app.applicationId, internalNote);
      setInternalNote('');
      showNotice('Internal staff note added.');
    } catch (err) {
      setInternalError(err instanceof Error ? err.message : 'Unable to save note.');
    }
  };

  return (
    <div className="obrc-container py-6 max-w-[960px] space-y-6">
      <div className="border-b border-[#D7DBE0] pb-3">
        <div className="mb-2">
          <Link href="/staff/ambassador-applications" className="obrc-link text-[13px]">
            &larr; Back to Ambassador Applications
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">
            Ambassador Application — {app.fullName}
          </h1>
          <ApplicationStatusBadge status={app.status} />
        </div>
        <p className="text-[13px] text-[#555555] mt-1">
          Application ID:{' '}
          <code className="font-semibold text-[#1A1A1A]">{app.applicationId}</code> ·
          Submitted: <span className="tabular-nums">{app.submittedAt || '—'}</span>
        </p>
      </div>

      {linkedAmbassador && (
        <div
          className={`border p-3.5 text-[13px] flex flex-wrap items-center justify-between gap-3 ${
            linkedAmbassador.published
              ? 'border-[#2B5C34] bg-[#EDF5EE]'
              : 'border-[#2B5C8F] bg-[#F7F8FA]'
          }`}
        >
          <div>
            <strong>
              {linkedAmbassador.published
                ? 'Published on Ambassador Wall'
                : 'Draft Ambassador Profile Created (Not Yet Published)'}
            </strong>
            : <code>{linkedAmbassador.ambassadorId}</code> · Slug:{' '}
            <code>{linkedAmbassador.slug}</code> · Status:{' '}
            {linkedAmbassador.active ? 'Active' : 'Inactive'}
            {!linkedAmbassador.published && (
              <div className="text-[12px] text-[#555555] mt-0.5">
                Approving never auto-publishes. Review profile fields, photo/initials fallback,
                and publish explicitly under Ambassador Wall.
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/staff/ambassadors?edit=${encodeURIComponent(linkedAmbassador.id)}`}
              prefetch={false}
              className="obrc-btn obrc-btn-primary obrc-btn-sm"
            >
              Edit Profile &amp; Publish
            </Link>
            {linkedAmbassador.published && (
              <Link
                href={`/ambassadors/${encodeURIComponent(linkedAmbassador.slug)}`}
                className="obrc-btn obrc-btn-sm"
              >
                View public page
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Applicant photo & submitted details */}
      <section>
        <h2 className="text-[17px] font-bold mb-2">Submitted Application Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-[140px_minmax(0,1fr)] gap-4 items-start">
          <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-2 text-center">
            <div className="w-[120px] h-[120px] mx-auto border border-[#D7DBE0] bg-white flex items-center justify-center overflow-hidden text-[12px] text-[#555555]">
              {app.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={app.photoUrl}
                  alt={app.photoAlt || `Submitted photo for ${app.fullName}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>No photo</span>
              )}
            </div>
            <div className="mt-1.5 text-[11px] text-[#555555]">
              Photo consent: {app.declarations.consentPhotoUse ? 'Yes' : 'No'}
            </div>
          </div>

          <table className="obrc-table text-[13px]">
            <tbody>
              <tr>
                <th className="w-[210px]">Full name</th>
                <td>{app.fullName}</td>
              </tr>
              <tr>
                <th>Private email</th>
                <td>{app.email}</td>
              </tr>
              <tr>
                <th>Public contact email</th>
                <td>{app.publicEmail || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Institutional affiliation</th>
                <td>{app.affiliation}</td>
              </tr>
              <tr>
                <th>Position / title</th>
                <td>{app.position}</td>
              </tr>
              <tr>
                <th>Country / region</th>
                <td>
                  {app.country}
                  {app.region ? ` (${app.region})` : ''}
                </td>
              </tr>
              <tr>
                <th>ORCID</th>
                <td className="tabular-nums">{app.orcid || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Photo alt text</th>
                <td>{app.photoAlt || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Proposed scope</th>
                <td>{app.proposedScope}</td>
              </tr>
              <tr>
                <th>Languages</th>
                <td>{app.languages.join(', ') || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Focus / outreach activities</th>
                <td>
                  {app.outreachActivities.join(', ')}
                  {app.otherActivity ? ` (${app.otherActivity})` : ''}
                </td>
              </tr>
              <tr>
                <th>Previous experience</th>
                <td className="whitespace-pre-wrap">{app.previousExperience || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Motivation</th>
                <td className="whitespace-pre-wrap">{app.motivation}</td>
              </tr>
              <tr>
                <th>12-month proposed plan</th>
                <td className="whitespace-pre-wrap">{app.proposedPlan12Months}</td>
              </tr>
              <tr>
                <th>Expected commitment</th>
                <td>{app.expectedTimeCommitment}</td>
              </tr>
              <tr>
                <th>Referees</th>
                <td>
                  {app.referees.length === 0 ? (
                    'None provided'
                  ) : (
                    <ul className="list-disc pl-4 space-y-1">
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
                  Accurate info: {app.declarations.accurateInfo ? 'Yes' : 'No'} · Code of
                  conduct: {app.declarations.agreeCodeOfConduct ? 'Yes' : 'No'} · Public
                  listing consent: {app.declarations.consentPublicListing ? 'Yes' : 'No'} ·
                  Photo consent: {app.declarations.consentPhotoUse ? 'Yes' : 'No'} ·
                  Repository role acknowledged:{' '}
                  {app.declarations.acknowledgeRepositoryRole ? 'Yes' : 'No'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Decision panel */}
      <section className="border border-[#244B73] bg-[#F7F8FA] p-4 space-y-3">
        <h2 className="text-[17px] font-bold">Decision Panel</h2>
        {app.status === 'Approved' && !linkedAmbassador && (
          <div className="border border-[#8A5A00] bg-[#FFF8E6] p-3 space-y-2">
            <p className="text-[13px] text-[#6B4600]">
              This application is approved, but its Ambassador Wall draft is missing.
              You can safely create the missing unpublished profile from the approved application.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  const res = staffApproveAmbassadorApp(app.applicationId, '');
                  showNotice(`Created missing draft profile "${res.ambassador.displayName}" (unpublished).`);
                } catch (err) {
                  setDecisionError(err instanceof Error ? err.message : 'Unable to create draft profile.');
                }
              }}
              className="obrc-btn obrc-btn-primary"
            >
              Create Missing Draft Profile
            </button>
          </div>
        )}
        {allowed.length === 0 ? (
          <p className="text-[13px] text-[#555555]">
            This application is in terminal status <strong>{app.status}</strong>. No
            further status transitions are permitted.
          </p>
        ) : (
          <>
            {decisionError && (
              <div
                role="alert"
                className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
              >
                {decisionError}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="amb-dec-status" className="block text-[13px] font-bold mb-1">
                  Allowed status transition
                </label>
                <select
                  id="amb-dec-status"
                  value={selectedTransition}
                  onChange={(e) =>
                    setSelectedTransition(e.target.value as ApplicationStatus | '')
                  }
                  className="obrc-select w-full h-[36px]"
                >
                  <option value="">Select target status…</option>
                  {allowed.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="amb-dec-note" className="block text-[13px] font-bold mb-1">
                Decision note (visible to applicant; required for Decline / Request Info)
              </label>
              <textarea
                id="amb-dec-note"
                rows={3}
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                className="obrc-textarea w-full bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedTransition && (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedTransition === 'Declined') setConfirmDecline(true);
                    else applyStatus(selectedTransition);
                  }}
                  className="obrc-btn obrc-btn-primary"
                >
                  Save Transition ({selectedTransition})
                </button>
              )}
              {allowed.includes('Approved') && (
                <button
                  type="button"
                  onClick={() => applyStatus('Approved')}
                  className="obrc-btn obrc-btn-primary"
                >
                  Approve Application (Create Draft Profile)
                </button>
              )}
              {allowed.includes('Declined') && (
                <button
                  type="button"
                  onClick={() => {
                    if (!decisionNote.trim()) {
                      setDecisionError(
                        'Enter a decision note visible to the applicant before declining.'
                      );
                      return;
                    }
                    setConfirmDecline(true);
                  }}
                  className="obrc-btn obrc-btn-danger"
                >
                  Decline
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {/* Internal staff-only notes */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-bold">
          Internal Notes (Staff Only — never shown to applicant)
        </h2>
        <form
          onSubmit={handleSaveInternalNote}
          className="border border-[#D7DBE0] bg-[#F7F8FA] p-3.5 space-y-2"
        >
          {internalError && (
            <p role="alert" className="text-[12px] font-semibold text-[#8B1E1E]">
              {internalError}
            </p>
          )}
          <label htmlFor="amb-internal-note" className="block text-[13px] font-bold">
            Add internal note
          </label>
          <textarea
            id="amb-internal-note"
            rows={2}
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            className="obrc-textarea w-full bg-white"
          />
          <button type="submit" className="obrc-btn obrc-btn-sm">
            Save internal note
          </button>
        </form>

        {internalNotes.length > 0 && (
          <div className="space-y-2">
            {internalNotes.map((n) => (
              <div key={n.id} className="border border-[#D7DBE0] bg-white p-3 text-[13px]">
                <div className="text-[12px] text-[#555555] mb-1">
                  <strong>{n.author}</strong> ·{' '}
                  <span className="tabular-nums">{n.timestamp}</span> · Internal only
                </div>
                <p className="whitespace-pre-wrap">{n.text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {applicantVisibleNotes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-[17px] font-bold">Decision Notes Shown to Applicant</h2>
          {applicantVisibleNotes.map((n) => (
            <div key={n.id} className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[13px]">
              <div className="text-[12px] text-[#555555] mb-1">
                <strong>{n.author}</strong> ·{' '}
                <span className="tabular-nums">{n.timestamp}</span>
              </div>
              <p className="whitespace-pre-wrap">{n.text}</p>
            </div>
          ))}
        </section>
      )}

      {/* Timeline */}
      <section>
        <h2 className="text-[17px] font-bold mb-2">Application Timeline</h2>
        <table className="obrc-table text-[12px]">
          <thead>
            <tr>
              <th className="w-[140px]">Timestamp</th>
              <th className="w-[190px]">Status</th>
              <th className="w-[170px]">Actor</th>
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
                <td>{t.actor}</td>
                <td>{t.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <ConfirmActionModal
        open={confirmDecline}
        title="Confirm Decline"
        message={`Decline ambassador application ${app.applicationId} for ${app.fullName}? The decision note will be shown to the applicant in My Applications.`}
        confirmLabel="Confirm Decline"
        danger
        onConfirm={() => applyStatus('Declined')}
        onCancel={() => setConfirmDecline(false)}
      />
    </div>
  );
}
