import { DEMO_USERS, INITIAL_AUDIT_LOG, INITIAL_RECORDS, STAFF_CREDENTIALS } from './mock-data';
import {
  AuditLogEntry,
  Author,
  Declarations,
  EditorialStatus,
  ObrcRecord,
  RecordFile,
  RecordState,
  ReviewerAssignment,
  SearchParams,
  SearchResult,
  User,
} from './types';

const STORAGE_KEYS = {
  records: 'obrc_records_v1',
  auditLog: 'obrc_audit_log_v1',
  sessionUser: 'obrc_session_user_v1',
  staffSession: 'obrc_staff_session_v1',
  registeredUsers: 'obrc_registered_users_v1',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function loadRecordsFromStorage(): ObrcRecord[] {
  if (!isBrowser()) return INITIAL_RECORDS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.records);
    if (!raw) return INITIAL_RECORDS;
    const parsed = JSON.parse(raw) as ObrcRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_RECORDS;
  } catch {
    return INITIAL_RECORDS;
  }
}

export function saveRecordsToStorage(records: ObrcRecord[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records));
}

export function loadAuditLogFromStorage(): AuditLogEntry[] {
  if (!isBrowser()) return INITIAL_AUDIT_LOG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.auditLog);
    if (!raw) return INITIAL_AUDIT_LOG;
    const parsed = JSON.parse(raw) as AuditLogEntry[];
    return Array.isArray(parsed) ? parsed : INITIAL_AUDIT_LOG;
  } catch {
    return INITIAL_AUDIT_LOG;
  }
}

export function saveAuditLogToStorage(entries: AuditLogEntry[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEYS.auditLog, JSON.stringify(entries));
}

function normalizeAuthorRole(raw: User | null): User | null {
  if (!raw) return null;
  // Never allow staff roles inside public author session storage
  if (raw.role === 'admin' || raw.role === 'editor') return null;
  return { ...raw, role: 'author' };
}

export function loadAuthorSession(): User | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.sessionUser);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    return normalizeAuthorRole(parsed);
  } catch {
    return null;
  }
}

export function saveAuthorSession(user: User | null): void {
  if (!isBrowser()) return;
  if (user && user.role === 'author') {
    window.localStorage.setItem(STORAGE_KEYS.sessionUser, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.sessionUser);
  }
}

export function loadStaffSession(): User | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.staffSession);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (parsed && (parsed.role === 'admin' || parsed.role === 'editor')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStaffSession(staff: User | null): void {
  if (!isBrowser()) return;
  if (staff && (staff.role === 'admin' || staff.role === 'editor')) {
    window.localStorage.setItem(STORAGE_KEYS.staffSession, JSON.stringify(staff));
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.staffSession);
  }
}

// Legacy aliases kept for clarity
export const loadSessionUser = loadAuthorSession;
export const saveSessionUser = saveAuthorSession;

export function resetDemoData(): { records: ObrcRecord[]; auditLog: AuditLogEntry[] } {
  saveRecordsToStorage(INITIAL_RECORDS);
  saveAuditLogToStorage(INITIAL_AUDIT_LOG);
  return { records: INITIAL_RECORDS, auditLog: INITIAL_AUDIT_LOG };
}

