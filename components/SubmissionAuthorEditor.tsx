'use client';

import React, { useMemo } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { CREDIT_ROLES, CreditRole, SubmissionAuthor } from '@/lib/types';

interface SubmissionAuthorEditorProps {
  correspondingAuthor: SubmissionAuthor;
  coAuthors: SubmissionAuthor[];
  onChangeCorresponding: (next: SubmissionAuthor) => void;
  onChangeCoAuthors: (next: SubmissionAuthor[]) => void;
}

export function SubmissionAuthorEditor({
  correspondingAuthor,
  coAuthors,
  onChangeCorresponding,
  onChangeCoAuthors,
}: SubmissionAuthorEditorProps) {
  const allAuthors = useMemo(
    () => [correspondingAuthor, ...coAuthors],
    [correspondingAuthor, coAuthors]
  );

  // Build numbered unique affiliations list linking to superscripts
  const { uniqueAffiliations, affIndexMap } = useMemo(() => {
    const list: string[] = [];
    const map = new Map<string, number>();
    for (const a of allAuthors) {
      for (const aff of a.affiliations) {
        const clean = aff.trim();
        if (clean && !map.has(clean)) {
          list.push(clean);
          map.set(clean, list.length);
        }
      }
    }
    return { uniqueAffiliations: list, affIndexMap: map };
  }, [allAuthors]);

  // Duplicate email warning
  const duplicateEmails = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of allAuthors) {
      const e = a.email.trim().toLowerCase();
      if (e) counts.set(e, (counts.get(e) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, c]) => c > 1)
      .map(([email]) => email);
  }, [allAuthors]);

  const toggleCreditRole = (author: SubmissionAuthor, role: CreditRole, isCorr: boolean) => {
    const has = author.creditRoles.includes(role);
    const nextRoles = has
      ? author.creditRoles.filter((r) => r !== role)
      : [...author.creditRoles, role];
    const updated = { ...author, creditRoles: nextRoles };
    if (isCorr) {
      onChangeCorresponding(updated);
    } else {
      onChangeCoAuthors(
        coAuthors.map((ca) => (ca.id === author.id ? updated : ca))
      );
    }
  };

  const addCoAuthor = () => {
    const nextPos = coAuthors.length + 2;
    onChangeCoAuthors([
      ...coAuthors,
      {
        id: `ca-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        givenName: '',
        familyName: '',
        email: '',
        orcid: '',
        affiliations: [''],
        position: nextPos,
        corresponding: false,
        creditRoles: ['Writing – review & editing'],
      },
    ]);
  };

  const moveCoAuthor = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= coAuthors.length) return;
    const copy = [...coAuthors];
    const tmp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = tmp;
    onChangeCoAuthors(copy.map((ca, i) => ({ ...ca, position: i + 2 })));
  };

  const getSuperscripts = (a: SubmissionAuthor) => {
    const nums = a.affiliations
      .map((af) => affIndexMap.get(af.trim()))
      .filter((n): n is number => typeof n === 'number');
    return nums.join(',');
  };

  return (
    <div className="space-y-5">
      {duplicateEmails.length > 0 && (
        <div
          role="alert"
          className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
        >
          Duplicate author email detected: <strong>{duplicateEmails.join(', ')}</strong>. Each author must have a unique email address.
        </div>
      )}

      {/* Corresponding Author */}
      <fieldset className="border border-[#244B73] bg-[#F7F8FA] p-4 space-y-3">
        <legend className="px-1.5 text-[13px] font-bold text-[#1A1A1A]">
          Corresponding author (Position 1)
          {getSuperscripts(correspondingAuthor) && (
            <sup className="ml-1 text-[#1A5FB4]">{getSuperscripts(correspondingAuthor)}</sup>
          )}
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label htmlFor="corr-given" className="block text-[12px] font-bold mb-1">
              Given name <span className="text-[#8B1E1E]">*</span>
            </label>
            <input
              id="corr-given"
              type="text"
              value={correspondingAuthor.givenName}
              onChange={(e) =>
                onChangeCorresponding({ ...correspondingAuthor, givenName: e.target.value })
              }
              className="obrc-input w-full text-[13px]"
            />
          </div>
          <div>
            <label htmlFor="corr-family" className="block text-[12px] font-bold mb-1">
              Family name <span className="text-[#8B1E1E]">*</span>
            </label>
            <input
              id="corr-family"
              type="text"
              value={correspondingAuthor.familyName}
              onChange={(e) =>
                onChangeCorresponding({ ...correspondingAuthor, familyName: e.target.value })
              }
              className="obrc-input w-full text-[13px]"
            />
          </div>
          <div>
            <label htmlFor="corr-email" className="block text-[12px] font-bold mb-1">
              Email <span className="text-[#8B1E1E]">*</span>
            </label>
            <input
              id="corr-email"
              type="email"
              value={correspondingAuthor.email}
              onChange={(e) =>
                onChangeCorresponding({ ...correspondingAuthor, email: e.target.value })
              }
              className="obrc-input w-full text-[13px]"
            />
          </div>
          <div>
            <label htmlFor="corr-phone" className="block text-[12px] font-bold mb-1">
              Phone (optional)
            </label>
            <input
              id="corr-phone"
              type="tel"
              value={correspondingAuthor.phone || ''}
              onChange={(e) =>
                onChangeCorresponding({ ...correspondingAuthor, phone: e.target.value })
              }
              className="obrc-input w-full text-[13px]"
            />
          </div>
          <div>
            <label htmlFor="corr-orcid" className="block text-[12px] font-bold mb-1">
              ORCID (optional)
            </label>
            <input
              id="corr-orcid"
              type="text"
              placeholder="0000-0000-0000-0000"
              value={correspondingAuthor.orcid || ''}
              onChange={(e) =>
                onChangeCorresponding({ ...correspondingAuthor, orcid: e.target.value })
              }
              className="obrc-input w-full text-[13px]"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <label htmlFor="corr-aff" className="block text-[12px] font-bold mb-1">
              Affiliation <span className="text-[#8B1E1E]">*</span>
            </label>
            <input
              id="corr-aff"
              type="text"
              value={correspondingAuthor.affiliations[0] || ''}
              onChange={(e) =>
                onChangeCorresponding({
                  ...correspondingAuthor,
                  affiliations: [e.target.value],
                })
              }
              className="obrc-input w-full text-[13px]"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-[#D7DBE0]">
          <div className="text-[12px] font-bold mb-1.5">
            CRediT contributor roles
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-[12px]">
            {CREDIT_ROLES.map((role) => (
              <label key={role} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={correspondingAuthor.creditRoles.includes(role)}
                  onChange={() => toggleCreditRole(correspondingAuthor, role, true)}
                  className="w-3.5 h-3.5 accent-[#244B73]"
                />
                <span>{role}</span>
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {/* Co-authors */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-bold text-[#1A1A1A]">
            Co-authors ({coAuthors.length})
          </h3>
          <button type="button" onClick={addCoAuthor} className="obrc-btn obrc-btn-sm">
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add co-author
          </button>
        </div>

        {coAuthors.length === 0 ? (
          <p className="text-[13px] text-[#555555] border border-[#D7DBE0] p-3 bg-[#F7F8FA]">
            No co-authors added (single-author manuscript). Use &ldquo;Add co-author&rdquo; to include additional contributors.
          </p>
        ) : (
          coAuthors.map((ca, idx) => (
            <fieldset
              key={ca.id}
              className="border border-[#D7DBE0] bg-white p-3.5 space-y-3"
            >
              <legend className="px-1 text-[12px] font-bold text-[#1A1A1A]">
                Author {idx + 2}
                {getSuperscripts(ca) && (
                  <sup className="ml-1 text-[#1A5FB4]">{getSuperscripts(ca)}</sup>
                )}
              </legend>

              <div className="flex flex-wrap items-center justify-end gap-1.5 -mt-2 mb-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCoAuthor(idx, -1)}
                  aria-label={`Move author ${idx + 2} up`}
                  className="obrc-btn obrc-btn-sm"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === coAuthors.length - 1}
                  onClick={() => moveCoAuthor(idx, 1)}
                  aria-label={`Move author ${idx + 2} down`}
                  className="obrc-btn obrc-btn-sm"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeCoAuthors(
                      coAuthors
                        .filter((item) => item.id !== ca.id)
                        .map((item, i) => ({ ...item, position: i + 2 }))
                    )
                  }
                  aria-label={`Remove author ${idx + 2}`}
                  className="obrc-btn obrc-btn-danger obrc-btn-sm"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor={`ca-given-${ca.id}`} className="block text-[12px] font-bold mb-0.5">
                    Given name <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`ca-given-${ca.id}`}
                    type="text"
                    value={ca.givenName}
                    onChange={(e) =>
                      onChangeCoAuthors(
                        coAuthors.map((item) =>
                          item.id === ca.id ? { ...item, givenName: e.target.value } : item
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor={`ca-family-${ca.id}`} className="block text-[12px] font-bold mb-0.5">
                    Family name <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`ca-family-${ca.id}`}
                    type="text"
                    value={ca.familyName}
                    onChange={(e) =>
                      onChangeCoAuthors(
                        coAuthors.map((item) =>
                          item.id === ca.id ? { ...item, familyName: e.target.value } : item
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor={`ca-email-${ca.id}`} className="block text-[12px] font-bold mb-0.5">
                    Email <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`ca-email-${ca.id}`}
                    type="email"
                    value={ca.email}
                    onChange={(e) =>
                      onChangeCoAuthors(
                        coAuthors.map((item) =>
                          item.id === ca.id ? { ...item, email: e.target.value } : item
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor={`ca-orcid-${ca.id}`} className="block text-[12px] font-bold mb-0.5">
                    ORCID (optional)
                  </label>
                  <input
                    id={`ca-orcid-${ca.id}`}
                    type="text"
                    placeholder="0000-0000-0000-0000"
                    value={ca.orcid || ''}
                    onChange={(e) =>
                      onChangeCoAuthors(
                        coAuthors.map((item) =>
                          item.id === ca.id ? { ...item, orcid: e.target.value } : item
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`ca-aff-${ca.id}`} className="block text-[12px] font-bold mb-0.5">
                    Affiliation <span className="text-[#8B1E1E]">*</span>
                  </label>
                  <input
                    id={`ca-aff-${ca.id}`}
                    type="text"
                    value={ca.affiliations[0] || ''}
                    onChange={(e) =>
                      onChangeCoAuthors(
                        coAuthors.map((item) =>
                          item.id === ca.id
                            ? { ...item, affiliations: [e.target.value] }
                            : item
                        )
                      )
                    }
                    className="obrc-input w-full text-[13px]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#D7DBE0]">
                <div className="text-[12px] font-bold mb-1">CRediT contributor roles</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 text-[12px]">
                  {CREDIT_ROLES.map((role) => (
                    <label key={role} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ca.creditRoles.includes(role)}
                        onChange={() => toggleCreditRole(ca, role, false)}
                        className="w-3.5 h-3.5 accent-[#244B73]"
                      />
                      <span>{role}</span>
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>
          ))
        )}
      </div>

      {/* Live numbered affiliations preview */}
      {uniqueAffiliations.length > 0 && (
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 text-[12px]">
          <div className="font-bold text-[#1A1A1A] mb-1">
            Linked numbered affiliations
          </div>
          <ol className="list-decimal list-inside space-y-0.5 text-[#1A1A1A]">
            {uniqueAffiliations.map((aff, i) => (
              <li key={i}>{aff}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
