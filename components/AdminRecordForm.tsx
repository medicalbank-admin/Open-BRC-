'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createMockChecksum } from '@/lib/api';
import {
  Author,
  EditorialStatus,
  LICENCE_OPTIONS,
  ObrcRecord,
  RecordFile,
  STATE_CAVEATS,
  STATUS_LABELS,
} from '@/lib/types';
import { useApp } from './AppContext';
import { StateBadge } from './StateBadge';

interface AdminRecordFormProps {
  mode: 'manuscript' | 'journal_publication'; // strictly never protocol
  editingRecord?: ObrcRecord;
  onSaved: (record: ObrcRecord) => void;
  onCancel: () => void;
}

interface AuthorRow {
  name: string;
  affiliation: string;
}

export function AdminRecordForm({
  mode,
  editingRecord,
  onSaved,
  onCancel,
}: AdminRecordFormProps) {
  const { saveAdminRecord, showNotice } = useApp();

  const [title, setTitle] = useState(editingRecord?.title || '');
  const [authors, setAuthors] = useState<AuthorRow[]>(() =>
    editingRecord && editingRecord.authors.length > 0
      ? editingRecord.authors.map((a) => ({
          name: a.name,
          affiliation:
            a.affiliationIndices[0] && editingRecord.affiliations[a.affiliationIndices[0] - 1]
              ? editingRecord.affiliations[a.affiliationIndices[0] - 1]
              : '',
        }))
      : [{ name: '', affiliation: '' }]
  );
  const [bg, setBg] = useState(
    editingRecord?.structuredAbstract.find((s) => s.label === 'Background')?.text || ''
  );
  const [methods, setMethods] = useState(
    editingRecord?.structuredAbstract.find((s) => s.label === 'Methods')?.text || ''
  );
  const [results, setResults] = useState(
    editingRecord?.structuredAbstract.find((s) => s.label === 'Results')?.text || ''
  );
  const [conclusions, setConclusions] = useState(
    editingRecord?.structuredAbstract.find((s) => s.label === 'Conclusions')?.text || ''
  );
  const [keywords, setKeywords] = useState(editingRecord?.keywords.join(', ') || '');
  const [licence, setLicence] = useState(editingRecord?.licence || LICENCE_OPTIONS[0]);
  const [status, setStatus] = useState<EditorialStatus>(
    editingRecord?.status || (mode === 'journal_publication' ? 'published' : 'draft')
  );
  const [doi, setDoi] = useState(editingRecord?.doi || '');
  const [sourceUrl, setSourceUrl] = useState(editingRecord?.sourceUrl || '');
  const [journalName, setJournalName] = useState(
    editingRecord?.journalName || ''
  );
  const [journalCitation, setJournalCitation] = useState(
    editingRecord?.journalCitation || ''
  );
  const [volume, setVolume] = useState(editingRecord?.volume || '');
  const [issue, setIssue] = useState(editingRecord?.issue || '');
  const [pages, setPages] = useState(editingRecord?.pages || '');
  const [prStart, setPrStart] = useState(editingRecord?.peerReviewStartDate || '');
  const [prEnd, setPrEnd] = useState(editingRecord?.peerReviewEndDate || '');
  const [acceptedAt, setAcceptedAt] = useState(editingRecord?.acceptedAt || '');
  const [decisionNotes, setDecisionNotes] = useState(editingRecord?.decisionNotes || '');
  const [files, setFiles] = useState<RecordFile[]>(editingRecord?.files || []);
  const [error, setError] = useState<string | null>(null);

  const handleAddFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFiles((prev) => [
      ...prev,
      {
        id: `file-${Date.now()}`,
        filename: f.name,
        sizeBytes: f.size,
        mimeType: f.type || 'application/pdf',
        label: mode === 'journal_publication' ? 'Version of record' : 'Repository manuscript',
        checksumSha256: createMockChecksum(`${f.name}:${f.size}`),
        uploadedAt: new Date().toISOString().slice(0, 10),
        version: editingRecord ? editingRecord.version + 1 : 1,
      },
    ]);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 10) {
      setError('Title must be at least 10 characters long.');
      return;
    }
    if (!authors.some((a) => a.name.trim())) {
      setError('Add at least one author.');
      return;
    }
    if (!bg.trim()) {
      setError('Background section of the abstract is required.');
      return;
    }
    if (mode === 'journal_publication' && !journalName.trim()) {
      setError('External journal name is required for Journal Publication (external) records.');
      return;
    }

    const affiliations: string[] = [];
    const affMap = new Map<string, number>();
    const authorList: Author[] = [];
    for (const row of authors) {
      if (!row.name.trim()) continue;
      const indices: number[] = [];
      const aff = row.affiliation.trim();
      if (aff) {
        if (!affMap.has(aff)) {
          affiliations.push(aff);
          affMap.set(aff, affiliations.length);
        }
        indices.push(affMap.get(aff)!);
      }
      authorList.push({ name: row.name.trim(), affiliationIndices: indices });
    }

    const saved = saveAdminRecord({
      existingObrcId: editingRecord?.obrcId,
      state: mode,
      title,
      authors: authorList,
      affiliations,
      structuredAbstract: [
        { label: 'Background', text: bg.trim() },
        ...(methods.trim() ? [{ label: 'Methods', text: methods.trim() }] : []),
        ...(results.trim() ? [{ label: 'Results', text: results.trim() }] : []),
        ...(conclusions.trim() ? [{ label: 'Conclusions', text: conclusions.trim() }] : []),
      ],
      keywords: keywords
        .split(/[,;]+/)
        .map((k) => k.trim())
        .filter(Boolean),
      licence,
      status,
      doi: doi.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      journalName: mode === 'journal_publication' ? journalName : undefined,
      journalCitation: mode === 'journal_publication' ? journalCitation : undefined,
      volume: mode === 'journal_publication' ? volume : undefined,
      issue: mode === 'journal_publication' ? issue : undefined,
      pages: mode === 'journal_publication' ? pages : undefined,
      peerReviewStartDate: prStart || undefined,
      peerReviewEndDate: prEnd || undefined,
      acceptedAt: acceptedAt || undefined,
      decisionNotes: decisionNotes || undefined,
      files,
    });

    showNotice(
      `${editingRecord ? 'Updated' : 'Created'} ${
        mode === 'journal_publication' ? 'Journal Publication' : 'Manuscript'
      } ${saved.obrcId}.`
    );
    onSaved(saved);
  };

  return (
    <form onSubmit={handleSubmit} className="border border-[#D7DBE0] p-5 bg-white space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7DBE0] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[18px] font-bold text-[#1A1A1A]">
            {editingRecord
              ? `Edit ${editingRecord.obrcId}`
              : mode === 'journal_publication'
              ? 'Archive Journal Publication (external)'
              : 'Create Manuscript'}
          </h2>
          <StateBadge state={mode} />
        </div>
        <span className="text-[12px] text-[#555555]">
          State locked — editorial records cannot be changed to another state
        </span>
      </div>

      <p className="text-[13px] italic text-[#555555]">{STATE_CAVEATS[mode]}</p>

      {error && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
        >
          {error}
        </div>
      )}

      <div>
        <label htmlFor="adm-title" className="block text-[13px] font-bold mb-1">
          Title <span className="text-[#8B1E1E]">*</span>
        </label>
        <input
          id="adm-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="obrc-input w-full"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="adm-status" className="block text-[13px] font-bold mb-1">
            Editorial status
          </label>
          <select
            id="adm-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as EditorialStatus)}
            className="obrc-select w-full"
          >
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

        <div>
          <label htmlFor="adm-licence" className="block text-[13px] font-bold mb-1">
            Licence
          </label>
          <select
            id="adm-licence"
            value={licence}
            onChange={(e) => setLicence(e.target.value)}
            className="obrc-select w-full"
          >
            {LICENCE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="adm-doi" className="block text-[13px] font-bold mb-1">
            DOI (optional)
          </label>
          <input
            id="adm-doi"
            type="text"
            placeholder="10.5555/obrc..."
            value={doi}
            onChange={(e) => setDoi(e.target.value)}
            className="obrc-input w-full"
          />
        </div>
      </div>

      {/* Authors */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[13px] font-bold">
            Authors &amp; affiliations <span className="text-[#8B1E1E]">*</span>
          </span>
          <button
            type="button"
            onClick={() => setAuthors((prev) => [...prev, { name: '', affiliation: '' }])}
            className="obrc-btn obrc-btn-sm"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add author
          </button>
        </div>
        <div className="space-y-2">
          {authors.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_auto] gap-2 bg-[#F7F8FA] border border-[#D7DBE0] p-2"
            >
              <input
                type="text"
                placeholder={`Author ${idx + 1} full name`}
                aria-label={`Author ${idx + 1} full name`}
                value={row.name}
                onChange={(e) =>
                  setAuthors((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a))
                  )
                }
                className="obrc-input text-[13px]"
              />
              <input
                type="text"
                placeholder="Affiliation"
                aria-label={`Author ${idx + 1} affiliation`}
                value={row.affiliation}
                onChange={(e) =>
                  setAuthors((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, affiliation: e.target.value } : a))
                  )
                }
                className="obrc-input text-[13px]"
              />
              <button
                type="button"
                disabled={authors.length <= 1}
                aria-label={`Remove author ${idx + 1}`}
                onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== idx))}
                className="obrc-btn obrc-btn-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Structured Abstract */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="adm-bg" className="block text-[13px] font-bold mb-1">
            Background <span className="text-[#8B1E1E]">*</span>
          </label>
          <textarea
            id="adm-bg"
            rows={3}
            value={bg}
            onChange={(e) => setBg(e.target.value)}
            className="obrc-textarea w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor="adm-methods" className="block text-[13px] font-bold mb-1">
            Methods
          </label>
          <textarea
            id="adm-methods"
            rows={3}
            value={methods}
            onChange={(e) => setMethods(e.target.value)}
            className="obrc-textarea w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor="adm-results" className="block text-[13px] font-bold mb-1">
            Results
          </label>
          <textarea
            id="adm-results"
            rows={3}
            value={results}
            onChange={(e) => setResults(e.target.value)}
            className="obrc-textarea w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor="adm-concl" className="block text-[13px] font-bold mb-1">
            Conclusions
          </label>
          <textarea
            id="adm-concl"
            rows={3}
            value={conclusions}
            onChange={(e) => setConclusions(e.target.value)}
            className="obrc-textarea w-full text-[13px]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="adm-keywords" className="block text-[13px] font-bold mb-1">
            Keywords (comma separated)
          </label>
          <input
            id="adm-keywords"
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            className="obrc-input w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor="adm-source" className="block text-[13px] font-bold mb-1">
            External source URL (optional)
          </label>
          <input
            id="adm-source"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://..."
            className="obrc-input w-full text-[13px]"
          />
        </div>
      </div>

      {/* Journal Publication exclusive fields */}
      {mode === 'journal_publication' && (
        <fieldset className="border border-[#8DB296] bg-[#F7FAF7] p-4 space-y-3">
          <legend className="px-1.5 text-[12px] font-bold uppercase tracking-[0.04em] text-[#1E4629]">
            External Journal Bibliographic Citation &amp; Deposit Review Metadata
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label htmlFor="adm-jname" className="block text-[12px] font-bold mb-1">
                Journal name <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="adm-jname"
                type="text"
                value={journalName}
                onChange={(e) => setJournalName(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="adm-jcit" className="block text-[12px] font-bold mb-1">
                Formatted citation string
              </label>
              <input
                id="adm-jcit"
                type="text"
                placeholder="2026;14(3):120-134."
                value={journalCitation}
                onChange={(e) => setJournalCitation(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="adm-vol" className="block text-[12px] font-bold mb-1">
                Volume
              </label>
              <input
                id="adm-vol"
                type="text"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="adm-iss" className="block text-[12px] font-bold mb-1">
                Issue
              </label>
              <input
                id="adm-iss"
                type="text"
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="adm-pages" className="block text-[12px] font-bold mb-1">
                Pages
              </label>
              <input
                id="adm-pages"
                type="text"
                placeholder="104-118"
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="adm-pr-start" className="block text-[12px] font-bold mb-1">
                Peer review start
              </label>
              <input
                id="adm-pr-start"
                type="date"
                value={prStart}
                onChange={(e) => setPrStart(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="adm-pr-end" className="block text-[12px] font-bold mb-1">
                Peer review end
              </label>
              <input
                id="adm-pr-end"
                type="date"
                value={prEnd}
                onChange={(e) => setPrEnd(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="adm-acc" className="block text-[12px] font-bold mb-1">
                Accepted date
              </label>
              <input
                id="adm-acc"
                type="date"
                value={acceptedAt}
                onChange={(e) => setAcceptedAt(e.target.value)}
                className="obrc-input w-full text-[13px]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="adm-decision" className="block text-[12px] font-bold mb-1">
              Editor decision note
            </label>
            <textarea
              id="adm-decision"
              rows={2}
              value={decisionNotes}
              onChange={(e) => setDecisionNotes(e.target.value)}
              className="obrc-textarea w-full text-[13px]"
            />
          </div>
        </fieldset>
      )}

      {/* Attach file */}
      <div className="border-t border-[#D7DBE0] pt-3">
        <label htmlFor="adm-file" className="block text-[13px] font-bold mb-1">
          Attach file (optional)
        </label>
        <input id="adm-file" type="file" onChange={handleAddFile} className="text-[13px]" />
        {files.length > 0 && (
          <ul className="mt-2 text-[12px] space-y-1">
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-2">
                <span>{f.filename}</span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((item) => item.id !== f.id))}
                  className="text-[#8B1E1E] underline cursor-pointer"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#D7DBE0]">
        <button type="submit" className="obrc-btn obrc-btn-primary">
          {editingRecord
            ? 'Save changes'
            : mode === 'journal_publication'
            ? 'Archive Journal Publication (external)'
            : 'Create Manuscript'}
        </button>
        <button type="button" onClick={onCancel} className="obrc-btn">
          Cancel
        </button>
      </div>
    </form>
  );
}
