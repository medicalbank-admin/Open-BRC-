'use client';

import React, { useMemo, useState } from 'react';
import { getAuditLog } from '@/lib/community-api';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';

export function StaffAuditLogView() {
  const { staffUser, staffRole, hydrated, auditLog } = useApp();

  const [entityType, setEntityType] = useState('all');
  const [action, setAction] = useState('');
  const [actor, setActor] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [q, setQ] = useState('');

  const entityTypes = useMemo(() => {
    const set = new Set<string>();
    for (const entry of auditLog) {
      set.add(entry.entityType || 'record');
    }
    return Array.from(set).sort();
  }, [auditLog]);

  const rows = useMemo(() => {
    if (!staffUser || !staffRole) return [];
    return getAuditLog(
      auditLog,
      { entityType, action, actor, dateFrom, dateTo, q },
      staffUser
    );
  }, [auditLog, entityType, action, actor, dateFrom, dateTo, q, staffUser, staffRole]);

  if (!hydrated) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading…</div>;
  }
  if (!staffUser || !staffRole) {
    return <StaffPlainNotFound />;
  }

  return (
    <div className="obrc-container py-6 space-y-4">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] font-bold text-[#1A1A1A]">Audit Log</h1>
        <p className="text-[13px] text-[#555555]">
          Chronological record of repository, manuscript submission, membership, ambassador,
          and governance actions performed in this workspace.
        </p>
      </div>

      {/* Filter bar */}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-[12px]">
        <div className="lg:col-span-2">
          <label htmlFor="aud-q" className="block font-bold mb-1">
            Search details or ID
          </label>
          <input
            id="aud-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Entity ID, details, note"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="aud-entity" className="block font-bold mb-1">
            Entity type
          </label>
          <select
            id="aud-entity"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="obrc-select w-full h-[32px]"
          >
            <option value="all">All types</option>
            {entityTypes.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="aud-action" className="block font-bold mb-1">
            Action contains
          </label>
          <input
            id="aud-action"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder="e.g., Published"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div>
          <label htmlFor="aud-actor" className="block font-bold mb-1">
            Actor contains
          </label>
          <input
            id="aud-actor"
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            placeholder="Staff or author name"
            className="obrc-input w-full h-[32px]"
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="aud-from" className="block font-bold mb-1">
              From
            </label>
            <input
              id="aud-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="obrc-input w-full h-[32px]"
            />
          </div>
          <div className="flex-1 min-w-0">
            <label htmlFor="aud-to" className="block font-bold mb-1">
              To
            </label>
            <input
              id="aud-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="obrc-input w-full h-[32px]"
            />
          </div>
        </div>
      </div>

      <div className="text-[12px] text-[#555555]">
        Showing <strong className="text-[#1A1A1A]">{rows.length}</strong> of{' '}
        <strong className="text-[#1A1A1A]">{auditLog.length}</strong> audit entries.
      </div>

      {rows.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] text-[#555555]">
          No audit log entries match the active filters.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[140px]">Timestamp</th>
                <th className="w-[180px]">Actor &amp; Role</th>
                <th className="w-[190px]">Action</th>
                <th className="w-[155px]">Entity Type</th>
                <th className="w-[145px]">Entity ID</th>
                <th>Details</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <td className="tabular-nums whitespace-nowrap">{entry.timestamp}</td>
                  <td>
                    <div className="font-semibold">{entry.actorName}</div>
                    <div className="text-[11px] text-[#555555]">{entry.actorRole}</div>
                  </td>
                  <td className="font-semibold">{entry.action}</td>
                  <td>
                    <code className="text-[11px]">{entry.entityType || 'record'}</code>
                  </td>
                  <td className="tabular-nums whitespace-nowrap">
                    <code className="text-[11px]">
                      {entry.entityId || entry.targetObrcId || '—'}
                    </code>
                  </td>
                  <td>{entry.details}</td>
                  <td className="text-[#555555]">{entry.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
