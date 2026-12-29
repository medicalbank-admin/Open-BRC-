'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Plus, Trash2, Upload } from 'lucide-react';
import { createMockChecksum, getRecordByObrcId } from '@/lib/api';
import { formatFileSize } from '@/lib/citations';
import {
  Author,
  LICENCE_OPTIONS,
  ObrcRecord,
  RecordFile,
  STATE_CAVEATS,
  User,
} from '@/lib/types';
import { useApp } from './AppContext';
import { StateBadge } from './StateBadge';

interface AuthorRow {
  name: string;
  affiliation: string;
  orcid: string;
}

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

function ProtocolFormInner({
  user,
  existing,
  editObrcId,
}: {
  user: User;
  existing?: ObrcRecord;
  editObrcId: string | null;
}) {
  const { saveProtocol, showNotice } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [title, setTitle] = useState(existing?.title || '');
  const [authors, setAuthors] = useState<AuthorRow[]>(() =>
    existing && existing.authors.length > 0
      ? existing.authors.map((a) => ({
          name: a.name,
          affiliation:
            a.affiliationIndices[0] && existing.affiliations[a.affiliationIndices[0] - 1]
              ? existing.affiliations[a.affiliationIndices[0] - 1]
              : '',
          orcid: a.orcid || '',
        }))
      : [
          {
            name: user.name || '',
            affiliation: user.affiliation || '',
            orcid: user.orcid || '',
          },
        ]
  );
  const [summaryText, setSummaryText] = useState(
    existing?.structuredAbstract.find((s) => s.label === 'Background')?.text || ''
  );
  const [objectivesText, setObjectivesText] = useState(
    existing?.structuredAbstract.find((s) => s.label === 'Objectives')?.text || ''
  );
  const [methodsText, setMethodsText] = useState(
    existing?.structuredAbstract.find((s) => s.label === 'Methods')?.text || ''
  );
  const [keywordsInput, setKeywordsInput] = useState(
    existing?.keywords.join(', ') || ''
  );
  const [licence, setLicence] = useState(existing?.licence || LICENCE_OPTIONS[0]);
  const [funding, setFunding] = useState(existing?.declarations?.funding || '');
  const [conflicts, setConflicts] = useState(
    existing?.declarations?.conflictsOfInterest || ''
  );
  const [ethics, setEthics] = useState(existing?.declarations?.ethicsApproval || '');
  const [files, setFiles] = useState<RecordFile[]>(existing?.files || []);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ObrcRecord | null>(null);

  if (confirmation) {
    return (
      <div className="obrc-container py-8 max-w-[760px]">
        <div className="border border-[#244B73] bg-[#F7F8FA] p-5 mb-5">
          <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">
            {confirmation.status === 'published'
              ? 'Protocol Registered'
              : 'Protocol Draft Saved'}
          </h1>
          <p className="text-[14px] mb-3">
            Unique identifier assigned:{' '}
            <strong className="text-[16px] text-[#1A1A1A] tabular-nums">
              {confirmation.obrcId}
            </strong>
          </p>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <StateBadge state="protocol" />
            <span className="text-[13px] text-[#555555]">
              Status: <strong className="uppercase">{confirmation.status}</strong>
            </span>
          </div>
          <p className="text-[13px] italic text-[#555555] mb-4">
            {STATE_CAVEATS.protocol}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/records/${encodeURIComponent(confirmation.obrcId)}`}
              className="obrc-btn obrc-btn-primary"
            >
              View record page
            </Link>
            <Link href="/account" className="obrc-btn">
              Go to My Protocols
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setStep(1);
                setTitle('');
                setSummaryText('');
                setObjectivesText('');
                setMethodsText('');
                setKeywordsInput('');
                setFunding('');
                setConflicts('');
                setEthics('');
                setFiles([]);
              }}
              className="obrc-btn"
            >
              Register another protocol
            </button>
          </div>
        </div>
      </div>
    );
  }

  const buildNormalizedAuthors = (): {
    authorList: Author[];
    affiliations: string[];
  } => {
    const affiliations: string[] = [];
    const affIndexMap = new Map<string, number>();
    const authorList: Author[] = [];

    for (const row of authors) {
      if (!row.name.trim()) continue;
      const affIndices: number[] = [];
      const affClean = row.affiliation.trim();
      if (affClean) {
        if (!affIndexMap.has(affClean)) {
          affiliations.push(affClean);
          affIndexMap.set(affClean, affiliations.length);
        }
        affIndices.push(affIndexMap.get(affClean)!);
      }
      authorList.push({
        name: row.name.trim(),
        affiliationIndices: affIndices,
        orcid: row.orcid.trim() || undefined,
      });
    }
    return { authorList, affiliations };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    const valid: RecordFile[] = [];
    for (const f of selected) {
      if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
        setFileError(
          `"${f.name}" is not a PDF file. Only PDF protocol documents are accepted.`
        );
        continue;
      }
      if (f.size > MAX_PDF_BYTES) {
        setFileError(`"${f.name}" exceeds the 20 MB maximum file size.`);
        continue;
      }
      valid.push({
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        filename: f.name,
        sizeBytes: f.size,
        mimeType: 'application/pdf',
        label: 'Protocol document (PDF)',
        checksumSha256: createMockChecksum(`${f.name}:${f.size}`),
        uploadedAt: new Date().toISOString().slice(0, 10),
        version: 1,
      });
    }
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
    }
    e.target.value = '';
  };

  const validateStep = (targetStep: number): boolean => {
    setFormError(null);
    if (targetStep === 1) {
      if (title.trim().length < 10) {
        setFormError('Protocol title must be at least 10 characters.');
        return false;
      }
      if (!authors.some((a) => a.name.trim().length > 0)) {
        setFormError('Add at least one author name.');
        return false;
      }
    }
    if (targetStep === 2) {
      if (summaryText.trim().length < 30) {
        setFormError('Provide a background/summary of at least 30 characters.');
        return false;
      }
    }
    return true;
  };

  const handleSave = (submitMode: 'draft' | 'publish') => {
    setFormError(null);
    if (!title.trim()) {
      setFormError('Protocol title is required before saving.');
      setStep(1);
      return;
    }
    if (submitMode === 'publish') {
      if (!validateStep(1)) {
        setStep(1);
        return;
      }
      if (!validateStep(2)) {
        setStep(2);
        return;
      }
    }

    const { authorList, affiliations } = buildNormalizedAuthors();
    const keywords = keywordsInput
      .split(/[,;]+/)
      .map((k) => k.trim())
      .filter(Boolean);

    const saved = saveProtocol({
      existingObrcId: editObrcId || undefined,
      title,
      authors: authorList,
      affiliations,
      summaryText: summaryText.trim() || 'Draft summary pending completion.',
      objectivesText,
      methodsText,
      keywords,
      licence,
      files,
      declarations: {
        funding: funding.trim() || undefined,
        conflictsOfInterest: conflicts.trim() || undefined,
        ethicsApproval: ethics.trim() || undefined,
      },
      submitMode,
    });
    showNotice(
      submitMode === 'publish'
        ? `Registered protocol ${saved.obrcId}.`
        : `Saved draft ${saved.obrcId}.`
    );
    setConfirmation(saved);
  };

  const steps = [
    { num: 1, label: '1. Title & Authors' },
    { num: 2, label: '2. Summary & Keywords' },
    { num: 3, label: '3. Files, Licence & Declarations' },
    { num: 4, label: '4. Review & Submit' },
  ] as const;

  const { authorList: previewAuthors } = buildNormalizedAuthors();

  return (
    <div className="obrc-container py-6 max-w-[920px]">
      <div className="border-b border-[#D7DBE0] pb-3 mb-4">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A]">
            {editObrcId ? `Edit Protocol Draft (${editObrcId})` : 'Register a Protocol'}
          </h1>
          <StateBadge state="protocol" />
        </div>
        <p className="text-[14px] text-[#1A1A1A] max-w-[74ch]">
          Self-service protocol registration assigns a unique OBRC identifier (
          <code>OBRC-P-XXXX</code>). {STATE_CAVEATS.protocol}
        </p>
        <p className="text-[12px] text-[#555555] mt-1">
          Note: Manuscripts and journal publications are published exclusively by OBRC
          administrators and editors; this form creates Registered Protocol records only.
        </p>
      </div>

      <nav
        aria-label="Registration steps"
        className="grid grid-cols-2 sm:grid-cols-4 border border-[#D7DBE0] mb-5 text-[12px]"
      >
        {steps.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => {
              if (s.num <= step || validateStep(step)) {
                setStep(s.num);
              }
            }}
            aria-current={step === s.num ? 'step' : undefined}
            className={`px-3 py-2 text-left border-r border-b sm:border-b-0 border-[#D7DBE0] last:border-r-0 cursor-pointer ${
              step === s.num
                ? 'bg-[#244B73] text-white font-bold'
                : s.num < step
                ? 'bg-[#EAF0F6] text-[#1D3C5C] font-semibold'
                : 'bg-[#F7F8FA] text-[#555555]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {formError && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C] mb-4"
        >
          {formError}
        </div>
      )}

      <div className="border border-[#D7DBE0] p-5 bg-white space-y-5">
        {step === 1 && (
          <>
            <div>
              <label htmlFor="proto-title" className="block text-[13px] font-bold mb-1">
                Protocol title <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="proto-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter full descriptive study protocol title"
                className="obrc-input w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold">
                  Authors &amp; affiliations <span className="text-[#8B1E1E]">*</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setAuthors((prev) => [...prev, { name: '', affiliation: '', orcid: '' }])
                  }
                  className="obrc-btn obrc-btn-sm"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add author
                </button>
              </div>
              <div className="space-y-3">
                {authors.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_160px_auto] gap-2 border border-[#D7DBE0] bg-[#F7F8FA] p-2.5 items-end"
                  >
                    <div>
                      <label
                        htmlFor={`author-name-${idx}`}
                        className="block text-[12px] font-semibold mb-0.5"
                      >
                        Author {idx + 1} full name
                      </label>
                      <input
                        id={`author-name-${idx}`}
                        type="text"
                        value={row.name}
                        onChange={(e) =>
                          setAuthors((prev) =>
                            prev.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a))
                          )
                        }
                        className="obrc-input w-full text-[13px]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`author-aff-${idx}`}
                        className="block text-[12px] font-semibold mb-0.5"
                      >
                        Affiliation
                      </label>
                      <input
                        id={`author-aff-${idx}`}
                        type="text"
                        value={row.affiliation}
                        onChange={(e) =>
                          setAuthors((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, affiliation: e.target.value } : a
                            )
                          )
                        }
                        className="obrc-input w-full text-[13px]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`author-orcid-${idx}`}
                        className="block text-[12px] font-semibold mb-0.5"
                      >
                        ORCID (optional)
                      </label>
                      <input
                        id={`author-orcid-${idx}`}
                        type="text"
                        placeholder="0000-0000-0000-0000"
                        value={row.orcid}
                        onChange={(e) =>
                          setAuthors((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, orcid: e.target.value } : a
                            )
                          )
                        }
                        className="obrc-input w-full text-[13px]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={authors.length <= 1}
                      onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove author ${idx + 1}`}
                      className="obrc-btn obrc-btn-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label htmlFor="proto-summary" className="block text-[13px] font-bold mb-1">
                Background / Summary <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="proto-summary"
                rows={4}
                value={summaryText}
                onChange={(e) => setSummaryText(e.target.value)}
                placeholder="State the clinical or scientific rationale and study context."
                className="obrc-textarea w-full"
              />
            </div>

            <div>
              <label htmlFor="proto-objectives" className="block text-[13px] font-bold mb-1">
                Objectives (optional)
              </label>
              <textarea
                id="proto-objectives"
                rows={3}
                value={objectivesText}
                onChange={(e) => setObjectivesText(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>

            <div>
              <label htmlFor="proto-methods" className="block text-[13px] font-bold mb-1">
                Planned methods (optional)
              </label>
              <textarea
                id="proto-methods"
                rows={4}
                value={methodsText}
                onChange={(e) => setMethodsText(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>

            <div>
              <label htmlFor="proto-keywords" className="block text-[13px] font-bold mb-1">
                Keywords (comma or semicolon separated)
              </label>
              <input
                id="proto-keywords"
                type="text"
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
                placeholder="e.g., sepsis, cohort study, diagnostics"
                className="obrc-input w-full"
              />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <label htmlFor="proto-pdf" className="block text-[13px] font-bold mb-1">
                Protocol document upload (PDF, max 20 MB)
              </label>
              <div className="border border-dashed border-[#8C959F] bg-[#F7F8FA] p-4">
                <input
                  id="proto-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  onChange={handleFileChange}
                  className="text-[13px] block w-full"
                />
                <p className="text-[12px] text-[#555555] mt-1 flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Client-side validation verifies PDF type and size. Metadata is stored in
                  local demo storage.
                </p>
              </div>
              {fileError && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#8B1E1E]">
                  {fileError}
                </p>
              )}
              {files.length > 0 && (
                <table className="obrc-table mt-3">
                  <thead>
                    <tr>
                      <th>Filename</th>
                      <th>Size</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {files.map((f) => (
                      <tr key={f.id}>
                        <td>{f.filename}</td>
                        <td className="tabular-nums">{formatFileSize(f.sizeBytes)}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() =>
                              setFiles((prev) => prev.filter((item) => item.id !== f.id))
                            }
                            className="text-[12px] text-[#8B1E1E] underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div>
              <label htmlFor="proto-licence" className="block text-[13px] font-bold mb-1">
                Deposit licence
              </label>
              <select
                id="proto-licence"
                value={licence}
                onChange={(e) => setLicence(e.target.value)}
                className="obrc-select w-full max-w-[340px]"
              >
                {LICENCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3 border-t border-[#D7DBE0] pt-4">
              <h2 className="text-[15px] font-bold">Declarations</h2>
              <div>
                <label htmlFor="proto-funding" className="block text-[13px] font-bold mb-1">
                  Funding statement
                </label>
                <input
                  id="proto-funding"
                  type="text"
                  value={funding}
                  onChange={(e) => setFunding(e.target.value)}
                  className="obrc-input w-full"
                />
              </div>
              <div>
                <label htmlFor="proto-conflicts" className="block text-[13px] font-bold mb-1">
                  Conflicts of interest
                </label>
                <input
                  id="proto-conflicts"
                  type="text"
                  value={conflicts}
                  onChange={(e) => setConflicts(e.target.value)}
                  placeholder="e.g., The authors declare no competing interests."
                  className="obrc-input w-full"
                />
              </div>
              <div>
                <label htmlFor="proto-ethics" className="block text-[13px] font-bold mb-1">
                  Ethics approval / IRB reference
                </label>
                <input
                  id="proto-ethics"
                  type="text"
                  value={ethics}
                  onChange={(e) => setEthics(e.target.value)}
                  className="obrc-input w-full"
                />
              </div>
            </div>
          </>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-[17px] font-bold">Review protocol before registration</h2>
            <table className="obrc-table">
              <tbody>
                <tr>
                  <th className="w-[180px]">State</th>
                  <td>
                    <StateBadge state="protocol" />
                  </td>
                </tr>
                <tr>
                  <th>Title</th>
                  <td className="font-semibold">{title || '—'}</td>
                </tr>
                <tr>
                  <th>Authors</th>
                  <td>
                    {previewAuthors.length > 0
                      ? previewAuthors.map((a) => a.name).join(', ')
                      : '—'}
                  </td>
                </tr>
                <tr>
                  <th>Background / Summary</th>
                  <td>{summaryText || '—'}</td>
                </tr>
                <tr>
                  <th>Keywords</th>
                  <td>{keywordsInput || 'None listed'}</td>
                </tr>
                <tr>
                  <th>Licence</th>
                  <td>{licence}</td>
                </tr>
                <tr>
                  <th>Attached files</th>
                  <td>{files.length > 0 ? files.map((f) => f.filename).join(', ') : 'None'}</td>
                </tr>
              </tbody>
            </table>
            <p className="text-[13px] italic text-[#555555]">
              {STATE_CAVEATS.protocol}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#D7DBE0]">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="obrc-btn"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSave('draft')}
              className="obrc-btn"
            >
              Save draft
            </button>
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateStep(step)) {
                    setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
                  }
                }}
                className="obrc-btn obrc-btn-primary"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSave('publish')}
                className="obrc-btn obrc-btn-primary"
              >
                Submit &amp; register protocol
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProtocolForm() {
  const { user, records, hydrated, setPreviewRole } = useApp();
  const searchParams = useSearchParams();
  const editObrcId = searchParams.get('edit');

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading registration form…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="obrc-container py-8 max-w-[700px]">
        <h1 className="text-[24px] md:text-[26px] font-bold text-[#1A1A1A] mb-2">
          Register a Protocol
        </h1>
        <p className="text-[14px] text-[#1A1A1A] mb-4">
          Self-service protocol registration assigns a unique <code>OBRC-P-XXXX</code>{' '}
          identifier to your study plan. Registered protocols are not peer reviewed and are
          not journal publications.
        </p>
        <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] p-5 space-y-3">
          <p className="font-bold text-[#1A1A1A]">Log in required</p>
          <p className="text-[13px] text-[#1A1A1A]">
            You must be logged in to an OBRC researcher account to register a protocol or
            save drafts.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/login" className="obrc-btn obrc-btn-primary">
              Log in
            </Link>
            <Link href="/signup" className="obrc-btn">
              Create account
            </Link>
            <button
              type="button"
              onClick={() => setPreviewRole('user')}
              className="obrc-btn"
            >
              Preview as Demo Researcher
            </button>
          </div>
        </div>
      </div>
    );
  }

  const existing = editObrcId ? getRecordByObrcId(records, editObrcId) : undefined;
  const validExisting = existing?.state === 'protocol' ? existing : undefined;

  return (
    <ProtocolFormInner
      key={`${user.id}-${validExisting?.obrcId || 'new'}`}
      user={user}
      existing={validExisting}
      editObrcId={validExisting ? validExisting.obrcId : null}
    />
  );
}
