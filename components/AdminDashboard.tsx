'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  EditorialStatus,
  ObrcRecord,
  RecordState,
  STATUS_LABELS,
} from '@/lib/types';
import { useApp } from './AppContext';
import { StateBadge, StatusBadge } from './StateBadge';
import { AdminRecordForm } from './AdminRecordForm';
import { AdminSubmissionsQueue } from './AdminSubmissionsQueue';
import { EditorialWorkflowPanel } from './EditorialWorkflowPanel';
import { FileManagerModal } from './FileManagerModal';
import { RepositoryModeration } from './RepositoryModeration';
import { StaffPlainNotFound } from './StaffShell';

type AdminTab =
  | 'overview'
  | 'submissions'
  | 'records'
  | 'create_manuscript'
  | 'create_journal'
  | 'audit';

export function AdminDashboard({ defaultTab = 'overview' }: { defaultTab?: AdminTab }) {
  const {
    staffRole,
    staffUser,
    records,
    submissions,
    auditLog,
    updateWorkflow,
    resetAllDemoData,
    showNotice,
  } = useApp();
  const searchParams = useSearchParams();
  const editParam = searchParams.get('edit');
  const tabParam = searchParams.get('tab');

  const urlEditRecord = useMemo(() => {
    if (!editParam) return undefined;
    const found = records.find(
      (r) => r.obrcId.toUpperCase() === editParam.toUpperCase()
    );
    if (
      found &&
      (found.state === 'manuscript' || found.state === 'journal_publication')
    ) {
      return found;
    }
    return undefined;
  }, [editParam, records]);

  const urlTab: AdminTab | null =
    tabParam === 'submissions' ||
    tabParam === 'records' ||
    tabParam === 'audit' ||
    tabParam === 'overview' ||
    tabParam === 'create_manuscript' ||
    tabParam === 'create_journal'
      ? tabParam
      : null;

  const [manualTab, setManualTab] = useState<AdminTab | null>(null);
  const [manualEditingRecord, setManualEditingRecord] = useState<ObrcRecord | null | undefined>(
    undefined
  );
  const [tableQuery, setTableQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<'all' | RecordState>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | EditorialStatus>('all');
  const [workflowTargetId, setWorkflowTargetId] = useState<string | null>(null);
  const [fileTargetId, setFileTargetId] = useState<string | null>(null);

  const editingRecord =
    manualEditingRecord === undefined ? urlEditRecord : manualEditingRecord || undefined;
  const tab: AdminTab =
    manualTab ??
    (urlEditRecord
      ? urlEditRecord.state === 'journal_publication'
        ? 'create_journal'
        : 'create_manuscript'
      : urlTab ?? defaultTab);

  const setTab = (next: AdminTab) => setManualTab(next);
  const setEditingRecord = (rec: ObrcRecord | undefined) =>
    setManualEditingRecord(rec ?? null);

  const metrics = useMemo(() => {
    const m = {
      total: records.length,
      protocol: 0,
      manuscript: 0,
      journal_publication: 0,
      draft: 0,
      under_review: 0,
      accepted: 0,
      published: 0,
      withdrawn: 0,
    };
    for (const r of records) {
      m[r.state] += 1;
      if (r.status === 'draft') m.draft += 1;
      if (r.status === 'under_review') m.under_review += 1;
      if (r.status === 'accepted') m.accepted += 1;
      if (r.status === 'published') m.published += 1;
      if (r.status === 'withdrawn') m.withdrawn += 1;
    }
    return m;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        if (stateFilter !== 'all' && r.state !== stateFilter) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (q) {
          const hay = `${r.obrcId} ${r.title} ${r.authors.map((a) => a.name).join(' ')} ${
            r.doi || ''
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [records, tableQuery, stateFilter, statusFilter]);

  const workflowTarget = workflowTargetId
    ? records.find((r) => r.obrcId === workflowTargetId)
    : undefined;
  const fileTarget = fileTargetId
    ? records.find((r) => r.obrcId === fileTargetId)
    : undefined;

  if (staffRole !== 'admin' && staffRole !== 'editor') {
    return <StaffPlainNotFound />;
  }

  const handleWithdraw = (rec: ObrcRecord) => {
    updateWorkflow(rec.obrcId, {
      status: 'withdrawn',
      withdrawnReason: `Withdrawn by ${staffUser?.name || 'repository curation desk'} on ${new Date()
        .toISOString()
        .slice(0, 10)}.`,
    });
    showNotice(`Record ${rec.obrcId} marked as withdrawn.`);
  };

  return (
    <div className="obrc-container py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#D7DBE0] pb-3 mb-4">
        <div>
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A]">
            Records Management
          </h1>
          <p className="text-[13px] text-[#555555]">
            Signed in as <strong>{staffUser?.name}</strong> ({staffRole}). Archive and curate
            Manuscripts and external Journal Publication links.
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

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap border-b border-[#D7DBE0] mb-5"
      >
        {(
          [
            { key: 'overview', label: 'Overview' },
            { key: 'submissions', label: `Submissions Queue (${submissions.length})` },
            { key: 'records', label: `Records Management (${records.length})` },
            {
              key: 'create_manuscript',
              label:
                editingRecord?.state === 'manuscript'
                  ? `Edit Manuscript (${editingRecord.obrcId})`
                  : 'Create Manuscript',
            },
            {
              key: 'create_journal',
              label:
                editingRecord?.state === 'journal_publication'
                  ? `Edit External Article (${editingRecord.obrcId})`
                  : 'Archive External Article',
            },
            { key: 'audit', label: `Audit Log (${auditLog.length})` },
          ] as { key: AdminTab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => {
              if (t.key === 'create_manuscript' && editingRecord?.state !== 'manuscript') {
                setEditingRecord(undefined);
              }
              if (t.key === 'create_journal' && editingRecord?.state !== 'journal_publication') {
                setEditingRecord(undefined);
              }
              setTab(t.key);
            }}
            className={`px-3.5 py-2 text-[13px] font-semibold border border-b-0 mr-1 cursor-pointer ${
              tab === t.key
                ? 'bg-white border-[#244B73] text-[#1A1A1A] -mb-px pb-[9px]'
                : 'bg-[#F7F8FA] border-[#D7DBE0] text-[#1A5FB4] hover:bg-[#E8EEF5]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <section>
            <h2 className="text-[18px] font-bold mb-2">Repository &amp; Workflow Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <table className="obrc-table">
                <thead>
                  <tr>
                    <th>Record class</th>
                    <th className="w-[100px] text-right">Count</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-bold">Total records (all statuses)</td>
                    <td className="text-right font-bold tabular-nums">{metrics.total}</td>
                  </tr>
                  <tr>
                    <td>Registered Protocols</td>
                    <td className="text-right tabular-nums">{metrics.protocol}</td>
                  </tr>
                  <tr>
                    <td>Manuscripts</td>
                    <td className="text-right tabular-nums">{metrics.manuscript}</td>
                  </tr>
                  <tr>
                    <td>Journal Publications (external)</td>
                    <td className="text-right tabular-nums">{metrics.journal_publication}</td>
                  </tr>
                </tbody>
              </table>

              <table className="obrc-table">
                <thead>
                  <tr>
                    <th>Editorial status</th>
                    <th className="w-[100px] text-right">Count</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Drafts</td>
                    <td className="text-right tabular-nums">{metrics.draft}</td>
                  </tr>
                  <tr>
                    <td>Under review</td>
                    <td className="text-right tabular-nums">{metrics.under_review}</td>
                  </tr>
                  <tr>
                    <td>Accepted</td>
                    <td className="text-right tabular-nums">{metrics.accepted}</td>
                  </tr>
                  <tr>
                    <td>Published</td>
                    <td className="text-right tabular-nums">{metrics.published}</td>
                  </tr>
                  <tr>
                    <td>Withdrawn</td>
                    <td className="text-right tabular-nums">{metrics.withdrawn}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-[18px] font-bold mb-2">Manuscript Submission Intake</h2>
            <table className="obrc-table max-w-[680px]">
              <thead>
                <tr>
                  <th>Queue segment</th>
                  <th className="w-[100px] text-right">Count</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-bold">Total manuscript submissions</td>
                  <td className="text-right font-bold tabular-nums">{submissions.length}</td>
                </tr>
                <tr>
                  <td>Awaiting screening / Submitted</td>
                  <td className="text-right tabular-nums">
                    {submissions.filter((s) => s.status === 'Submitted' || s.status === 'Editorial Screening').length}
                  </td>
                </tr>
                <tr>
                  <td>Under deposit review</td>
                  <td className="text-right tabular-nums">
                    {submissions.filter((s) => s.status === 'Under Review').length}
                  </td>
                </tr>
                <tr>
                  <td>Revision requested</td>
                  <td className="text-right tabular-nums">
                    {submissions.filter((s) => s.status === 'Revision Requested').length}
                  </td>
                </tr>
                <tr>
                  <td className="font-semibold text-[#1A4324]">Accepted (ready to publish)</td>
                  <td className="text-right font-bold tabular-nums text-[#1A4324]">
                    {submissions.filter((s) => s.status === 'Accepted').length}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('submissions')}
              className="obrc-btn obrc-btn-primary"
            >
              Open Submissions Queue ({submissions.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingRecord(undefined);
                setTab('create_manuscript');
              }}
              className="obrc-btn"
            >
              Create Manuscript
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingRecord(undefined);
                setTab('create_journal');
              }}
              className="obrc-btn"
            >
              Create Journal Publication
            </button>
            <button
              type="button"
              onClick={() => setTab('records')}
              className="obrc-btn"
            >
              Open Records Management
            </button>
          </section>
        </div>
      )}

      {/* Submissions Queue Tab */}
      {tab === 'submissions' && <AdminSubmissionsQueue />}

      {/* Records Management Tab */}
      {tab === 'records' && (
        <div className="space-y-4">
          {staffRole === 'admin' && <RepositoryModeration />}
          <div className="flex flex-wrap items-end gap-3 border border-[#D7DBE0] bg-[#F7F8FA] p-3">
            <div className="flex-1 min-w-[220px]">
              <label htmlFor="admin-rec-search" className="block text-[12px] font-bold mb-1">
                Search records
              </label>
              <input
                id="admin-rec-search"
                type="search"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Filter by ID, title, author, or DOI"
                className="obrc-input w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="admin-state-filter" className="block text-[12px] font-bold mb-1">
                State
              </label>
              <select
                id="admin-state-filter"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value as 'all' | RecordState)}
                className="obrc-select text-[13px]"
              >
                <option value="all">All states</option>
                <option value="protocol">Registered Protocol</option>
                <option value="manuscript">Manuscript</option>
                <option value="journal_publication">Journal Publication (external)</option>
              </select>
            </div>
            <div>
              <label htmlFor="admin-status-filter" className="block text-[12px] font-bold mb-1">
                Status
              </label>
              <select
                id="admin-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | EditorialStatus)}
                className="obrc-select text-[13px]"
              >
                <option value="all">All statuses</option>
                {(
                  [
                    'draft',
                    'submitted',
                    'under_review',
                    'revision_requested',
                    'accepted',
                    'published',
                    'withdrawn',
                  ] as EditorialStatus[]
                ).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="obrc-table text-[12px]">
              <thead>
                <tr>
                  <th className="w-[105px]">OBRC ID</th>
                  <th>Title</th>
                  <th className="w-[140px]">State</th>
                  <th className="w-[125px]">Status</th>
                  <th className="w-[140px]">First Author</th>
                  <th className="w-[95px]">Updated</th>
                  <th className="w-[240px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((rec) => (
                  <tr key={rec.obrcId}>
                    <td className="tabular-nums font-semibold whitespace-nowrap">
                      {rec.obrcId}
                    </td>
                    <td>
                      <Link
                        href={`/records/${encodeURIComponent(rec.obrcId)}`}
                        className="obrc-link font-semibold"
                      >
                        {rec.title}
                      </Link>
                    </td>
                    <td>
                      <StateBadge state={rec.state} />
                    </td>
                    <td>
                      <StatusBadge status={rec.status} />
                    </td>
                    <td>{rec.authors[0]?.name || '—'}</td>
                    <td className="tabular-nums whitespace-nowrap">{rec.updatedAt}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        <Link
                          href={`/records/${encodeURIComponent(rec.obrcId)}`}
                          className="obrc-btn obrc-btn-sm"
                        >
                          View
                        </Link>
                        {rec.state !== 'protocol' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRecord(rec);
                              setTab(
                                rec.state === 'journal_publication'
                                  ? 'create_journal'
                                  : 'create_manuscript'
                              );
                            }}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setFileTargetId(rec.obrcId)}
                          className="obrc-btn obrc-btn-sm"
                        >
                          Files ({rec.files.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setWorkflowTargetId(rec.obrcId)}
                          className="obrc-btn obrc-btn-sm"
                        >
                          Workflow
                        </button>
                        {rec.status !== 'withdrawn' && rec.status !== 'published' && (
                          <button
                            type="button"
                            onClick={() => handleWithdraw(rec)}
                            className="obrc-btn obrc-btn-danger obrc-btn-sm"
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-6 text-[#555555]">
                      No records match the active filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Manuscript */}
      {tab === 'create_manuscript' && (
        <AdminRecordForm
          key={`manuscript-${editingRecord?.state === 'manuscript' ? editingRecord.obrcId : 'new'}`}
          mode="manuscript"
          editingRecord={editingRecord?.state === 'manuscript' ? editingRecord : undefined}
          onSaved={() => {
            setEditingRecord(undefined);
            setTab('records');
          }}
          onCancel={() => {
            setEditingRecord(undefined);
            setTab('records');
          }}
        />
      )}

      {/* Create / Edit Journal Publication */}
      {tab === 'create_journal' && (
        <AdminRecordForm
          key={`journal-${editingRecord?.state === 'journal_publication' ? editingRecord.obrcId : 'new'}`}
          mode="journal_publication"
          editingRecord={
            editingRecord?.state === 'journal_publication' ? editingRecord : undefined
          }
          onSaved={() => {
            setEditingRecord(undefined);
            setTab('records');
          }}
          onCancel={() => {
            setEditingRecord(undefined);
            setTab('records');
          }}
        />
      )}

      {/* Audit Log Tab */}
      {tab === 'audit' && (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="w-[140px]">Timestamp</th>
                <th className="w-[170px]">Actor</th>
                <th className="w-[80px]">Role</th>
                <th className="w-[160px]">Action</th>
                <th className="w-[110px]">Record</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLog.map((entry) => (
                <tr key={entry.id}>
                  <td className="tabular-nums whitespace-nowrap">{entry.timestamp}</td>
                  <td>{entry.actorName}</td>
                  <td className="uppercase">{entry.actorRole}</td>
                  <td className="font-mono text-[11px]">{entry.action}</td>
                  <td className="tabular-nums">
                    {entry.targetObrcId ? (
                      <Link
                        href={`/records/${encodeURIComponent(entry.targetObrcId)}`}
                        className="obrc-link"
                      >
                        {entry.targetObrcId}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {workflowTarget && (
        <EditorialWorkflowPanel
          record={workflowTarget}
          onClose={() => setWorkflowTargetId(null)}
        />
      )}

      {fileTarget && (
        <FileManagerModal
          record={fileTarget}
          onClose={() => setFileTargetId(null)}
        />
      )}
    </div>
  );
}
