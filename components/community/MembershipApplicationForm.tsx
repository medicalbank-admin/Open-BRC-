'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  MEMBERSHIP_APPLICATIONS_OPEN,
  MEMBERSHIP_CATEGORIES,
  MembershipCategory,
} from '@/lib/types';
import { useApp } from '@/components/AppContext';
import {
  ApplicationFormWrapper,
  AuthorSignInRequiredNotice,
} from './ApplicationFormWrapper';

export function MembershipApplicationForm() {
  const {
    user,
    hydrated,
    membershipApplications,
    saveMembershipApplication,
    showNotice,
  } = useApp();
  const searchParams = useSearchParams();
  const draftParam = searchParams.get('draft') || '';

  const existingDraft = useMemo(() => {
    if (!user || !draftParam) return undefined;
    return membershipApplications.find(
      (a) =>
        (a.id === draftParam || a.applicationId === draftParam) &&
        a.userId === user.id &&
        a.status === 'Draft'
    );
  }, [membershipApplications, draftParam, user]);

  const [initializedFor, setInitializedFor] = useState<string>('');
  const [workingDraftId, setWorkingDraftId] = useState<string | undefined>(undefined);
  const [backendDraftId, setBackendDraftId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [position, setPosition] = useState('');
  const [country, setCountry] = useState('');
  const [orcid, setOrcid] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<MembershipCategory>('author_member');
  const [motivation, setMotivation] = useState('');
  const [intendedContribution, setIntendedContribution] = useState('');
  const [relevantExperience, setRelevantExperience] = useState('');
  const [accurateInfo, setAccurateInfo] = useState(false);
  const [agreePolicies, setAgreePolicies] = useState(false);
  const [consentContact, setConsentContact] = useState(false);

  const [phase, setPhase] = useState<'edit' | 'review' | 'submitted'>('edit');
  const [submittedAppId, setSubmittedAppId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!user) return;
    let active = true;
    const restoreDraft = async () => {
      try {
        const response = await fetch('/api/membership/applications', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to restore saved application.');
        const applications = Array.isArray(result.applications) ? result.applications : [];
        const draft = applications.find((item: any) => item.status === 'draft' && (!draftParam || item.id === draftParam))
          || (!draftParam ? applications.find((item: any) => item.status === 'draft') : undefined);
        if (!active || !draft) return;
        const data = draft.application_data || {};
        setBackendDraftId(draft.id);
        setWorkingDraftId(draft.id);
        setFullName(data.fullName || user.name || '');
        setAffiliation(data.affiliation || user.affiliation || '');
        setPosition(data.position || '');
        setCountry(data.country || '');
        setOrcid(data.orcid || '');
        setPhone(data.phone || '');
        setCategory(data.category || 'author_member');
        setMotivation(data.motivation || '');
        setIntendedContribution(data.intendedContribution || '');
        setRelevantExperience(data.relevantExperience || '');
        setAccurateInfo(data.declarations?.accurateInfo === true);
        setAgreePolicies(data.declarations?.agreePolicies === true);
        setConsentContact(data.declarations?.consentContact === true);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to restore saved application.');
      }
    };
    void restoreDraft();
    return () => { active = false; };
  }, [user?.id, draftParam]);


  // Sync defaults once user / draft resolves without calling setState inside useEffect
  const syncKey = user ? `${user.id}:${existingDraft?.id || 'new'}` : '';
  if (user && initializedFor !== syncKey) {
    setInitializedFor(syncKey);
    if (existingDraft) {
      setWorkingDraftId(existingDraft.applicationId);
      setFullName(existingDraft.fullName);
      setAffiliation(existingDraft.affiliation);
      setPosition(existingDraft.position);
      setCountry(existingDraft.country);
      setOrcid(existingDraft.orcid || '');
      setPhone(existingDraft.phone || '');
      setCategory(existingDraft.category);
      setMotivation(existingDraft.motivation);
      setIntendedContribution(existingDraft.intendedContribution);
      setRelevantExperience(existingDraft.relevantExperience);
      setAccurateInfo(existingDraft.declarations.accurateInfo);
      setAgreePolicies(existingDraft.declarations.agreePolicies);
      setConsentContact(existingDraft.declarations.consentContact);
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

  if (!MEMBERSHIP_APPLICATIONS_OPEN) {
    return (
      <div className="obrc-container py-8 max-w-[680px]">
        <h1 className="text-[24px] font-bold mb-2">Membership Applications</h1>
        <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[14px]">
          <p className="font-bold mb-1">Membership applications are not yet open</p>
          <p className="text-[13px] text-[#555555]">
            Contact <strong>repository@obrc-repository.org</strong> for more information.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthorSignInRequiredNotice message="Author sign in is required to apply for membership." />
    );
  }

  const buildPayload = () => ({
    fullName: fullName.trim(),
    email: user.email,
    affiliation: affiliation.trim(),
    position: position.trim(),
    country: country.trim(),
    orcid: orcid.trim() || undefined,
    phone: phone.trim() || undefined,
    category,
    motivation: motivation.trim(),
    intendedContribution: intendedContribution.trim(),
    relevantExperience: relevantExperience.trim(),
    declarations: {
      accurateInfo,
      agreePolicies,
      consentContact,
    },
  });

  const validateForSubmit = (): string | null => {
    if (!fullName.trim()) return 'Enter your full name.';
    if (!affiliation.trim()) return 'Enter your institutional affiliation.';
    if (!position.trim()) return 'Enter your position or title.';
    if (!country.trim()) return 'Enter your country.';
    if (motivation.trim().length < 20) {
      return 'Provide a brief motivation (at least 20 characters) explaining why you want to join OBRC.';
    }
    if (intendedContribution.trim().length < 20) {
      return 'Describe how you intend to contribute (at least 20 characters).';
    }
    if (!accurateInfo || !agreePolicies || !consentContact) {
      return 'Confirm all three declarations before submitting.';
    }
    return null;
  };

  const handleSaveDraft = async () => {
    setError(null);
    setSaving(true);
    try {
      const response = await fetch('/api/membership/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: buildPayload(), submitNow: false, applicationId: backendDraftId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save membership draft.');
      setBackendDraftId(result.application.id);
      setWorkingDraftId(result.application.id);
      showNotice('Membership draft securely saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally { setSaving(false); }
  };

  const handleContinueToReview = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateForSubmit();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setPhase('review');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    const validationError = validateForSubmit();
    if (validationError) {
      setError(validationError);
      setPhase('edit');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/membership/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: buildPayload(), submitNow: true, applicationId: backendDraftId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to submit membership application.');
      const applicationId = result.application.id;
      setBackendDraftId(applicationId);
      setSubmittedAppId(applicationId);
      setPhase('submitted');
      showNotice('Your membership application has been submitted to OBRC.');
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally { setSaving(false); }
  };

  const selectedCategory = MEMBERSHIP_CATEGORIES.find((c) => c.id === category);

  return (
    <ApplicationFormWrapper
      title="Membership Application"
      subtitle="Apply to join the OBRC author and repository community. Membership decisions are made by OBRC administrators and do not affect repository or submission decisions."
      phase={phase}
      draftId={workingDraftId}
      error={error}
    >
      {phase === 'edit' && (
        <form onSubmit={handleContinueToReview} noValidate className="space-y-6">
          <div className="border border-[#D7DBE0] border-l-[3px] border-l-[#244B73] bg-[#F7F8FA] px-3.5 py-2.5 text-[13px]">
            Membership decisions are made by OBRC administrators and do not affect
            repository or submission decisions.
          </div>

          {/* Section 1: Applicant details */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-3">
            <legend className="text-[15px] font-bold px-1">1. Applicant details</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="mem-name" className="block text-[13px] font-bold mb-1">
                  Full name <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="mem-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="mem-email" className="block text-[13px] font-bold mb-1">
                  Email (from author account)
                </label>
                <input
                  id="mem-email"
                  type="email"
                  value={user.email}
                  readOnly
                  className="obrc-input w-full h-[38px] bg-[#F7F8FA] text-[#555555]"
                />
              </div>
              <div>
                <label htmlFor="mem-affiliation" className="block text-[13px] font-bold mb-1">
                  Institutional affiliation <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="mem-affiliation"
                  type="text"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="mem-position" className="block text-[13px] font-bold mb-1">
                  Position / title <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="mem-position"
                  type="text"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g., Research Fellow, PhD Candidate"
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="mem-country" className="block text-[13px] font-bold mb-1">
                  Country <span className="text-[#8B1E1E]">*</span>
                </label>
                <input
                  id="mem-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="mem-orcid" className="block text-[13px] font-bold mb-1">
                  ORCID (optional)
                </label>
                <input
                  id="mem-orcid"
                  type="text"
                  value={orcid}
                  onChange={(e) => setOrcid(e.target.value)}
                  placeholder="0000-0000-0000-0000"
                  className="obrc-input w-full h-[38px]"
                />
              </div>
              <div>
                <label htmlFor="mem-phone" className="block text-[13px] font-bold mb-1">
                  Phone (optional, kept private)
                </label>
                <input
                  id="mem-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="obrc-input w-full h-[38px]"
                />
              </div>
            </div>
          </fieldset>

          {/* Section 2: Category selection */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-2.5">
            <legend className="text-[15px] font-bold px-1">
              2. Membership category <span className="text-[#8B1E1E]">*</span>
            </legend>
            {MEMBERSHIP_CATEGORIES.map((cat) => (
              <label
                key={cat.id}
                className={`flex items-start gap-2.5 border p-2.5 cursor-pointer text-[13px] ${
                  category === cat.id
                    ? 'border-[#244B73] bg-[#F7F8FA]'
                    : 'border-[#D7DBE0] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="membership-category"
                  value={cat.id}
                  checked={category === cat.id}
                  onChange={() => setCategory(cat.id)}
                  className="mt-1"
                />
                <span>
                  <span className="font-bold text-[#1A1A1A]">{cat.label}</span>{' '}
                  <span className="text-[#555555]">({cat.fee} · {cat.duration})</span>
                  <span className="block text-[#555555] text-[12px] mt-0.5">
                    {cat.eligibility}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>

          {/* Section 3: Motivation & contribution */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-3">
            <legend className="text-[15px] font-bold px-1">
              3. Motivation and contribution
            </legend>
            <div>
              <label htmlFor="mem-motivation" className="block text-[13px] font-bold mb-1">
                Why do you want to join OBRC? <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="mem-motivation"
                rows={3}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>
            <div>
              <label htmlFor="mem-contribution" className="block text-[13px] font-bold mb-1">
                How do you intend to contribute? <span className="text-[#8B1E1E]">*</span>
              </label>
              <textarea
                id="mem-contribution"
                rows={3}
                value={intendedContribution}
                onChange={(e) => setIntendedContribution(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>
            <div>
              <label htmlFor="mem-experience" className="block text-[13px] font-bold mb-1">
                Relevant experience (optional)
              </label>
              <textarea
                id="mem-experience"
                rows={3}
                value={relevantExperience}
                onChange={(e) => setRelevantExperience(e.target.value)}
                className="obrc-textarea w-full"
              />
            </div>
          </fieldset>

          {/* Section 4: Declarations */}
          <fieldset className="border border-[#D7DBE0] bg-white p-4 space-y-2.5 text-[13px]">
            <legend className="text-[15px] font-bold px-1">
              4. Declarations <span className="text-[#8B1E1E]">*</span>
            </legend>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accurateInfo}
                onChange={(e) => setAccurateInfo(e.target.checked)}
                className="mt-0.5"
              />
              <span>I confirm that the information provided in this application is accurate.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={agreePolicies}
                onChange={(e) => setAgreePolicies(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I agree to the OBRC community standards and{' '}
                <Link href="/privacy" className="obrc-link">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consentContact}
                onChange={(e) => setConsentContact(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I consent to being contacted by OBRC administrators regarding this membership
                application.
              </span>
            </label>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button type="submit" className="obrc-btn obrc-btn-primary">
              Review application
            </button>
            <button type="button" onClick={handleSaveDraft} className="obrc-btn">
              Save draft
            </button>
            <Link href="/membership" className="obrc-link text-[13px] ml-2">
              Cancel
            </Link>
          </div>
        </form>
      )}

      {phase === 'review' && (
        <div className="space-y-4">
          <div className="border border-[#D7DBE0] bg-[#F7F8FA] p-3.5 text-[13px]">
            Review your details below before final submission. Once submitted, an application
            identifier (<code>OBRC-MEM-YYYY-NNNN</code>) will be assigned.
          </div>

          <table className="obrc-table text-[13px]">
            <tbody>
              <tr>
                <th className="w-[220px]">Full name</th>
                <td>{fullName}</td>
              </tr>
              <tr>
                <th>Email</th>
                <td>{user.email}</td>
              </tr>
              <tr>
                <th>Institutional affiliation</th>
                <td>{affiliation}</td>
              </tr>
              <tr>
                <th>Position / title</th>
                <td>{position}</td>
              </tr>
              <tr>
                <th>Country</th>
                <td>{country}</td>
              </tr>
              <tr>
                <th>ORCID</th>
                <td>{orcid || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Phone</th>
                <td>{phone || 'Not provided'}</td>
              </tr>
              <tr>
                <th>Membership category</th>
                <td className="font-bold">{selectedCategory?.label}</td>
              </tr>
              <tr>
                <th>Motivation</th>
                <td className="whitespace-pre-wrap">{motivation}</td>
              </tr>
              <tr>
                <th>Intended contribution</th>
                <td className="whitespace-pre-wrap">{intendedContribution}</td>
              </tr>
              <tr>
                <th>Relevant experience</th>
                <td className="whitespace-pre-wrap">{relevantExperience || 'Not provided'}</td>
              </tr>
            </tbody>
          </table>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={handleFinalSubmit}
              className="obrc-btn obrc-btn-primary"
            >
              Submit membership application
            </button>
            <button type="button" onClick={() => setPhase('edit')} className="obrc-btn">
              Back to edit
            </button>
            <button type="button" onClick={handleSaveDraft} className="obrc-btn">
              Save draft
            </button>
          </div>
        </div>
      )}

      {phase === 'submitted' && (
        <div className="border border-[#2B5C34] bg-[#EDF5EE] p-5 space-y-3 text-[14px]">
          <h2 className="text-[18px] font-bold text-[#1E4629]">
            Membership application submitted
          </h2>
          <p>
            Your membership application has been recorded with status{' '}
            <strong>Submitted</strong>.
          </p>
          <p>
            Application ID:{' '}
            <code className="font-bold text-[#1A1A1A] text-[15px]">{submittedAppId}</code>
          </p>
          <p className="text-[13px] text-[#1A1A1A]">
            Membership decisions are made by OBRC administrators and do not affect
            repository or submission decisions.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/account?tab=applications" className="obrc-btn obrc-btn-primary">
              View My Applications
            </Link>
            <Link href="/membership" className="obrc-btn">
              Return to Membership
            </Link>
          </div>
        </div>
      )}
    </ApplicationFormWrapper>
  );
}