function generateNextObrcId(records: ObrcRecord[], state: RecordState): string {
  const prefix = state === 'protocol' ? 'OBRC-P-' : state === 'manuscript' ? 'OBRC-M-' : 'OBRC-J-';
  let maxNum = 0;
  for (const r of records) {
    if (r.obrcId.startsWith(prefix)) {
      const n = parseInt(r.obrcId.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

export function searchRecords(records: ObrcRecord[], params: SearchParams): SearchResult {
  const {
    q = '',
    states,
    dateRange = 'all',
    dateFrom,
    dateTo,
    hasDoi,
    hasFiles,
    hasPeerReview,
    sort = 'recent',
    page = 1,
    pageSize = 10,
    includeUnpublished = false,
  } = params;

  const query = q.trim().toLowerCase();
  const basePool = includeUnpublished
    ? records
    : records.filter((r) => r.status === 'published');

  // Filter by query + date + availability first so state facet counts stay accurate
  const nonStateFiltered = basePool.filter((r) => {
    if (query) {
      const hay = [
        r.obrcId,
        r.title,
        r.doi || '',
        r.journalName || '',
        r.keywords.join(' '),
        r.authors.map((a) => a.name).join(' '),
        r.structuredAbstract.map((s) => `${s.label} ${s.text}`).join(' '),
        (r.plainAbstract || []).join(' '),
      ]
        .join(' ')
        .toLowerCase();
      const terms = query.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => hay.includes(t))) return false;
    }

    const recDate = r.publishedAt || r.depositedAt;
    if (dateRange === '12m') {
      const cutoff = new Date();
      cutoff.setFullYear(cutoff.getFullYear() - 1);
      if (recDate < cutoff.toISOString().slice(0, 10)) return false;
    } else if (dateRange === '5y') {
      const cutoff = new Date();
      cutoff.setFullYear(cutoff.getFullYear() - 5);
      if (recDate < cutoff.toISOString().slice(0, 10)) return false;
    } else if (dateRange === 'custom') {
      if (dateFrom && recDate < dateFrom) return false;
      if (dateTo && recDate > dateTo) return false;
    }

    if (hasDoi && !r.doi) return false;
    if (hasFiles && r.files.length === 0) return false;
    if (hasPeerReview && !r.hasPeerReviewReport && r.reviewers.length === 0) return false;
    return true;
  });

  const countsByState: Record<RecordState, number> = {
    protocol: 0,
    manuscript: 0,
    journal_publication: 0,
  };
  for (const r of nonStateFiltered) {
    countsByState[r.state] += 1;
  }

  let filtered = nonStateFiltered;
  if (states && states.length > 0) {
    filtered = nonStateFiltered.filter((r) => states.includes(r.state));
  }

  const scored = [...filtered].sort((a, b) => {
    if (sort === 'first_author') {
      const nameA = a.authors[0]?.name || 'ZZZ';
      const nameB = b.authors[0]?.name || 'ZZZ';
      return nameA.localeCompare(nameB);
    }
    if (sort === 'relevance' && query) {
      const score = (rec: ObrcRecord) => {
        let s = 0;
        if (rec.obrcId.toLowerCase().includes(query)) s += 100;
        if (rec.title.toLowerCase().includes(query)) s += 40;
        if (rec.keywords.some((k) => k.toLowerCase().includes(query))) s += 20;
        if (rec.authors.some((au) => au.name.toLowerCase().includes(query))) s += 15;
        return s;
      };
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
    }
    // default: most recent
    const dateA = a.publishedAt || a.depositedAt;
    const dateB = b.publishedAt || b.depositedAt;
    return dateB.localeCompare(dateA) || b.obrcId.localeCompare(a.obrcId);
  });

  const total = scored.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: scored.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    countsByState,
  };
}

export function getRecordByObrcId(records: ObrcRecord[], obrcId: string): ObrcRecord | undefined {
  const norm = decodeURIComponent(obrcId).trim().toUpperCase();
  return records.find((r) => r.obrcId.toUpperCase() === norm || r.id.toUpperCase() === norm);
}

export interface CreateProtocolInput {
  existingObrcId?: string;
  title: string;
  authors: Author[];
  affiliations: string[];
  summaryText: string;
  objectivesText?: string;
  methodsText?: string;
  keywords: string[];
  licence: string;
  files: RecordFile[];
  declarations: Declarations;
  submitMode: 'draft' | 'publish';
}

export function createOrUpdateProtocol(
  records: ObrcRecord[],
  input: CreateProtocolInput,
  user: User
): { records: ObrcRecord[]; record: ObrcRecord; auditEntry: AuditLogEntry } {
  const today = todayIso();
  const structuredAbstract = [
    { label: 'Background', text: input.summaryText.trim() },
    ...(input.objectivesText?.trim()
      ? [{ label: 'Objectives', text: input.objectivesText.trim() }]
      : []),
    ...(input.methodsText?.trim()
      ? [{ label: 'Methods', text: input.methodsText.trim() }]
      : []),
  ];

  const existing = input.existingObrcId
    ? records.find((r) => r.obrcId === input.existingObrcId)
    : undefined;

  if (existing && existing.state === 'protocol') {
    const nextVersion = input.submitMode === 'publish' && existing.status === 'published'
      ? existing.version + 1
      : existing.version;
    const updated: ObrcRecord = {
      ...existing,
      title: input.title.trim(),
      authors: input.authors,
      affiliations: input.affiliations,
      structuredAbstract,
      keywords: input.keywords,
      licence: input.licence,
      files: input.files,
      declarations: input.declarations,
      status: input.submitMode === 'publish' ? 'published' : 'draft',
      publishedAt: input.submitMode === 'publish' ? existing.publishedAt || today : undefined,
      updatedAt: today,
      version: nextVersion,
      versionHistory: [
        ...existing.versionHistory,
        {
          version: nextVersion,
          date: today,
          summary:
            input.submitMode === 'publish'
              ? 'Registered protocol submitted and published.'
              : 'Draft updated by author.',
          updatedBy: user.name,
        },
      ],
    };
    const nextList = records.map((r) => (r.obrcId === existing.obrcId ? updated : r));
    return {
      records: nextList,
      record: updated,
      auditEntry: {
        id: `aud-${Date.now()}`,
        timestamp: nowStamp(),
        actorName: user.name,
        actorRole: user.role,
        action: input.submitMode === 'publish' ? 'PROTOCOL_PUBLISHED' : 'PROTOCOL_DRAFT_SAVED',
        targetObrcId: updated.obrcId,
        details: `${input.submitMode === 'publish' ? 'Published' : 'Updated draft'} protocol "${updated.title}".`,
      },
    };
  }

  const obrcId = generateNextObrcId(records, 'protocol');
  const created: ObrcRecord = {
    id: `rec-${Date.now()}`,
    obrcId,
    state: 'protocol',
    title: input.title.trim(),
    structuredAbstract,
    keywords: input.keywords,
    year: new Date().getFullYear(),
    version: 1,
    licence: input.licence,
    authors: input.authors,
    affiliations: input.affiliations,
    files: input.files,
    status: input.submitMode === 'publish' ? 'published' : 'draft',
    reviewers: [],
    depositedAt: today,
    publishedAt: input.submitMode === 'publish' ? today : undefined,
    updatedAt: today,
    versionHistory: [
      {
        version: 1,
        date: today,
        summary:
          input.submitMode === 'publish'
            ? 'Initial public protocol registration deposited by author.'
            : 'Initial protocol draft saved by author.',
        updatedBy: user.name,
      },
    ],
    declarations: input.declarations,
    hasPeerReviewReport: false,
    submittedByUserId: user.id,
  };

  return {
    records: [created, ...records],
    record: created,
    auditEntry: {
      id: `aud-${Date.now()}`,
      timestamp: nowStamp(),
      actorName: user.name,
      actorRole: user.role,
      action: input.submitMode === 'publish' ? 'PROTOCOL_REGISTERED' : 'PROTOCOL_DRAFT_CREATED',
      targetObrcId: created.obrcId,
      details: `${input.submitMode === 'publish' ? 'Registered' : 'Saved draft'} protocol ${created.obrcId}.`,
    },
  };
}

export interface AdminRecordInput {
  existingObrcId?: string;
  state: 'manuscript' | 'journal_publication'; // strictly never protocol
  title: string;
  authors: Author[];
  affiliations: string[];
  structuredAbstract: { label: string; text: string }[];
  keywords: string[];
  licence: string;
  status: EditorialStatus;
  doi?: string;
  sourceUrl?: string;
  journalName?: string;
  journalCitation?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  peerReviewStartDate?: string;
  peerReviewEndDate?: string;
  acceptedAt?: string;
  decisionNotes?: string;
  declarations?: Declarations;
  files: RecordFile[];
}

export function adminSaveRecord(
  records: ObrcRecord[],
  input: AdminRecordInput,
  actor: User
): { records: ObrcRecord[]; record: ObrcRecord; auditEntry: AuditLogEntry } {
  if (actor.role !== 'admin' && actor.role !== 'editor') {
    throw new Error('Only administrators or editors can create or modify manuscripts and journal publications.');
  }
  const today = todayIso();
  const existing = input.existingObrcId
    ? records.find((r) => r.obrcId === input.existingObrcId)
    : undefined;

  if (existing) {
    // Enforce state immutability so a manuscript/journal publication is never relabelled as protocol
    const safeState = input.state;
    const nextVersion = existing.version + 1;
    const updated: ObrcRecord = {
      ...existing,
      state: safeState,
      title: input.title.trim(),
      authors: input.authors,
      affiliations: input.affiliations,
      structuredAbstract: input.structuredAbstract.filter((s) => s.text.trim().length > 0),
      keywords: input.keywords,
      licence: input.licence,
      status: input.status,
      doi: input.doi?.trim() || undefined,
      sourceUrl: input.sourceUrl?.trim() || undefined,
      journalName: safeState === 'journal_publication' ? input.journalName?.trim() || undefined : undefined,
      journalCitation:
        safeState === 'journal_publication' ? input.journalCitation?.trim() || undefined : undefined,
      volume: safeState === 'journal_publication' ? input.volume?.trim() || undefined : undefined,
      issue: safeState === 'journal_publication' ? input.issue?.trim() || undefined : undefined,
      pages: safeState === 'journal_publication' ? input.pages?.trim() || undefined : undefined,
      peerReviewStartDate: input.peerReviewStartDate || existing.peerReviewStartDate,
      peerReviewEndDate: input.peerReviewEndDate || existing.peerReviewEndDate,
      acceptedAt: input.acceptedAt || existing.acceptedAt,
      decisionNotes: input.decisionNotes?.trim() || existing.decisionNotes,
      declarations: input.declarations || existing.declarations,
      files: input.files,
      publishedAt: input.status === 'published' ? existing.publishedAt || today : existing.publishedAt,
      updatedAt: today,
      version: nextVersion,
      versionHistory: [
        ...existing.versionHistory,
        {
          version: nextVersion,
          date: today,
          summary: `Record updated via editorial dashboard (status: ${input.status}).`,
          updatedBy: actor.name,
        },
      ],
    };

    return {
      records: records.map((r) => (r.obrcId === existing.obrcId ? updated : r)),
      record: updated,
      auditEntry: {
        id: `aud-${Date.now()}`,
        timestamp: nowStamp(),
        actorName: actor.name,
        actorRole: actor.role,
        action: 'RECORD_UPDATED',
        targetObrcId: updated.obrcId,
        details: `Updated ${updated.state === 'journal_publication' ? 'Journal Publication' : 'Manuscript'} ${updated.obrcId} (v${nextVersion}, status: ${updated.status}).`,
      },
    };
  }

  const obrcId = generateNextObrcId(records, input.state);
  const created: ObrcRecord = {
    id: `rec-${Date.now()}`,
    obrcId,
    state: input.state,
    title: input.title.trim(),
    structuredAbstract: input.structuredAbstract.filter((s) => s.text.trim().length > 0),
    keywords: input.keywords,
    doi: input.doi?.trim() || undefined,
    sourceUrl: input.sourceUrl?.trim() || undefined,
    journalName: input.state === 'journal_publication' ? input.journalName?.trim() || undefined : undefined,
    journalCitation:
      input.state === 'journal_publication' ? input.journalCitation?.trim() || undefined : undefined,
    volume: input.state === 'journal_publication' ? input.volume?.trim() || undefined : undefined,
    issue: input.state === 'journal_publication' ? input.issue?.trim() || undefined : undefined,
    pages: input.state === 'journal_publication' ? input.pages?.trim() || undefined : undefined,
    year: new Date().getFullYear(),
    version: 1,
    licence: input.licence,
    authors: input.authors,
    affiliations: input.affiliations,
    files: input.files,
    status: input.status,
    reviewers: [],
    decisionNotes: input.decisionNotes?.trim() || undefined,
    peerReviewStartDate: input.peerReviewStartDate || undefined,
    peerReviewEndDate: input.peerReviewEndDate || undefined,
    acceptedAt: input.acceptedAt || undefined,
    depositedAt: today,
    publishedAt: input.status === 'published' ? today : undefined,
    updatedAt: today,
    versionHistory: [
      {
        version: 1,
        date: today,
        summary: `Created via OBRC editorial dashboard (status: ${input.status}).`,
        updatedBy: actor.name,
      },
    ],
    declarations: input.declarations,
    hasPeerReviewReport: input.state === 'journal_publication' && Boolean(input.decisionNotes),
    submittedByUserId: actor.id,
  };

  return {
    records: [created, ...records],
    record: created,
    auditEntry: {
      id: `aud-${Date.now()}`,
      timestamp: nowStamp(),
      actorName: actor.name,
      actorRole: actor.role,
      action: input.state === 'journal_publication' ? 'JOURNAL_PUB_CREATED' : 'MANUSCRIPT_CREATED',
      targetObrcId: created.obrcId,
      details: `Created ${created.state === 'journal_publication' ? 'Journal Publication' : 'Manuscript'} ${created.obrcId}.`,
    },
  };
}

export function updateEditorialWorkflow(
  records: ObrcRecord[],
  obrcId: string,
  updates: {
    status?: EditorialStatus;
    decisionNotes?: string;
    addReviewer?: Omit<ReviewerAssignment, 'id' | 'assignedAt'>;
    updateReviewerId?: string;
    reviewerUpdate?: Partial<ReviewerAssignment>;
    withdrawnReason?: string;
    versionNote?: string;
  },
  actor: User
): { records: ObrcRecord[]; auditEntry: AuditLogEntry } {
  if (!actor || (actor.role !== 'admin' && actor.role !== 'editor')) {
    throw new Error('Staff authorization required.');
  }
  const today = todayIso();
  const target = records.find((r) => r.obrcId === obrcId);
  if (!target) throw new Error(`Record ${obrcId} not found.`);

  const nextReviewers = [...target.reviewers];
  if (updates.addReviewer) {
    nextReviewers.push({
      ...updates.addReviewer,
      id: `rev-${Date.now()}`,
      assignedAt: today,
      recommendation: updates.addReviewer.recommendation || 'pending',
    });
  }
  if (updates.updateReviewerId && updates.reviewerUpdate) {
    const idx = nextReviewers.findIndex((rv) => rv.id === updates.updateReviewerId);
    if (idx !== -1) {
      nextReviewers[idx] = { ...nextReviewers[idx], ...updates.reviewerUpdate };
    }
  }

  const nextStatus = updates.status || target.status;
  const shouldBumpVersion = Boolean(updates.versionNote) || nextStatus === 'published' && target.status !== 'published';
  const nextVersion = shouldBumpVersion ? target.version + 1 : target.version;

  const updated: ObrcRecord = {
    ...target,
    status: nextStatus,
    reviewers: nextReviewers,
    decisionNotes:
      updates.decisionNotes !== undefined ? updates.decisionNotes : target.decisionNotes,
    withdrawnReason:
      updates.withdrawnReason !== undefined ? updates.withdrawnReason : target.withdrawnReason,
    acceptedAt: nextStatus === 'accepted' ? target.acceptedAt || today : target.acceptedAt,
    publishedAt: nextStatus === 'published' ? target.publishedAt || today : target.publishedAt,
    peerReviewStartDate:
      nextStatus === 'under_review' || nextReviewers.length > 0
        ? target.peerReviewStartDate || today
        : target.peerReviewStartDate,
    peerReviewEndDate:
      nextStatus === 'accepted' || nextStatus === 'published'
        ? target.peerReviewEndDate || today
        : target.peerReviewEndDate,
    hasPeerReviewReport:
      target.hasPeerReviewReport ||
      nextReviewers.some((rv) => Boolean(rv.summaryNote)) ||
      Boolean(updates.decisionNotes),
    updatedAt: today,
    version: nextVersion,
    versionHistory: updates.versionNote
      ? [
          ...target.versionHistory,
          { version: nextVersion, date: today, summary: updates.versionNote, updatedBy: actor.name },
        ]
      : nextStatus !== target.status
      ? [
          ...target.versionHistory,
          {
            version: nextVersion,
            date: today,
            summary: `Editorial status changed from ${target.status} to ${nextStatus}.`,
            updatedBy: actor.name,
          },
        ]
      : target.versionHistory,
  };

  return {
    records: records.map((r) => (r.obrcId === obrcId ? updated : r)),
    auditEntry: {
      id: `aud-${Date.now()}`,
      timestamp: nowStamp(),
      actorName: actor.name,
      actorRole: actor.role,
      action: updates.addReviewer
        ? 'REVIEWER_ASSIGNED'
        : nextStatus === 'withdrawn'
        ? 'RECORD_WITHDRAWN'
        : 'WORKFLOW_UPDATED',
      targetObrcId: obrcId,
      details:
        updates.versionNote ||
        (updates.addReviewer
          ? `Assigned reviewer ${updates.addReviewer.name} (${updates.addReviewer.email}).`
          : `Updated workflow for ${obrcId} (status: ${nextStatus}).`),
    },
  };
}

export function updateRecordFiles(
  records: ObrcRecord[],
  obrcId: string,
  files: RecordFile[],
  actor: User,
  note: string
): { records: ObrcRecord[]; auditEntry: AuditLogEntry } {
  const target = records.find((r) => r.obrcId === obrcId);
  if (!target) throw new Error(`Record ${obrcId} not found.`);
  if (
    target.state !== 'protocol' &&
    actor.role !== 'admin' &&
    actor.role !== 'editor'
  ) {
    throw new Error('Staff authorization required to modify repository record files.');
  }
  const today = todayIso();
  const next = records.map((r) =>
    r.obrcId === obrcId ? { ...r, files, updatedAt: today } : r
  );
  return {
    records: next,
    auditEntry: {
      id: `aud-${Date.now()}`,
      timestamp: nowStamp(),
      actorName: actor.name,
      actorRole: actor.role,
      action: 'FILES_UPDATED',
      targetObrcId: obrcId,
      details: note,
    },
  };
}

/**
 * Public Author Sign-In.
 * Strictly accepts author accounts only. Rejects staff emails silently with null
 * so the public login UI displays a generic "Invalid email or password" error
 * and never reveals that a staff portal exists.
 */
export function authenticateAuthor(email: string, password: string): User | null {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password.trim()) return null;

  // Reject staff accounts on the public author portal
  if (cleanEmail in STAFF_CREDENTIALS) {
    return null;
  }

  if (cleanEmail === DEMO_USERS.author.email.toLowerCase()) {
    return DEMO_USERS.author;
  }

  if (isBrowser()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.registeredUsers);
      if (raw) {
        const list = JSON.parse(raw) as User[];
        const found = list.find((u) => u.email.toLowerCase() === cleanEmail);
        if (found) return { ...found, role: 'author' };
      }
    } catch {
      // ignore parse errors
    }
  }
  // Allow frontend demo login for any non-staff email as role "author" only
  const derivedName = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');
  return {
    id: `usr-${Date.now()}`,
    name: derivedName.replace(/\b\w/g, (c) => c.toUpperCase()),
    email: cleanEmail,
    role: 'author',
    createdAt: todayIso(),
  };
}

