'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AmbassadorReferee,
  OUTREACH_ACTIVITY_OPTIONS,
  OutreachActivity,
} from '@/lib/types';
import { useApp } from '@/components/AppContext';
import {
  ApplicationFormWrapper,
  AuthorSignInRequiredNotice,
} from './ApplicationFormWrapper';
import { PhotoUploader } from './PhotoUploader';

function emptyReferee(idx: number): AmbassadorReferee {
  return {
    id: `ref-${idx}-${Date.now()}`,
    name: '',
    role: '',
    email: '',
    relationship: '',
  };
}

export function AmbassadorApplicationForm() {
  const {
    user,
    hydrated,
    ambassadorApplications,
    showNotice,
  } = useApp();
  const searchParams = useSearchParams();
  const draftParam = searchParams.get('draft') || '';

  const existingDraft = useMemo(() => {
    if (!user || !draftParam) return undefined;
    return ambassadorApplications.find(
      (a) =>
        (a.id === draftParam || a.applicationId === draftParam) &&
        a.userId === user.id &&
        a.status === 'Draft'
    );
  }, [ambassadorApplications, draftParam, user]);

  const [initializedFor, setInitializedFor] = useState<string>('');
  const [workingDraftId, setWorkingDraftId] = useState<string | undefined>(undefined);

  // Section 1
  const [fullName, setFullName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [position, setPosition] = useState('');
  const [ambassadorType, setAmbassadorType] = useState<'student' | 'research' | 'regional' | 'institutional'>('research');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [orcid, setOrcid] = useState('');
  const [publicEmail, setPublicEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoAlt, setPhotoAlt] = useState('');

  // Section 2
  const [proposedScope, setProposedScope] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [outreachActivities, setOutreachActivities] = useState<OutreachActivity[]>([]);
  const [otherActivity, setOtherActivity] = useState('');

  // Section 3
  const [previousExperience, setPreviousExperience] = useState('');
  const [motivation, setMotivation] = useState('');
  const [proposedPlan12Months, setProposedPlan12Months] = useState('');
  const [expectedTimeCommitment, setExpectedTimeCommitment] = useState('');

  // Section 4
  const [referees, setReferees] = useState<AmbassadorReferee[]>([
    emptyReferee(1),
    emptyReferee(2),
  ]);

  // Section 5
  const [accurateInfo, setAccurateInfo] = useState(false);
  const [agreeCodeOfConduct, setAgreeCodeOfConduct] = useState(false);
  const [consentPublicListing, setConsentPublicListing] = useState(false);
  const [consentPhotoUse, setConsentPhotoUse] = useState(false);
  const [acknowledgeRepositoryRole, setAcknowledgeRepositoryRole] = useState(false);

  const [phase, setPhase] = useState<'edit' | 'review' | 'submitted'>('edit');
  const [submittedAppId, setSubmittedAppId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [requestState, setRequestState] = useState<'draft' | 'submit' | null>(null);

  const syncKey = user ? `${user.id}:${existingDraft?.id || 'new'}` : '';
  if (user && initializedFor !== syncKey) {
    setInitializedFor(syncKey);
    if (existingDraft) {
      setWorkingDraftId(existingDraft.applicationId);
      setFullName(existingDraft.fullName);
      setAffiliation(existingDraft.affiliation);
      setPosition(existingDraft.position);
      setAmbassadorType(existingDraft.ambassadorType || 'research');
      setCountry(existingDraft.country);
      setRegion(existingDraft.region || '');
      setOrcid(existingDraft.orcid || '');
      setPublicEmail(existingDraft.publicEmail || '');
      setPhotoUrl(existingDraft.photoUrl);
      setPhotoAlt(existingDraft.photoAlt || '');
      setProposedScope(existingDraft.proposedScope);
      setLanguagesText(existingDraft.languages.join(', '));
      setOutreachActivities(existingDraft.outreachActivities);
      setOtherActivity(existingDraft.otherActivity || '');
      setPreviousExperience(existingDraft.previousExperience);
      setMotivation(existingDraft.motivation);
      setProposedPlan12Months(existingDraft.proposedPlan12Months);
      setExpectedTimeCommitment(existingDraft.expectedTimeCommitment);
      const loadedRefs = existingDraft.referees.slice(0, 2);
      while (loadedRefs.length < 2) loadedRefs.push(emptyReferee(loadedRefs.length + 1));
      setReferees(loadedRefs);
      setAccurateInfo(existingDraft.declarations.accurateInfo);
      setAgreeCodeOfConduct(existingDraft.declarations.agreeCodeOfConduct);
      setConsentPublicListing(existingDraft.declarations.consentPublicListing);
      setConsentPhotoUse(existingDraft.declarations.consentPhotoUse);
      setAcknowledgeRepositoryRole(existingDraft.declarations.acknowledgeRepositoryRole);
    } else {
      setFullName(user.name);
      setAffiliation(user.affiliation || '');
      setOrcid(user.orcid || '');
    }
  }

  if (!hydrated) {
    return (
      <div className="obrc-container py-8 text-[14px] text-[#555555]">
        Loading application form…
      </div>
    );
  }

  if (!user) {
    return (
      <AuthorSignInRequiredNotice message="Author sign in is required to apply to become an OBRC Ambassador." />
    );
  }

  const toggleActivity = (act: OutreachActivity) => {
    setOutreachActivities((prev) =>
      prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
    );
  };

  const updateReferee = (index: number, field: keyof AmbassadorReferee, value: string) => {
    setReferees((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );
  };

  const buildPayload = () => {
    const languages = languagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedReferees = referees.filter(
      (r) => r.name.trim() || r.email.trim() || r.role.trim() || r.relationship.trim()
    );
    return {
      fullName: fullName.trim(),
      email: user.email,
      affiliation: affiliation.trim(),
      position: position.trim(),
      ambassadorType,
      country: country.trim(),
      region: region.trim() || undefined,
      orcid: orcid.trim() || undefined,
      publicEmail: publicEmail.trim() || undefined,
      photoUrl,
      photoAlt: photoAlt.trim() || undefined,
      proposedScope: proposedScope.trim(),
      languages,
      outreachActivities,
      otherActivity: otherActivity.trim() || undefined,
      previousExperience: previousExperience.trim(),
      motivation: motivation.trim(),
      proposedPlan12Months: proposedPlan12Months.trim(),
      expectedTimeCommitment: expectedTimeCommitment.trim(),
      referees: cleanedReferees,
      declarations: {
        accurateInfo,
        agreeCodeOfConduct,
        consentPublicListing,
        consentPhotoUse,
        acknowledgeRepositoryRole,
      },
    };
  };

  const validateForSubmit = (): string | null => {
    if (!fullName.trim()) return 'Enter your full name.';
    if (!affiliation.trim()) return 'Enter your institutional affiliation.';
    if (!position.trim()) return 'Enter your professional designation.';
    if (!country.trim()) return 'Enter your country.';
    if (!region.trim()) return 'Enter your region or city.';
    if (publicEmail.trim() && !publicEmail.includes('@')) {
      return 'Enter a valid public contact email address or leave it blank.';
    }
    if (!proposedScope.trim()) {
      return 'Specify the region or institution you propose to represent.';
    }
    if (!languagesText.trim()) {
      return 'List at least one language spoken.';
    }
    if (outreachActivities.length === 0) {
      return 'Select at least one preferred outreach activity.';
    }
    if (motivation.trim().length < 20) {
      return 'Describe why you want to be an OBRC Ambassador (at least 20 characters).';
    }
    if (proposedPlan12Months.trim().length < 20) {
      return 'Outline proposed outreach activities for the next 12 months (at least 20 characters).';
    }
    if (!expectedTimeCommitment.trim()) {
      return 'Specify your expected monthly time commitment.';
    }
    for (const r of referees) {
      if (r.email.trim() && !r.email.includes('@')) {
        return `Enter a valid email address for referee "${r.name || 'Referee'}".`;
      }
    }
    if (
      !accurateInfo ||
      !agreeCodeOfConduct ||
      !consentPublicListing ||
      !consentPhotoUse ||
      !acknowledgeRepositoryRole
    ) {
      return 'Confirm all five required declarations before submitting.';
    }
    return null;
  };

  const handleSaveDraft = async () => {
    if (requestState) return;
    setError(null);
    setRequestState('draft');
    try {
      const response = await fetch('/api/ambassadors/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: buildPayload(), submitNow: false, existingId: workingDraftId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Draft could not be saved (HTTP ' + response.status + '). Please try again.');
      const saved = payload.application;
      if (!saved?.id) throw new Error('The server did not confirm the saved draft. Please refresh your applications before retrying.');
      setWorkingDraftId(saved.application_code || saved.id);
      showNotice('Ambassador draft saved (' + (saved.application_code || saved.id) + ').');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save draft. Check your connection and try again.');
    } finally {
      setRequestState(null);
    }
  };
  const handleContinueToReview = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateForSubmit();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setPhase('review');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    if (requestState) return;
    const v = validateForSubmit();
    if (v) { setError(v); setPhase('edit'); return; }
    setError(null);
    setRequestState('submit');
    try {
      const response = await fetch('/api/ambassadors/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: buildPayload(), submitNow: true, existingId: workingDraftId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Submission failed (HTTP ' + response.status + '). Your application has not been confirmed as submitted.');
      const submitted = payload.application;
      if (!submitted?.id || submitted.workflow_status !== 'Submitted') throw new Error('The server did not confirm submission. Please check My Applications before trying again.');
      const applicationCode = submitted.application_code || submitted.id;
      setSubmittedAppId(applicationCode);
      setWorkingDraftId(applicationCode);
      setPhase('submitted');
      showNotice('Ambassador application submitted (' + applicationCode + ').');
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application. Check your connection and try again.');
    } finally {
      setRequestState(null);
    }
  };
  const payloadPreview = buildPayload();

  return (
    <ApplicationFormWrapper
      title="OBRC Ambassador Application"
      subtitle="OBRC Ambassadors represent and promote the repository platform within their institutions and regions. Ambassadors are not editors, peer reviewers, or journal representatives."
      phase={phase}
      draftId={workingDraftId}
      error={error}
    >
      {phase === 'edit' && (
        <form onSubmit={handleContinueToReview} noValidate className="space-y-6">
          <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] px-3.5 py-2.5 text-[13px]">
            Ambassador appointments are made by OBRC administrators. Submitting an
            application does not guarantee appointment or public listing.
          </div>

          {/* Section 1 */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-4">
            <legend className="text-[15px] font-bold px-1">1. Applicant details</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="amb-name" className="block text-[13px] font-bold mb-1">
                  Full name <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="amb-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="amb-email" className="block text-[13px] font-bold mb-1">
                  Account email (private)
                </label>
                <input
                  id="amb-email"
                  type="email"
                  value={user.email}
                  readOnly
                  className="obrc-input w-full h-[38px] bg-[#F7F8FA] text-[#555555]"
                />
              </div>
              <div>
                <label htmlFor="amb-affiliation" className="block text-[13px] font-bold mb-1">
                  Institutional affiliation <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="amb-affiliation"
                  type="text"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="amb-position" className="block text-[13px] font-bold mb-1">
                  Professional designation <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="amb-position"
                  type="text"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="amb-category" className="block text-[13px] font-bold mb-1">Ambassador category *</label>
                <select id="amb-category" value={ambassadorType} onChange={(e) => setAmbassadorType(e.target.value as typeof ambassadorType)} className="obrc-select w-full h-[38px]"><option value="student">Student Ambassador</option><option value="research">Research Ambassador</option><option value="regional">Regional Ambassador</option><option value="institutional">Institutional Ambassador</option></select>
              </div>
              <div>
                <label htmlFor="amb-country" className="block text-[13px] font-bold mb-1">
                  Country <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="amb-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="amb-region" className="block text-[13px] font-bold mb-1">
                  Region / city *
                </label>
                <input
                  id="amb-region"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="amb-orcid" className="block text-[13px] font-bold mb-1">
                  ORCID (optional)
                </label>
                <input
                  id="amb-orcid"
                  type="text"
                  value={orcid}
                  onChange={(e) => setOrcid(e.target.value)}
                  placeholder="0000-0000-0000-0000"
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="amb-public-email" className="block text-[13px] font-bold mb-1">
                  Public contact email (optional)
                </label>
                <input
                  id="amb-public-email"
                  type="email"
                  value={publicEmail}
                  onChange={(e) => setPublicEmail(e.target.value)}
                  placeholder="Shown only if appointed & consented"
                  className="obrc-input w-full h-[38px]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#D7DBE0]">
              <PhotoUploader
                id="amb-photo"
                label="Profile photo (optional)"
                photoUrl={photoUrl}
                photoAlt={photoAlt}
                onChangePhoto={setPhotoUrl}
                onChangeAlt={setPhotoAlt}
              />
            </div>
          </fieldset>

          {/* Section 2 */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-3">
            <legend className="text-[15px] font-bold px-1">
              2. Ambassador role preferences
            </legend>
            <div>
              <label htmlFor="amb-scope" className="block text-[13px] font-bold mb-1">
                Region or institution you would represent{' '}
                <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="amb-scope"
                type="text"
                value={proposedScope}
                onChange={(e) => setProposedScope(e.target.value)}
                className="obrc-input w-full h-[38px]"
              />
            </div>
            <div>
              <label htmlFor="amb-languages" className="block text-[13px] font-bold mb-1">
                Languages spoken (comma-separated){' '}
                <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="amb-languages"
                type="text"
                value={languagesText}
                onChange={(e) => setLanguagesText(e.target.value)}
                placeholder="e.g., English, Spanish, Arabic"
                className="obrc-input w-full h-[38px]"
              />
            </div>
            <div>
              <span className="block text-[13px] font-bold mb-1.5">
                Preferred outreach activities <span className="text-[#8B1E1E]">*</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-[13px]">
                {OUTREACH_ACTIVITY_OPTIONS.map((act) => (
                  <label
                    key={act}
                    className="flex items-center gap-2 border border-[#D7DBE0] px-2.5 py-1.5 bg-[#F7F8FA] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={outreachActivities.includes(act)}
                      onChange={() => toggleActivity(act)}
                    />
                    <span>{act}</span>
                  </label>
                ))}
              </div>
              {outreachActivities.includes('Other') && (
                <div className="mt-2">
                  <label htmlFor="amb-other-act" className="block text-[12px] font-semibold mb-1">
                    Specify other outreach activity
                  </label>
                  <input
                    id="amb-other-act"
                    type="text"
                    value={otherActivity}
                    onChange={(e) => setOtherActivity(e.target.value)}
                    className="obrc-input w-full h-[38px]"
                  />
                </div>
              )}
            </div>
          </fieldset>

          {/* Section 3 */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-3">
            <legend className="text-[15px] font-bold px-1">
              3. Experience and motivation
            </legend>
            <div>
              <label htmlFor="amb-exp" className="block text-[13px] font-bold mb-1">
                Previous outreach, advocacy, or community roles (optional)
              </label>
              <textarea
                id="amb-exp"
                rows={3}
                value={previousExperience}
                onChange={(e) => setPreviousExperience(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>
            <div>
              <label htmlFor="amb-motivation" className="block text-[13px] font-bold mb-1">
                Why do you want to be an OBRC Ambassador?{' '}
                <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="amb-motivation"
                rows={3}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>
            <div>
              <label htmlFor="amb-plan" className="block text-[13px] font-bold mb-1">
                Proposed activities for the next 12 months{' '}
                <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="amb-plan"
                rows={3}
                value={proposedPlan12Months}
                onChange={(e) => setProposedPlan12Months(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>
            <div>
              <label htmlFor="amb-time" className="block text-[13px] font-bold mb-1">
                Expected time commitment <span className="text-[#8B1E1E]">*</span>
              </label>
              <input
                id="amb-time"
                type="text"
                value={expectedTimeCommitment}
                onChange={(e) => setExpectedTimeCommitment(e.target.value)}
                placeholder="e.g., 3–4 hours per month"
                className="obrc-input w-full h-[38px]"
              />
            </div>
          </fieldset>

          {/* Section 4 */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-4">
            <legend className="text-[15px] font-bold px-1">
              4. References (optional — up to two referees, kept private)
            </legend>
            {referees.map((ref, idx) => (
              <div
                key={ref.id}
                className="border border-[#D7DBE0] bg-[#F7F8FA] p-3 space-y-2"
              >
                <div className="text-[13px] font-bold">Referee {idx + 1}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`ref-name-${idx}`} className="block text-[12px] font-semibold mb-1">
                      Name
                    </label>
                    <input
                      id={`ref-name-${idx}`}
                      type="text"
                      value={ref.name}
                      onChange={(e) => updateReferee(idx, 'name', e.target.value)}
                      className="obrc-input w-full h-[38px]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`ref-role-${idx}`} className="block text-[12px] font-semibold mb-1">
                      Role / position
                    </label>
                    <input
                      id={`ref-role-${idx}`}
                      type="text"
                      value={ref.role}
                      onChange={(e) => updateReferee(idx, 'role', e.target.value)}
                      className="obrc-input w-full h-[38px]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`ref-email-${idx}`} className="block text-[12px] font-semibold mb-1">
                      Email
                    </label>
                    <input
                      id={`ref-email-${idx}`}
                      type="email"
                      value={ref.email}
                      onChange={(e) => updateReferee(idx, 'email', e.target.value)}
                      className="obrc-input w-full h-[38px]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`ref-rel-${idx}`} className="block text-[12px] font-semibold mb-1">
                      Relationship
                    </label>
                    <input
                      id={`ref-rel-${idx}`}
                      type="text"
                      value={ref.relationship}
                      onChange={(e) => updateReferee(idx, 'relationship', e.target.value)}
                      placeholder="e.g., Department head, Supervisor"
                      className="obrc-input w-full h-[38px]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </fieldset>

          {/* Section 5 */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-2.5 text-[13px]">
            <legend className="text-[15px] font-bold px-1">
              5. Declarations <span className="text-[#8B1E1E]">*</span>
            </legend>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accurateInfo}
                onChange={(e) => setAccurateInfo(e.target.checked)}
                className="mt-0.5"
              />
              <span>I confirm that all information provided is accurate.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeCodeOfConduct}
                onChange={(e) => setAgreeCodeOfConduct(e.target.checked)}
                className="mt-0.5"
              />
              <span>I agree to uphold the OBRC Ambassador code of conduct.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consentPublicListing}
                onChange={(e) => setConsentPublicListing(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I consent to public listing on the OBRC Ambassador Wall if appointed.
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consentPhotoUse}
                onChange={(e) => setConsentPhotoUse(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I consent to public display of my submitted profile photo (if supplied) on
                the OBRC Ambassador Wall.
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledgeRepositoryRole}
                onChange={(e) => setAcknowledgeRepositoryRole(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I confirm that I will not represent OBRC as a journal or peer-review body.
              </span>
            </label>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button type="submit" className="obrc-btn obrc-btn-primary">
              Review application
            </button>
            <button type="button" onClick={handleSaveDraft} disabled={requestState !== null} className="obrc-btn disabled:opacity-60 disabled:cursor-not-allowed">
              {requestState === 'draft' ? 'Saving draft…' : 'Save draft'}
            </button>
            <Link href="/ambassadors" className="obrc-link text-[13px] ml-2">
              Cancel
            </Link>
          </div>
        </form>
      )}

      {phase === 'review' && (
        <div className="space-y-4">
          <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3.5 text-[13px]">
            Review your Ambassador application before submission. On submission, an
            identifier (<code>OBRC-AMB-YYYY-NNNN</code>) will be assigned.
          </div>

          <table className="obrc-table text-[13px]">
            <tbody>
              <tr>
                <th className="w-[220px]">Full name</th>
                <td>{payloadPreview.fullName}</td>
              </tr>
              <tr>
                <th>Institution / Position</th>
                <td>
                  {payloadPreview.affiliation} — {payloadPreview.position}
                </td>
              </tr>
              <tr>
                <th>Country / Region</th>
                <td>
                  {payloadPreview.country}
                  {payloadPreview.region ? ` (${payloadPreview.region})` : ''}
                </td>
              </tr>
              <tr>
                <th>Public contact email</th>
                <td>{payloadPreview.publicEmail || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Profile photo</th>
                <td>
                  {payloadPreview.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={payloadPreview.photoUrl}
                      alt={payloadPreview.photoAlt || 'Profile photo preview'}
                      className="w-[84px] h-[84px] object-cover border border-[#D7DBE0]"
                    />
                  ) : (
                    'None uploaded'
                  )}
                </td>
              </tr>
              <tr>
                <th>Proposed scope</th>
                <td>{payloadPreview.proposedScope}</td>
              </tr>
              <tr>
                <th>Languages</th>
                <td>{payloadPreview.languages.join(', ')}</td>
              </tr>
              <tr>
                <th>Outreach activities</th>
                <td>
                  {payloadPreview.outreachActivities.join(', ')}
                  {payloadPreview.otherActivity ? ` (${payloadPreview.otherActivity})` : ''}
                </td>
              </tr>
              <tr>
                <th>Motivation</th>
                <td className="whitespace-pre-wrap">{payloadPreview.motivation}</td>
              </tr>
              <tr>
                <th>12-month proposed plan</th>
                <td className="whitespace-pre-wrap">{payloadPreview.proposedPlan12Months}</td>
              </tr>
              <tr>
                <th>Expected time commitment</th>
                <td>{payloadPreview.expectedTimeCommitment}</td>
              </tr>
              <tr>
                <th>Referees</th>
                <td>
                  {payloadPreview.referees.length === 0
                    ? 'None provided'
                    : payloadPreview.referees
                        .map((r) => `${r.name} (${r.role || r.email})`)
                        .join('; ')}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="flex flex-wrap gap-2 pt-2">
            {requestState === 'submit' && <p role="status" aria-live="polite" className="w-full text-[13px] text-[#244B73]">Sending your application securely. Please keep this page open; confirmation will appear here when the server records it.</p>}
            <button type="button" onClick={handleFinalSubmit} disabled={requestState !== null} aria-live="polite" className="obrc-btn obrc-btn-primary disabled:opacity-60 disabled:cursor-not-allowed">
              {requestState === 'submit' ? 'Submitting application…' : 'Submit Ambassador application'}
            </button>
            <button type="button" onClick={() => setPhase('edit')} disabled={requestState !== null} className="obrc-btn disabled:opacity-60">Back to edit</button>
            <button type="button" onClick={handleSaveDraft} disabled={requestState !== null} className="obrc-btn disabled:opacity-60">{requestState === 'draft' ? 'Saving draft…' : 'Save draft'}</button>
          </div>
        </div>
      )}

      {phase === 'submitted' && (
        <div className="border border-[#2B5C34] bg-[#EDF5EE] p-5 space-y-3 text-[14px]">
          <h2 className="text-[18px] font-bold text-[#1E4629]">
            Ambassador application submitted
          </h2>
          <p>
            Your application has been recorded with status <strong>Submitted</strong>.
          </p>
          <p>
            Application ID:{' '}
            <code className="font-bold text-[#1A1A1A] text-[15px]">{submittedAppId}</code>
          </p>
          <p className="text-[13px]">
            Ambassador appointments are made by OBRC administrators. Submitting an
            application does not guarantee appointment or public listing.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/account?tab=applications" className="obrc-btn obrc-btn-primary">
              View My Applications
            </Link>
            <Link href="/ambassadors" className="obrc-btn">
              Return to Ambassador Wall
            </Link>
          </div>
        </div>
      )}
    </ApplicationFormWrapper>
  );
}
