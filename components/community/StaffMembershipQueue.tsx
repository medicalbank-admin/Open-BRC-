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

  const updateStatus = async (applicationId: string, nextStatus: 'pending' | 'approved' | 'declined') => {
    setBusy(applicationId);
    setError('');
    try {
      const response = await fetch('/api/staff/membership-applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update application.');
      await load();
      showNotice(`Membership application updated: ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application.');
    } finally {
      setBusy('');
    }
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
                  <h2 className="font-bold text-[15px]">{app.data.fullName || 'Applicant name not supplied'}</h2>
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
              {app.status === 'pending' && (
                <div className="flex flex-wrap gap-2 border-t border-[#E2E5E9] pt-3">
                  <button type="button" disabled={!!busy} onClick={() => void updateStatus(app.id, 'approved')} className="obrc-btn obrc-btn-primary obrc-btn-sm disabled:opacity-50">{busy === app.id ? 'Saving…' : 'Approve'}</button>
                  <button type="button" disabled={!!busy} onClick={() => void updateStatus(app.id, 'declined')} className="obrc-btn obrc-btn-danger obrc-btn-sm disabled:opacity-50">Decline</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
