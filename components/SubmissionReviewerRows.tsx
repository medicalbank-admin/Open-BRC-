'use client';

import React, { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { OpposedReviewer, SubmissionAuthor, SuggestedReviewer } from '@/lib/types';

interface SubmissionReviewerRowsProps {
  suggestedReviewers: SuggestedReviewer[];
  opposedReviewers: OpposedReviewer[];
  authors: SubmissionAuthor[];
  onChangeSuggested: (next: SuggestedReviewer[]) => void;
  onChangeOpposed: (next: OpposedReviewer[]) => void;
}

export function SubmissionReviewerRows({
  suggestedReviewers,
  opposedReviewers,
  authors,
  onChangeSuggested,
  onChangeOpposed,
}: SubmissionReviewerRowsProps) {
  const authorEmails = useMemo(
    () => new Set(authors.map((a) => a.email.trim().toLowerCase()).filter(Boolean)),
    [authors]
  );

  const authorInstitutions = useMemo(
    () =>
      authors
        .flatMap((a) => a.affiliations)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length > 5),
    [authors]
  );

  const getConflictWarning = (r: SuggestedReviewer): string | null => {
    const email = r.email.trim().toLowerCase();
    if (email && authorEmails.has(email)) {
      return 'Conflict warning: this email matches a listed manuscript author.';
    }
    const aff = r.affiliation.trim().toLowerCase();
    if (
      aff.length > 5 &&
      authorInstitutions.some((ai) => ai.includes(aff) || aff.includes(ai))
    ) {
      return 'Conflict warning: suggested reviewer appears to share an institution with an author.';
    }
    return null;
  };

  return (
    <div className="space-y-5">
      {/* Suggested Reviewers (min 3) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#1A1A1A]">
              Suggested reviewers <span className="text-[#8B1E1E] text-[12px]">(Minimum 3 required)</span>
            </h3>
            <p className="text-[12px] text-[#555555]">
              Provide independent reviewers without recent co-authorship or institutional conflicts.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeSuggested([
                ...suggestedReviewers,
                {
                  id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  name: '',
                  email: '',
                  affiliation: '',
                  reason: '',
                },
              ])
            }
            className="obrc-btn obrc-btn-sm"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add suggested reviewer
          </button>
        </div>

        {suggestedReviewers.length === 0 && (
          <p className="text-[13px] text-[#555555] border border-[#D7DBE0] bg-[#F7F8FA] p-3">
            No suggested reviewers added yet. Add at least 3 independent reviewers before submitting.
          </p>
        )}

        {suggestedReviewers.map((sr, idx) => {
          const conflict = getConflictWarning(sr);
          const badEmail = sr.email.trim() && !sr.email.includes('@');
          return (
            <div key={sr.id} className="border border-[#D7DBE0] bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold">Suggested reviewer {idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSuggested(suggestedReviewers.filter((i) => i.id !== sr.id))
                  }
                  aria-label={`Remove suggested reviewer ${idx + 1}`}
                  className="obrc-btn obrc-btn-danger obrc-btn-sm"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <div>
                  <label htmlFor={`sr-name-${sr.id}`} className="block text-[12px] font-semibold mb-0.5">
                    Name <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`sr-name-${sr.id}`}
                    type="text"
                    value={sr.name}
                    onChange={(e) =>
                      onChangeSuggested(
                        suggestedReviewers.map((i) =>
                          i.id === sr.id ? { ...i, name: e.target.value } : i
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor={`sr-email-${sr.id}`} className="block text-[12px] font-semibold mb-0.5">
                    Email <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`sr-email-${sr.id}`}
                    type="email"
                    value={sr.email}
                    onChange={(e) =>
                      onChangeSuggested(
                        suggestedReviewers.map((i) =>
                          i.id === sr.id ? { ...i, email: e.target.value } : i
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor={`sr-aff-${sr.id}`} className="block text-[12px] font-semibold mb-0.5">
                    Affiliation <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`sr-aff-${sr.id}`}
                    type="text"
                    value={sr.affiliation}
                    onChange={(e) =>
                      onChangeSuggested(
                        suggestedReviewers.map((i) =>
                          i.id === sr.id ? { ...i, affiliation: e.target.value } : i
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor={`sr-reason-${sr.id}`} className="block text-[12px] font-semibold mb-0.5">
                    Reason / expertise
                  </label>
                  <input
                    id={`sr-reason-${sr.id}`}
                    type="text"
                    value={sr.reason}
                    onChange={(e) =>
                      onChangeSuggested(
                        suggestedReviewers.map((i) =>
                          i.id === sr.id ? { ...i, reason: e.target.value } : i
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
              </div>
              {badEmail && (
                <p role="alert" className="text-[12px] text-[#8B1E1E]">
                  Enter a valid email address for this reviewer.
                </p>
              )}
              {conflict && (
                <p role="alert" className="text-[12px] text-[#6B3212] bg-[#FDF1EA] border border-[#C78F6B] px-2 py-1">
                  {conflict}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Opposed Reviewers (optional) */}
      <div className="space-y-2.5 pt-3 border-t border-[#D7DBE0]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#1A1A1A]">
              Opposed reviewers <span className="text-[#555555] text-[12px] font-normal">(Optional)</span>
            </h3>
            <p className="text-[12px] text-[#555555]">
              Specify reviewers you request to exclude due to competing interests or prior disputes.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeOpposed([
                ...opposedReviewers,
                {
                  id: `or-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  name: '',
                  affiliation: '',
                  email: '',
                  reason: '',
                },
              ])
            }
            className="obrc-btn obrc-btn-sm"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add opposed reviewer
          </button>
        </div>

        {opposedReviewers.map((op, idx) => (
          <div key={op.id} className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold">Opposed reviewer {idx + 1}</span>
              <button
                type="button"
                onClick={() => onChangeOpposed(opposedReviewers.filter((i) => i.id !== op.id))}
                aria-label={`Remove opposed reviewer ${idx + 1}`}
                className="obrc-btn obrc-btn-danger obrc-btn-sm"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                aria-label={`Opposed reviewer ${idx + 1} name`}
                placeholder="Name"
                value={op.name}
                onChange={(e) =>
                  onChangeOpposed(
                    opposedReviewers.map((i) =>
                      i.id === op.id ? { ...i, name: e.target.value } : i
                    )
                  )
                }
                className="obrc-input text-[13px]"
              />
              <input
                type="text"
                aria-label={`Opposed reviewer ${idx + 1} affiliation`}
                placeholder="Affiliation (optional)"
                value={op.affiliation || ''}
                onChange={(e) =>
                  onChangeOpposed(
                    opposedReviewers.map((i) =>
                      i.id === op.id ? { ...i, affiliation: e.target.value } : i
                    )
                  )
                }
                className="obrc-input text-[13px]"
              />
              <input
                type="text"
                aria-label={`Opposed reviewer ${idx + 1} reason`}
                placeholder="Reason for exclusion"
                value={op.reason}
                onChange={(e) =>
                  onChangeOpposed(
                    opposedReviewers.map((i) =>
                      i.id === op.id ? { ...i, reason: e.target.value } : i
                    )
                  )
                }
                className="obrc-input text-[13px]"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
