'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from './AppContext';

type RepositoryRecord = {
  id: string;
  obrc_id: string;
  title: string;
  record_type: string;
  doi: string | null;
  is_public: boolean;
  published_at: string | null;
  retracted_at: string | null;
  retraction_reason: string | null;
  created_at: string;
};

type ActionState = { record: RepositoryRecord; action: 'retract' | 'delete' } | null;

export function RepositoryModeration() {
  const { records: localRecords } = useApp();
  const [syncing, setSyncing] = useState(false);
  const [records, setRecords] = useState<RepositoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionState, setActionState] = useState<ActionState>(null);
  const [reason, setReason] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/staff/repository-records', { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to load repository records.');
      setRecords(Array.isArray(payload.records) ? payload.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load repository records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadRecords(); }, [loadRecords]);

  const syncLocalRecords = async () => {
    const published = localRecords.filter((record) => record.status === 'published');
    if (published.length === 0) {
      setError('There are no published local records available to sync.');
      return;
    }
    setSyncing(true);
    setError('');
    try {
      const response = await fetch('/api/staff/repository-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync', records: published }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to sync local records.');
      await loadRecords();
      setNotice('Synced ' + (payload.synced || 0) + ' new published records. Previously moderated records were not re-imported.');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync local records.');
    } finally {
      setSyncing(false);
    }
  };

  const beginAction = (record: RepositoryRecord, action: 'retract' | 'delete') => {
    setReason('');
    setConfirmation('');
    setActionState({ record, action });
  };

  const submitAction = async () => {
    if (!actionState) return;
    if (actionState.action === 'retract' && !reason.trim()) {
      setError('Please provide a reason for retraction.');
      return;
    }
    if (actionState.action === 'delete' && confirmation.trim() !== actionState.record.obrc_id) {
      setError('The confirmation must exactly match the OBRC record ID.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/staff/repository-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordId: actionState.record.id,
          action: actionState.action,
          reason: reason.trim(),
          confirmation: confirmation.trim(),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'The repository action could not be completed.');
      setActionState(null);
      await loadRecords();
      setNotice(actionState.action === 'retract' ? actionState.record.obrc_id + ' has been retracted from the public repository.' : actionState.record.obrc_id + ' has been permanently deleted from the repository.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The repository action could not be completed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mb-7 border-b border-[#D7DBE0] pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="text-[18px] font-bold text-[#183B2A]">Published repository records</h2>
          <p className="text-[13px] text-[#5C665F] mt-1">
            Manage records stored in Supabase. Retraction removes public access; permanent deletion removes the repository record.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void syncLocalRecords()} disabled={syncing || loading} className="obrc-btn obrc-btn-sm">
            {syncing ? 'Syncing…' : 'Sync published local records (' + localRecords.filter((record) => record.status === 'published').length + ')'}
          </button>
          <button type="button" onClick={() => void loadRecords()} disabled={loading || syncing} className="obrc-btn obrc-btn-sm">
            {loading ? 'Refreshing…' : 'Refresh records'}
          </button>
        </div>
      </div>

      {notice && !actionState && <p role="status" className="mb-3 text-[13px] text-[#24633D]">{notice}</p>}
      {error && !actionState && (
        <p role="alert" className="mb-3 text-[13px] text-[#9B2525]">{error}</p>
      )}

      {loading ? (
        <p className="py-5 text-[13px] text-[#626B65]">Loading persistent repository records…</p>
      ) : records.length === 0 ? (
        <p className="py-5 text-[13px] text-[#626B65]">No database-backed repository records were found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="obrc-table text-[12px]">
            <thead>
              <tr>
                <th className="whitespace-nowrap">OBRC ID</th>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th className="whitespace-nowrap">Released</th>
                <th className="min-w-[190px]">Admin actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id}>
                  <td className="font-semibold whitespace-nowrap">{record.obrc_id}</td>
                  <td className="min-w-[220px]">{record.title}</td>
                  <td>{record.record_type}</td>
                  <td>
                    {record.is_public
                      ? <span className="font-semibold text-[#24633D]">Public</span>
                      : <span className="font-semibold text-[#8A5A16]">Retracted / private</span>}
                  </td>
                  <td className="whitespace-nowrap">{record.published_at || '—'}</td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {record.is_public && (
                        <button type="button" onClick={() => beginAction(record, 'retract')} className="obrc-btn obrc-btn-sm">
                          Retract
                        </button>
                      )}
                      <button type="button" onClick={() => beginAction(record, 'delete')} className="obrc-btn obrc-btn-danger obrc-btn-sm">
                        Delete permanently
                      </button>
                    </div>
                    {!record.is_public && record.retraction_reason && (
                      <p className="mt-1 max-w-[260px] text-[11px] text-[#626B65]">
                        Reason: {record.retraction_reason}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {actionState && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="repository-action-title" className="w-full max-w-[520px] bg-white p-5 shadow-2xl">
            <h3 id="repository-action-title" className="text-[18px] font-bold text-[#183B2A]">
              {actionState.action === 'retract' ? 'Retract repository record' : 'Permanently delete repository record'}
            </h3>
            <p className="mt-2 text-[13px] text-[#4D5750]">
              <strong>{actionState.record.obrc_id}</strong> — {actionState.record.title}
            </p>
            {actionState.action === 'retract' ? (
              <>
                <p className="mt-3 text-[13px] text-[#4D5750]">
                  The record will no longer be publicly available. Its repository entry and manuscript submission files will be retained.
                </p>
                <label htmlFor="repository-retraction-reason" className="mt-4 block text-[12px] font-semibold">Reason for retraction (required)</label>
                <textarea id="repository-retraction-reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={4} maxLength={4000} className="obrc-input mt-1 w-full" placeholder="Enter the reason that should be retained in the moderation history." />
              </>
            ) : (
              <>
                <p className="mt-3 text-[13px] text-[#9B2525]">
                  This permanently removes the repository record. The associated manuscript submission and its uploaded files are not deleted by this action. This cannot be undone from the dashboard.
                </p>
                <label htmlFor="repository-delete-confirmation" className="mt-4 block text-[12px] font-semibold">
                  Type <span className="font-mono">{actionState.record.obrc_id}</span> to confirm
                </label>
                <input id="repository-delete-confirmation" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="obrc-input mt-1 w-full" autoComplete="off" />
                <label htmlFor="repository-delete-reason" className="mt-3 block text-[12px] font-semibold">Administrative note (optional)</label>
                <textarea id="repository-delete-reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={2} maxLength={4000} className="obrc-input mt-1 w-full" />
              </>
            )}
            {error && <p role="alert" className="mt-3 text-[13px] text-[#9B2525]">{error}</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setActionState(null)} disabled={saving} className="obrc-btn obrc-btn-sm">Cancel</button>
              <button type="button" onClick={() => void submitAction()} disabled={saving || (actionState.action === 'delete' && confirmation.trim() !== actionState.record.obrc_id) || (actionState.action === 'retract' && !reason.trim())} className="obrc-btn obrc-btn-danger obrc-btn-sm">
                {saving ? 'Processing…' : actionState.action === 'retract' ? 'Confirm retraction' : 'Delete permanently'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
