'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { MEMBERSHIP_CATEGORIES } from '@/lib/types';

type Application = {
  id: string;
  status: string;
  data: Record<string, any>;
  statement: string;
  notes: { id: string; text: string; visibility: string; author: string; at: string }[];
  history: { id: string; status: string; actor: string; note: string; at: string }[];
  membershipCode: string | null;
  membershipExpiresAt: string | null;
  approvalDocuments: { name: string; path: string; mimeType: string; size: number }[];
  createdAt: string;
  updatedAt: string;
};

export function StaffMembershipDetail({ id }: { id: string }) {
  const { staffUser, staffRole, hydrated, showNotice } = useApp();
  const [app, setApp] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [visibility, setVisibility] = useState<'applicant' | 'internal'>('internal');
  const [busy, setBusy] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load application.');
      setApp((result.applications || []).find((item: Application) => item.id === id) || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load application.');
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { if (staffUser && staffRole) void load(); }, [staffUser, staffRole, load]);

  const uploadApprovalDocuments = async () => {
    if (!selectedFiles.length) return;
    const formData = new FormData();
    formData.append('applicationId', id);
    selectedFiles.forEach(file => formData.append('files', file));
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications/documents', { method: 'POST', body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to upload approval documents.');
      setSelectedFiles([]);
      await load();
      showNotice('Approval documents uploaded securely.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to upload approval documents.');
    } finally { setBusy(false); }
  };

  const downloadDocument = async (index: number) => {
    try {
      const response = await fetch(`/api/membership/applications/${id}/documents?index=${index}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to download document.');
      window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to download document.');
    }
  };

  const act = async (status?: 'approved' | 'declined' | 'withdrawn') => {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(status
          ? { applicationId: id, status, note, visibility }
          : { applicationId: id, action: 'add_note', note, visibility }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update application.');
      setNote('');
      await load();
      showNotice(status ? `Membership application ${status}.` : 'Membership note saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update application.');
    } finally { setBusy(false); }
  };

  if (!hydrated || loading) return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading membership application…</div>;
  if (!staffUser || !staffRole) return <StaffPlainNotFound />;
  if (!app) return <div className="obrc-container py-8"><p className="mb-3">{error || 'Membership application not found.'}</p><Link href="/staff/membership-applications" className="obrc-link">Back to membership queue</Link></div>;

  const category = MEMBERSHIP_CATEGORIES.find(item => item.id === app.data.category)?.label || app.data.category || 'Not specified';
  return (
    <main className="obrc-container max-w-[980px] py-6 space-y-5">
      <Link href="/staff/membership-applications" className="obrc-link text-[13px]">← Back to membership applications</Link>
      <header className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] font-bold">Membership Application</h1>
        <p className="text-[13px] text-[#555555]">{app.data.fullName || 'Applicant'} · {id} · <strong className="uppercase">{app.status}</strong></p>
      </header>
      {error && <p role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] p-2 text-[13px] text-[#7A1C1C]">{error}</p>}
      <section className="border border-[#D7DBE0] p-4">
        <h2 className="font-bold mb-2">Applicant information</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          {Object.entries({ Email: app.data.email, Affiliation: app.data.affiliation, Position: app.data.position, Country: app.data.country, Category: category, ORCID: app.data.orcid, Phone: app.data.phone }).map(([label, value]) => <div key={label}><dt className="font-semibold text-[#555]">{label}</dt><dd>{value || '—'}</dd></div>)}
        </dl>
        <div className="mt-4 space-y-2 text-[13px]">
          <p><strong>Motivation</strong></p><p className="whitespace-pre-wrap">{app.data.motivation || app.statement || '—'}</p>
          <p><strong>Intended contribution</strong></p><p className="whitespace-pre-wrap">{app.data.intendedContribution || '—'}</p>
          <p><strong>Relevant experience</strong></p><p className="whitespace-pre-wrap">{app.data.relevantExperience || '—'}</p>
        </div>
      </section>
      {(app.status === 'pending' || app.approvalDocuments?.length > 0) && (
        <section className="border border-[#D7DBE0] p-4 space-y-3">
          <div>
            <h2 className="font-bold">Approval documents</h2>
            <p className="text-[12px] text-[#555555]">Attach up to three PDF, JPG or PNG files (maximum 10 MB each). The applicant can download these only after approval.</p>
          </div>
          {app.approvalDocuments?.length > 0 && (
            <ul className="space-y-2 text-[13px]">
              {app.approvalDocuments.map((doc, index) => (
                <li key={doc.path} className="flex flex-wrap items-center justify-between gap-2 border border-[#D7DBE0] p-2">
                  <span>{doc.name}</span>
                  <button type="button" onClick={() => void downloadDocument(index)} className="obrc-link">Download</button>
                </li>
              ))}
            </ul>
          )}
          {app.status === 'pending' && (app.approvalDocuments?.length || 0) < 3 && (
            <div className="space-y-2">
              <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={e => setSelectedFiles(Array.from(e.target.files || []).slice(0, 3 - (app.approvalDocuments?.length || 0)))}
                className="block w-full text-[13px]" />
              {selectedFiles.length > 0 && <p className="text-[12px]">{selectedFiles.length} file(s) selected</p>}
              <button type="button" disabled={busy || selectedFiles.length === 0} onClick={() => void uploadApprovalDocuments()} className="obrc-btn obrc-btn-sm">Upload selected documents</button>
            </div>
          )}
        </section>
      )}
      {app.membershipCode && <section className="border border-[#2B5C34] bg-[#EDF5EE] p-3 text-[13px]"><strong>Approved membership:</strong> {app.membershipCode} · Expires {app.membershipExpiresAt || '—'}</section>}
      {app.status === 'pending' && (
        <section className="border border-[#244B73] bg-[#F7F8FA] p-4 space-y-2">
          <h2 className="font-bold">Staff review action</h2>
          <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} className="obrc-input w-full" placeholder="Decision explanation or staff note" />
          <select value={visibility} onChange={e => setVisibility(e.target.value as 'applicant' | 'internal')} className="obrc-select h-[36px]">
            <option value="applicant">Visible to applicant</option><option value="internal">Internal only</option>
          </select>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy || !note.trim()} onClick={() => void act()} className="obrc-btn obrc-btn-sm">Save note</button>
            <button disabled={busy} onClick={() => void act('approved')} className="obrc-btn obrc-btn-primary obrc-btn-sm">Approve</button>
            <button disabled={busy || !note.trim() || visibility !== 'applicant'} onClick={() => void act('declined')} className="obrc-btn obrc-btn-danger obrc-btn-sm">Decline</button>
            <button disabled={busy} onClick={() => void act('withdrawn')} className="obrc-btn obrc-btn-sm">Withdraw</button>
          </div>
        </section>
      )}
      <section className="space-y-2">
        <h2 className="font-bold">Review notes</h2>
        {(app.notes || []).map(n => <article key={n.id} className="border border-[#D7DBE0] p-3 text-[13px]"><p>{n.text}</p><p className="text-[11px] text-[#666] mt-1">{n.author} · {n.visibility === 'applicant' ? 'Applicant-visible' : 'Internal'} · {new Date(n.at).toLocaleString()}</p></article>)}
        {(!app.notes || app.notes.length === 0) && <p className="text-[12px] text-[#666]">No notes recorded.</p>}
      </section>
      <section className="space-y-2">
        <h2 className="font-bold">Status history</h2>
        {(app.history || []).map(h => <article key={h.id} className="border-l-2 border-[#244B73] pl-3 text-[13px]"><strong className="capitalize">{h.status}</strong> — {h.note}<p className="text-[11px] text-[#666]">{h.actor} · {new Date(h.at).toLocaleString()}</p></article>)}
        {(!app.history || app.history.length === 0) && <p className="text-[12px] text-[#666]">No status history recorded.</p>}
      </section>
    </main>
  );
}