/**
 * Staff Access Sign-In (separate session; unlinked portal).
 */
export function authenticateStaff(email: string, password: string): User | null {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) return null;
  const entry = STAFF_CREDENTIALS[cleanEmail];
  if (!entry || entry.password !== password) return null;
  return entry.user;
}

/**
 * Public Author Registration.
 * Always assigns role "author" only. Rejects reserved staff emails.
 */
export function registerAuthor(
  name: string,
  email: string,
  affiliation?: string
): User {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail in STAFF_CREDENTIALS) {
    throw new Error('This email address cannot be used for public author registration.');
  }
  const newUser: User = {
    id: `usr-${Date.now()}`,
    name: name.trim(),
    email: cleanEmail,
    role: 'author',
    affiliation: affiliation?.trim() || undefined,
    createdAt: todayIso(),
  };
  if (isBrowser()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.registeredUsers);
      const list: User[] = raw ? JSON.parse(raw) : [];
      list.push(newUser);
      window.localStorage.setItem(STORAGE_KEYS.registeredUsers, JSON.stringify(list));
    } catch {
      // ignore
    }
  }
  return newUser;
}

export const authenticateDemoUser = authenticateAuthor;
export const registerDemoUser = registerAuthor;

export function createMockChecksum(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `${part(h1)}${part(h2)}${part(h1 ^ h2)}${part(h1 + h2)}${part(h2 ^ 0x12345678)}${part(h1 ^ 0x87654321)}${part(h1 * 3)}${part(h2 * 7)}`;
}

export { DEMO_USERS };
