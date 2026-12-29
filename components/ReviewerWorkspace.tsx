'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

type Invitation = {
  id: string;
  manuscript_id: string;
  reviewer_name: string;
  reviewer_email: string;
  affiliation: string | null;
  due_at: string | null;
  status: string;
  created_at: string;
};
type Assignment = {
  id: string;
  manuscript_id: string;
  status: string;
  due_at: string | null;
  manuscripts: { id: string; manuscript_code: string; title: string; abstract: string | null } | null;
};
type Report = {
  id: string;
  assignment_id: string;
  recommendation: string;
  comments_to_author: string | null;
  confidential_comments: string | null;
  submitted_at: string;
};
type Workspace = { invitations: Invitation[]; assignments: Assignment[]; reports: Record<string, Report | null> };

const outcomes = [
  ['accept', 'Ready for repository deposit'],
  ['minor_revision', 'Minor metadata / file corrections'],
  ['major_revision', 'Substantial deposit corrections required'],
  ['reject', 'Not suitable for repository deposit'],
] as const;

export default function ReviewerWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { outcome: string; author: string; confidential: string }>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/reviewer/workspace', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load your curation workspace.');
      setWorkspace(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const respond = async (id: string, accept: boolean) => {
    setBusy(id);
    setError('');
    try {
      const response = await fetch('/api/reviewer/invitations/respond', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId: id, accept }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to record your response.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to record your response.');
    } finally { setBusy(''); }
  };

  const submitReport = async (assignmentId: string) => {
    const draft = drafts[assignmentId] || { outcome: 'minor_revision', author: '', confidential: '' };
    if (!draft.author.trim() && !draft.confidential.trim()) {
      setError('Add at least one curation comment before submitting.');
      return;
    }
    setBusy(assignmentId);
    setError('');
    try {
      const response = await fetch('/api/reviewer/reports', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignmentId, recommendation: draft.outcome,
          commentsToAuthor: draft.author, confidentialComments: draft.confidential,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to submit curation report.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to submit curation report.');
    } finally { setBusy(''); }
  };

  const updateDraft = (id: string, field: 'outcome' | 'author' | 'confidential', value: string) => {
    setDrafts(old => {
      const current = old[id] || { outcome: 'minor_revision', author: '', confidential: '' };
      return { ...old, [id]: { ...current, [field]: value } };
    });
  };

  return (
    <main className="obrc-container max-w-[980px] py-8 space-y-6">
      <div className="border-b border-[#D7DBE0] pb-4">
        <Link href="/" className="text-[13px] text-[#1A5FB4] hover:underline">OBRC Home</Link>
        <h1 className="text-[26px] font-bold text-[#1A1A1A] mt-2">Repository Curation Workspace</h1>
        <p className="text-[14px] text-[#555555] mt-1">Review deposit completeness, metadata, ethics declarations, reporting documents and repository policy compliance.</p>
      </div>

      <section className="border border-[#D7DBE0] bg-[#F7F8FA] p-4">
        <h2 className="font-bold text-[15px] mb-1">Scope of this review</h2>
        <p className="text-[13px] text-[#555555]">This is an internal repository deposit-curation process, not scientific peer review. Curation outcomes concern archival readiness only and do not certify scientific validity, clinical safety or journal acceptance.</p>
      </section>

      {error && <p role="alert" className="border border-[#B42318] bg-[#FEF3F2] text-[#8B1E1E] p-3 text-[13px]">{error}</p>}
      {loading && <p className="text-[14px] text-[#555555]">Loading workspace…</p>}

      {!loading && workspace && (
        <>
          <section className="space-y-3">
            <h2 className="text-[19px] font-bold">Invitations</h2>
            {workspace.invitations.length === 0 && <p className="text-[13px] text-[#666]">No invitations are currently linked to this account.</p>}
            {workspace.invitations.map(inv => (
              <article key={inv.id} className="border border-[#D7DBE0] p-4 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-[14px]">{inv.reviewer_name}</strong>
                  <span className="text-[11px] uppercase font-bold">{inv.status.replaceAll('_', ' ')}</span>
                </div>
                <p className="text-[13px] text-[#555]">{inv.affiliation || 'Affiliation not supplied'} · {inv.reviewer_email}</p>
                <p className="text-[12px] text-[#555]">Due: {inv.due_at ? new Date(inv.due_at).toLocaleDateString() : 'Not specified'}</p>
                {inv.status === 'sent' && (
                  <div className="flex gap-2">
                    <button disabled={!!busy} onClick={() => void respond(inv.id, true)} className="obrc-btn obrc-btn-primary obrc-btn-sm disabled:opacity-50">{busy === inv.id ? 'Saving…' : 'Accept invitation'}</button>
                    <button disabled={!!busy} onClick={() => void respond(inv.id, false)} className="obrc-btn obrc-btn-sm disabled:opacity-50">Decline</button>
                  </div>
                )}
              </article>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="text-[19px] font-bold">Assigned deposit checks</h2>
            {workspace.assignments.length === 0 && <p className="text-[13px] text-[#666]">No accepted curation assignments yet.</p>}
            {workspace.assignments.map(a => {
              const report = workspace.reports[a.id];
              const draft = drafts[a.id] || { outcome: 'minor_revision', author: '', confidential: '' };
              const manuscript = a.manuscripts;
              return (
                <article key={a.id} className="border border-[#D7DBE0] p-4 space-y-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-[#555]">{a.status.replaceAll('_', ' ')}</span>
                    <span className="text-[12px] text-[#555]">Due: {a.due_at ? new Date(a.due_at).toLocaleDateString() : 'Not specified'}</span>
                  </div>
                  <h3 className="font-bold text-[16px]">{manuscript?.title || 'Manuscript record'}</h3>
                  <p className="text-[12px] text-[#555]">{manuscript?.manuscript_code || a.manuscript_id}</p>
                  {manuscript?.abstract && <p className="text-[13px] text-[#555]">{manuscript.abstract}</p>}
                  {report ? (
                    <div className="bg-[#F7F8FA] p-3 text-[13px] space-y-1">
                      <strong>Curation report submitted</strong>
                      <p>Outcome: {outcomes.find(x => x[0] === report.recommendation)?.[1] || report.recommendation}</p>
                      <p className="text-[#666]">Submitted {new Date(report.submitted_at).toLocaleString()}</p>
                    </div>
                  ) : a.status === 'accepted' || a.status === 'in_progress' ? (
                    <div className="space-y-2">
                      <label className="block text-[12px] font-bold">Deposit-curation outcome</label>
                      <select value={draft.outcome} onChange={e => updateDraft(a.id, 'outcome', e.target.value)} className="obrc-select w-full">
                        {outcomes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      <label className="block text-[12px] font-bold">Comments for the submitting author</label>
                      <textarea value={draft.author} onChange={e => updateDraft(a.id, 'author', e.target.value)} rows={4} className="obrc-input w-full" placeholder="List missing or incorrect metadata, files, declarations or required corrections." />
                      <label className="block text-[12px] font-bold">Confidential notes for OBRC curators</label>
                      <textarea value={draft.confidential} onChange={e => updateDraft(a.id, 'confidential', e.target.value)} rows={3} className="obrc-input w-full" placeholder="Internal curation notes (not shown to the author)." />
                      <button disabled={!!busy} onClick={() => void submitReport(a.id)} className="obrc-btn obrc-btn-primary obrc-btn-sm disabled:opacity-50">{busy === a.id ? 'Submitting…' : 'Submit curation report'}</button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </section>
        </>
      )}
    </main>
  );
}
