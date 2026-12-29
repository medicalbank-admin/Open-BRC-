'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Download } from 'lucide-react';
import {
  FILE_CATEGORY_META,
  SubmissionStatus,
} from '@/lib/types';
import { getSubmission } from '@/lib/submissions-api';
import { useApp } from './AppContext';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';
import { StaffPlainNotFound } from './StaffShell';

const WORKFLOW_STEPS: SubmissionStatus[] = [
  'Submitted',
  'Editorial Screening',
  'Under Review',
  'Revision Requested',
  'Accepted',
  'Published',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const DEFAULT_DUE_OFFSET_DAYS = 21;
function futureIso(days = DEFAULT_DUE_OFFSET_DAYS): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AdminSubmissionDetail({ submissionId }: { submissionId: string }) {
  const {
    staffRole,
    staffUser,
    hydrated,
    submissions,
    editorialAssignEditor,
    editorialInviteReviewer,
    editorialRecordReport,
    editorialRequestRevision,
    editorialAccept,
    editorialReject,
    editorialPublish,
    showNotice,
  } = useApp();

  const submission = useMemo(
    () => getSubmission(submissions, submissionId),
    [submissions, submissionId]
  );

  // Assign editor state
  const [selectedEditorId, setSelectedEditorId] = useState<string>('');
  const [availableEditors, setAvailableEditors] = useState<Array<{ id: string; name: string; affiliation: string }>>([]);
  const [editorErr, setEditorErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/staff/manuscripts', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Unable to load editor accounts.');
        return response.json();
      })
      .then(payload => { if (active) setAvailableEditors(Array.isArray(payload.editors) ? payload.editors : []); })
      .catch(error => { if (active) setEditorErr(error instanceof Error ? error.message : 'Unable to load editors.'); });
    return () => { active = false; };
  }, []);

  // Invite reviewer state
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revAffiliation, setRevAffiliation] = useState('');
  const [revDueDate, setRevDueDate] = useState(() => futureIso(21));
  const [revErr, setRevErr] = useState<string | null>(null);

  // Inline reviewer report draft state (keyed by reviewer assignment id)
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [reportText, setReportText] = useState('');
  const [reportRec, setReportRec] = useState<
    'Accept' | 'Minor Revision' | 'Major Revision' | 'Reject'
  >('Minor Revision');
  const [reportStatus, setReportStatus] = useState<
    'Invited' | 'Accepted' | 'Completed' | 'Declined'
  >('Completed');

  // Decision composer state
  const [decisionType, setDecisionType] = useState<
    'Desk Reject' | 'Minor Revision' | 'Major Revision' | 'Accept' | 'Reject'
  >('Minor Revision');
  const [decisionLetter, setDecisionLetter] = useState('');
  const [revisionDueDate, setRevisionDueDate] = useState(() => futureIso(30));
  const [decisionErr, setDecisionErr] = useState<string | null>(null);

  // Publish-to-public-record state
  const [targetState, setTargetState] = useState<'manuscript' | 'journal_publication'>(
    'manuscript'
  );
  const [pubDoi, setPubDoi] = useState('');
  const [journalName, setJournalName] = useState('');
  const [journalCitation, setJournalCitation] = useState('');
  const [volume, setVolume] = useState('');
  const [issue, setIssue] = useState('');
  const [pages, setPages] = useState('');
  const [publishedDate, setPublishedDate] = useState(() => todayIso());
  const [licence, setLicence] = useState('CC BY 4.0');
  const [version, setVersion] = useState('1');
  const [includePeerReviewSummary, setIncludePeerReviewSummary] = useState(true);
  const [publishErr, setPublishErr] = useState<string | null>(null);
  const [justPublishedId, setJustPublishedId] = useState<string | null>(null);
  const [editingMetadata, setEditingMetadata] = useState(false);
  const [metadataSaving, setMetadataSaving] = useState(false);
  const [metadataErr, setMetadataErr] = useState<string | null>(null);
  const [metadataTitle, setMetadataTitle] = useState('');
  const [metadataRunningTitle, setMetadataRunningTitle] = useState('');
  const [metadataAbstract, setMetadataAbstract] = useState('');
  const [metadataKeywords, setMetadataKeywords] = useState('');
  const [metadataAuthorName, setMetadataAuthorName] = useState('');
  const [metadataAuthorEmail, setMetadataAuthorEmail] = useState('');
  const [metadataAuthorAffiliations, setMetadataAuthorAffiliations] = useState('');
  const [metadataCoAuthors, setMetadataCoAuthors] = useState('[]');
  const [metadataReferences, setMetadataReferences] = useState('');
  useEffect(() => {
    if (!submission) return;
    const author = submission.correspondingAuthor;
    setMetadataTitle(submission.title || '');
    setMetadataRunningTitle(submission.runningTitle || '');
    setMetadataAbstract(submission.unstructuredAbstract || '');
    setMetadataKeywords((submission.keywords || []).join('; '));
    setMetadataAuthorName([author.givenName, author.familyName].filter(Boolean).join(' ').trim());
    setMetadataAuthorEmail(author.email || '');
    setMetadataAuthorAffiliations((author.affiliations || []).join('\\n'));
    setMetadataCoAuthors(JSON.stringify(submission.coAuthors || [], null, 2));
    setMetadataReferences(((submission as any).references || []).join('\\n'));
  }, [submission]);


  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading submission record…
      </div>
    );
  }

  if (staffRole !== 'admin' && staffRole !== 'editor') {
    return <StaffPlainNotFound />;
  }

  if (!submission) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Submission not found</h1>
        <p className="text-[14px] text-[#555555] mb-4">
          No deposit submission matched identifier <code>{submissionId}</code>.
        </p>
        <Link href="/staff/submissions" className="obrc-btn">
          Return to Submissions Queue
        </Link>
      </div>
    );
  }

  const allAuthors = [submission.correspondingAuthor, ...submission.coAuthors].sort(
    (a, b) => a.position - b.position
  );
  const currentStepIdx = WORKFLOW_STEPS.indexOf(submission.status);
  const isTerminal =
    submission.status === 'Rejected' ||
    submission.status === 'Withdrawn' ||
    submission.status === 'Published';

  const effectiveEditorId = selectedEditorId || submission.assignedEditorId || '';

  const handleAssignEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditorErr(null);
    if (!effectiveEditorId) {
      setEditorErr('Select a handling editor.');
      return;
    }
    if (!submission.backendId) {
      setEditorErr('This record is not connected to a backend manuscript.');
      return;
    }
    try {
      const response = await fetch('/api/staff/manuscripts/assign-editor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manuscriptId: submission.backendId, editorId: effectiveEditorId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to assign editor.');
      showNotice(`Handling editor assigned to ${submission.submissionId}.`);
      window.location.reload();
    } catch (err) {
      setEditorErr(err instanceof Error ? err.message : 'Unable to assign editor.');
    }
  };

  const handleInviteReviewer = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevErr(null);
    if (!revName.trim() || !revEmail.trim() || !revDueDate) {
      setRevErr('Reviewer name, email, and due date are required.');
      return;
    }
    if (!submission.backendId) {
      setRevErr('This record is not connected to a backend manuscript.');
      return;
    }
    try {
      const response = await fetch('/api/staff/manuscripts/invite-reviewer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          manuscriptId: submission.backendId,
          reviewerName: revName,
          reviewerEmail: revEmail,
          affiliation: revAffiliation || 'Independent Reviewer',
          dueDate: revDueDate,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to record reviewer invitation.');
      setRevName('');
      setRevEmail('');
      setRevAffiliation('');
      showNotice('Reviewer invitation request recorded. Email delivery is not configured yet.');
      window.location.reload();
    } catch (err) {
      setRevErr(err instanceof Error ? err.message : 'Unable to record reviewer invitation.');
    }
  };

  const handleSaveReport = (reviewerId: string) => {
    if (!reportText.trim() && reportStatus === 'Completed') {
      setRevErr('Enter a reviewer report summary before marking Completed.');
      return;
    }
    setRevErr(null);
    try {
      editorialRecordReport(submission.submissionId, reviewerId, {
        reportText: reportText.trim() || `Status updated to ${reportStatus}.`,
        recommendation: reportRec,
        status: reportStatus,
      });
      setActiveReportId(null);
      setReportText('');
      showNotice('Reviewer report recorded.');
    } catch (err) {
      setRevErr(err instanceof Error ? err.message : 'Unable to record report.');
    }
  };

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setDecisionErr(null);
    if (!decisionLetter.trim()) {
      setDecisionErr('Enter a decision letter explaining the editorial decision.');
      return;
    }
    if (!submission.backendId) {
      setDecisionErr('This record is not connected to a backend manuscript.');
      return;
    }
    if ((decisionType === 'Minor Revision' || decisionType === 'Major Revision') && !revisionDueDate) {
      setDecisionErr('Specify a revision due date.');
      return;
    }
    try {
      const response = await fetch('/api/staff/manuscripts/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          manuscriptId: submission.backendId,
          decision: decisionType,
          letter: decisionLetter,
          dueDate: revisionDueDate,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to record editorial decision.');
      setDecisionLetter('');
      showNotice(`Decision "${decisionType}" recorded for ${submission.submissionId}.`);
      window.location.reload();
    } catch (err) {
      setDecisionErr(err instanceof Error ? err.message : 'Unable to record decision.');
    }
  };


  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    setMetadataErr(null);
    if (!submission.backendId) {
      setMetadataErr('This submission is not connected to the production database.');
      return;
    }
    setMetadataSaving(true);
    try {
      const response = await fetch('/api/staff/manuscripts/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          manuscriptId: submission.backendId,
          title: metadataTitle,
          runningTitle: metadataRunningTitle,
          abstract: metadataAbstract,
          keywordsText: metadataKeywords,
          correspondingAuthorName: metadataAuthorName,
          correspondingAuthorEmail: metadataAuthorEmail,
          correspondingAuthorAffiliations: metadataAuthorAffiliations,
          coAuthorsJson: metadataCoAuthors,
          referencesText: metadataReferences,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to save editorial metadata.');
      showNotice('Editorial metadata saved and audit history recorded.');
      window.location.reload();
    } catch (err) {
      setMetadataErr(err instanceof Error ? err.message : 'Unable to save editorial metadata.');
    } finally {
      setMetadataSaving(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishErr(null);
    if (submission.status !== 'Accepted') {
      setPublishErr('Only Accepted submissions can be published to the public repository.');
      return;
    }
    try {
      const result = await editorialPublish(submission.submissionId, {
        targetState,
        doi: pubDoi || undefined,
        journalName: targetState === 'journal_publication' ? journalName : undefined,
        journalCitation: targetState === 'journal_publication' ? journalCitation : undefined,
        volume: targetState === 'journal_publication' ? volume : undefined,
        issue: targetState === 'journal_publication' ? issue : undefined,
        pages: targetState === 'journal_publication' ? pages : undefined,
        publishedDate: publishedDate || todayIso(),
        licence: licence || 'CC BY 4.0',
        version: Math.max(1, parseInt(version, 10) || 1),
        includePeerReviewSummary,
      });
      setJustPublishedId(result.record.obrcId);
      showNotice(
        `Published ${submission.submissionId} as ${
          targetState === 'journal_publication'
            ? 'Journal Publication (external)'
            : 'Manuscript'
        } ${result.record.obrcId}.`
      );
    } catch (err) {
      setPublishErr(err instanceof Error ? err.message : 'Unable to publish submission.');
    }
  };

  const handleMockDownload = (filename: string) => {
    showNotice(`Mock file preview: "${filename}" (no real file server in frontend demo).`);
  };

  const publishedId = justPublishedId || submission.publishedRecordId;

  return (
    <div className="obrc-container py-6 space-y-6">
      {/* Breadcrumb & Header */}
      <div className="border-b border-[#D7DBE0] pb-3">
        <div className="text-[12px] text-[#555555] mb-1.5">
          <Link href="/staff/console" className="obrc-link">
            Staff Console
          </Link>{' '}
          &rsaquo;{' '}
          <Link href="/staff/submissions" className="obrc-link">
            Submissions Queue
          </Link>{' '}
          &rsaquo; <span className="text-[#1A1A1A] font-semibold">{submission.submissionId}</span>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-[13px] font-bold text-[#1A1A1A]">
                {submission.submissionId}
              </span>
              <SubmissionStatusBadge status={submission.status} />
              <span className="text-[12px] text-[#555555] border border-[#D7DBE0] bg-[#F7F8FA] px-1.5 py-[1px]">
                {submission.articleType}
              </span>
            </div>
            <h1 className="text-[22px] md:text-[25px] font-bold text-[#1A1A1A] leading-snug">
              {submission.title || '(Untitled draft)'}
            </h1>
            <p className="text-[12px] text-[#555555] mt-1">
              Section: {submission.section || '—'} &middot; Submitted:{' '}
              {submission.submittedAt || 'Not yet submitted'} &middot; Updated:{' '}
              {submission.updatedAt} &middot; Assigned curator:{' '}
              <strong>{submission.assignedEditorName || 'Unassigned'}</strong>
            </p>
          </div>
          <Link href="/staff/submissions" className="obrc-btn obrc-btn-sm">
            Back to Queue
          </Link>
        </div>
      </div>

      {/* Published Confirmation Banner */}
      {publishedId && (
        <div className="border border-[#5E8F6B] border-l-[3px] border-l-[#143B1F] bg-[#EAF3EC] p-3.5 text-[13px] text-[#143B1F]">
          <strong>Published to public repository:</strong> This submission is now publicly
          indexed as record{' '}
          <Link
            href={`/records/${encodeURIComponent(publishedId)}`}
            className="underline font-bold text-[#1A5FB4]"
          >
            {publishedId}
          </Link>
          . Private editorial history and internal reviewer emails remain restricted to staff.
        </div>
      )}

      {/* Status Timeline */}
      <section aria-label="Editorial workflow status" className="border border-[#D7DBE0] bg-[#F7F8FA] p-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#555555] mb-2">
          Editorial Workflow Timeline
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
          {WORKFLOW_STEPS.map((st, idx) => {
            const isCurrent = submission.status === st;
            const isCompleted = currentStepIdx > idx;
            return (
              <div
                key={st}
                className={`border px-2 py-1.5 text-[12px] ${
                  isCurrent
                    ? 'bg-[#244B73] border-[#244B73] text-white font-bold'
                    : isCompleted
                    ? 'bg-[#EAF3EC] border-[#7AA685] text-[#1A4324] font-semibold'
                    : 'bg-white border-[#D7DBE0] text-[#555555]'
                }`}
              >
                <span className="tabular-nums mr-1">{idx + 1}.</span>
                {st}
              </div>
            );
          })}
        </div>
        {(submission.status === 'Draft' ||
          submission.status === 'Rejected' ||
          submission.status === 'Withdrawn') && (
          <p className="text-[12px] text-[#555555] mt-2">
            Current state: <strong>{submission.status}</strong> (outside active review progression).
          </p>
        )}
      </section>

      {/* Two-column layout: left submitted content, right editorial action rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Full Submission Package (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* Persistent editorial metadata editor */}
          <section className="border border-[#D7DBE0] bg-white p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-bold text-[#1A1A1A]">Editorial Metadata Corrections</h2>
                <p className="text-[12px] text-[#555555]">Changes are saved to the database and the previous submitted metadata is retained in the audit history.</p>
              </div>
              <button type="button" className="obrc-btn obrc-btn-sm" onClick={() => { setMetadataErr(null); setEditingMetadata(value => !value); }}>
                {editingMetadata ? 'Close editor' : 'Edit submission details'}
              </button>
            </div>
            {editingMetadata && (
              <form onSubmit={handleSaveMetadata} className="space-y-3 text-[12px]">
                <div>
                  <label className="block font-bold mb-1">Manuscript title</label>
                  <input required value={metadataTitle} onChange={e => setMetadataTitle(e.target.value)} className="obrc-input w-full" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Running title</label>
                  <input value={metadataRunningTitle} onChange={e => setMetadataRunningTitle(e.target.value)} className="obrc-input w-full" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Abstract</label>
                  <textarea rows={5} value={metadataAbstract} onChange={e => setMetadataAbstract(e.target.value)} className="obrc-input w-full" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Keywords (separate with semicolons)</label>
                  <input value={metadataKeywords} onChange={e => setMetadataKeywords(e.target.value)} className="obrc-input w-full" />
                </div>
                <div className="border-t border-[#D7DBE0] pt-3">
                  <h3 className="font-bold mb-2">Corresponding author</h3>
                  <label className="block font-bold mb-1">Full name</label>
                  <input required value={metadataAuthorName} onChange={e => setMetadataAuthorName(e.target.value)} className="obrc-input w-full mb-2" placeholder="Given name and family name" />
                  <label className="block font-bold mb-1">Email</label>
                  <input type="email" value={metadataAuthorEmail} onChange={e => setMetadataAuthorEmail(e.target.value)} className="obrc-input w-full mb-2" />
                  <label className="block font-bold mb-1">Affiliations (one per line)</label>
                  <textarea rows={2} value={metadataAuthorAffiliations} onChange={e => setMetadataAuthorAffiliations(e.target.value)} className="obrc-input w-full" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Co-authors (JSON; preserves author order, affiliations, ORCID and CRediT roles)</label>
                  <textarea rows={8} value={metadataCoAuthors} onChange={e => setMetadataCoAuthors(e.target.value)} className="obrc-input w-full font-mono text-[11px]" />
                  <p className="text-[#666666] mt-1">Each co-author object must include givenName and familyName. Keep the existing fields when changing names or order.</p>
                </div>
                <div>
                  <label className="block font-bold mb-1">References / citations (one reference per line)</label>
                  <textarea rows={8} value={metadataReferences} onChange={e => setMetadataReferences(e.target.value)} className="obrc-input w-full" placeholder="Paste the manuscript reference list here, one reference per line." />
                </div>
                {metadataErr && <p className="text-[#8B1E1E]">{metadataErr}</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={metadataSaving} className="obrc-btn obrc-btn-primary">{metadataSaving ? 'Saving…' : 'Save editorial corrections'}</button>
                  <button type="button" className="obrc-btn" onClick={() => setEditingMetadata(false)}>Cancel</button>
                </div>
              </form>
            )}
          </section>

          {/* Core Metadata */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Manuscript Metadata
            </h2>
            <table className="obrc-table text-[13px]">
              <tbody>
                <tr>
                  <th className="w-[180px]">Submission ID</th>
                  <td className="font-mono">{submission.submissionId}</td>
                </tr>
                <tr>
                  <th>Article Type</th>
                  <td>{submission.articleType}</td>
                </tr>
                <tr>
                  <th>Section</th>
                  <td>{submission.section || '—'}</td>
                </tr>
                <tr>
                  <th>Running Title</th>
                  <td>{submission.runningTitle || '—'}</td>
                </tr>
                <tr>
                  <th>Language</th>
                  <td>{submission.language}</td>
                </tr>
                <tr>
                  <th>Keywords</th>
                  <td>{submission.keywords.length > 0 ? submission.keywords.join('; ') : '—'}</td>
                </tr>
                <tr>
                  <th>Reporting Guideline</th>
                  <td>{submission.checklists.reportingGuideline || 'None specified'}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Abstract & Highlights */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Abstract &amp; Highlights
            </h2>
            {submission.abstractMode === 'structured' ? (
              <div className="space-y-2 text-[14px]">
                {(
                  [
                    ['Background', submission.structuredAbstract.background],
                    ['Objectives', submission.structuredAbstract.objectives],
                    ['Methods', submission.structuredAbstract.methods],
                    ['Results', submission.structuredAbstract.results],
                    ['Conclusions', submission.structuredAbstract.conclusions],
                  ] as const
                ).map(([lbl, val]) =>
                  val ? (
                    <p key={lbl}>
                      <strong>{lbl}: </strong>
                      {val}
                    </p>
                  ) : null
                )}
              </div>
            ) : (
              <p className="text-[14px] whitespace-pre-line">
                {submission.unstructuredAbstract || 'No abstract provided.'}
              </p>
            )}

            {submission.highlights.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[#D7DBE0]">
                <h3 className="text-[13px] font-bold uppercase tracking-[0.03em] text-[#555555] mb-1">
                  Highlights
                </h3>
                <ul className="list-disc list-inside text-[13px] space-y-1">
                  {submission.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Authors & CRediT */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Authors &amp; CRediT Roles ({allAuthors.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="obrc-table text-[12px]">
                <thead>
                  <tr>
                    <th className="w-[36px]">#</th>
                    <th>Name &amp; Contact</th>
                    <th>Affiliations</th>
                    <th>CRediT Roles</th>
                  </tr>
                </thead>
                <tbody>
                  {allAuthors.map((a) => (
                    <tr key={a.id}>
                      <td className="tabular-nums">{a.position}</td>
                      <td>
                        <div className="font-semibold">
                          {a.givenName} {a.familyName}
                          {a.corresponding && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#244B73]">
                              [Corresponding]
                            </span>
                          )}
                        </div>
                        <div className="text-[#555555]">{a.email}</div>
                        {a.orcid && (
                          <div className="text-[11px] font-mono text-[#555555]">
                            ORCID: {a.orcid}
                          </div>
                        )}
                      </td>
                      <td>{a.affiliations.filter(Boolean).join('; ') || '—'}</td>
                      <td>{a.creditRoles.join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* References and citations */}
          {submission.references && submission.references.length > 0 && (
            <section>
              <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
                References &amp; Citations ({submission.references.length})
              </h2>
              <ol className="list-decimal pl-5 space-y-1 text-[12px] text-[#333333]">
                {submission.references.map((reference, index) => <li key={index}>{reference}</li>)}
              </ol>
            </section>
          )}

          {/* Files */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Submitted Files ({submission.files.length})
            </h2>
            {submission.files.length === 0 ? (
              <p className="text-[13px] text-[#555555]">No files uploaded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="obrc-table text-[12px]">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Filename</th>
                      <th className="w-[80px]">Size</th>
                      <th className="w-[90px]">Uploaded</th>
                      <th className="w-[95px]">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submission.files.map((f) => (
                      <tr key={f.id}>
                        <td>{FILE_CATEGORY_META[f.category]?.label || f.category}</td>
                        <td>
                          <div className="font-mono text-[11px]">{f.filename}</div>
                          <div className="text-[11px] text-[#555555]">
                            SHA-256: {f.checksum.slice(0, 16)}…
                          </div>
                        </td>
                        <td className="tabular-nums whitespace-nowrap">
                          {formatBytes(f.sizeBytes)}
                        </td>
                        <td className="tabular-nums whitespace-nowrap">{f.uploadedAt}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleMockDownload(f.filename)}
                            className="obrc-btn obrc-btn-sm inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Cover Letter */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Cover Letter
            </h2>
            <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[13px] whitespace-pre-line">
              {submission.coverLetter || 'No text cover letter provided.'}
            </div>
          </section>

          {/* Declarations */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Declarations &amp; Ethics
            </h2>
            <table className="obrc-table text-[13px]">
              <tbody>
                <tr>
                  <th className="w-[180px]">Funding</th>
                  <td>{submission.declarations.fundingStatement || '—'}</td>
                </tr>
                <tr>
                  <th>Conflicts of Interest</th>
                  <td>{submission.declarations.conflictOfInterest || '—'}</td>
                </tr>
                <tr>
                  <th>Ethics Approval</th>
                  <td>
                    {submission.declarations.ethicsCommittee
                      ? `${submission.declarations.ethicsCommittee}${
                          submission.declarations.ethicsApprovalNumber
                            ? ` (${submission.declarations.ethicsApprovalNumber})`
                            : ''
                        }${
                          submission.declarations.ethicsApprovalDate
                            ? ` — ${submission.declarations.ethicsApprovalDate}`
                            : ''
                        }`
                      : 'Not specified'}
                  </td>
                </tr>
                <tr>
                  <th>Informed Consent</th>
                  <td>{submission.declarations.informedConsent || '—'}</td>
                </tr>
                <tr>
                  <th>Data Availability</th>
                  <td>
                    {submission.declarations.dataAvailabilityStatement || '—'}
                    {submission.declarations.dataRepositoryDoi && (
                      <div className="text-[12px] font-mono text-[#555555] mt-0.5">
                        DOI: {submission.declarations.dataRepositoryDoi}
                      </div>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>Prior Presentation</th>
                  <td>{submission.declarations.priorPresentation || '—'}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Author Reviewer Preferences */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Author Suggested &amp; Opposed Reviewers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px]">
              <div>
                <h3 className="font-bold mb-1">
                  Suggested ({submission.suggestedReviewers.length})
                </h3>
                {submission.suggestedReviewers.length === 0 ? (
                  <p className="text-[#555555]">None listed.</p>
                ) : (
                  <ul className="border border-[#D7DBE0] divide-y divide-[#D7DBE0]">
                    {submission.suggestedReviewers.map((r) => (
                      <li key={r.id} className="p-2">
                        <div className="font-semibold">{r.name}</div>
                        <div className="text-[#555555]">
                          {r.affiliation} ({r.email})
                        </div>
                        <div className="mt-0.5">{r.reason}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h3 className="font-bold mb-1">
                  Opposed ({submission.opposedReviewers.length})
                </h3>
                {submission.opposedReviewers.length === 0 ? (
                  <p className="text-[#555555]">None listed.</p>
                ) : (
                  <ul className="border border-[#D7DBE0] divide-y divide-[#D7DBE0]">
                    {submission.opposedReviewers.map((r) => (
                      <li key={r.id} className="p-2">
                        <div className="font-semibold">{r.name}</div>
                        {r.affiliation && (
                          <div className="text-[#555555]">{r.affiliation}</div>
                        )}
                        <div className="mt-0.5">Reason: {r.reason}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Revision Rounds */}
          {submission.revisionRounds.length > 0 && (
            <section>
              <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
                Revision Rounds ({submission.revisionRounds.length})
              </h2>
              <div className="space-y-3">
                {submission.revisionRounds.map((round) => (
                  <div
                    key={round.roundNumber}
                    className="border border-[#D7DBE0] bg-[#FFFFFF] p-3 text-[13px] space-y-2"
                  >
                    <div className="flex flex-wrap justify-between gap-2 border-b border-[#D7DBE0] pb-1.5">
                      <span className="font-bold">
                        Round {round.roundNumber} ({round.editorDecision || 'Revision'})
                      </span>
                      <span className="text-[12px] text-[#555555] tabular-nums">
                        Requested: {round.requestedAt}
                        {round.dueDate ? ` · Due: ${round.dueDate}` : ''}
                        {round.submittedAt ? ` · Returned: ${round.submittedAt}` : ' · Pending author'}
                      </span>
                    </div>
                    {round.authorResponse && (
                      <p className="text-[13px]">
                        <strong>Author cover note:</strong> {round.authorResponse}
                      </p>
                    )}
                    {round.responseToReviewers.length > 0 && (
                      <table className="obrc-table text-[12px]">
                        <thead>
                          <tr>
                            <th className="w-[150px]">Reviewer</th>
                            <th>Comment</th>
                            <th>Author Response</th>
                          </tr>
                        </thead>
                        <tbody>
                          {round.responseToReviewers.map((p) => (
                            <tr key={p.id}>
                              <td className="font-semibold">{p.reviewerLabel}</td>
                              <td>{p.comment}</td>
                              <td>{p.response || <span className="italic text-[#555555]">Pending</span>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Decision Letters */}
          {submission.decisionLetters.length > 0 && (
            <section>
              <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
                Decision Letters ({submission.decisionLetters.length})
              </h2>
              <div className="space-y-3">
                {submission.decisionLetters.map((d) => (
                  <div
                    key={d.id}
                    className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[13px]"
                  >
                    <div className="flex flex-wrap justify-between gap-2 font-bold mb-1">
                      <span>{d.decision}</span>
                      <span className="text-[12px] font-normal text-[#555555] tabular-nums">
                        {d.decidedBy} &middot; {d.decidedAt}
                      </span>
                    </div>
                    <p className="whitespace-pre-line">{d.decisionLetter}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chronological Editorial History */}
          <section>
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1 mb-2.5">
              Editorial History ({submission.editorialHistory.length})
            </h2>
            <table className="obrc-table text-[12px]">
              <thead>
                <tr>
                  <th className="w-[130px]">Timestamp</th>
                  <th className="w-[155px]">Actor</th>
                  <th className="w-[155px]">Action</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {[...submission.editorialHistory].reverse().map((h) => (
                  <tr key={h.id}>
                    <td className="tabular-nums whitespace-nowrap">{h.timestamp}</td>
                    <td>
                      {h.actor}{' '}
                      <span className="text-[11px] uppercase text-[#555555]">({h.role})</span>
                    </td>
                    <td className="font-mono text-[11px]">{h.action}</td>
                    <td>{h.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        {/* RIGHT: Editorial Workflow Controls Rail (5 cols) */}
        <aside className="lg:col-span-5 space-y-5">
          {/* 1. Assign Editor */}
          <section
            id="workflow-assign"
            className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 space-y-3"
          >
            <h2 className="text-[16px] font-bold border-b border-[#D7DBE0] pb-1">
              1. Handling Editor Assignment
            </h2>
            <p className="text-[12px] text-[#555555]">
              Current editor:{' '}
              <strong className="text-[#1A1A1A]">
                {submission.assignedEditorName || 'Unassigned'}
              </strong>
            </p>
            <form onSubmit={handleAssignEditor} className="space-y-2.5">
              <div>
                <label htmlFor="assign-editor-sel" className="block text-[12px] font-bold mb-1">
                  Assign editor
                </label>
                <select
                  id="assign-editor-sel"
                  value={effectiveEditorId}
                  onChange={(e) => setSelectedEditorId(e.target.value)}
                  className="obrc-select w-full text-[13px]"
                >
                  <option value="">Select handling editor…</option>
                  {availableEditors.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.name}{ed.affiliation ? ` — ${ed.affiliation}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              {editorErr && <p className="text-[12px] text-[#8B1E1E]">{editorErr}</p>}
              <button
                type="submit"
                disabled={isTerminal}
                className="obrc-btn obrc-btn-primary obrc-btn-sm disabled:opacity-50"
              >
                Save assignment
              </button>
            </form>
          </section>

          {/* 2. Peer Reviewers */}
          <section
            id="workflow-reviewers"
            className="border border-[#D7DBE0] bg-[#FFFFFF] p-4 space-y-3"
          >
            <h2 className="text-[16px] font-bold border-b border-[#D7DBE0] pb-1">
              2. Repository Curation Reviewers ({submission.reviewerAssignments.length})
            </h2>

            {submission.reviewerAssignments.length > 0 && (
              <div className="space-y-2.5">
                {submission.reviewerAssignments.map((r) => (
                  <div
                    key={r.id}
                    className="border border-[#D7DBE0] bg-[#F7F8FA] p-2.5 text-[12px] space-y-1"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-bold">{r.reviewerName}</span>
                      <span className="uppercase text-[11px] font-bold border border-[#D7DBE0] bg-white px-1.5">
                        {r.status}
                      </span>
                    </div>
                    <div className="text-[#555555]">
                      {r.affiliation} &middot; {r.reviewerEmail}
                    </div>
                    <div className="text-[#555555] tabular-nums">
                      Added: {r.assignedAt} &middot; Due: {r.dueDate}
                      {r.status === 'Pending Delivery' && (
                        <div className="mt-2 space-y-1">
                          <p className="text-[#8A4B08]">Invitation email has not been sent by OBRC yet.</p>
                          <button
                            type="button"
                            onClick={async () => {
                              const confirmed = window.confirm('Have you manually sent the invitation email to this reviewer? Only confirm after delivery.');
                              if (!confirmed) return;
                              const response = await fetch('/api/staff/manuscripts/mark-reviewer-sent', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ invitationId: r.id }),
                              });
                              const payload = await response.json();
                              if (!response.ok) {
                                setRevErr(payload.error || 'Unable to mark invitation as sent.');
                                return;
                              }
                              showNotice('Invitation marked as sent. The reviewer can sign in with this verified email.');
                              window.location.reload();
                            }}
                            className="obrc-btn obrc-btn-sm"
                          >
                            Confirm email sent
                          </button>
                        </div>
                      )}
                      {r.recommendation && (
                        <>
                          {' '}
                          &middot; Recommendation:{' '}
                          <strong className="text-[#1A1A1A]">{r.recommendation}</strong>
                        </>
                      )}
                    </div>
                    {r.reportText && (
                      <p className="bg-white border border-[#D7DBE0] p-2 mt-1 text-[#1A1A1A]">
                        {r.reportText}
                      </p>
                    )}

                    {!isTerminal && (
                      <div className="pt-1">
                        {activeReportId === r.id ? (
                          <div className="space-y-2 bg-white border border-[#244B73] p-2.5 mt-1">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-bold mb-0.5">
                                  Status
                                </label>
                                <select
                                  value={reportStatus}
                                  onChange={(e) =>
                                    setReportStatus(
                                      e.target.value as
                                        | 'Invited'
                                        | 'Accepted'
                                        | 'Completed'
                                        | 'Declined'
                                    )
                                  }
                                  className="obrc-select w-full text-[12px]"
                                >
                                  <option value="Invited">Invited</option>
                                  <option value="Accepted">Accepted</option>
                                  <option value="Completed">Completed</option>
                                  <option value="Declined">Declined</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold mb-0.5">
                                  Recommendation
                                </label>
                                <select
                                  value={reportRec}
                                  onChange={(e) =>
                                    setReportRec(
                                      e.target.value as
                                        | 'Accept'
                                        | 'Minor Revision'
                                        | 'Major Revision'
                                        | 'Reject'
                                    )
                                  }
                                  className="obrc-select w-full text-[12px]"
                                >
                                  <option value="Accept">Accept</option>
                                  <option value="Minor Revision">Minor Revision</option>
                                  <option value="Major Revision">Major Revision</option>
                                  <option value="Reject">Reject</option>
                                </select>
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold mb-0.5">
                                Reviewer report text
                              </label>
                              <textarea
                                rows={3}
                                value={reportText}
                                onChange={(e) => setReportText(e.target.value)}
                                className="obrc-textarea w-full text-[12px]"
                                placeholder="Paste or summarize internal deposit review notes…"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveReport(r.id)}
                                className="obrc-btn obrc-btn-primary obrc-btn-sm"
                              >
                                Save report
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveReportId(null)}
                                className="obrc-btn obrc-btn-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveReportId(r.id);
                              setReportText(r.reportText || '');
                              setReportRec(r.recommendation || 'Minor Revision');
                              setReportStatus(r.status === 'Declined' ? 'Declined' : 'Completed');
                            }}
                            className="text-[#1A5FB4] hover:underline font-semibold cursor-pointer"
                          >
                            {r.reportText ? 'Update report' : 'Record report / recommendation'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!isTerminal && (
              <form
                onSubmit={handleInviteReviewer}
                className="space-y-2 pt-2 border-t border-[#D7DBE0]"
              >
                <div className="text-[12px] font-bold">Invite external curation reviewer</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="rev-name" className="block text-[11px] font-bold mb-0.5">
                      Reviewer name *
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      className="obrc-input w-full text-[12px]"
                      placeholder="Dr. A. Researcher"
                    />
                  </div>
                  <div>
                    <label htmlFor="rev-email" className="block text-[11px] font-bold mb-0.5">
                      Email *
                    </label>
                    <input
                      id="rev-email"
                      type="email"
                      value={revEmail}
                      onChange={(e) => setRevEmail(e.target.value)}
                      className="obrc-input w-full text-[12px]"
                      placeholder="reviewer@university.edu"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="rev-aff" className="block text-[11px] font-bold mb-0.5">
                      Affiliation
                    </label>
                    <input
                      id="rev-aff"
                      type="text"
                      value={revAffiliation}
                      onChange={(e) => setRevAffiliation(e.target.value)}
                      className="obrc-input w-full text-[12px]"
                      placeholder="University Hospital"
                    />
                  </div>
                  <div>
                    <label htmlFor="rev-due" className="block text-[11px] font-bold mb-0.5">
                      Due date *
                    </label>
                    <input
                      id="rev-due"
                      type="date"
                      value={revDueDate}
                      onChange={(e) => setRevDueDate(e.target.value)}
                      className="obrc-input w-full text-[12px]"
                    />
                  </div>
                </div>
                {revErr && <p className="text-[12px] text-[#8B1E1E]">{revErr}</p>}
                <button type="submit" className="obrc-btn obrc-btn-sm">
                  Record invitation request
                </button>
              </form>
            )}
          </section>

          {/* 3. Editorial Decision Composer */}
          <section
            id="workflow-decision"
            className="border border-[#D7DBE0] bg-[#FFFFFF] p-4 space-y-3"
          >
            <h2 className="text-[16px] font-bold border-b border-[#D7DBE0] pb-1">
              3. Editorial Decision
            </h2>
            {isTerminal ? (
              <p className="text-[12px] text-[#555555]">
                No further decisions can be issued while status is{' '}
                <strong>{submission.status}</strong>.
              </p>
            ) : (
              <form onSubmit={handleDecision} className="space-y-2.5">
                <div>
                  <label htmlFor="dec-type" className="block text-[12px] font-bold mb-1">
                    Decision action
                  </label>
                  <select
                    id="dec-type"
                    value={decisionType}
                    onChange={(e) =>
                      setDecisionType(
                        e.target.value as
                          | 'Desk Reject'
                          | 'Minor Revision'
                          | 'Major Revision'
                          | 'Accept'
                          | 'Reject'
                      )
                    }
                    className="obrc-select w-full text-[13px]"
                  >
                    <option value="Desk Reject">Desk Reject</option>
                    <option value="Minor Revision">Minor Revision</option>
                    <option value="Major Revision">Major Revision</option>
                    <option value="Accept">Accept</option>
                    <option value="Reject">Reject</option>
                  </select>
                </div>

                {(decisionType === 'Minor Revision' || decisionType === 'Major Revision') && (
                  <div>
                    <label htmlFor="dec-due" className="block text-[12px] font-bold mb-1">
                      Revision due date *
                    </label>
                    <input
                      id="dec-due"
                      type="date"
                      value={revisionDueDate}
                      onChange={(e) => setRevisionDueDate(e.target.value)}
                      className="obrc-input w-full text-[13px]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="dec-letter" className="block text-[12px] font-bold mb-1">
                    Decision letter *
                  </label>
                  <textarea
                    id="dec-letter"
                    rows={4}
                    value={decisionLetter}
                    onChange={(e) => setDecisionLetter(e.target.value)}
                    placeholder={`Draft formal decision letter signed by ${staffUser?.name || 'Curation Desk'}…`}
                    className="obrc-textarea w-full text-[13px]"
                  />
                </div>

                {decisionErr && <p className="text-[12px] text-[#8B1E1E]">{decisionErr}</p>}

                <button
                  type="submit"
                  className={`obrc-btn obrc-btn-sm ${
                    decisionType === 'Reject' || decisionType === 'Desk Reject'
                      ? 'obrc-btn-danger'
                      : 'obrc-btn-primary'
                  }`}
                >
                  Record {decisionType}
                </button>
              </form>
            )}
          </section>

          {/* 4. Publish to Public Record (Accepted only) */}
          <section
            id="workflow-publish"
            className={`border p-4 space-y-3 ${
              submission.status === 'Accepted'
                ? 'border-[#244B73] bg-[#F7F8FA]'
                : 'border-[#D7DBE0] bg-[#F7F8FA]'
            }`}
          >
            <h2 className="text-[16px] font-bold border-b border-[#D7DBE0] pb-1">
              4. Publish to Public Record
            </h2>

            {submission.status === 'Published' && publishedId ? (
              <div className="text-[13px] space-y-2">
                <p>
                  This submission has already been published into the public repository as{' '}
                  <strong>{publishedId}</strong>.
                </p>
                <Link
                  href={`/records/${encodeURIComponent(publishedId)}`}
                  className="obrc-btn obrc-btn-primary obrc-btn-sm"
                >
                  Open Public Record {publishedId}
                </Link>
              </div>
            ) : submission.status !== 'Accepted' ? (
              <p className="text-[12px] text-[#555555]">
                Publishing is locked until this submission reaches <strong>Accepted</strong>{' '}
                status. Current status: <strong>{submission.status}</strong>.
              </p>
            ) : (
              <form onSubmit={handlePublish} className="space-y-2.5 text-[12px]">
                <p className="text-[#1A1A1A]">
                  Publishing assigns a permanent sequential public identifier (
                  <code>OBRC-M-XXXX</code> for Manuscript or <code>OBRC-J-XXXX</code> for
                  an external journal link) and displays this record in the public repository.
                </p>

                <div>
                  <label htmlFor="pub-state" className="block font-bold mb-1">
                    Public record class *
                  </label>
                  <select
                    id="pub-state"
                    value={targetState}
                    onChange={(e) =>
                      setTargetState(e.target.value as 'manuscript' | 'journal_publication')
                    }
                    className="obrc-select w-full text-[13px]"
                  >
                    <option value="manuscript">Manuscript (OBRC-M-XXXX)</option>
                    <option value="journal_publication">
                      Journal Publication (external) (OBRC-J-XXXX)
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pub-doi" className="block font-bold mb-1">
                    DOI (optional)
                  </label>
                  <input
                    id="pub-doi"
                    type="text"
                    value={pubDoi}
                    onChange={(e) => setPubDoi(e.target.value)}
                    placeholder="10.5555/obrc.2026.0005"
                    className="obrc-input w-full text-[12px]"
                  />
                </div>

                {targetState === 'journal_publication' && (
                  <>
                    <div>
                      <label htmlFor="pub-journal" className="block font-bold mb-1">
                        Journal name
                      </label>
                      <input
                        id="pub-journal"
                        type="text"
                        value={journalName}
                        onChange={(e) => setJournalName(e.target.value)}
                        className="obrc-input w-full text-[12px]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="pub-vol" className="block font-bold mb-0.5">
                          Volume
                        </label>
                        <input
                          id="pub-vol"
                          type="text"
                          value={volume}
                          onChange={(e) => setVolume(e.target.value)}
                          placeholder="12"
                          className="obrc-input w-full text-[12px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="pub-issue" className="block font-bold mb-0.5">
                          Issue
                        </label>
                        <input
                          id="pub-issue"
                          type="text"
                          value={issue}
                          onChange={(e) => setIssue(e.target.value)}
                          placeholder="4"
                          className="obrc-input w-full text-[12px]"
                        />
                      </div>
                      <div>
                        <label htmlFor="pub-pages" className="block font-bold mb-0.5">
                          Pages
                        </label>
                        <input
                          id="pub-pages"
                          type="text"
                          value={pages}
                          onChange={(e) => setPages(e.target.value)}
                          placeholder="101-114"
                          className="obrc-input w-full text-[12px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="pub-citation" className="block font-bold mb-1">
                        Custom citation line (optional)
                      </label>
                      <input
                        id="pub-citation"
                        type="text"
                        value={journalCitation}
                        onChange={(e) => setJournalCitation(e.target.value)}
                        placeholder="Auto-generated if left blank"
                        className="obrc-input w-full text-[12px]"
                      />
                    </div>
                  </>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="pub-date" className="block font-bold mb-0.5">
                      Published date
                    </label>
                    <input
                      id="pub-date"
                      type="date"
                      value={publishedDate}
                      onChange={(e) => setPublishedDate(e.target.value)}
                      className="obrc-input w-full text-[12px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="pub-licence" className="block font-bold mb-0.5">
                      Licence
                    </label>
                    <select
                      id="pub-licence"
                      value={licence}
                      onChange={(e) => setLicence(e.target.value)}
                      className="obrc-select w-full text-[12px]"
                    >
                      <option value="CC BY 4.0">CC BY 4.0</option>
                      <option value="CC BY-NC 4.0">CC BY-NC 4.0</option>
                      <option value="CC0 1.0">CC0 1.0</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pub-ver" className="block font-bold mb-0.5">
                      Version
                    </label>
                    <input
                      id="pub-ver"
                      type="number"
                      min={1}
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      className="obrc-input w-full text-[12px]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePeerReviewSummary}
                    onChange={(e) => setIncludePeerReviewSummary(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Expose deposit review summary notes on the archived public record page
                    (clearly labeled as repository curation, not journal peer review).
                  </span>
                </label>

                {publishErr && <p className="text-[#8B1E1E]">{publishErr}</p>}

                <button type="submit" className="obrc-btn obrc-btn-primary">
                  Publish as{' '}
                  {targetState === 'journal_publication'
                    ? 'Journal Publication (external)'
                    : 'Manuscript'}
                </button>
              </form>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
