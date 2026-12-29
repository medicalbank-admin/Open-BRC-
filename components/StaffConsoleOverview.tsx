'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { staffGetOverview } from '@/lib/community-api';
import { APPLICATION_STATUSES, SUBMISSION_STATUSES } from '@/lib/types';
import { useApp } from './AppContext';

export function StaffConsoleOverview() {
  const {
    records,
    submissions,
    auditLog,
    members,
    ambassadors,
    advisors,
    membershipApplications,
    ambassadorApplications,
    staffUser,
    staffRole,
    resetAllDemoData,
  } = useApp();

  const overview = useMemo(() => {
    if (!staffUser || !staffRole) return null;
    return staffGetOverview(
      {
        records,
        submissions,
        membershipApplications,
        ambassadorApplications,
        ambassadors,
        advisors,
        members,
        auditLog,
      },
      staffUser
    );
  }, [
    records,
    submissions,
    membershipApplications,
    ambassadorApplications,
    ambassadors,
    advisors,
    members,
    auditLog,
    staffUser,
    staffRole,
  ]);

  if (!overview) return null;

  return (
    <div className="obrc-container py-6 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#D7DBE0] pb-3">
        <div>
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A]">
            OBRC Staff Console — Overview
          </h1>
          <p className="text-[13px] text-[#555555]">
            Signed in as <strong>{staffUser?.name}</strong> ({staffRole}). Every metric
            links directly to its corresponding filtered queue.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAllDemoData}
          className="obrc-btn obrc-btn-sm"
        >
          Reset demo data
        </button>
      </div>

      {/* Row 1: Records + Community summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section>
          <h2 className="text-[17px] font-bold mb-2">Public Repository Records</h2>
          <table className="obrc-table text-[13px]">
            <thead>
              <tr>
                <th>Record class</th>
                <th className="w-[90px] text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-bold">
                  <Link href="/staff/records" className="obrc-link">
                    Total published records
                  </Link>
                </td>
                <td className="text-right font-bold tabular-nums">
                  {overview.recordCounts.total}
                </td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/records" className="obrc-link">
                    All records (including drafts/unpublished)
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.recordCounts.allStatuses}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/records" className="obrc-link">
                    Registered Protocols
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.recordCounts.protocol}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/records" className="obrc-link">
                    Manuscripts
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.recordCounts.manuscript}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/records" className="obrc-link">
                    Journal Publications (external)
                  </Link>
                </td>
                <td className="text-right tabular-nums">
                  {overview.recordCounts.journal_publication}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="text-[17px] font-bold mb-2">Community &amp; Governance Directory</h2>
          <table className="obrc-table text-[13px]">
            <thead>
              <tr>
                <th>Directory segment</th>
                <th className="w-[90px] text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <Link href="/staff/membership-applications?status=Approved" prefetch={false} className="obrc-link">
                    Approved members
                  </Link>
                </td>
                <td className="text-right font-bold tabular-nums">{overview.membersTotal}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/ambassadors?published=published" prefetch={false} className="obrc-link">
                    Published ambassadors
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.publishedAmbassadors}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/ambassadors?active=active" prefetch={false} className="obrc-link">
                    Active ambassadors
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.activeAmbassadors}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/ambassadors?published=unpublished" prefetch={false} className="obrc-link">
                    Unpublished ambassadors
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.unpublishedAmbassadors}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/advisors?roleType=honorary_advisor&published=published" prefetch={false} className="obrc-link">
                    Published honorary advisors
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.publishedAdvisors}</td>
              </tr>
              <tr>
                <td>
                  <Link href="/staff/advisors?roleType=president&published=published" prefetch={false} className="obrc-link">
                    Published presidents
                  </Link>
                </td>
                <td className="text-right tabular-nums">{overview.publishedPresidents}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      {/* Row 2: Queues by status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section>
          <h2 className="text-[17px] font-bold mb-2">Manuscript Submissions</h2>
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th>Status</th>
                <th className="w-[70px] text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              {SUBMISSION_STATUSES.map((st) => (
                <tr key={st}>
                  <td>
                    <Link
                      href={`/staff/submissions?status=${encodeURIComponent(st)}`}
                      prefetch={false}
                      className="obrc-link"
                    >
                      {st}
                    </Link>
                  </td>
                  <td className="text-right tabular-nums font-semibold">
                    {overview.submissionStatuses[st]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="text-[17px] font-bold mb-2">Membership Applications</h2>
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th>Status</th>
                <th className="w-[70px] text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              {APPLICATION_STATUSES.map((st) => (
                <tr key={st}>
                  <td>
                    <Link
                      href={`/staff/membership-applications?status=${encodeURIComponent(st)}`}
                      prefetch={false}
                      className="obrc-link"
                    >
                      {st}
                    </Link>
                  </td>
                  <td className="text-right tabular-nums font-semibold">
                    {overview.memByStatus[st]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="text-[17px] font-bold mb-2">Ambassador Applications</h2>
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th>Status</th>
                <th className="w-[70px] text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              {APPLICATION_STATUSES.map((st) => (
                <tr key={st}>
                  <td>
                    <Link
                      href={`/staff/ambassador-applications?status=${encodeURIComponent(st)}`}
                      prefetch={false}
                      className="obrc-link"
                    >
                      {st}
                    </Link>
                  </td>
                  <td className="text-right tabular-nums font-semibold">
                    {overview.ambByStatus[st]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Recent Audit Activity */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <h2 className="text-[17px] font-bold">Recent Activity (last 10 actions)</h2>
          <Link href="/staff/audit-log" className="obrc-link text-[13px]">
            View full audit log &raquo;
          </Link>
        </div>
        {overview.recentAudit.length === 0 ? (
          <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px] text-[#555555]">
            No recent activity recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="obrc-table text-[12px]">
              <thead>
                <tr>
                  <th className="w-[140px]">Timestamp</th>
                  <th className="w-[180px]">Actor</th>
                  <th className="w-[210px]">Action</th>
                  <th className="w-[145px]">Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {overview.recentAudit.map((entry) => (
                  <tr key={entry.id}>
                    <td className="tabular-nums whitespace-nowrap">{entry.timestamp}</td>
                    <td>{entry.actorName}</td>
                    <td className="font-semibold">{entry.action}</td>
                    <td className="tabular-nums whitespace-nowrap">
                      {entry.entityId || entry.targetObrcId || '—'}
                    </td>
                    <td>{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
