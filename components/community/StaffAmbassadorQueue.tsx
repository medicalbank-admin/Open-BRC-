'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { staffListAmbassadorApplications } from '@/lib/community-api';
import {
  ALLOWED_STAFF_APP_TRANSITIONS,
  APPLICATION_STATUSES,
  ApplicationStatus,
} from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';
import { ConfirmActionModal } from './ConfirmActionModal';

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function StaffAmbassadorQueue() {
  const {
    staffUser,
    staffRole,
    hydrated,
    ambassadorApplications,
    ambassadors,
    staffUpdateAmbStatus,
    staffApproveAmbassadorApp,
    showNotice,
  } = useApp();
  const searchParams = useSearchParams();
  const rawStatus = searchParams.get('status') || 'all';
  const initialStatus = (
    APPLICATION_STATUSES.includes(rawStatus as ApplicationStatus) ? rawStatus : 'all'
  ) as 'all' | ApplicationStatus;

  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>(initialStatus);
  const [countryFilter, setCountryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState<'recent' | 'oldest' | 'name'>('recent');
  const [q, setQ] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    id: string;
    name: string;
    targetStatus: ApplicationStatus;
  } | null>(null);
  const [modalNote, setModalNote] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const countries = useMemo(
    () => Array.from(new Set(ambassadorApplications.map((a) => a.country))).sort(),
    [ambassadorApplications]
  );

  const rows = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return staffListAmbassadorApplications(
      ambassadorApplications,
      {
        status: statusFilter,
        country: countryFilter,
        dateFrom,
        dateTo,
        sort,
        q,
      },
      staffUser
    );
  }, [
    ambassadorApplications,
    statusFilter,
    countryFilter,
    dateFrom,
    dateTo,
    sort,
    q,
    staffUser,
    staffRole,
  ]);

  if (!hydrated) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }
  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  const runImmediate = async (id: string, target: ApplicationStatus) => {
    setActionError(null);
    try {
      const application = ambassadorApplications.find((item) => item.id === id || item.applicationId === id);
      if (!application) throw new Error('Application not found.');
      const response = await fetch('/api/staff/ambassador-applications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(target === 'Approved'
          ? { id: application.id, action: 'approve', note: '' }
          : { id: application.id, workflowStatus: target, note: '' }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Transition failed.');
      showNotice(target === 'Approved'
        ? `Approved ${id}. An unpublished draft profile was created in Supabase.`
        : `Ambassador application ${id} updated to ${target}.`);
      window.location.reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Transition failed.');
    }
  };

  const confirmPending = async () => {
    if (!pendingAction) return;
    const needsNote = pendingAction.targetStatus === 'Declined' || pendingAction.targetStatus === 'Additional Information Requested';
    if (needsNote && !modalNote.trim()) {
      setModalError('A plain decision note visible to the applicant is required.');
      return;
    }
    try {
      const application = ambassadorApplications.find((item) => item.id === pendingAction.id || item.applicationId === pendingAction.id);
      if (!application) throw new Error('Application not found.');
      const response = await fetch('/api/staff/ambassador-applications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingAction.targetStatus === 'Approved'
          ? { id: application.id, action: 'approve', note: modalNote }
          : { id: application.id, workflowStatus: pendingAction.targetStatus, note: modalNote }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to update application.');
      showNotice(pendingAction.targetStatus === 'Approved'
        ? `Approved ${pendingAction.id}. An unpublished draft profile was created in Supabase.`
        : `Ambassador application ${pendingAction.id} updated to ${pendingAction.targetStatus}.`);
      setPendingAction(null); setModalNote(''); setModalError(null);
      window.location.reload();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  return (
    <div className="obrc-container py-6 space-y-4">
      <div className="border-b border-[#D7DBE0] pb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-[24px] font-bold text-[#1A1A1A]">Ambassador Applications</h1>
          <p className="text-[13px] text-[#555555]">
            Review submitted OBRC Ambassador applications. Approving creates a draft
            profile (<strong>unpublished</strong>) that must be edited and explicitly
            published under Ambassador Wall.
          </p>
        </div>
        <Link href="/staff/ambassadors" className="obrc-btn obrc-btn-sm">
          Manage Ambassador Wall
        </Link>
      </div>

      {actionError && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
        >
          {actionError}
        </div>
      )}

      {/* Dense filter bar */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-[12px]">
        <div className="lg:col-span-2">
          <label htmlFor="amb-q" className="block font-bold mb-1">
            Search name, ID, or scope
          </label>
          <input
            id="amb-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="OBRC-AMB-..., applicant name"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="amb-status" className="block font-bold mb-1">
            Status
          </label>
          <select
            id="amb-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ApplicationStatus)}
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All submitted</option>
            {APPLICATION_STATUSES.filter((s) => s !== 'Draft').map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="amb-country" className="block font-bold mb-1">
            Country
          </label>
          <select
            id="amb-country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="obrc-select w-full h-[32px]"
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
          <label htmlFor="amb-sort" className="block font-bold mb-1">
            Sort
          </label>
          <select
            id="amb-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'recent' | 'oldest' | 'name')}
            className="obrc-select w-full h-[32px]"
          >
            <option value="recent">Most recent</option>
            <option value="oldest">Oldest</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
        <div className="flex gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="amb-from" className="block font-bold mb-1">
              From
            </label>
            <input
              id="amb-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="obrc-input w-full h-[32px]"
            />
          </div>
          <div className="flex-1 min-w-0">
            <label htmlFor="amb-to" className="block font-bold mb-1">
              To
            </label>
            <input
              id="amb-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="obrc-input w-full h-[32px]"
            />
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] text-[#555555]">
          No ambassador applications match the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[54px]">Photo</th>
                <th className="w-[155px]">Application ID</th>
                <th>Applicant</th>
                <th>Institution</th>
                <th>Country / Region</th>
                <th>Proposed Activities</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Updated</th>
                <th className="w-[265px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((app) => {
                const allowed = ALLOWED_STAFF_APP_TRANSITIONS[app.status] || [];
                const linkedAmb = ambassadors.find(
                  (a) => a.ambassadorId === app.applicationId
                );
                return (
                  <tr key={app.id}>
                    <td>
                      <div className="w-[40px] h-[40px] border border-[#D7DBE0] bg-[#F7F8FA] flex items-center justify-center overflow-hidden text-[11px] font-bold text-[#555555]">
                        {app.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={app.photoUrl}
                            alt={app.photoAlt || `Photo of ${app.fullName}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          initialsOf(app.fullName)
                        )}
                      </div>
                    </td>
                    <td className="font-semibold tabular-nums whitespace-nowrap">
                      <Link
                        href={`/staff/ambassador-applications/${encodeURIComponent(
                          app.applicationId
                        )}`}
                        className="obrc-link"
                      >
                        {app.applicationId}
                      </Link>
                      {linkedAmb && (
                        <div className="text-[11px] font-normal text-[#555555] mt-0.5">
                          Profile:{' '}
                          <Link
                            href={`/staff/ambassadors?edit=${encodeURIComponent(linkedAmb.id)}`}
                            prefetch={false}
                            className="obrc-link"
                          >
                            {linkedAmb.published ? 'Published' : 'Draft'}
                          </Link>
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="font-semibold">{app.fullName}</div>
                      <div className="text-[#555555]">{app.email}</div>
                    </td>
                    <td>{app.affiliation}</td>
                    <td>
                      <div>{app.country}</div>
                      {app.region && (
                        <div className="text-[11px] text-[#555555]">{app.region}</div>
                      )}
                    </td>
                    <td>
                      <div>{app.outreachActivities.join(', ') || '—'}</div>
                      {app.proposedScope && (
                        <div className="text-[11px] text-[#555555] line-clamp-1">
                          {app.proposedScope}
                        </div>
                      )}
                    </td>
                    <td>
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{app.submittedAt || '—'}</td>
                    <td className="tabular-nums whitespace-nowrap">{app.updatedAt}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        <Link
                          href={`/staff/ambassador-applications/${encodeURIComponent(
                            app.applicationId
                          )}`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          View
                        </Link>
                        {allowed.includes('Under Review') && (
                          <button
                            type="button"
                            onClick={() => runImmediate(app.applicationId, 'Under Review')}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Mark Under Review
                          </button>
                        )}
                        {allowed.includes('Additional Information Requested') && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalNote('');
                              setModalError(null);
                              setPendingAction({
                                id: app.applicationId,
                                name: app.fullName,
                                targetStatus: 'Additional Information Requested',
                              });
                            }}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Request Info
                          </button>
                        )}
                        {allowed.includes('Approved') && (
                          <button
                            type="button"
                            onClick={() => runImmediate(app.applicationId, 'Approved')}
                            className="obrc-btn obrc-btn-primary obrc-btn-sm"
                          >
                            Approve (Draft)
                          </button>
                        )}
                        {allowed.includes('Declined') && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalNote('');
                              setModalError(null);
                              setPendingAction({
                                id: app.applicationId,
                                name: app.fullName,
                                targetStatus: 'Declined',
                              });
                            }}
                            className="obrc-btn obrc-btn-danger obrc-btn-sm"
                          >
                            Decline
                          </button>
                        )}
                        {linkedAmb && (
                          <Link
                            href={`/staff/ambassadors?edit=${encodeURIComponent(linkedAmb.id)}`}
                            prefetch={false}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Edit / Publish
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(pendingAction)}
        title={
          pendingAction?.targetStatus === 'Declined'
            ? 'Decline Ambassador Application'
            : 'Request Additional Information'
        }
        message={
          pendingAction
            ? `Record "${pendingAction.targetStatus}" for ${pendingAction.name} (${pendingAction.id}).`
            : ''
        }
        confirmLabel={
          pendingAction?.targetStatus === 'Declined' ? 'Confirm Decline' : 'Send Request'
        }
        danger={pendingAction?.targetStatus === 'Declined'}
        requireNote
        noteValue={modalNote}
        onChangeNote={(val) => {
          setModalNote(val);
          if (modalError) setModalError(null);
        }}
        noteError={modalError}
        onConfirm={confirmPending}
        onCancel={() => {
          setPendingAction(null);
          setModalNote('');
          setModalError(null);
        }}
      />
    </div>
  );
}
