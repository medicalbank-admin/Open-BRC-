'use client';

import React from 'react';
import Link from 'next/link';
import {
  AmbassadorApplication,
  ApplicationStatus,
  MEMBERSHIP_CATEGORIES,
  MembershipApplication,
} from '@/lib/types';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';

function getCategoryLabel(id: string): string {
  return MEMBERSHIP_CATEGORIES.find((c) => c.id === id)?.label || id;
}

interface AdminMembershipTableProps {
  applications: MembershipApplication[];
  onQuickStatus: (id: string, status: ApplicationStatus) => void;
}

export function AdminMembershipTable({
  applications,
  onQuickStatus,
}: AdminMembershipTableProps) {
  if (applications.length === 0) {
    return (
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555]">
        No submitted membership applications match the current filters.
      </div>
    );
  }

  return (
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
            <th className="w-[240px]">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app.id}>
              <td className="font-semibold tabular-nums whitespace-nowrap">
                <Link
                  href={`/staff/community/applications/${encodeURIComponent(app.applicationId)}`}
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
              <td className="whitespace-nowrap">{getCategoryLabel(app.category)}</td>
              <td>
                <ApplicationStatusBadge status={app.status} />
              </td>
              <td className="tabular-nums whitespace-nowrap">{app.submittedAt || app.updatedAt}</td>
              <td>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/staff/community/applications/${encodeURIComponent(app.applicationId)}`}
                    className="obrc-btn obrc-btn-sm"
                  >
                    View
                  </Link>
                  {app.status !== 'Approved' && app.status !== 'Declined' && app.status !== 'Withdrawn' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onQuickStatus(app.applicationId, 'Under Review')}
                        className="obrc-btn obrc-btn-sm"
                      >
                        Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onQuickStatus(app.applicationId, 'Additional Information Requested')
                        }
                        className="obrc-btn obrc-btn-sm"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickStatus(app.applicationId, 'Approved')}
                        className="obrc-btn obrc-btn-primary obrc-btn-sm"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickStatus(app.applicationId, 'Declined')}
                        className="obrc-btn obrc-btn-danger obrc-btn-sm"
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface AdminAmbassadorTableProps {
  applications: AmbassadorApplication[];
  onQuickStatus: (id: string, status: ApplicationStatus) => void;
  onApproveAmbassador: (id: string) => void;
}

export function AdminAmbassadorTable({
  applications,
  onQuickStatus,
  onApproveAmbassador,
}: AdminAmbassadorTableProps) {
  if (applications.length === 0) {
    return (
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555]">
        No submitted ambassador applications match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="obrc-table text-[12px]">
        <thead>
          <tr>
            <th className="w-[54px]">Photo</th>
            <th className="w-[155px]">Application ID</th>
            <th>Applicant</th>
            <th>Institution</th>
            <th>Professional designation</th>
            <th>Ambassador category</th>
            <th>Region</th>
            <th>Proposed Region / Scope</th>
            <th>Status</th>
            <th>Submitted</th>
            <th className="w-[240px]">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app.id}>
              <td>
                <div className="w-[38px] h-[38px] border border-[#D7DBE0] bg-[#F7F8FA] flex items-center justify-center overflow-hidden">
                  {app.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={app.photoUrl}
                      alt={app.photoAlt || `Photo of ${app.fullName}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[10px] text-[#555555]">N/A</span>
                  )}
                </div>
              </td>
              <td className="font-semibold tabular-nums whitespace-nowrap">
                <Link
                  href={`/staff/community/applications/${encodeURIComponent(app.applicationId)}`}
                  className="obrc-link"
                >
                  {app.applicationId}
                </Link>
              </td>
              <td>
                <div className="font-semibold">{app.fullName}</div>
                <div className="text-[#555555]">{app.country}</div>
              </td>
              <td>{app.affiliation}</td>
              <td>{app.position}</td>
              <td>{({student:'Student Ambassador',research:'Research Ambassador',regional:'Regional Ambassador',institutional:'Institutional Ambassador'} as const)[app.ambassadorType || 'research']}</td>
              <td>{app.region || '—'}</td>
              <td>{app.proposedScope}</td>
              <td>
                <ApplicationStatusBadge status={app.status} />
              </td>
              <td className="tabular-nums whitespace-nowrap">{app.submittedAt || app.updatedAt}</td>
              <td>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/staff/community/applications/${encodeURIComponent(app.applicationId)}`}
                    className="obrc-btn obrc-btn-sm"
                  >
                    View
                  </Link>
                  {app.status !== 'Approved' && app.status !== 'Declined' && app.status !== 'Withdrawn' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onQuickStatus(app.applicationId, 'Under Review')}
                        className="obrc-btn obrc-btn-sm"
                      >
                        Under Review
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onQuickStatus(app.applicationId, 'Additional Information Requested')
                        }
                        className="obrc-btn obrc-btn-sm"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        onClick={() => onApproveAmbassador(app.applicationId)}
                        className="obrc-btn obrc-btn-primary obrc-btn-sm"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickStatus(app.applicationId, 'Declined')}
                        className="obrc-btn obrc-btn-danger obrc-btn-sm"
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
