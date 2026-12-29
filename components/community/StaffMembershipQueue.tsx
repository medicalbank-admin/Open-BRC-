'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { staffListMembershipApplications } from '@/lib/community-api';
import {
  ALLOWED_STAFF_APP_TRANSITIONS,
  APPLICATION_STATUSES,
  ApplicationStatus,
  MEMBERSHIP_CATEGORIES,
  MembershipCategory,
} from '@/lib/types';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';
import { ConfirmActionModal } from './ConfirmActionModal';

function categoryLabel(id: string) {
  return MEMBERSHIP_CATEGORIES.find((c) => c.id === id)?.label || id;
}

export function StaffMembershipQueue() {
  const {
    staffUser,
    staffRole,
    hydrated,
    membershipApplications,
    staffUpdateMemStatus,
    showNotice,
  } = useApp();
  const searchParams = useSearchParams();
  const initialStatus = (searchParams.get('status') || 'all') as 'all' | ApplicationStatus;

  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>(initialStatus);
  const [categoryFilter, setCategoryFilter] = useState<'all' | MembershipCategory>('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState<'recent' | 'oldest' | 'name'>('recent');
  const [q, setQ] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  // Confirm modal state for Decline / Request Info / Approve
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    name: string;
    targetStatus: ApplicationStatus;
  } | null>(null);
  const [modalNote, setModalNote] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const countries = useMemo(
    () => Array.from(new Set(membershipApplications.map((a) => a.country))).sort(),
    [membershipApplications]
  );

  const rows = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return staffListMembershipApplications(
      membershipApplications,
      {
        status: statusFilter,
        category: categoryFilter,
        country: countryFilter,
        dateFrom,
        dateTo,
        sort,
        q,
      },
      staffUser
    );
  }, [
    membershipApplications,
    statusFilter,
    categoryFilter,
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

  const runImmediate = (id: string, target: ApplicationStatus) => {
    setActionError(null);
    try {
      staffUpdateMemStatus(id, target, '');
      showNotice(`Membership application ${id} updated to ${target}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Transition failed.');
    }
  };

  const confirmPending = () => {
    if (!pendingAction) return;
    const needsNote =
      pendingAction.targetStatus === 'Declined' ||
      pendingAction.targetStatus === 'Additional Information Requested';
    if (needsNote && !modalNote.trim()) {
      setModalError('A plain decision note visible to the applicant is required.');
      return;
    }
    try {
      staffUpdateMemStatus(pendingAction.id, pendingAction.targetStatus, modalNote);
      showNotice(`Membership application ${pendingAction.id} updated to ${pendingAction.targetStatus}.`);
      setPendingAction(null);
      setModalNote('');
      setModalError(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  return (
    <div className="obrc-container py-6 space-y-4">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] font-bold text-[#1A1A1A]">Membership Applications</h1>
        <p className="text-[13px] text-[#555555]">
          Review submitted community membership applications. Approving creates or updates
          an active Member record with an <code>OBRC-MEM-YYYY-NNNN</code> ID and expiry
          date.
        </p>
      </div>

      {actionError && (
        <div role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]">
          {actionError}
        </div>
      )}

      {/* Dense filter bar */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-[12px]">
        <div className="lg:col-span-2">
          <label htmlFor="mem-q" className="block font-bold mb-1">
            Search name or ID
          </label>
          <input
            id="mem-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="OBRC-MEM-..., applicant name"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="mem-status" className="block font-bold mb-1">
            Status
          </label>
          <select
            id="mem-status"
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
          <label htmlFor="mem-cat" className="block font-bold mb-1">
            Category
          </label>
          <select
            id="mem-cat"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | MembershipCategory)}
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All categories</option>
            {MEMBERSHIP_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="mem-country" className="block font-bold mb-1">
            Country
          </label>
          <select
            id="mem-country"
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
          <label htmlFor="mem-sort" className="block font-bold mb-1">
            Sort
          </label>
          <select
            id="mem-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'recent' | 'oldest' | 'name')}
            className="obrc-select w-full h-[32px]"
          >
            <option value="recent">Most recent</option>
            <option value="oldest">Oldest</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
        <div>
          <label htmlFor="mem-from" className="block font-bold mb-1">
            Date from
          </label>
          <input
            id="mem-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="mem-to" className="block font-bold mb-1">
            Date to
          </label>
          <input
            id="mem-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="obrc-input w-full h-[32px]"
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] text-[#555555]">
          No membership applications match the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[155px]">Application ID</th>
                <th>Applicant</th>
                <th>Institution</th>
                <th>Country</th>
                <th>Category</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Updated</th>
                <th className="w-[260px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((app) => {
                const allowed = ALLOWED_STAFF_APP_TRANSITIONS[app.status] || [];
                return (
                  <tr key={app.id}>
                    <td className="font-semibold tabular-nums whitespace-nowrap">
                      <Link
                        href={`/staff/membership-applications/${encodeURIComponent(app.applicationId)}`}
                        className="obrc-link"
                      >
                        {app.applicationId}
                      </Link>
                    </td>
                    <td>
                      <div className="font-semibold">{app.fullName}</div>
                      <div className="text-[#555555]">{app.email}</div>
                    </td>
                    <td>{app.affiliation}</td>
                    <td className="whitespace-nowrap">{app.country}</td>
                    <td className="whitespace-nowrap">{categoryLabel(app.category)}</td>
                    <td>
                      <ApplicationStatusBadge status={app.status} />
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{app.submittedAt || '—'}</td>
                    <td className="tabular-nums whitespace-nowrap">{app.updatedAt}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        <Link
                          href={`/staff/membership-applications/${encodeURIComponent(app.applicationId)}`}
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
                            Approve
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
            ? 'Decline Membership Application'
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
