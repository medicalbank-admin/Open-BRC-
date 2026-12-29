'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/components/AppContext';
import { StaffPlainNotFound } from '@/components/StaffShell';
import { MEMBERSHIP_CATEGORIES } from '@/lib/types';

type Application = {
  id: string;
  applicantId: string;
  status: 'draft' | 'pending' | 'approved' | 'declined' | 'withdrawn';
  data: Record<string, any>;
  statement: string;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
  notes: { id: string; text: string; visibility: 'applicant' | 'internal'; author: string; at: string }[];
  history: { id: string; status: string; actor: string; note: string; at: string }[];
  membershipCode: string | null;
  membershipExpiresAt: string | null;
};

function categoryLabel(id: string) {
  return MEMBERSHIP_CATEGORIES.find((item) => item.id === id)?.label || id || 'Not specified';
}

export function StaffMembershipQueue() {
  const { staffUser, staffRole, hydrated, showNotice } = useApp();
  const searchParams = useSearchParams();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [reviewNote, setReviewNote] = useState<Record<string, string>>({});
  const [noteVisibility, setNoteVisibility] = useState<Record<string, 'applicant' | 'internal'>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load membership applications.');
      setApplications(Array.isArray(result.applications) ? result.applications : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (staffUser && staffRole) void load(); }, [staffUser, staffRole, load]);

  const rows = useMemo(() => applications.filter((item) => {
    if (status !== 'all' && item.status !== status) return false;
    const haystack = [item.id, item.data.fullName, item.data.email, item.data.affiliation, item.data.country]
      .filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(query.toLowerCase());
  }), [applications, status, query]);

  const updateStatus = async (applicationId: string, nextStatus: 'approved' | 'declined' | 'withdrawn') => {
    setBusy(applicationId);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, status: nextStatus, note: reviewNote[applicationId] || '', visibility: noteVisibility[applicationId] || 'applicant' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update application.');
      await load();
      setReviewNote(old => ({ ...old, [applicationId]: '' }));
      showNotice(`Membership application updated: ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application.');
    } finally {
      setBusy('');
    }
  };

  const addNote = async (applicationId: string) => {
    const note = (reviewNote[applicationId] || '').trim();
    if (!note) { setError('Enter a note before saving.'); return; }
    setBusy(applicationId);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, action: 'add_note', note, visibility: noteVisibility[applicationId] || 'internal' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save note.');
      setReviewNote(old => ({ ...old, [applicationId]: '' }));
      await load();
      showNotice('Membership note saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally { setBusy(''); }
  };

  if (!hydrated || (staffUser && loading && applications.length === 0)) {
    return <div className="obrc-container py-8 text-[14px] text-[#555555]">Loading membership applications…</div>;
  }
  if (!staffUser || !staffRole) return <StaffPlainNotFound />;

  return (
    <div className="obrc-container py-6 space-y-4">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[24px] font-bold text-[#1A1A1A]">Membership Applications</h1>
        <p className="text-[13px] text-[#555555]">Staff review of applications submitted by OBRC community members. Drafts are excluded from this queue.</p>
      </div>
      {error && <div role="alert" className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]">{error}</div>}
      <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-2">
        <input aria-label="Search applications" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search applicant, institution or ID" className="obrc-input h-[36px]" />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="obrc-select h-[36px]">
          <option value="all">All submitted</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="declined">Declined</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
        <button type="button" onClick={() => void load()} className="obrc-btn obrc-btn-sm">Refresh</button>
      </div>
      {loading && <p className="text-[13px] text-[#555555]">Refreshing…</p>}
      {rows.length === 0 ? (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-5 text-[14px] text-[#555555]">No applications match the selected filters.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((app) => (
            <article key={app.id} className="border border-[#D7DBE0] bg-white p-4 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="font-bold text-[15px]"><a href={`/staff/membership-applications/${encodeURIComponent(app.id)}`} className="obrc-link">{app.data.fullName || 'Applicant name not supplied'}</a></h2>
                  <p className="text-[12px] text-[#555555]">{app.data.email || 'Email unavailable'} · {app.id}</p>
                </div>
                <span className="text-[12px] font-bold uppercase">{app.status}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[13px]">
                <p><strong>Affiliation:</strong> {app.data.affiliation || '—'}</p>
                <p><strong>Position:</strong> {app.data.position || '—'}</p>
                <p><strong>Country:</strong> {app.data.country || '—'}</p>
                <p><strong>Category:</strong> {categoryLabel(app.data.category)}</p>
                <p><strong>ORCID:</strong> {app.data.orcid || '—'}</p>
                <p><strong>Phone:</strong> {app.data.phone || '—'}</p>
              </div>
              <div className="text-[13px] space-y-1">
                <p><strong>Motivation:</strong></p>
                <p className="whitespace-pre-wrap">{app.data.motivation || app.statement || '—'}</p>
                <p><strong>Intended contribution:</strong></p>
                <p className="whitespace-pre-wrap">{app.data.intendedContribution || '—'}</p>
                {app.data.relevantExperience && <><p><strong>Relevant experience:</strong></p><p className="whitespace-pre-wrap">{app.data.relevantExperience}</p></>}
              </div>
              <p className="text-[11px] text-[#666666]">Submitted: {new Date(app.createdAt).toLocaleString()} · Last updated: {new Date(app.updatedAt).toLocaleString()}</p>
              {app.membershipCode && <p className="text-[13px] font-semibold">Membership ID: {app.membershipCode} · Expires: {app.membershipExpiresAt || '—'}</p>}
              {app.status === 'pending' && (
                <div className="border-t border-[#E2E5E9] pt-3 space-y-2">
                  <label className="block text-[12px] font-bold">Staff note / decision explanation</label>
                  <textarea rows={2} value={reviewNote[app.id] || ''} onChange={e => setReviewNote(old => ({ ...old, [app.id]: e.target.value }))} className="obrc-input w-full" placeholder="Explain the decision or record an internal note." />
                  <select aria-label="Note visibility" value={noteVisibility[app.id] || 'applicant'} onChange={e => setNoteVisibility(old => ({ ...old, [app.id]: e.target.value as 'applicant' | 'internal' }))} className="obrc-select h-[36px]">
                    <option value="applicant">Visible to applicant</option>
                    <option value="internal">Internal staff only</option>
                  </select>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={!!busy} onClick={() => void addNote(app.id)} className="obrc-btn obrc-btn-sm disabled:opacity-50">Save note only</button>
                    <button type="button" disabled={!!busy} onClick={() => void updateStatus(app.id, 'approved')} className="obrc-btn obrc-btn-primary obrc-btn-sm disabled:opacity-50">{busy === app.id ? 'Saving…' : 'Approve'}</button>
                    <button type="button" disabled={!!busy || !(reviewNote[app.id] || '').trim()} onClick={() => void updateStatus(app.id, 'declined')} className="obrc-btn obrc-btn-danger obrc-btn-sm disabled:opacity-50">Decline</button>
                    <button type="button" disabled={!!busy} onClick={() => void updateStatus(app.id, 'withdrawn')} className="obrc-btn obrc-btn-sm disabled:opacity-50">Withdraw</button>
                  </div>
                </div>
              )}
              {app.notes?.length > 0 && <section className="space-y-1 text-[12px]"><strong>Review notes</strong>{app.notes.map(n => <p key={n.id} className="border-l-2 border-[#D7DBE0] pl-2">{n.text} <span className="text-[#666]">— {n.author} · {n.visibility === 'applicant' ? 'Applicant-visible' : 'Internal'} · {new Date(n.at).toLocaleString()}</span></p>)}</section>}
              {app.history?.length > 0 && <section className="space-y-1 text-[12px]"><strong>Decision history</strong>{app.history.map(h => <p key={h.id} className="border-l-2 border-[#244B73] pl-2">{h.status}: {h.note} <span className="text-[#666]">— {h.actor} · {new Date(h.at).toLocaleString()}</span></p>)}</section>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
