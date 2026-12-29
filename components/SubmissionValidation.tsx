import { Submission } from '@/lib/types';

export interface ValidationItem {
  step: number;
  label: string;
  complete: boolean;
  detail?: string;
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function getSubmissionWordCount(sub: Submission): number {
  if (sub.abstractMode === 'unstructured') {
    return countWords(sub.unstructuredAbstract);
  }
  const s = sub.structuredAbstract;
  return (
    countWords(s.background) +
    countWords(s.objectives) +
    countWords(s.methods) +
    countWords(s.results) +
    countWords(s.conclusions)
  );
}

export function getSubmissionValidationChecklist(sub: Submission): ValidationItem[] {
  const totalWords = getSubmissionWordCount(sub);
  const allAuthors = [sub.correspondingAuthor, ...sub.coAuthors];
  const emailCounts = new Map<string, number>();
  for (const a of allAuthors) {
    const e = a.email.trim().toLowerCase();
    if (e) emailCounts.set(e, (emailCounts.get(e) || 0) + 1);
  }
  const hasDuplicates = Array.from(emailCounts.values()).some((c) => c > 1);
  const corrValid = Boolean(
    sub.correspondingAuthor.givenName.trim() &&
      sub.correspondingAuthor.familyName.trim() &&
      sub.correspondingAuthor.email.includes('@') &&
      sub.correspondingAuthor.affiliations[0]?.trim()
  );
  const coAuthorsValid = sub.coAuthors.every(
    (ca) =>
      ca.givenName.trim() &&
      ca.familyName.trim() &&
      ca.email.includes('@') &&
      ca.affiliations[0]?.trim()
  );

  const hasMain = sub.files.some((f) => f.category === 'main_manuscript');
  const hasTitlePage = sub.files.some((f) => f.category === 'title_page');
  const hasCoverLetter =
    sub.files.some((f) => f.category === 'cover_letter') ||
    sub.coverLetter.trim().length >= 30;
  const hasChecklist =
    Boolean(sub.checklists.reportingGuideline) &&
    sub.files.some((f) => f.category === 'reporting_checklist');

  const validSuggestedReviewers = sub.suggestedReviewers.filter(
    (r) => r.name.trim() && r.email.includes('@') && r.affiliation.trim()
  );

  return [
    {
      step: 1,
      label: 'Manuscript title and running title (<=50 chars)',
      complete:
        sub.title.trim().length >= 10 &&
        sub.runningTitle.trim().length > 0 &&
        sub.runningTitle.trim().length <= 50,
    },
    {
      step: 1,
      label: 'All four Step 1 confirmation checkboxes ticked',
      complete:
        sub.checklists.originalWork &&
        sub.checklists.notUnderConsideration &&
        sub.checklists.allAuthorsApproved &&
        sub.checklists.ethicsCompliance,
    },
    {
      step: 2,
      label: 'Corresponding author and co-author details valid (no duplicate emails)',
      complete: corrValid && coAuthorsValid && !hasDuplicates,
    },
    {
      step: 3,
      label: 'Abstract provided (suggested <=300 words)',
      complete: totalWords >= 20 && totalWords <= 350,
      detail: `${totalWords} words`,
    },
    {
      step: 3,
      label: 'Keywords count between 4 and 8',
      complete: sub.keywords.length >= 4 && sub.keywords.length <= 8,
      detail: `${sub.keywords.length} keywords`,
    },
    {
      step: 4,
      label: 'Main manuscript file uploaded (blinded PDF/DOCX)',
      complete: hasMain,
    },
    {
      step: 4,
      label: 'Title page file uploaded',
      complete: hasTitlePage,
    },
    {
      step: 4,
      label: 'Cover letter uploaded or written (>=30 chars)',
      complete: hasCoverLetter,
    },
    {
      step: 4,
      label: 'Reporting guideline selected and checklist PDF uploaded',
      complete: hasChecklist,
    },
    {
      step: 5,
      label: 'Funding, conflict of interest, data availability, and authorship confirmation',
      complete: Boolean(
        sub.declarations.fundingStatement.trim() &&
          sub.declarations.conflictOfInterest.trim() &&
          sub.declarations.dataAvailabilityStatement.trim() &&
          sub.declarations.authorshipConfirmed
      ),
    },
    {
      step: 5,
      label: 'At least 3 suggested reviewers with name, valid email, and affiliation',
      complete: validSuggestedReviewers.length >= 3,
      detail: `${validSuggestedReviewers.length} of 3 complete`,
    },
  ];
}

export function SubmissionStepIndicator({
  currentStep,
  onSelectStep,
  maxReachedStep,
}: {
  currentStep: number;
  onSelectStep: (step: number) => void;
  maxReachedStep?: number;
}) {
  const steps = [
    { num: 1, label: 'Article Type' },
    { num: 2, label: 'Authors' },
    { num: 3, label: 'Abstract' },
    { num: 4, label: 'Files' },
    { num: 5, label: 'Declarations' },
    { num: 6, label: 'Review' },
    { num: 7, label: 'Confirm' },
  ];

  return (
    <nav
      aria-label="Manuscript submission steps"
      className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 border border-[#D7DBE0] mb-5 text-[12px]"
    >
      {steps.map((s) => {
        const active = s.num === currentStep;
        const done = s.num < currentStep;
        const disabled = s.num === 7 || (maxReachedStep ? s.num > maxReachedStep : false);
        return (
          <button
            key={s.num}
            type="button"
            disabled={disabled}
            aria-current={active ? 'step' : undefined}
            onClick={() => onSelectStep(s.num)}
            className={`px-2.5 py-2 text-left border-r border-b lg:border-b-0 border-[#D7DBE0] last:border-r-0 ${
              active
                ? 'bg-[#244B73] text-white font-bold cursor-default'
                : done
                ? 'bg-[#EAF0F6] text-[#1D3C5C] font-semibold hover:bg-[#DDE7F2] cursor-pointer'
                : disabled
                ? 'bg-[#F7F8FA] text-[#777777] cursor-not-allowed'
                : 'bg-[#F7F8FA] text-[#1A5FB4] hover:bg-[#E8EEF5] cursor-pointer'
            }`}
          >
            {s.num}. {s.label}
          </button>
        );
      })}
    </nav>
  );
}
