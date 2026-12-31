'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { getSubmission } from '@/lib/submissions-api';
import {
  ARTICLE_TYPES,
  ArticleType,
  FILE_CATEGORY_META,
  REPORTING_GUIDELINES,
  ReportingGuideline,
  SUBMISSION_SECTIONS,
  Submission,
  SubmissionDeclarations,
  User,
} from '@/lib/types';
import { useApp } from './AppContext';
import { SubmissionAuthorEditor } from './SubmissionAuthorEditor';
import { SubmissionFileUploader } from './SubmissionFileUploader';
import { SubmissionReviewerRows } from './SubmissionReviewerRows';
import { SubmissionStatusBadge } from './SubmissionStatusBadge';
import {
  SubmissionStepIndicator,
  countWords,
  getSubmissionValidationChecklist,
  getSubmissionWordCount,
} from './SubmissionValidation';

function WizardInner({
  initialDraft,
  user,
}: {
  initialDraft: Submission;
  user: User;
}) {
  const { saveSubmissionDraft, finalizeManuscriptSubmission, showNotice } = useApp();
  const [draft, setDraft] = useState<Submission>(initialDraft);
  const [step, setStep] = useState<number>(1);
  const [keywordInput, setKeywordInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [stepError, setStepError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<Submission | null>(null);
  const [backendReady, setBackendReady] = useState(Boolean(initialDraft.backendId));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (draft.backendId) return;
    let active = true;
    (async () => {
      try {
        const response = await fetch('/api/manuscripts/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ draft }) });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Could not create the secure manuscript draft.');
        if (active) { setDraft((current) => ({ ...current, backendId: payload.manuscript.id })); setBackendReady(true); }
      } catch (error) { if (active) showNotice(error instanceof Error ? error.message : 'Could not connect to secure manuscript storage.'); }
    })();
    return () => { active = false; };
  }, [draft.backendId, draft.submissionId, user.id]);

  const checklist = useMemo(() => getSubmissionValidationChecklist(draft), [draft]);
  const allChecksPass = checklist.every((item) => item.complete);
  const totalWordCount = useMemo(() => getSubmissionWordCount(draft), [draft]);

  const persistDraft = async (next: Submission, toast = false): Promise<boolean> => {
    setDraft(next);
    saveSubmissionDraft(next.submissionId, next);
    setSaving(true);
    try {
      const response = await fetch('/api/manuscripts/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manuscriptId: next.backendId, draft: next }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Secure draft save failed.');
      const saved = { ...next, backendId: payload.manuscript.id };
      setDraft(saved);
      saveSubmissionDraft(saved.submissionId, saved);
      setBackendReady(true);
      if (toast) showNotice('Draft saved securely to your OBRC account.');
      return true;
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Secure draft save failed.');
      return false;
    } finally { setSaving(false); }
  };

  const updateDecl = (patch: Partial<SubmissionDeclarations>) => {
    setDraft((prev) => ({
      ...prev,
      declarations: { ...prev.declarations, ...patch },
    }));
  };

  const addKeyword = () => {
    const raw = keywordInput
      .split(/[,;]+/)
      .map((k) => k.trim())
      .filter(Boolean);
    if (raw.length === 0) return;
    const nextKw = [...draft.keywords];
    for (const k of raw) {
      if (!nextKw.some((x) => x.toLowerCase() === k.toLowerCase()) && nextKw.length < 8) {
        nextKw.push(k);
      }
    }
    setDraft((prev) => ({ ...prev, keywords: nextKw }));
    setKeywordInput('');
  };

  const addHighlight = () => {
    const clean = highlightInput.trim();
    if (!clean || draft.highlights.length >= 5) return;
    setDraft((prev) => ({ ...prev, highlights: [...prev.highlights, clean] }));
    setHighlightInput('');
  };

  const handleContinue = async () => {
    setStepError(null);
    if (step === 1) {
      if (draft.title.trim().length < 10) {
        setStepError('Enter a manuscript title of at least 10 characters.');
        return;
      }
      if (!draft.runningTitle.trim() || draft.runningTitle.trim().length > 50) {
        setStepError('Enter a running title between 1 and 50 characters.');
        return;
      }
      if (
        !draft.checklists.originalWork ||
        !draft.checklists.notUnderConsideration ||
        !draft.checklists.allAuthorsApproved ||
        !draft.checklists.ethicsCompliance
      ) {
        setStepError('Confirm all four submission checklist statements to continue.');
        return;
      }
    }
    if (step === 2) {
      if (
        !draft.correspondingAuthor.givenName.trim() ||
        !draft.correspondingAuthor.familyName.trim() ||
        !draft.correspondingAuthor.email.includes('@') ||
        !draft.correspondingAuthor.affiliations[0]?.trim()
      ) {
        setStepError('Complete required corresponding author name, valid email, and affiliation.');
        return;
      }
    }
    if (step === 3) {
      if (totalWordCount < 20) {
        setStepError('Provide an abstract of at least 20 words.');
        return;
      }
      if (draft.keywords.length < 4 || draft.keywords.length > 8) {
        setStepError('Enter between 4 and 8 keywords.');
        return;
      }
    }
    const saved = await persistDraft(draft, false);
    if (!saved) {
      setStepError('Your changes could not be saved. Please check your connection and try again.');
      return;
    }
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0 });
  };

  const handleFinalSubmit = async () => {
    setStepError(null);
    if (!allChecksPass) {
      setStepError('Complete all required items in the checklist above before submitting.');
      return;
    }
    if (!draft.checklists.finalSubmissionConfirmed) {
      setStepError('Tick the mandatory final confirmation checkbox to submit your manuscript.');
      return;
    }
    if (!draft.backendId) { setStepError('Your secure draft is still being prepared. Please save and try again.'); return; }
    setSaving(true);
    try {
      const saveResponse = await fetch('/api/manuscripts/draft', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manuscriptId: draft.backendId, draft }),
      });
      const savePayload = await saveResponse.json();
      if (!saveResponse.ok) throw new Error(savePayload.error || 'Could not save the final manuscript details.');
      const response = await fetch('/api/manuscripts/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manuscriptId: draft.backendId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Submission failed.');
      const finalized = { ...draft, backendId: payload.manuscript.id, submissionId: payload.manuscript.manuscript_code || draft.submissionId, status: 'Submitted' as const, submittedAt: new Date().toISOString().slice(0, 10) };
      setSubmittedRecord(finalized);
      setStep(7);
      showNotice('Your manuscript has been submitted securely.');
      window.scrollTo({ top: 0 });
    } catch (error) {
      setStepError(error instanceof Error ? error.message : 'Submission failed.');
    } finally { setSaving(false); }
  };

  if (step === 7 && submittedRecord) {
    return (
      <div className="obrc-container py-6 max-w-[820px]">
        <SubmissionStepIndicator
          currentStep={7}
          onSelectStep={() => {}}
          maxReachedStep={7}
        />
        <div className="border border-[#244B73] bg-[#F7F8FA] p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-bold text-[#1A1A1A]">
              Manuscript Submitted
            </h1>
            <SubmissionStatusBadge status="Submitted" />
          </div>

          <p className="text-[14px]">
            Your manuscript has been received by the OBRC editorial office as a{' '}
            <strong>private editorial submission</strong>. It is not yet published and will
            not appear in the public repository unless accepted and published by OBRC editors.
          </p>

          <table className="obrc-table bg-white text-[13px]">
            <tbody>
              <tr>
                <th className="w-[200px]">Submission ID</th>
                <td className="font-bold tabular-nums text-[15px]">
                  {submittedRecord.submissionId}
                </td>
              </tr>
              <tr>
                <th>Title</th>
                <td>{submittedRecord.title}</td>
              </tr>
              <tr>
                <th>Article Type</th>
                <td>{submittedRecord.articleType}</td>
              </tr>
              <tr>
                <th>Corresponding Author</th>
                <td>
                  {submittedRecord.correspondingAuthor.givenName}{' '}
                  {submittedRecord.correspondingAuthor.familyName} (
                  {submittedRecord.correspondingAuthor.email})
                </td>
              </tr>
              <tr>
                <th>Submission Date</th>
                <td className="tabular-nums">{submittedRecord.submittedAt}</td>
              </tr>
              <tr>
                <th>Status</th>
                <td>
                  <SubmissionStatusBadge status={submittedRecord.status} />
                </td>
              </tr>
            </tbody>
          </table>

          <div className="text-[13px] space-y-1">
            <div className="font-bold">Next steps</div>
            <ol className="list-decimal list-inside space-y-1 text-[#1A1A1A]">
              <li>Editorial staff perform initial scope, blinding, and declaration screening.</li>
              <li>Qualified submissions are assigned a handling editor and external reviewers.</li>
              <li>Decision letters and revision requests will appear in My Submissions.</li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/submissions" className="obrc-btn obrc-btn-primary">
              Go to My Submissions
            </Link>
            <Link
              href={`/submissions/${encodeURIComponent(submittedRecord.submissionId)}`}
              className="obrc-btn"
            >
              View submission summary
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="obrc-container py-6 max-w-[980px]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D7DBE0] pb-3 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A]">
              Submit Manuscript
            </h1>
            <SubmissionStatusBadge status={draft.status} />
          </div>
          <p className="text-[13px] text-[#555555] mt-0.5">
            Draft ID: <strong className="tabular-nums text-[#1A1A1A]">{draft.submissionId}</strong>{' '}
            · Author: {user.name} · Private editorial submission (not public until accepted and published).
          </p>
        </div>
        <button
          type="button"
          onClick={() => persistDraft(draft, true)}
          className="obrc-btn obrc-btn-sm"
        >
          Save Draft
        </button>
      </div>

      <SubmissionStepIndicator
        currentStep={step}
        onSelectStep={(target) => {
          persistDraft(draft, false);
          setStepError(null);
          setStep(target);
        }}
      />

      {stepError && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3.5 py-2.5 text-[13px] text-[#7A1C1C] mb-4"
        >
          {stepError}
        </div>
      )}

      <div className="border border-[#D7DBE0] bg-white p-5 space-y-5">
        {/* STEP 1 — Article Type & Basic Information */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1">
              Step 1 — Article Type &amp; Basic Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ms-type" className="block text-[13px] font-bold mb-1">
                  Article type <span className="text-[#8B1E1E]">*</span>
                </label>
                <select
                  id="ms-type"
                  value={draft.articleType}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, articleType: e.target.value as ArticleType }))
                  }
                  className="obrc-select w-full"
                >
                  {ARTICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ms-section" className="block text-[13px] font-bold mb-1">
                  Section / category <span className="text-[#8B1E1E]">*</span>
                </label>
                <select
                  id="ms-section"
                  value={draft.section}
                  onChange={(e) => setDraft((p) => ({ ...p, section: e.target.value }))}
                  className="obrc-select w-full"
                >
                  {SUBMISSION_SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ms-title" className="block text-[13px] font-bold mb-1">
                Manuscript title <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="ms-title"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Enter the full manuscript title"
                className="obrc-input w-full"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ms-running" className="block text-[13px] font-bold mb-1">
                  Running title (max 50 characters) <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="ms-running"
                  type="text"
                  maxLength={50}
                  value={draft.runningTitle}
                  onChange={(e) => setDraft((p) => ({ ...p, runningTitle: e.target.value }))}
                  className="obrc-input w-full"
                />
                <div className="text-[11px] text-[#555555] mt-0.5 tabular-nums">
                  {draft.runningTitle.length} / 50 characters
                </div>
              </div>

              <div>
                <label htmlFor="ms-lang" className="block text-[13px] font-bold mb-1">
                  Language
                </label>
                <select
                  id="ms-lang"
                  value={draft.language}
                  onChange={(e) => setDraft((p) => ({ ...p, language: e.target.value }))}
                  className="obrc-select w-full"
                >
                  <option value="English">English</option>
                  <option value="French">French</option>
                  <option value="Spanish">Spanish</option>
                  <option value="German">German</option>
                </select>
              </div>
            </div>

            <fieldset className="border border-[#D7DBE0] bg-[#F7F8FA] p-3.5 space-y-2 text-[13px]">
              <legend className="px-1 font-bold text-[#1A1A1A]">
                Initial confirmation checklist <span className="text-[#8B1E1E]">*</span>
              </legend>
              {[
                { key: 'originalWork', label: 'This manuscript represents original work.' },
                {
                  key: 'notUnderConsideration',
                  label: 'This manuscript is not currently under consideration elsewhere.',
                },
                {
                  key: 'allAuthorsApproved',
                  label: 'All listed authors have read and approved this submission.',
                },
                {
                  key: 'ethicsCompliance',
                  label: 'All relevant research ethics and reporting standards are acknowledged.',
                },
              ].map((item) => (
                <label key={item.key} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(
                      draft.checklists[item.key as keyof typeof draft.checklists]
                    )}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        checklists: {
                          ...p.checklists,
                          [item.key]: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 accent-[#244B73] mt-0.5"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>
          </div>
        )}

        {/* STEP 2 — Authors & Affiliations */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1">
              Step 2 — Authors, Affiliations &amp; CRediT Roles
            </h2>
            <SubmissionAuthorEditor
              correspondingAuthor={draft.correspondingAuthor}
              coAuthors={draft.coAuthors}
              onChangeCorresponding={(ca) =>
                setDraft((p) => ({ ...p, correspondingAuthor: ca }))
              }
              onChangeCoAuthors={(list) => setDraft((p) => ({ ...p, coAuthors: list }))}
            />
          </div>
        )}

        {/* STEP 3 — Abstract, Keywords & Highlights */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1">
              Step 3 — Abstract, Keywords &amp; Highlights
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#D7DBE0] bg-[#F7F8FA] p-2.5 text-[13px]">
              <div className="flex items-center gap-4">
                <span className="font-bold">Abstract format:</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="abstract-mode"
                    checked={draft.abstractMode === 'structured'}
                    onChange={() => setDraft((p) => ({ ...p, abstractMode: 'structured' }))}
                    className="accent-[#244B73]"
                  />
                  Structured
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="abstract-mode"
                    checked={draft.abstractMode === 'unstructured'}
                    onChange={() => setDraft((p) => ({ ...p, abstractMode: 'unstructured' }))}
                    className="accent-[#244B73]"
                  />
                  Unstructured
                </label>
              </div>
              <span
                className={`tabular-nums text-[12px] font-semibold ${
                  totalWordCount > 300 ? 'text-[#8B1E1E]' : 'text-[#555555]'
                }`}
              >
                Total abstract: {totalWordCount} / 300 words (recommended limit)
              </span>
            </div>

            {draft.abstractMode === 'structured' ? (
              <div className="space-y-3">
                {(
                  [
                    { key: 'background', label: 'Background' },
                    { key: 'objectives', label: 'Objectives' },
                    { key: 'methods', label: 'Methods' },
                    { key: 'results', label: 'Results' },
                    { key: 'conclusions', label: 'Conclusions' },
                  ] as const
                ).map((field) => (
                  <div key={field.key}>
                    <div className="flex justify-between items-baseline mb-1">
                      <label
                        htmlFor={`abs-${field.key}`}
                        className="text-[13px] font-bold"
                      >
                        {field.label}
                      </label>
                      <span className="text-[11px] text-[#555555] tabular-nums">
                        {countWords(draft.structuredAbstract[field.key])} words
                      </span>
                    </div>
                    <textarea
                      id={`abs-${field.key}`}
                      rows={3}
                      value={draft.structuredAbstract[field.key]}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          structuredAbstract: {
                            ...p.structuredAbstract,
                            [field.key]: e.target.value,
                          },
                        }))
                      }
                      className="obrc-textarea w-full text-[13px]"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <label htmlFor="abs-unstructured" className="block text-[13px] font-bold mb-1">
                  Abstract text
                </label>
                <textarea
                  id="abs-unstructured"
                  rows={8}
                  value={draft.unstructuredAbstract}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, unstructuredAbstract: e.target.value }))
                  }
                  className="obrc-textarea w-full text-[13px]"
                />
              </div>
            )}

            {/* Keywords (4–8 required) */}
            <div className="border-t border-[#D7DBE0] pt-4">
              <label htmlFor="kw-input" className="block text-[13px] font-bold mb-1">
                Keywords (4–8 required) <span className="text-[#8B1E1E]">*</span>
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                <input
                  id="kw-input"
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addKeyword();
                    }
                  }}
                  placeholder="Type a keyword and press Enter or click Add"
                  className="obrc-input flex-1 min-w-[240px] text-[13px]"
                />
                <button type="button" onClick={addKeyword} className="obrc-btn obrc-btn-sm">
                  Add keyword
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-1">
                {draft.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 border border-[#8EAAC6] bg-[#EAF0F6] px-2 py-0.5 text-[12px] text-[#1D3C5C]"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      aria-label={`Remove keyword ${kw}`}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          keywords: p.keywords.filter((x) => x !== kw),
                        }))
                      }
                      className="cursor-pointer hover:text-[#8B1E1E]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <p
                className={`text-[12px] tabular-nums ${
                  draft.keywords.length < 4 || draft.keywords.length > 8
                    ? 'text-[#8B1E1E]'
                    : 'text-[#1E4629]'
                }`}
              >
                {draft.keywords.length} of 4–8 keywords added.
              </p>
            </div>

            {/* Optional Highlights (3–5 bullet points) */}
            <div className="border-t border-[#D7DBE0] pt-4">
              <label htmlFor="hl-input" className="block text-[13px] font-bold mb-1">
                Highlights (optional, 3–5 bullet points)
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                <input
                  id="hl-input"
                  type="text"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addHighlight();
                    }
                  }}
                  placeholder="Enter a concise key finding"
                  className="obrc-input flex-1 min-w-[240px] text-[13px]"
                />
                <button type="button" onClick={addHighlight} className="obrc-btn obrc-btn-sm">
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add bullet
                </button>
              </div>
              {draft.highlights.length > 0 && (
                <ul className="space-y-1 text-[13px]">
                  {draft.highlights.map((h, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 border border-[#D7DBE0] bg-[#F7F8FA] px-2.5 py-1.5"
                    >
                      <span>• {h}</span>
                      <button
                        type="button"
                        aria-label={`Remove highlight ${i + 1}`}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            highlights: p.highlights.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="obrc-btn obrc-btn-danger obrc-btn-sm"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* STEP 4 — File Uploads by Category */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1">
              Step 4 — Categorized File Uploads
            </h2>
            <p className="text-[13px] text-[#555555]">
              Upload required and supporting files by category. Files are uploaded to private OBRC storage and linked to your secure manuscript draft.
            </p>

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="main_manuscript"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
            />

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="title_page"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
            />

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="figures_tables"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
            />

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="supplementary"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
            />

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="cover_letter"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
              extraContent={
                <div>
                  <label htmlFor="ms-cover-text" className="block text-[12px] font-bold mb-1">
                    Cover letter text (may be used instead of or alongside uploaded file)
                  </label>
                  <textarea
                    id="ms-cover-text"
                    rows={4}
                    value={draft.coverLetter}
                    onChange={(e) => setDraft((p) => ({ ...p, coverLetter: e.target.value }))}
                    placeholder="Dear Editor-in-Chief…"
                    className="obrc-textarea w-full text-[13px]"
                  />
                </div>
              }
            />

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="reporting_checklist"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
              extraContent={
                <div>
                  <label htmlFor="ms-guideline" className="block text-[12px] font-bold mb-1">
                    Select reporting guideline <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <select
                    id="ms-guideline"
                    value={draft.checklists.reportingGuideline}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        checklists: {
                          ...p.checklists,
                          reportingGuideline: e.target.value as ReportingGuideline | '',
                        },
                      }))
                    }
                    className="obrc-select w-full max-w-[260px] text-[13px]"
                  >
                    <option value="">Select guideline…</option>
                    {REPORTING_GUIDELINES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              }
            />

            <SubmissionFileUploader
              manuscriptId={draft.backendId || ''}
              submissionId={draft.submissionId}
              category="ethics_consent"
              files={draft.files}
              onChangeFiles={(next) => setDraft((p) => ({ ...p, files: next }))}
            />
          </div>
        )}

        {/* STEP 5 — Declarations & Compliance */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1">
              Step 5 — Declarations, Compliance &amp; Reviewers
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="decl-funding" className="block text-[13px] font-bold mb-1">
                  Funding statement <span className="text-[#8B1E1E]">*</span>
                </label>
                <textarea
                  id="decl-funding"
                  rows={2}
                  value={draft.declarations.fundingStatement}
                  onChange={(e) => updateDecl({ fundingStatement: e.target.value })}
                  placeholder="List grant numbers or state 'No external funding received.'"
                  className="obrc-textarea w-full text-[13px]"
                />
              </div>

              <div>
                <label htmlFor="decl-coi" className="block text-[13px] font-bold mb-1">
                  Conflict of interest statement (all authors){' '}
                  <span className="text-[#8B1E1E]">*</span>
                </label>
                <textarea
                  id="decl-coi"
                  rows={2}
                  value={draft.declarations.conflictOfInterest}
                  onChange={(e) => updateDecl({ conflictOfInterest: e.target.value })}
                  placeholder="Disclose all conflicts or state 'None declared.'"
                  className="obrc-textarea w-full text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-[#D7DBE0] bg-[#F7F8FA] p-3">
              <div>
                <label htmlFor="decl-ec" className="block text-[12px] font-bold mb-1">
                  Ethics committee name
                </label>
                <input
                  id="decl-ec"
                  type="text"
                  value={draft.declarations.ethicsCommittee || ''}
                  onChange={(e) => updateDecl({ ethicsCommittee: e.target.value })}
                  className="obrc-input w-full text-[13px]"
                />
              </div>
              <div>
                <label htmlFor="decl-ecn" className="block text-[12px] font-bold mb-1">
                  Approval number / ref
                </label>
                <input
                  id="decl-ecn"
                  type="text"
                  value={draft.declarations.ethicsApprovalNumber || ''}
                  onChange={(e) => updateDecl({ ethicsApprovalNumber: e.target.value })}
                  className="obrc-input w-full text-[13px]"
                />
              </div>
              <div>
                <label htmlFor="decl-ecd" className="block text-[12px] font-bold mb-1">
                  Approval date
                </label>
                <input
                  id="decl-ecd"
                  type="date"
                  value={draft.declarations.ethicsApprovalDate || ''}
                  onChange={(e) => updateDecl({ ethicsApprovalDate: e.target.value })}
                  className="obrc-input w-full text-[13px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="decl-consent" className="block text-[13px] font-bold mb-1">
                Informed consent statement
              </label>
              <input
                id="decl-consent"
                type="text"
                value={draft.declarations.informedConsent}
                onChange={(e) => updateDecl({ informedConsent: e.target.value })}
                placeholder="e.g., Written informed consent obtained from all participants."
                className="obrc-input w-full text-[13px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="decl-data-opt" className="block text-[13px] font-bold mb-1">
                  Data availability option
                </label>
                <select
                  id="decl-data-opt"
                  value={draft.declarations.dataAvailabilityOption}
                  onChange={(e) =>
                    updateDecl({
                      dataAvailabilityOption: e.target.value as SubmissionDeclarations['dataAvailabilityOption'],
                    })
                  }
                  className="obrc-select w-full text-[13px]"
                >
                  <option value="open_repository">Open repository</option>
                  <option value="on_request">Available on request</option>
                  <option value="restricted">Restricted access</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="decl-data-doi" className="block text-[13px] font-bold mb-1">
                  Data repository DOI / link (optional)
                </label>
                <input
                  id="decl-data-doi"
                  type="text"
                  placeholder="https://doi.org/..."
                  value={draft.declarations.dataRepositoryDoi || ''}
                  onChange={(e) => updateDecl({ dataRepositoryDoi: e.target.value })}
                  className="obrc-input w-full text-[13px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="decl-data-stmt" className="block text-[13px] font-bold mb-1">
                Data availability statement <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="decl-data-stmt"
                rows={2}
                value={draft.declarations.dataAvailabilityStatement}
                onChange={(e) => updateDecl({ dataAvailabilityStatement: e.target.value })}
                className="obrc-textarea w-full text-[13px]"
              />
            </div>

            <div>
              <label htmlFor="decl-preprint" className="block text-[13px] font-bold mb-1">
                Prior presentation / preprint disclosure
              </label>
              <input
                id="decl-preprint"
                type="text"
                value={draft.declarations.priorPresentation}
                onChange={(e) => updateDecl({ priorPresentation: e.target.value })}
                className="obrc-input w-full text-[13px]"
              />
            </div>

            <label className="flex items-start gap-2 border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.declarations.authorshipConfirmed}
                onChange={(e) => updateDecl({ authorshipConfirmed: e.target.checked })}
                className="w-4 h-4 accent-[#244B73] mt-0.5"
              />
              <span>
                <strong>Authorship agreement confirmation:</strong> All listed authors meet
                authorship criteria and agree to the declarations above.{' '}
                <span className="text-[#8B1E1E]">*</span>
              </span>
            </label>

            <div className="border-t border-[#D7DBE0] pt-4">
              <SubmissionReviewerRows
                suggestedReviewers={draft.suggestedReviewers}
                opposedReviewers={draft.opposedReviewers}
                authors={[draft.correspondingAuthor, ...draft.coAuthors]}
                onChangeSuggested={(sr) =>
                  setDraft((p) => ({ ...p, suggestedReviewers: sr }))
                }
                onChangeOpposed={(op) => setDraft((p) => ({ ...p, opposedReviewers: op }))}
              />
            </div>
          </div>
        )}

        {/* STEP 6 — Review & Submit */}
        {step === 6 && (
          <div className="space-y-5">
            <h2 className="text-[18px] font-bold border-b border-[#D7DBE0] pb-1">
              Step 6 — Review &amp; Submit
            </h2>

            {/* Required-item validation checklist */}
            <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4">
              <h3 className="text-[14px] font-bold mb-2">
                Submission readiness checklist
              </h3>
              <ul className="space-y-1.5 text-[13px]">
                {checklist.map((item, idx) => (
                  <li key={idx} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E8EC] pb-1 last:border-b-0">
                    <span className="flex items-center gap-2">
                      {item.complete ? (
                        <Check className="w-4 h-4 text-[#1E4629] shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="inline-block w-4 text-center font-bold text-[#8B1E1E]">
                          !
                        </span>
                      )}
                      <span className={item.complete ? 'text-[#1A1A1A]' : 'text-[#8B1E1E] font-semibold'}>
                        {item.complete ? '[Complete]' : '[Incomplete]'} {item.label}
                        {item.detail ? ` (${item.detail})` : ''}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(item.step)}
                      className="text-[12px] text-[#1A5FB4] hover:underline cursor-pointer"
                    >
                      Edit Step {item.step}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Read-only summary */}
            <table className="obrc-table text-[13px]">
              <tbody>
                <tr>
                  <th className="w-[210px]">
                    Basic Info{' '}
                    <button type="button" onClick={() => setStep(1)} className="ml-2 text-[11px] font-normal text-[#1A5FB4] underline cursor-pointer">
                      Edit
                    </button>
                  </th>
                  <td>
                    <div className="font-bold">{draft.title || '—'}</div>
                    <div className="text-[#555555]">
                      {draft.articleType} · {draft.section} · Running title: {draft.runningTitle || '—'}
                    </div>
                  </td>
                </tr>
                <tr>
                  <th>
                    Authors{' '}
                    <button type="button" onClick={() => setStep(2)} className="ml-2 text-[11px] font-normal text-[#1A5FB4] underline cursor-pointer">
                      Edit
                    </button>
                  </th>
                  <td>
                    {[draft.correspondingAuthor, ...draft.coAuthors]
                      .map((a) => `${a.givenName} ${a.familyName}`.trim())
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </td>
                </tr>
                <tr>
                  <th>
                    Abstract &amp; Keywords{' '}
                    <button type="button" onClick={() => setStep(3)} className="ml-2 text-[11px] font-normal text-[#1A5FB4] underline cursor-pointer">
                      Edit
                    </button>
                  </th>
                  <td>
                    <div>{totalWordCount} words ({draft.abstractMode})</div>
                    <div className="text-[#555555]">Keywords: {draft.keywords.join('; ') || '—'}</div>
                  </td>
                </tr>
                <tr>
                  <th>
                    Files{' '}
                    <button type="button" onClick={() => setStep(4)} className="ml-2 text-[11px] font-normal text-[#1A5FB4] underline cursor-pointer">
                      Edit
                    </button>
                  </th>
                  <td>
                    {draft.files.length > 0
                      ? draft.files
                          .map((f) => `${FILE_CATEGORY_META[f.category].label}: ${f.originalFilename}`)
                          .join(' · ')
                      : 'No files uploaded'}
                  </td>
                </tr>
                <tr>
                  <th>
                    Declarations &amp; Reviewers{' '}
                    <button type="button" onClick={() => setStep(5)} className="ml-2 text-[11px] font-normal text-[#1A5FB4] underline cursor-pointer">
                      Edit
                    </button>
                  </th>
                  <td>
                    <div>Suggested reviewers: {draft.suggestedReviewers.length}</div>
                    <div>Opposed reviewers: {draft.opposedReviewers.length}</div>
                  </td>
                </tr>
              </tbody>
            </table>

            <label className="flex items-start gap-2 border border-[#244B73] bg-[#F7F8FA] p-3.5 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.checklists.finalSubmissionConfirmed}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    checklists: {
                      ...p.checklists,
                      finalSubmissionConfirmed: e.target.checked,
                    },
                  }))
                }
                className="w-4 h-4 accent-[#244B73] mt-0.5"
              />
              <span>
                I confirm that all information, files, and declarations are accurate, and I
                understand that this manuscript will remain a private editorial submission
                unless accepted and published by OBRC editors.
              </span>
            </label>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#D7DBE0]">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => {
                  persistDraft(draft, false);
                  setStepError(null);
                  setStep((s) => Math.max(1, s - 1));
                }}
                className="obrc-btn"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => persistDraft(draft, true)}
              className="obrc-btn"
            >
              Save Draft
            </button>
          </div>

          <div className="flex items-center gap-2">
            {step < 6 ? (
              <button
                type="button"
                onClick={handleContinue}
                className="obrc-btn obrc-btn-primary"
              >
                Save &amp; Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={!allChecksPass || !draft.checklists.finalSubmissionConfirmed || !backendReady || saving}
                onClick={handleFinalSubmit}
                className="obrc-btn obrc-btn-primary"
              >
                {saving ? 'Submitting…' : 'Submit Manuscript'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ManuscriptWizard() {
  const { user, submissions, hydrated, startSubmissionDraft } = useApp();
  const searchParams = useSearchParams();
  const draftId = searchParams.get('draft');
  const [createdDraft, setCreatedDraft] = useState<Submission | null>(null);

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading manuscript submission window…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[700px]">
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] mb-2">
          Submit Manuscript
        </h1>
        <p className="text-[14px] text-[#1A1A1A] mb-4">
          Manuscript submissions enter OBRC&apos;s private repository deposit review and
          curation workflow. Submitted manuscripts are never displayed publicly unless
          cleared and published as a repository Manuscript record. OBRC does not operate a
          journal and does not provide peer review.
        </p>
        <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] p-5 space-y-3">
          <p className="font-bold text-[#1A1A1A]">Author sign in required</p>
          <p className="text-[13px]">
            Only registered, signed-in authors may start or submit a manuscript for
            repository deposit.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/login" className="obrc-btn obrc-btn-primary">
              Author sign in
            </Link>
            <Link href="/signup" className="obrc-btn">
              Author registration
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const existingDraft = draftId ? getSubmission(submissions, draftId) : undefined;
  const activeDraft =
    existingDraft && existingDraft.status === 'Draft' ? existingDraft : createdDraft;

  if (!activeDraft) {
    return (
      <div className="obrc-container py-8 max-w-[780px]">
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] mb-2">
          New Manuscript Submission
        </h1>
        <p className="text-[14px] text-[#1A1A1A] mb-4">
          This 7-step submission window collects article metadata, authors and CRediT roles,
          structured abstract, categorized files (manuscript, title page, cover letter,
          reporting guideline checklist), declarations, and optional deposit notes.
        </p>
        <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] p-4 mb-5 text-[13px]">
          Submitted manuscripts remain private during repository deposit review until cleared
          and published as a public Manuscript record. You can save your draft at any step
          and resume from{' '}
          <Link href="/submissions" className="obrc-link">
            My Submissions
          </Link>
          .
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const d = startSubmissionDraft();
              setCreatedDraft(d);
            }}
            className="obrc-btn obrc-btn-primary"
          >
            Start new manuscript draft
          </button>
          <Link href="/submissions" className="obrc-btn">
            View My Submissions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <WizardInner
      key={`${user.id}-${activeDraft.submissionId}`}
      initialDraft={activeDraft}
      user={user}
    />
  );
}
