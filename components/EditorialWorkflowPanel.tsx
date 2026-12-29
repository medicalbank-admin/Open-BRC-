'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { EditorialStatus, ObrcRecord, STATUS_LABELS } from '@/lib/types';
import { StateBadge, StatusBadge } from './StateBadge';
import { useApp } from './AppContext';

const WORKFLOW_STEPS: EditorialStatus[] = [
  'submitted',
  'under_review',
  'revision_requested',
  'accepted',
  'published',
];

interface EditorialWorkflowPanelProps {
  record: ObrcRecord;
  onClose: () => void;
}

export function EditorialWorkflowPanel({ record, onClose }: EditorialWorkflowPanelProps) {
  const { updateWorkflow, showNotice } = useApp();
  const [status, setStatus] = useState<EditorialStatus>(record.status);
  const [decisionNotes, setDecisionNotes] = useState(record.decisionNotes || '');
  const [versionNote, setVersionNote] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerEmail, setReviewerEmail] = useState('');
  const [reviewerAffiliation, setReviewerAffiliation] = useState('');
  const [reviewerError, setReviewerError] = useState<string | null>(null);

  const currentStepIdx = WORKFLOW_STEPS.indexOf(record.status);

  const handleSaveStatusAndDecision = (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkflow(record.obrcId, {
      status,
      decisionNotes: decisionNotes.trim() || undefined,
      versionNote: versionNote.trim() || undefined,
    });
    setVersionNote('');
    showNotice(`Updated workflow for ${record.obrcId} (${STATUS_LABELS[status]}).`);
  };

  const handleAssignReviewer = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewerError(null);
    if (!reviewerName.trim() || !reviewerEmail.trim() || !reviewerEmail.includes('@')) {
      setReviewerError('Provide both reviewer full name and a valid email address.');
      return;
    }
    updateWorkflow(record.obrcId, {
      addReviewer: {
        name: reviewerName.trim(),
        email: reviewerEmail.trim(),
        affiliation: reviewerAffiliation.trim() || undefined,
        recommendation: 'pending',
      },
    });
    setReviewerName('');
    setReviewerEmail('');
    setReviewerAffiliation('');
    showNotice(`Assigned reviewer to ${record.obrcId}.`);
  };

  const handleReviewerRecommendation = (
    reviewerId: string,
    recommendation: 'accept' | 'minor_revision' | 'major_revision' | 'reject' | 'pending'
  ) => {
    updateWorkflow(record.obrcId, {
      updateReviewerId: reviewerId,
      reviewerUpdate: {
        recommendation,
        completedAt: recommendation === 'pending' ? undefined : new Date().toISOString().slice(0, 10),
      },
    });
    showNotice('Reviewer recommendation saved.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workflow-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[820px] max-h-[90vh] overflow-y-auto bg-white border-2 border-[#244B73]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 bg-[#F7F8FA] border-b border-[#D7DBE0] sticky top-0 z-10">
          <div>
            <h2 id="workflow-modal-title" className="text-[16px] font-bold text-[#1A1A1A]">
              Repository Deposit Review &amp; Curation — {record.obrcId}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <StateBadge state={record.state} />
              <StatusBadge status={record.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workflow panel"
            className="p-1 text-[#1A1A1A] hover:bg-[#E8EEF5] border border-transparent hover:border-[#244B73] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5">
          <p className="text-[13px] font-semibold text-[#1A1A1A]">{record.title}</p>

          {/* Visual status step bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#D7DBE0] text-[12px]">
            {WORKFLOW_STEPS.map((st, idx) => {
              const isCurrent = record.status === st;
              const isDone = currentStepIdx !== -1 && idx < currentStepIdx;
              return (
                <div
                  key={st}
                  className={`px-2.5 py-2 border-r border-b sm:border-b-0 border-[#D7DBE0] last:border-r-0 ${
                    isCurrent
                      ? 'bg-[#244B73] text-white font-bold'
                      : isDone
                      ? 'bg-[#EAF3EC] text-[#1E4629] font-semibold'
                      : 'bg-[#F7F8FA] text-[#555555]'
                  }`}
                >
                  {idx + 1}. {STATUS_LABELS[st]}
                </div>
              );
            })}
          </div>

          {/* Status & editorial decision form */}
          <form
            onSubmit={handleSaveStatusAndDecision}
            className="border border-[#D7DBE0] p-3.5 space-y-3"
          >
            <h3 className="text-[14px] font-bold text-[#1A1A1A]">
              Update status &amp; editorial decision
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="wf-status" className="block text-[12px] font-bold mb-1">
                  Editorial status
                </label>
                <select
                  id="wf-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EditorialStatus)}
                  className="obrc-select w-full text-[13px]"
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
                <label htmlFor="wf-version-note" className="block text-[12px] font-bold mb-1">
                  Optional version history note (bumps version)
                </label>
                <input
                  id="wf-version-note"
                  type="text"
                  value={versionNote}
                  onChange={(e) => setVersionNote(e.target.value)}
                  placeholder="e.g., Incorporated minor reviewer revisions"
                  className="obrc-input w-full text-[13px]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="wf-decision" className="block text-[12px] font-bold mb-1">
                Editorial decision letter / summary note
              </label>
              <textarea
                id="wf-decision"
                rows={3}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                className="obrc-textarea w-full text-[13px]"
              />
            </div>
            <button type="submit" className="obrc-btn obrc-btn-primary obrc-btn-sm">
              Save workflow update
            </button>
          </form>

          {/* Reviewers section */}
          <div className="border border-[#D7DBE0] p-3.5 space-y-3">
            <h3 className="text-[14px] font-bold text-[#1A1A1A]">
              Assigned reviewers ({record.reviewers.length})
            </h3>
            {record.reviewers.length > 0 && (
              <div className="overflow-x-auto">
                <table className="obrc-table text-[12px]">
                  <thead>
                    <tr>
                      <th>Reviewer</th>
                      <th>Assigned</th>
                      <th>Completed</th>
                      <th>Recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {record.reviewers.map((rev) => (
                      <tr key={rev.id}>
                        <td>
                          <div className="font-semibold">{rev.name}</div>
                          <div className="text-[#555555]">{rev.email}</div>
                          {rev.affiliation && (
                            <div className="text-[#555555]">{rev.affiliation}</div>
                          )}
                        </td>
                        <td className="tabular-nums whitespace-nowrap">{rev.assignedAt}</td>
                        <td className="tabular-nums whitespace-nowrap">
                          {rev.completedAt || 'Pending'}
                        </td>
                        <td>
                          <select
                            aria-label={`Recommendation for ${rev.name}`}
                            value={rev.recommendation || 'pending'}
                            onChange={(e) =>
                              handleReviewerRecommendation(
                                rev.id,
                                e.target.value as
                                  | 'accept'
                                  | 'minor_revision'
                                  | 'major_revision'
                                  | 'reject'
                                  | 'pending'
                              )
                            }
                            className="obrc-select text-[12px] py-1"
                          >
                            <option value="pending">Pending</option>
                            <option value="accept">Accept</option>
                            <option value="minor_revision">Minor revision</option>
                            <option value="major_revision">Major revision</option>
                            <option value="reject">Reject</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <form onSubmit={handleAssignReviewer} className="pt-2 border-t border-[#D7DBE0] space-y-2">
              <div className="text-[12px] font-bold">Assign new reviewer</div>
              {reviewerError && (
                <p role="alert" className="text-[12px] text-[#8B1E1E]">
                  {reviewerError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Full name"
                  aria-label="Reviewer full name"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="obrc-input text-[12px]"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  aria-label="Reviewer email address"
                  value={reviewerEmail}
                  onChange={(e) => setReviewerEmail(e.target.value)}
                  className="obrc-input text-[12px]"
                />
                <input
                  type="text"
                  placeholder="Affiliation (optional)"
                  aria-label="Reviewer affiliation"
                  value={reviewerAffiliation}
                  onChange={(e) => setReviewerAffiliation(e.target.value)}
                  className="obrc-input text-[12px]"
                />
              </div>
              <button type="submit" className="obrc-btn obrc-btn-sm">
                Assign reviewer
              </button>
            </form>
          </div>

          {/* Version History */}
          <div>
            <h3 className="text-[14px] font-bold text-[#1A1A1A] mb-1.5">
              Version history (current: v{record.version})
            </h3>
            <table className="obrc-table text-[12px]">
              <thead>
                <tr>
                  <th className="w-[70px]">Ver.</th>
                  <th className="w-[100px]">Date</th>
                  <th>Summary</th>
                  <th className="w-[150px]">Updated by</th>
                </tr>
              </thead>
              <tbody>
                {record.versionHistory.map((v) => (
                  <tr key={v.version}>
                    <td className="tabular-nums font-semibold">v{v.version}</td>
                    <td className="tabular-nums">{v.date}</td>
                    <td>{v.summary}</td>
                    <td>{v.updatedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
