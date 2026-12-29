import { INITIAL_SUBMISSIONS } from './mock-submissions';
import {
  AuditLogEntry,
  Author,
  EditorialDecision,
  ObrcRecord,
  PointByPointResponse,
  PublishSubmissionData,
  RecordFile,
  RevisionRound,
  STAFF_EDITORS,
  Submission,
  SubmissionAuthor,
  SubmissionFile,
  SubmissionFilters,
  SubmissionReviewerAssignment,
  User,
} from './types';

const SUBMISSIONS_STORAGE_KEY = 'obrc_submissions_v1';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`;
}

export function loadSubmissionsFromStorage(): Submission[] {
  if (!isBrowser()) return INITIAL_SUBMISSIONS;
  try {
    const raw = window.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (!raw) return INITIAL_SUBMISSIONS;
    const parsed = JSON.parse(raw) as Submission[];
    return Array.isArray(parsed) ? parsed : INITIAL_SUBMISSIONS;
  } catch {
    return INITIAL_SUBMISSIONS;
  }
}

export function saveSubmissionsToStorage(submissions: Submission[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(submissions));
}

export function resetSubmissionsStorage(): Submission[] {
  saveSubmissionsToStorage(INITIAL_SUBMISSIONS);
  return INITIAL_SUBMISSIONS;
}

function generateNextSubmissionId(submissions: Submission[]): string {
  const year = new Date().getFullYear();
  const prefix = `OBRC-M-${year}-`;
  let maxNum = 0;
  for (const s of submissions) {
    if (s.submissionId.startsWith(prefix)) {
      const n = parseInt(s.submissionId.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

function generateNextPublicObrcId(
  records: ObrcRecord[],
  targetState: 'manuscript' | 'journal_publication'
): string {
  const prefix = targetState === 'journal_publication' ? 'OBRC-J-' : 'OBRC-M-';
  let maxNum = 0;
  for (const r of records) {
    if (r.obrcId.startsWith(prefix)) {
      const n = parseInt(r.obrcId.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

function audit(
  actor: User,
  action: string,
  targetObrcId: string | undefined,
  details: string
): AuditLogEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowStamp(),
    actorName: actor.name,
    actorRole: actor.role,
    action,
    targetObrcId,
    details,
  };
}

// ===================== AUTHOR API FUNCTIONS =====================

export function getMySubmissions(submissions: Submission[], userId: string): Submission[] {
  return submissions
    .filter(
      (s) =>
        s.userId === userId ||
        s.correspondingAuthor.email.toLowerCase() === userId.toLowerCase()
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getSubmission(
  submissions: Submission[],
  id: string
): Submission | undefined {
  const norm = decodeURIComponent(id).trim().toUpperCase();
  return submissions.find((s) => s.submissionId.toUpperCase() === norm);
}

export function createSubmissionDraft(
  submissions: Submission[],
  user: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  const submissionId = generateNextSubmissionId(submissions);
  const nameParts = user.name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '').trim().split(/\s+/);
  const givenName = nameParts.slice(0, -1).join(' ') || nameParts[0] || '';
  const familyName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
  const today = todayIso();

  const created: Submission = {
    submissionId,
    userId: user.id,
    correspondingAuthor: {
      id: `sa-${Date.now()}`,
      givenName,
      familyName,
      email: user.email,
      orcid: user.orcid || '',
      affiliations: user.affiliation ? [user.affiliation] : [''],
      position: 1,
      corresponding: true,
      creditRoles: ['Conceptualization', 'Writing – original draft'],
    },
    coAuthors: [],
    articleType: 'Original Research',
    section: 'Clinical Medicine & Diagnostics',
    title: '',
    runningTitle: '',
    language: 'English',
    abstractMode: 'structured',
    structuredAbstract: {
      background: '',
      objectives: '',
      methods: '',
      results: '',
      conclusions: '',
    },
    unstructuredAbstract: '',
    keywords: [],
    highlights: [],
    coverLetter: '',
    suggestedReviewers: [],
    opposedReviewers: [],
    files: [],
    declarations: {
      fundingStatement: '',
      conflictOfInterest: '',
      ethicsCommittee: '',
      ethicsApprovalNumber: '',
      ethicsApprovalDate: '',
      informedConsent: '',
      dataAvailabilityOption: 'on_request',
      dataAvailabilityStatement: '',
      dataRepositoryDoi: '',
      priorPresentation: '',
      authorshipConfirmed: false,
    },
    checklists: {
      originalWork: false,
      notUnderConsideration: false,
      allAuthorsApproved: false,
      ethicsCompliance: false,
      reportingGuideline: '',
      finalSubmissionConfirmed: false,
    },
    status: 'Draft',
    revisionRounds: [],
    reviewerAssignments: [],
    decisionLetters: [],
    editorialHistory: [
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: user.name,
        role: user.role,
        action: 'DRAFT_CREATED',
        note: 'Started new manuscript submission draft.',
      },
    ],
    updatedAt: today,
  };

  return {
    submissions: [created, ...submissions],
    submission: created,
    auditEntry: audit(user, 'SUBMISSION_DRAFT_CREATED', submissionId, `Created draft ${submissionId}.`),
  };
}

export function updateSubmissionDraft(
  submissions: Submission[],
  id: string,
  data: Partial<Submission>,
  user: User
): { submissions: Submission[]; submission: Submission } {
  const today = todayIso();
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const updated: Submission = {
    ...target,
    ...data,
    submissionId: target.submissionId,
    userId: target.userId,
    updatedAt: today,
  };
  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
  };
}

export function submitManuscript(
  submissions: Submission[],
  id: string,
  user: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();

  const updated: Submission = {
    ...target,
    status: 'Submitted',
    submittedAt: target.submittedAt || today,
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: user.name,
        role: user.role,
        action: 'SUBMITTED',
        note: 'Manuscript formally submitted to OBRC editorial office (private submission).',
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(
      user,
      'MANUSCRIPT_SUBMITTED',
      target.submissionId,
      `Submitted private manuscript ${target.submissionId} ("${updated.title.slice(0, 60)}").`
    ),
  };
}

export function withdrawSubmission(
  submissions: Submission[],
  id: string,
  user: User,
  reason?: string
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();
  const note = reason?.trim()
    ? `Withdrawn: ${reason.trim()}`
    : `Withdrawn by ${user.name}.`;

  const updated: Submission = {
    ...target,
    status: 'Withdrawn',
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: user.name,
        role: user.role,
        action: 'WITHDRAWN',
        note,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(user, 'SUBMISSION_WITHDRAWN', target.submissionId, note),
  };
}

export interface SubmitRevisionInput {
  authorResponse: string;
  responseToReviewers: PointByPointResponse[];
  cleanManuscriptFile?: SubmissionFile;
  trackedChangesFile?: SubmissionFile;
  updatedDeclarations?: string;
}

export function submitRevision(
  submissions: Submission[],
  id: string,
  revisionData: SubmitRevisionInput,
  user: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();

  const rounds = [...target.revisionRounds];
  const lastOpenIdx = rounds.length - 1;
  if (lastOpenIdx >= 0 && !rounds[lastOpenIdx].submittedAt) {
    rounds[lastOpenIdx] = {
      ...rounds[lastOpenIdx],
      authorResponse: revisionData.authorResponse,
      responseToReviewers: revisionData.responseToReviewers,
      cleanManuscriptFile: revisionData.cleanManuscriptFile,
      trackedChangesFile: revisionData.trackedChangesFile,
      updatedDeclarations: revisionData.updatedDeclarations,
      submittedAt: today,
    };
  } else {
    const newRound: RevisionRound = {
      roundNumber: rounds.length + 1,
      requestedAt: today,
      authorResponse: revisionData.authorResponse,
      responseToReviewers: revisionData.responseToReviewers,
      cleanManuscriptFile: revisionData.cleanManuscriptFile,
      trackedChangesFile: revisionData.trackedChangesFile,
      updatedDeclarations: revisionData.updatedDeclarations,
      submittedAt: today,
    };
    rounds.push(newRound);
  }

  const extraFiles = [
    ...(revisionData.cleanManuscriptFile ? [revisionData.cleanManuscriptFile] : []),
    ...(revisionData.trackedChangesFile ? [revisionData.trackedChangesFile] : []),
  ];

  const updated: Submission = {
    ...target,
    status: 'Under Review',
    revisionRounds: rounds,
    files: [...target.files, ...extraFiles],
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: user.name,
        role: user.role,
        action: 'REVISION_SUBMITTED',
        note: `Submitted revision round ${rounds[rounds.length - 1].roundNumber} with point-by-point responses.`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(
      user,
      'REVISION_SUBMITTED',
      target.submissionId,
      `Author submitted revision round ${rounds[rounds.length - 1].roundNumber} for ${target.submissionId}.`
    ),
  };
}

// ===================== ADMIN / EDITORIAL API FUNCTIONS =====================

export function adminListSubmissions(
  submissions: Submission[],
  filters: SubmissionFilters = {},
  actor?: User | null
): Submission[] {
  if (actor !== undefined) {
    if (!actor) throw new Error('Staff authorization required.');
    assertStaff(actor);
  }
  const q = (filters.q || '').trim().toLowerCase();
  return submissions
    .filter((s) => {
      if (filters.status && filters.status !== 'all' && s.status !== filters.status) {
        return false;
      }
      if (
        filters.articleType &&
        filters.articleType !== 'all' &&
        s.articleType !== filters.articleType
      ) {
        return false;
      }
      if (filters.assignedEditorId && filters.assignedEditorId !== 'all') {
        if (filters.assignedEditorId === 'unassigned' && s.assignedEditorId) return false;
        if (
          filters.assignedEditorId !== 'unassigned' &&
          s.assignedEditorId !== filters.assignedEditorId
        ) {
          return false;
        }
      }
      const refDate = s.submittedAt || s.updatedAt;
      if (filters.dateFrom && refDate < filters.dateFrom) return false;
      if (filters.dateTo && refDate > filters.dateTo) return false;
      if (q) {
        const hay = [
          s.submissionId,
          s.title,
          s.articleType,
          `${s.correspondingAuthor.givenName} ${s.correspondingAuthor.familyName}`,
          s.correspondingAuthor.email,
          s.assignedEditorName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function adminGetSubmission(
  submissions: Submission[],
  id: string,
  actor?: User | null
): Submission | undefined {
  if (actor !== undefined) {
    if (!actor) throw new Error('Staff authorization required.');
    assertStaff(actor);
  }
  return getSubmission(submissions, id);
}

function assertStaff(user: User | null | undefined): void {
  if (!user || (user.role !== 'admin' && user.role !== 'editor')) {
    throw new Error('Only administrators and editors may perform this action.');
  }
}

export function adminAssignEditor(
  submissions: Submission[],
  id: string,
  editorId: string,
  actor: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const editor = STAFF_EDITORS.find((e) => e.id === editorId);
  const editorName = editor?.name || editorId;
  const nextStatus = target.status === 'Submitted' ? 'Editorial Screening' : target.status;

  const updated: Submission = {
    ...target,
    assignedEditorId: editorId,
    assignedEditorName: editorName,
    status: nextStatus,
    updatedAt: todayIso(),
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: 'EDITOR_ASSIGNED',
        note: `Assigned handling editor: ${editorName}.`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(actor, 'EDITOR_ASSIGNED', target.submissionId, `Assigned ${editorName} to ${target.submissionId}.`),
  };
}

export function adminInviteReviewer(
  submissions: Submission[],
  id: string,
  reviewerData: {
    reviewerName: string;
    reviewerEmail: string;
    affiliation: string;
    dueDate: string;
  },
  actor: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();

  const assignment: SubmissionReviewerAssignment = {
    id: `sra-${Date.now()}`,
    reviewerName: reviewerData.reviewerName.trim(),
    reviewerEmail: reviewerData.reviewerEmail.trim(),
    affiliation: reviewerData.affiliation.trim(),
    dueDate: reviewerData.dueDate,
    status: 'Invited',
    assignedAt: today,
  };

  const updated: Submission = {
    ...target,
    status:
      target.status === 'Submitted' || target.status === 'Editorial Screening'
        ? 'Under Review'
        : target.status,
    reviewerAssignments: [...target.reviewerAssignments, assignment],
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: 'REVIEWER_INVITED',
        note: `Invited reviewer ${assignment.reviewerName} (${assignment.reviewerEmail}), due ${assignment.dueDate}.`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(actor, 'REVIEWER_INVITED', target.submissionId, `Invited ${assignment.reviewerName} for ${target.submissionId}.`),
  };
}

export function adminRecordReviewerReport(
  submissions: Submission[],
  id: string,
  reviewerId: string,
  report: {
    reportText: string;
    recommendation: 'Accept' | 'Minor Revision' | 'Major Revision' | 'Reject';
    status?: SubmissionReviewerAssignment['status'];
  },
  actor: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();
  const rev = target.reviewerAssignments.find((r) => r.id === reviewerId);

  const updated: Submission = {
    ...target,
    reviewerAssignments: target.reviewerAssignments.map((r) =>
      r.id === reviewerId
        ? {
            ...r,
            status: report.status || 'Completed',
            reportText: report.reportText.trim(),
            recommendation: report.recommendation,
            completedAt: today,
          }
        : r
    ),
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: 'REVIEW_REPORT_RECORDED',
        note: `Recorded report from ${rev?.reviewerName || 'reviewer'} (recommendation: ${report.recommendation}).`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(actor, 'REVIEW_REPORT_RECORDED', target.submissionId, `Recorded review report (${report.recommendation}) for ${target.submissionId}.`),
  };
}

export function adminRequestRevision(
  submissions: Submission[],
  id: string,
  letter: string,
  dueDate: string,
  revisionType: 'Minor Revision' | 'Major Revision',
  actor: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();

  const decision: EditorialDecision = {
    id: `ed-${Date.now()}`,
    decision: revisionType,
    decisionLetter: letter.trim(),
    decidedBy: actor.name,
    decidedAt: today,
  };

  const completedComments: PointByPointResponse[] = target.reviewerAssignments
    .filter((r) => r.reportText)
    .map((r, i) => ({
      id: `pbr-${Date.now()}-${i}`,
      reviewerLabel: `Reviewer ${i + 1} (${r.reviewerName})`,
      comment: r.reportText || '',
      response: '',
    }));

  const newRound: RevisionRound = {
    roundNumber: target.revisionRounds.length + 1,
    requestedAt: today,
    dueDate,
    responseToReviewers:
      completedComments.length > 0
        ? completedComments
        : [
            {
              id: `pbr-${Date.now()}-ed`,
              reviewerLabel: 'Handling Editor',
              comment: letter.trim().slice(0, 320),
              response: '',
            },
          ],
    editorDecision: revisionType,
  };

  const updated: Submission = {
    ...target,
    status: 'Revision Requested',
    decisionLetters: [...target.decisionLetters, decision],
    revisionRounds: [...target.revisionRounds, newRound],
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: 'REVISION_REQUESTED',
        note: `Issued ${revisionType} decision (due ${dueDate}).`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(actor, 'REVISION_REQUESTED', target.submissionId, `Requested ${revisionType} on ${target.submissionId} (due ${dueDate}).`),
  };
}

export function adminAcceptSubmission(
  submissions: Submission[],
  id: string,
  letter: string,
  actor: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();

  const decision: EditorialDecision = {
    id: `ed-${Date.now()}`,
    decision: 'Accept',
    decisionLetter: letter.trim() || 'Your manuscript has been accepted for publication in OBRC.',
    decidedBy: actor.name,
    decidedAt: today,
  };

  const updated: Submission = {
    ...target,
    status: 'Accepted',
    decisionLetters: [...target.decisionLetters, decision],
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: 'ACCEPTED',
        note: 'Editorial acceptance recorded. Ready to publish into public repository.',
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(actor, 'SUBMISSION_ACCEPTED', target.submissionId, `Accepted submission ${target.submissionId}.`),
  };
}

export function adminRejectSubmission(
  submissions: Submission[],
  id: string,
  letter: string,
  decisionType: 'Reject' | 'Desk Reject',
  actor: User
): { submissions: Submission[]; submission: Submission; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  const today = todayIso();

  const decision: EditorialDecision = {
    id: `ed-${Date.now()}`,
    decision: decisionType,
    decisionLetter: letter.trim() || 'Thank you for your submission. We are unable to proceed to publication.',
    decidedBy: actor.name,
    decidedAt: today,
  };

  const updated: Submission = {
    ...target,
    status: 'Rejected',
    decisionLetters: [...target.decisionLetters, decision],
    updatedAt: today,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: decisionType === 'Desk Reject' ? 'DESK_REJECTED' : 'REJECTED',
        note: `${decisionType} decision recorded.`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) => (s.submissionId === target.submissionId ? updated : s)),
    submission: updated,
    auditEntry: audit(actor, 'SUBMISSION_REJECTED', target.submissionId, `${decisionType} on ${target.submissionId}.`),
  };
}

function normalizeSubmissionAuthorsForRecord(allAuthors: SubmissionAuthor[]): {
  authors: Author[];
  affiliations: string[];
} {
  const affiliations: string[] = [];
  const affMap = new Map<string, number>();
  const authors: Author[] = [];

  const sorted = [...allAuthors].sort((a, b) => a.position - b.position);
  for (const sa of sorted) {
    const fullName = `${sa.givenName} ${sa.familyName}`.trim();
    if (!fullName) continue;
    const indices: number[] = [];
    for (const aff of sa.affiliations) {
      const clean = aff.trim();
      if (!clean) continue;
      if (!affMap.has(clean)) {
        affiliations.push(clean);
        affMap.set(clean, affiliations.length);
      }
      const idx = affMap.get(clean)!;
      if (!indices.includes(idx)) indices.push(idx);
    }
    authors.push({
      name: fullName,
      affiliationIndices: indices,
      orcid: sa.orcid || undefined,
      isCorresponding: sa.corresponding,
      email: sa.email || undefined,
    });
  }
  return { authors, affiliations };
}

export function adminPublishSubmission(
  submissions: Submission[],
  records: ObrcRecord[],
  id: string,
  publicationData: PublishSubmissionData,
  actor: User
): {
  submissions: Submission[];
  records: ObrcRecord[];
  submission: Submission;
  record: ObrcRecord;
  auditEntry: AuditLogEntry;
} {
  assertStaff(actor);
  const target = getSubmission(submissions, id);
  if (!target) throw new Error(`Submission ${id} not found.`);
  if (target.status !== 'Accepted') {
    throw new Error('Only Accepted submissions can be published to the public repository.');
  }

  // Enforce strict state rule: Manuscript or Journal Publication only — never protocol
  const targetState: 'manuscript' | 'journal_publication' =
    publicationData.targetState === 'journal_publication'
      ? 'journal_publication'
      : 'manuscript';

  const newObrcId = generateNextPublicObrcId(records, targetState);
  const pubDate = publicationData.publishedDate || todayIso();
  const year = parseInt(pubDate.slice(0, 4), 10) || new Date().getFullYear();

  const { authors, affiliations } = normalizeSubmissionAuthorsForRecord([
    target.correspondingAuthor,
    ...target.coAuthors,
  ]);

  const structuredAbstract =
    target.abstractMode === 'structured'
      ? [
          ...(target.structuredAbstract.background
            ? [{ label: 'Background', text: target.structuredAbstract.background }]
            : []),
          ...(target.structuredAbstract.objectives
            ? [{ label: 'Objectives', text: target.structuredAbstract.objectives }]
            : []),
          ...(target.structuredAbstract.methods
            ? [{ label: 'Methods', text: target.structuredAbstract.methods }]
            : []),
          ...(target.structuredAbstract.results
            ? [{ label: 'Results', text: target.structuredAbstract.results }]
            : []),
          ...(target.structuredAbstract.conclusions
            ? [{ label: 'Conclusions', text: target.structuredAbstract.conclusions }]
            : []),
        ]
      : [];

  const plainAbstract =
    target.abstractMode === 'unstructured' && target.unstructuredAbstract.trim()
      ? target.unstructuredAbstract.trim().split(/\n+/)
      : undefined;

  const publicFiles: RecordFile[] = target.files
    .filter((f) => f.category === 'main_manuscript' || f.category === 'figures_tables' || f.category === 'supplementary')
    .map((f) => ({
      id: `pub-${f.id}`,
      filename: f.filename,
      sizeBytes: f.sizeBytes,
      mimeType: f.mimeType,
      label: f.category.replace(/_/g, ' '),
      checksumSha256: f.checksum,
      uploadedAt: pubDate,
      version: publicationData.version || 1,
    }));

  const publicReviewers = publicationData.includePeerReviewSummary
    ? target.reviewerAssignments
        .filter((r) => r.status === 'Completed')
        .map((r) => ({
          id: `pr-${r.id}`,
          name: r.reviewerName,
          email: r.reviewerEmail,
          affiliation: r.affiliation,
          assignedAt: r.assignedAt,
          completedAt: r.completedAt,
          recommendation:
            r.recommendation === 'Accept'
              ? ('accept' as const)
              : r.recommendation === 'Minor Revision'
              ? ('minor_revision' as const)
              : r.recommendation === 'Major Revision'
              ? ('major_revision' as const)
              : r.recommendation === 'Reject'
              ? ('reject' as const)
              : ('pending' as const),
          summaryNote: r.reportText,
        }))
    : [];

  const latestDecision = target.decisionLetters[target.decisionLetters.length - 1];
  const citationStr =
    targetState === 'journal_publication'
      ? publicationData.journalCitation?.trim() ||
        `${year}${publicationData.volume ? `;${publicationData.volume}` : ''}${
          publicationData.issue ? `(${publicationData.issue})` : ''
        }${publicationData.pages ? `:${publicationData.pages}` : ''}.`
      : undefined;

  const newRecord: ObrcRecord = {
    id: `rec-${Date.now()}`,
    obrcId: newObrcId,
    state: targetState,
    title: target.title,
    structuredAbstract,
    plainAbstract,
    keywords: target.keywords,
    doi: publicationData.doi?.trim() || undefined,
    journalName:
      targetState === 'journal_publication'
        ? publicationData.journalName?.trim() || 'External Journal (archived record)'
        : undefined,
    journalCitation: citationStr,
    volume:
      targetState === 'journal_publication' ? publicationData.volume?.trim() || undefined : undefined,
    issue:
      targetState === 'journal_publication' ? publicationData.issue?.trim() || undefined : undefined,
    pages:
      targetState === 'journal_publication' ? publicationData.pages?.trim() || undefined : undefined,
    year,
    version: publicationData.version || 1,
    licence: publicationData.licence,
    authors,
    affiliations,
    files: publicFiles,
    status: 'published',
    reviewers: publicReviewers,
    decisionNotes:
      publicationData.includePeerReviewSummary && latestDecision
        ? latestDecision.decisionLetter
        : undefined,
    peerReviewStartDate: target.reviewerAssignments[0]?.assignedAt,
    peerReviewEndDate: latestDecision?.decidedAt,
    acceptedAt: latestDecision?.decidedAt,
    depositedAt: target.submittedAt || pubDate,
    publishedAt: pubDate,
    updatedAt: pubDate,
    versionHistory: [
      {
        version: publicationData.version || 1,
        date: pubDate,
        summary: `Published from accepted editorial submission ${target.submissionId}.`,
        updatedBy: actor.name,
      },
    ],
    declarations: {
      funding: target.declarations.fundingStatement || undefined,
      conflictsOfInterest: target.declarations.conflictOfInterest || undefined,
      ethicsApproval: target.declarations.ethicsCommittee
        ? `${target.declarations.ethicsCommittee}${
            target.declarations.ethicsApprovalNumber
              ? ` (${target.declarations.ethicsApprovalNumber})`
              : ''
          }`
        : undefined,
      dataAvailability: target.declarations.dataAvailabilityStatement || undefined,
    },
    hasPeerReviewReport: publicationData.includePeerReviewSummary && publicReviewers.length > 0,
    submittedByUserId: target.userId,
  };

  const updatedSubmission: Submission = {
    ...target,
    status: 'Published',
    publishedRecordId: newObrcId,
    updatedAt: pubDate,
    editorialHistory: [
      ...target.editorialHistory,
      {
        id: `eh-${Date.now()}`,
        timestamp: nowStamp(),
        actor: actor.name,
        role: actor.role,
        action: 'PUBLISHED',
        note: `Published as public ${
          targetState === 'journal_publication'
            ? 'Journal Publication (external)'
            : 'Manuscript'
        } ${newObrcId}.`,
      },
    ],
  };

  return {
    submissions: submissions.map((s) =>
      s.submissionId === target.submissionId ? updatedSubmission : s
    ),
    records: [newRecord, ...records],
    submission: updatedSubmission,
    record: newRecord,
    auditEntry: audit(
      actor,
      'SUBMISSION_PUBLISHED',
      newObrcId,
      `Published accepted submission ${target.submissionId} as ${
        targetState === 'journal_publication' ? 'Journal Publication' : 'Manuscript'
      } ${newObrcId}.`
    ),
  };
}
