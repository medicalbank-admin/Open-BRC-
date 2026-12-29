import {
  INITIAL_ADVISORS,
  INITIAL_AMBASSADOR_APPLICATIONS,
  INITIAL_AMBASSADORS,
  INITIAL_MEMBERS,
  INITIAL_MEMBERSHIP_APPLICATIONS,
} from './mock-community';
import {
  ALLOWED_STAFF_APP_TRANSITIONS,
  Advisor,
  AdvisorAdminFilters,
  AdvisorRoleType,
  Ambassador,
  AmbassadorAdminFilters,
  AmbassadorApplication,
  AmbassadorFilters,
  ApplicationFilters,
  ApplicationStatus,
  AuditLogEntry,
  AuditLogFilters,
  CommunityApplication,
  Member,
  MembershipApplication,
  ObrcRecord,
  Submission,
  SubmissionStatus,
  User,
} from './types';

const STORAGE_MEMBERS_KEY = 'obrc_members_v1';
const STORAGE_AMBASSADORS_KEY = 'obrc_ambassadors_v1';
const STORAGE_ADVISORS_KEY = 'obrc_advisors_v1';
const STORAGE_MEM_APPS_KEY = 'obrc_membership_apps_v1';
const STORAGE_AMB_APPS_KEY = 'obrc_ambassador_apps_v1';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTimestamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function addYears(isoDate: string, years: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString().slice(0, 10);
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'entry'
  );
}

function makeUniqueSlug(
  base: string,
  excludeId?: string,
  items?: Array<{ id: string; slug: string }>
): string {
  const cleaned = slugify(base);
  const taken = new Set(
    (items || []).filter((i) => i.id !== excludeId).map((i) => i.slug.toLowerCase())
  );
  if (!taken.has(cleaned)) return cleaned;
  let counter = 2;
  while (taken.has(`${cleaned}-${counter}`)) {
    counter += 1;
  }
  return `${cleaned}-${counter}`;
}

function assertStaff(actor?: User | null): asserts actor is User {
  if (!actor || (actor.role !== 'admin' && actor.role !== 'editor')) {
    throw new Error('Staff authorization required for this community management action.');
  }
}

function assertAuthor(actor?: User | null): asserts actor is User {
  if (!actor || actor.role !== 'author') {
    throw new Error('Author sign in is required.');
  }
}

function assertTransition(current: ApplicationStatus, target: ApplicationStatus): void {
  const allowed = ALLOWED_STAFF_APP_TRANSITIONS[current] || [];
  if (!allowed.includes(target)) {
    throw new Error(`Status transition from "${current}" to "${target}" is not permitted.`);
  }
}

function nextApplicationId(prefix: 'OBRC-MEM' | 'OBRC-AMB', existingIds: string[]): string {
  const year = new Date().getUTCFullYear();
  const re = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let max = 0;
  for (const id of existingIds) {
    const m = id.match(re);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return `${prefix}-${year}-${String(max + 1).padStart(4, '0')}`;
}

function nextDraftId(prefix: 'DRAFT-MEM' | 'DRAFT-AMB'): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

function makeAudit(
  actor: User,
  action: string,
  entityType: string,
  entityId: string,
  details: string,
  note?: string
): AuditLogEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: nowTimestamp(),
    actorName: actor.name,
    actorRole: actor.role,
    action,
    targetObrcId: entityId,
    entityType,
    entityId,
    note,
    details,
  };
}

function loadList<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function saveList<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export const loadMembersFromStorage = () => loadList<Member>(STORAGE_MEMBERS_KEY, INITIAL_MEMBERS);
export const saveMembersToStorage = (items: Member[]) => saveList(STORAGE_MEMBERS_KEY, items);

export const loadAmbassadorsFromStorage = () =>
  loadList<Ambassador>(STORAGE_AMBASSADORS_KEY, INITIAL_AMBASSADORS);
export const saveAmbassadorsToStorage = (items: Ambassador[]) =>
  saveList(STORAGE_AMBASSADORS_KEY, items);

export const loadAdvisorsFromStorage = () => loadList<Advisor>(STORAGE_ADVISORS_KEY, INITIAL_ADVISORS);
export const saveAdvisorsToStorage = (items: Advisor[]) => saveList(STORAGE_ADVISORS_KEY, items);

export const loadMembershipAppsFromStorage = () =>
  loadList<MembershipApplication>(STORAGE_MEM_APPS_KEY, INITIAL_MEMBERSHIP_APPLICATIONS);
export const saveMembershipAppsToStorage = (items: MembershipApplication[]) =>
  saveList(STORAGE_MEM_APPS_KEY, items);

export const loadAmbassadorAppsFromStorage = () =>
  loadList<AmbassadorApplication>(STORAGE_AMB_APPS_KEY, INITIAL_AMBASSADOR_APPLICATIONS);
export const saveAmbassadorAppsToStorage = (items: AmbassadorApplication[]) =>
  saveList(STORAGE_AMB_APPS_KEY, items);

export function resetCommunityStorage() {
  saveMembersToStorage(INITIAL_MEMBERS);
  saveAmbassadorsToStorage(INITIAL_AMBASSADORS);
  saveAdvisorsToStorage(INITIAL_ADVISORS);
  saveMembershipAppsToStorage(INITIAL_MEMBERSHIP_APPLICATIONS);
  saveAmbassadorAppsToStorage(INITIAL_AMBASSADOR_APPLICATIONS);
  return {
    members: INITIAL_MEMBERS,
    ambassadors: INITIAL_AMBASSADORS,
    advisors: INITIAL_ADVISORS,
    membershipApplications: INITIAL_MEMBERSHIP_APPLICATIONS,
    ambassadorApplications: INITIAL_AMBASSADOR_APPLICATIONS,
  };
}

// ===================== PUBLIC QUERIES =====================

export function listPublishedAmbassadors(
  ambassadors: Ambassador[],
  filters: AmbassadorFilters = {}
): Ambassador[] {
  const q = (filters.q || '').trim().toLowerCase();
  const country = (filters.country || '').trim().toLowerCase();
  const institution = (filters.institution || '').trim().toLowerCase();
  const focus = (filters.focusArea || '').trim().toLowerCase();

  return ambassadors
    .filter((a) => a.published)
    .filter((a) => {
      if (country && country !== 'all') {
        if (a.country.toLowerCase() !== country && (a.region || '').toLowerCase() !== country) {
          return false;
        }
      }
      if (institution && institution !== 'all' && a.institution.toLowerCase() !== institution) {
        return false;
      }
      if (focus && focus !== 'all' && !a.focusAreas.some((f) => f.toLowerCase() === focus)) {
        return false;
      }
      if (q) {
        const hay = `${a.displayName} ${a.institution} ${a.country} ${a.region || ''} ${a.focusAreas.join(' ')} ${a.bio}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export function getAmbassadorBySlug(ambassadors: Ambassador[], slug: string): Ambassador | undefined {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  return ambassadors.find((a) => a.published && a.slug.toLowerCase() === normalized);
}

export function listAdvisors(advisors: Advisor[], roleType?: AdvisorRoleType): Advisor[] {
  return advisors
    .filter((a) => a.published && (!roleType || a.roleType === roleType))
    .sort((a, b) => a.order - b.order || a.fullName.localeCompare(b.fullName));
}

export function getAdvisorBySlug(advisors: Advisor[], slug: string): Advisor | undefined {
  const normalized = decodeURIComponent(slug).trim().toLowerCase();
  return advisors.find((a) => a.published && a.slug.toLowerCase() === normalized);
}

// ===================== AUTHOR APPLICATION OPERATIONS =====================

export type MembershipAppInput = Omit<
  MembershipApplication,
  'id' | 'applicationId' | 'type' | 'userId' | 'status' | 'timeline' | 'adminNotes' | 'submittedAt' | 'updatedAt'
>;

export function createMembershipApplication(
  apps: MembershipApplication[],
  user: User,
  data: MembershipAppInput,
  submitNow: boolean,
  existingId?: string
): { applications: MembershipApplication[]; application: MembershipApplication; auditEntry?: AuditLogEntry } {
  assertAuthor(user);
  const today = todayIsoDate();
  const ts = nowTimestamp();
  const existing = existingId
    ? apps.find((a) => (a.id === existingId || a.applicationId === existingId) && a.userId === user.id)
    : undefined;

  if (existing && existing.status !== 'Draft') {
    throw new Error('Only draft applications can be edited.');
  }

  const allIds = apps.map((a) => a.applicationId);
  const applicationId = existing
    ? submitNow && existing.applicationId.startsWith('DRAFT-')
      ? nextApplicationId('OBRC-MEM', allIds)
      : existing.applicationId
    : submitNow
    ? nextApplicationId('OBRC-MEM', allIds)
    : nextDraftId('DRAFT-MEM');

  const status: ApplicationStatus = submitNow ? 'Submitted' : 'Draft';
  const entry: MembershipApplication = {
    ...data,
    id: existing?.id || `mem-app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    applicationId,
    type: 'membership',
    userId: user.id,
    email: user.email,
    status,
    submittedAt: submitNow ? today : existing?.submittedAt,
    updatedAt: today,
    adminNotes: existing?.adminNotes || [],
    timeline: [
      ...(existing?.timeline || []),
      {
        id: `tl-${Date.now()}`,
        timestamp: ts,
        status,
        actor: user.name,
        note: submitNow
          ? `Membership application submitted (${applicationId}).`
          : existing
          ? 'Draft updated.'
          : 'Draft saved.',
      },
    ],
  };

  const next = existing ? apps.map((a) => (a.id === existing.id ? entry : a)) : [entry, ...apps];
  const auditEntry = submitNow
    ? makeAudit(
        user,
        'Submitted membership application',
        'membership_application',
        applicationId,
        `${entry.fullName} applied for ${entry.category.replace('_', ' ')}.`
      )
    : undefined;

  return { applications: next, application: entry, auditEntry };
}

export type AmbassadorAppInput = Omit<
  AmbassadorApplication,
  'id' | 'applicationId' | 'type' | 'userId' | 'status' | 'timeline' | 'adminNotes' | 'submittedAt' | 'updatedAt'
>;

export function createAmbassadorApplication(
  apps: AmbassadorApplication[],
  user: User,
  data: AmbassadorAppInput,
  submitNow: boolean,
  existingId?: string
): { applications: AmbassadorApplication[]; application: AmbassadorApplication; auditEntry?: AuditLogEntry } {
  assertAuthor(user);
  const today = todayIsoDate();
  const ts = nowTimestamp();
  const existing = existingId
    ? apps.find((a) => (a.id === existingId || a.applicationId === existingId) && a.userId === user.id)
    : undefined;

  if (existing && existing.status !== 'Draft') {
    throw new Error('Only draft applications can be edited.');
  }

  const allIds = apps.map((a) => a.applicationId);
  const applicationId = existing
    ? submitNow && existing.applicationId.startsWith('DRAFT-')
      ? nextApplicationId('OBRC-AMB', allIds)
      : existing.applicationId
    : submitNow
    ? nextApplicationId('OBRC-AMB', allIds)
    : nextDraftId('DRAFT-AMB');

  const status: ApplicationStatus = submitNow ? 'Submitted' : 'Draft';
  const entry: AmbassadorApplication = {
    ...data,
    id: existing?.id || `amb-app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    applicationId,
    type: 'ambassador',
    userId: user.id,
    email: user.email,
    status,
    submittedAt: submitNow ? today : existing?.submittedAt,
    updatedAt: today,
    adminNotes: existing?.adminNotes || [],
    timeline: [
      ...(existing?.timeline || []),
      {
        id: `tl-${Date.now()}`,
        timestamp: ts,
        status,
        actor: user.name,
        note: submitNow
          ? `Ambassador application submitted (${applicationId}).`
          : existing
          ? 'Draft updated.'
          : 'Draft saved.',
      },
    ],
  };

  const next = existing ? apps.map((a) => (a.id === existing.id ? entry : a)) : [entry, ...apps];
  const auditEntry = submitNow
    ? makeAudit(
        user,
        'Submitted ambassador application',
        'ambassador_application',
        applicationId,
        `${entry.fullName} applied for OBRC Ambassador (${entry.country}).`
      )
    : undefined;

  return { applications: next, application: entry, auditEntry };
}

export function getMyApplications(
  memApps: MembershipApplication[],
  ambApps: AmbassadorApplication[],
  userId: string
): CommunityApplication[] {
  return [...memApps, ...ambApps]
    .filter((a) => a.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getApplication(
  memApps: MembershipApplication[],
  ambApps: AmbassadorApplication[],
  idOrAppId: string,
  actor?: User | null
): CommunityApplication | undefined {
  if (!actor) return undefined;
  const decoded = decodeURIComponent(idOrAppId).trim();
  const found = [...memApps, ...ambApps].find((a) => a.id === decoded || a.applicationId === decoded);
  if (!found) return undefined;
  const isStaff = actor.role === 'admin' || actor.role === 'editor';
  if (!isStaff && found.userId !== actor.id) return undefined;

  if (!isStaff) {
    return {
      ...found,
      adminNotes: found.adminNotes.filter((n) => n.visibleToApplicant),
    };
  }
  return found;
}

export function withdrawApplication(
  memApps: MembershipApplication[],
  ambApps: AmbassadorApplication[],
  idOrAppId: string,
  user: User,
  reason?: string
): {
  membershipApplications: MembershipApplication[];
  ambassadorApplications: AmbassadorApplication[];
  application: CommunityApplication;
  auditEntry: AuditLogEntry;
} {
  assertAuthor(user);
  const decoded = decodeURIComponent(idOrAppId).trim();
  const today = todayIsoDate();
  const ts = nowTimestamp();
  const note = reason?.trim() ? `Withdrawn by applicant: ${reason.trim()}` : 'Withdrawn by applicant.';

  const memMatch = memApps.find((a) => (a.id === decoded || a.applicationId === decoded) && a.userId === user.id);
  if (memMatch) {
    if (!['Draft', 'Submitted', 'Under Review', 'Additional Information Requested'].includes(memMatch.status)) {
      throw new Error('This application can no longer be withdrawn.');
    }
    const updated: MembershipApplication = {
      ...memMatch,
      status: 'Withdrawn',
      updatedAt: today,
      timeline: [...memMatch.timeline, { id: `tl-${Date.now()}`, timestamp: ts, status: 'Withdrawn', actor: user.name, note }],
    };
    return {
      membershipApplications: memApps.map((a) => (a.id === memMatch.id ? updated : a)),
      ambassadorApplications: ambApps,
      application: updated,
      auditEntry: makeAudit(user, 'Withdrew membership application', 'membership_application', updated.applicationId, note),
    };
  }

  const ambMatch = ambApps.find((a) => (a.id === decoded || a.applicationId === decoded) && a.userId === user.id);
  if (ambMatch) {
    if (!['Draft', 'Submitted', 'Under Review', 'Additional Information Requested'].includes(ambMatch.status)) {
      throw new Error('This application can no longer be withdrawn.');
    }
    const updated: AmbassadorApplication = {
      ...ambMatch,
      status: 'Withdrawn',
      updatedAt: today,
      timeline: [...ambMatch.timeline, { id: `tl-${Date.now()}`, timestamp: ts, status: 'Withdrawn', actor: user.name, note }],
    };
    return {
      membershipApplications: memApps,
      ambassadorApplications: ambApps.map((a) => (a.id === ambMatch.id ? updated : a)),
      application: updated,
      auditEntry: makeAudit(user, 'Withdrew ambassador application', 'ambassador_application', updated.applicationId, note),
    };
  }

  throw new Error('Application not found.');
}

/**
 * Author submits additional information -> moves application back to "Under Review" per spec.
 */
export function submitAdditionalInformation(
  memApps: MembershipApplication[],
  ambApps: AmbassadorApplication[],
  idOrAppId: string,
  user: User,
  responseText: string
): {
  membershipApplications: MembershipApplication[];
  ambassadorApplications: AmbassadorApplication[];
  application: CommunityApplication;
  auditEntry: AuditLogEntry;
} {
  assertAuthor(user);
  const trimmed = responseText.trim();
  if (!trimmed) throw new Error('Enter your response before submitting.');
  const decoded = decodeURIComponent(idOrAppId).trim();
  const today = todayIsoDate();
  const ts = nowTimestamp();

  const memMatch = memApps.find((a) => (a.id === decoded || a.applicationId === decoded) && a.userId === user.id);
  if (memMatch) {
    if (memMatch.status !== 'Additional Information Requested') {
      throw new Error('Additional information is not currently requested for this application.');
    }
    const updated: MembershipApplication = {
      ...memMatch,
      status: 'Under Review',
      applicantInfoResponse: trimmed,
      updatedAt: today,
      timeline: [
        ...memMatch.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: ts,
          status: 'Under Review',
          actor: user.name,
          note: `Applicant submitted additional information: ${trimmed}`,
        },
      ],
    };
    return {
      membershipApplications: memApps.map((a) => (a.id === memMatch.id ? updated : a)),
      ambassadorApplications: ambApps,
      application: updated,
      auditEntry: makeAudit(
        user,
        'Submitted additional information',
        'membership_application',
        updated.applicationId,
        'Returned application to Under Review.',
        trimmed
      ),
    };
  }

  const ambMatch = ambApps.find((a) => (a.id === decoded || a.applicationId === decoded) && a.userId === user.id);
  if (ambMatch) {
    if (ambMatch.status !== 'Additional Information Requested') {
      throw new Error('Additional information is not currently requested for this application.');
    }
    const updated: AmbassadorApplication = {
      ...ambMatch,
      status: 'Under Review',
      applicantInfoResponse: trimmed,
      updatedAt: today,
      timeline: [
        ...ambMatch.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: ts,
          status: 'Under Review',
          actor: user.name,
          note: `Applicant submitted additional information: ${trimmed}`,
        },
      ],
    };
    return {
      membershipApplications: memApps,
      ambassadorApplications: ambApps.map((a) => (a.id === ambMatch.id ? updated : a)),
      application: updated,
      auditEntry: makeAudit(
        user,
        'Submitted additional information',
        'ambassador_application',
        updated.applicationId,
        'Returned application to Under Review.',
        trimmed
      ),
    };
  }

  throw new Error('Application not found.');
}

// Keep alias for any existing caller
export const submitAdditionalApplicationInfo = submitAdditionalInformation;

// ===================== STAFF OVERVIEW & AUDIT LOG =====================

export function staffGetOverview(
  params: {
    records: ObrcRecord[];
    submissions: Submission[];
    membershipApplications: MembershipApplication[];
    ambassadorApplications: AmbassadorApplication[];
    ambassadors: Ambassador[];
    advisors: Advisor[];
    members: Member[];
    auditLog: AuditLogEntry[];
  },
  actor?: User | null
) {
  assertStaff(actor);
  const recordCounts = {
    total: params.records.filter((r) => r.status === 'published').length,
    allStatuses: params.records.length,
    protocol: params.records.filter((r) => r.state === 'protocol' && r.status === 'published').length,
    manuscript: params.records.filter((r) => r.state === 'manuscript' && r.status === 'published').length,
    journal_publication: params.records.filter((r) => r.state === 'journal_publication' && r.status === 'published').length,
  };

  const submissionStatuses: Record<SubmissionStatus, number> = {
    Draft: 0,
    Submitted: 0,
    'Editorial Screening': 0,
    'Under Review': 0,
    'Revision Requested': 0,
    Accepted: 0,
    Rejected: 0,
    Withdrawn: 0,
    Published: 0,
  };
  for (const s of params.submissions) {
    submissionStatuses[s.status] += 1;
  }

  const memByStatus: Record<ApplicationStatus, number> = {
    Draft: 0,
    Submitted: 0,
    'Under Review': 0,
    'Additional Information Requested': 0,
    Approved: 0,
    Declined: 0,
    Withdrawn: 0,
  };
  for (const a of params.membershipApplications) memByStatus[a.status] += 1;

  const ambByStatus: Record<ApplicationStatus, number> = {
    Draft: 0,
    Submitted: 0,
    'Under Review': 0,
    'Additional Information Requested': 0,
    Approved: 0,
    Declined: 0,
    Withdrawn: 0,
  };
  for (const a of params.ambassadorApplications) ambByStatus[a.status] += 1;

  return {
    recordCounts,
    submissionStatuses,
    memByStatus,
    ambByStatus,
    membersTotal: params.members.length,
    publishedAmbassadors: params.ambassadors.filter((a) => a.published).length,
    activeAmbassadors: params.ambassadors.filter((a) => a.active).length,
    unpublishedAmbassadors: params.ambassadors.filter((a) => !a.published).length,
    totalAmbassadors: params.ambassadors.length,
    publishedAdvisors: params.advisors.filter((a) => a.published && a.roleType === 'honorary_advisor').length,
    publishedPresidents: params.advisors.filter((a) => a.published && a.roleType === 'president').length,
    recentAudit: params.auditLog.slice(0, 10),
  };
}

export function getAuditLog(
  auditLog: AuditLogEntry[],
  filters: AuditLogFilters = {},
  actor?: User | null
): AuditLogEntry[] {
  assertStaff(actor);
  const q = (filters.q || '').trim().toLowerCase();
  const entityType = (filters.entityType || '').trim().toLowerCase();
  const action = (filters.action || '').trim().toLowerCase();
  const actorFilter = (filters.actor || '').trim().toLowerCase();

  return auditLog.filter((entry) => {
    if (entityType && entityType !== 'all' && (entry.entityType || 'record').toLowerCase() !== entityType) {
      return false;
    }
    if (action && action !== 'all' && !entry.action.toLowerCase().includes(action)) {
      return false;
    }
    if (actorFilter && actorFilter !== 'all' && !entry.actorName.toLowerCase().includes(actorFilter)) {
      return false;
    }
    const day = entry.timestamp.slice(0, 10);
    if (filters.dateFrom && day < filters.dateFrom) return false;
    if (filters.dateTo && day > filters.dateTo) return false;
    if (q) {
      const hay = `${entry.actorName} ${entry.action} ${entry.entityType || ''} ${entry.entityId || ''} ${entry.targetObrcId || ''} ${entry.details} ${entry.note || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// ===================== STAFF: MEMBERSHIP APPLICATIONS =====================

export function staffListMembershipApplications(
  apps: MembershipApplication[],
  filters: ApplicationFilters = {},
  actor?: User | null
): MembershipApplication[] {
  assertStaff(actor);
  const q = (filters.q || '').trim().toLowerCase();
  const country = (filters.country || '').trim().toLowerCase();
  const list = apps
    .filter((a) => a.status !== 'Draft')
    .filter((a) => {
      if (filters.status && filters.status !== 'all' && a.status !== filters.status) return false;
      if (filters.category && filters.category !== 'all' && a.category !== filters.category) return false;
      if (country && country !== 'all' && a.country.toLowerCase() !== country) return false;
      const d = a.submittedAt || a.updatedAt;
      if (filters.dateFrom && d < filters.dateFrom) return false;
      if (filters.dateTo && d > filters.dateTo) return false;
      if (q) {
        const hay = `${a.applicationId} ${a.fullName} ${a.email} ${a.affiliation} ${a.country} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  const sort = filters.sort || 'recent';
  return list.sort((a, b) => {
    if (sort === 'name') return a.fullName.localeCompare(b.fullName);
    if (sort === 'oldest') return (a.submittedAt || a.updatedAt).localeCompare(b.submittedAt || b.updatedAt);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function staffGetMembershipApplication(
  apps: MembershipApplication[],
  idOrAppId: string,
  actor?: User | null
): MembershipApplication | undefined {
  assertStaff(actor);
  const decoded = decodeURIComponent(idOrAppId).trim();
  return apps.find((a) => a.id === decoded || a.applicationId === decoded);
}

export function staffUpdateMembershipStatus(
  apps: MembershipApplication[],
  members: Member[],
  idOrAppId: string,
  targetStatus: ApplicationStatus,
  decisionNote: string,
  actor?: User | null
): {
  applications: MembershipApplication[];
  members: Member[];
  application: MembershipApplication;
  auditEntry: AuditLogEntry;
} {
  assertStaff(actor);
  const decoded = decodeURIComponent(idOrAppId).trim();
  const app = apps.find((a) => a.id === decoded || a.applicationId === decoded);
  if (!app) throw new Error('Membership application not found.');

  assertTransition(app.status, targetStatus);

  const trimmedNote = decisionNote.trim();
  if ((targetStatus === 'Declined' || targetStatus === 'Additional Information Requested') && !trimmedNote) {
    throw new Error(`A decision note visible to the applicant is required when marking "${targetStatus}".`);
  }

  const today = todayIsoDate();
  const ts = nowTimestamp();
  const timelineNote = trimmedNote || `Status updated to ${targetStatus}.`;

  const updated: MembershipApplication = {
    ...app,
    status: targetStatus,
    updatedAt: today,
    adminNotes: trimmedNote
      ? [
          ...app.adminNotes,
          { id: `an-${Date.now()}`, timestamp: ts, author: actor.name, text: trimmedNote, visibleToApplicant: true },
        ]
      : app.adminNotes,
    timeline: [
      ...app.timeline,
      { id: `tl-${Date.now()}`, timestamp: ts, status: targetStatus, actor: actor.name, note: timelineNote },
    ],
  };

  let nextMembers = members;
  if (targetStatus === 'Approved') {
    const years = updated.category === 'institutional_member' ? 2 : 1;
    const expiresAt = addYears(today, years);
    const existingMember = members.find((m) => m.membershipId === updated.applicationId);
    if (existingMember) {
      nextMembers = members.map((m) =>
        m.membershipId === updated.applicationId
          ? { ...m, status: 'Active', approvedAt: today, expiresAt, category: updated.category }
          : m
      );
    } else {
      nextMembers = [
        {
          id: `mem-${Date.now()}`,
          userId: updated.userId,
          membershipId: updated.applicationId,
          fullName: updated.fullName,
          email: updated.email,
          institution: updated.affiliation,
          country: updated.country,
          category: updated.category,
          status: 'Active',
          submittedAt: updated.submittedAt || today,
          approvedAt: today,
          expiresAt,
        },
        ...members,
      ];
    }
  }

  return {
    applications: apps.map((a) => (a.id === app.id ? updated : a)),
    members: nextMembers,
    application: updated,
    auditEntry: makeAudit(
      actor,
      `Membership ${targetStatus}`,
      'membership_application',
      updated.applicationId,
      `${updated.fullName} moved from ${app.status} to ${targetStatus}.`,
      trimmedNote || undefined
    ),
  };
}

export function staffAddMembershipNote(
  apps: MembershipApplication[],
  idOrAppId: string,
  noteText: string,
  actor?: User | null
): { applications: MembershipApplication[]; application: MembershipApplication; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const trimmed = noteText.trim();
  if (!trimmed) throw new Error('Enter an internal note before saving.');
  const decoded = decodeURIComponent(idOrAppId).trim();
  const app = apps.find((a) => a.id === decoded || a.applicationId === decoded);
  if (!app) throw new Error('Membership application not found.');

  const ts = nowTimestamp();
  const updated: MembershipApplication = {
    ...app,
    updatedAt: todayIsoDate(),
    adminNotes: [
      ...app.adminNotes,
      { id: `an-${Date.now()}`, timestamp: ts, author: actor.name, text: trimmed, visibleToApplicant: false },
    ],
  };

  return {
    applications: apps.map((a) => (a.id === app.id ? updated : a)),
    application: updated,
    auditEntry: makeAudit(
      actor,
      'Added internal membership note',
      'membership_application',
      updated.applicationId,
      `Internal note recorded on ${updated.applicationId}.`,
      'Internal note (staff only)'
    ),
  };
}

// ===================== STAFF: AMBASSADOR APPLICATIONS =====================

export function staffListAmbassadorApplications(
  apps: AmbassadorApplication[],
  filters: ApplicationFilters = {},
  actor?: User | null
): AmbassadorApplication[] {
  assertStaff(actor);
  const q = (filters.q || '').trim().toLowerCase();
  const country = (filters.country || '').trim().toLowerCase();
  const list = apps
    .filter((a) => a.status !== 'Draft')
    .filter((a) => {
      if (filters.status && filters.status !== 'all' && a.status !== filters.status) return false;
      if (country && country !== 'all' && a.country.toLowerCase() !== country) return false;
      const d = a.submittedAt || a.updatedAt;
      if (filters.dateFrom && d < filters.dateFrom) return false;
      if (filters.dateTo && d > filters.dateTo) return false;
      if (q) {
        const hay = `${a.applicationId} ${a.fullName} ${a.email} ${a.affiliation} ${a.country} ${a.proposedScope}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  const sort = filters.sort || 'recent';
  return list.sort((a, b) => {
    if (sort === 'name') return a.fullName.localeCompare(b.fullName);
    if (sort === 'oldest') return (a.submittedAt || a.updatedAt).localeCompare(b.submittedAt || b.updatedAt);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function staffGetAmbassadorApplication(
  apps: AmbassadorApplication[],
  idOrAppId: string,
  actor?: User | null
): AmbassadorApplication | undefined {
  assertStaff(actor);
  const decoded = decodeURIComponent(idOrAppId).trim();
  return apps.find((a) => a.id === decoded || a.applicationId === decoded);
}

export function staffUpdateAmbassadorStatus(
  apps: AmbassadorApplication[],
  idOrAppId: string,
  targetStatus: ApplicationStatus,
  decisionNote: string,
  actor?: User | null
): { applications: AmbassadorApplication[]; application: AmbassadorApplication; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const decoded = decodeURIComponent(idOrAppId).trim();
  const app = apps.find((a) => a.id === decoded || a.applicationId === decoded);
  if (!app) throw new Error('Ambassador application not found.');

  assertTransition(app.status, targetStatus);

  const trimmedNote = decisionNote.trim();
  if ((targetStatus === 'Declined' || targetStatus === 'Additional Information Requested') && !trimmedNote) {
    throw new Error(`A decision note visible to the applicant is required when marking "${targetStatus}".`);
  }

  const today = todayIsoDate();
  const ts = nowTimestamp();
  const updated: AmbassadorApplication = {
    ...app,
    status: targetStatus,
    updatedAt: today,
    adminNotes: trimmedNote
      ? [
          ...app.adminNotes,
          { id: `an-${Date.now()}`, timestamp: ts, author: actor.name, text: trimmedNote, visibleToApplicant: true },
        ]
      : app.adminNotes,
    timeline: [
      ...app.timeline,
      {
        id: `tl-${Date.now()}`,
        timestamp: ts,
        status: targetStatus,
        actor: actor.name,
        note: trimmedNote || `Status updated to ${targetStatus}.`,
      },
    ],
  };

  return {
    applications: apps.map((a) => (a.id === app.id ? updated : a)),
    application: updated,
    auditEntry: makeAudit(
      actor,
      `Ambassador application ${targetStatus}`,
      'ambassador_application',
      updated.applicationId,
      `${updated.fullName} moved from ${app.status} to ${targetStatus}.`,
      trimmedNote || undefined
    ),
  };
}

export function staffAddAmbassadorNote(
  apps: AmbassadorApplication[],
  idOrAppId: string,
  noteText: string,
  actor?: User | null
): { applications: AmbassadorApplication[]; application: AmbassadorApplication; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const trimmed = noteText.trim();
  if (!trimmed) throw new Error('Enter an internal note before saving.');
  const decoded = decodeURIComponent(idOrAppId).trim();
  const app = apps.find((a) => a.id === decoded || a.applicationId === decoded);
  if (!app) throw new Error('Ambassador application not found.');

  const ts = nowTimestamp();
  const updated: AmbassadorApplication = {
    ...app,
    updatedAt: todayIsoDate(),
    adminNotes: [
      ...app.adminNotes,
      { id: `an-${Date.now()}`, timestamp: ts, author: actor.name, text: trimmed, visibleToApplicant: false },
    ],
  };

  return {
    applications: apps.map((a) => (a.id === app.id ? updated : a)),
    application: updated,
    auditEntry: makeAudit(
      actor,
      'Added internal ambassador note',
      'ambassador_application',
      updated.applicationId,
      `Internal note recorded on ${updated.applicationId}.`,
      'Internal note (staff only)'
    ),
  };
}

/**
 * Approves an ambassador application and creates a draft Ambassador record with published = false.
 * Explicit publishing to the Ambassador Wall is a separate staff step.
 */
export function staffApproveAmbassadorApplication(
  ambApps: AmbassadorApplication[],
  ambassadors: Ambassador[],
  idOrAppId: string,
  note: string,
  actor?: User | null
): {
  ambassadorApplications: AmbassadorApplication[];
  ambassadors: Ambassador[];
  ambassador: Ambassador;
  application: AmbassadorApplication;
  auditEntry: AuditLogEntry;
} {
  assertStaff(actor);
  const decoded = decodeURIComponent(idOrAppId).trim();
  const app = ambApps.find((a) => a.id === decoded || a.applicationId === decoded);
  if (!app) throw new Error('Ambassador application not found.');

  if (app.status !== 'Under Review' && app.status !== 'Approved') {
    assertTransition(app.status, 'Approved');
  }

  const today = todayIsoDate();
  const ts = nowTimestamp();
  const trimmedNote = note.trim();
  const timelineNote =
    trimmedNote || 'Application approved. Draft Ambassador profile created (pending publication to wall).';

  const updatedApp: AmbassadorApplication = {
    ...app,
    status: 'Approved',
    updatedAt: today,
    adminNotes: trimmedNote
      ? [
          ...app.adminNotes,
          { id: `an-${Date.now()}`, timestamp: ts, author: actor.name, text: trimmedNote, visibleToApplicant: true },
        ]
      : app.adminNotes,
    timeline: [
      ...app.timeline,
      { id: `tl-${Date.now()}`, timestamp: ts, status: 'Approved', actor: actor.name, note: timelineNote },
    ],
  };

  let ambassador = ambassadors.find((a) => a.ambassadorId === app.applicationId);
  if (!ambassador) {
    const slug = makeUniqueSlug(app.fullName, undefined, ambassadors);
    ambassador = {
      id: `amb-${Date.now()}`,
      slug,
      userId: app.userId,
      ambassadorId: app.applicationId,
      status: 'Active Ambassador',
      displayName: app.fullName,
      title: 'OBRC Ambassador',
      institution: app.affiliation,
      position: app.position,
      country: app.country,
      region: app.region || app.proposedScope,
      languages: app.languages,
      focusAreas: app.outreachActivities.filter((x) => x !== 'Other'),
      photoUrl: app.declarations.consentPhotoUse ? app.photoUrl : undefined,
      photoAlt: app.declarations.consentPhotoUse ? app.photoAlt || `Portrait of ${app.fullName}` : undefined,
      useInitialsFallback: !app.photoUrl,
      publicEmail: app.declarations.consentPublicListing ? app.publicEmail : undefined,
      orcid: app.orcid,
      bio: app.previousExperience || app.motivation,
      activities: app.proposedPlan12Months,
      appointedAt: today,
      termEnd: addYears(today, 2),
      active: true,
      published: false, // NEVER auto-publish!
    };
  }

  const nextAmbassadors = ambassadors.some((a) => a.id === ambassador!.id)
    ? ambassadors
    : [ambassador, ...ambassadors];

  return {
    ambassadorApplications: ambApps.map((a) => (a.id === app.id ? updatedApp : a)),
    ambassadors: nextAmbassadors,
    ambassador,
    application: updatedApp,
    auditEntry: makeAudit(
      actor,
      'Approved ambassador application',
      'ambassador_application',
      app.applicationId,
      `Created draft profile "${ambassador.displayName}" (published: false).`,
      trimmedNote || undefined
    ),
  };
}

// ===================== STAFF: AMBASSADOR WALL MANAGEMENT =====================

export function staffListAmbassadorsAdmin(
  ambassadors: Ambassador[],
  filters: AmbassadorAdminFilters = {},
  actor?: User | null
): Ambassador[] {
  assertStaff(actor);
  const q = (filters.q || '').trim().toLowerCase();
  const country = (filters.country || '').trim().toLowerCase();
  return ambassadors
    .filter((a) => {
      if (filters.published === 'published' && !a.published) return false;
      if (filters.published === 'unpublished' && a.published) return false;
      if (filters.active === 'active' && !a.active) return false;
      if (filters.active === 'inactive' && a.active) return false;
      if (country && country !== 'all' && a.country.toLowerCase() !== country) return false;
      if (q) {
        const hay = `${a.displayName} ${a.slug} ${a.ambassadorId} ${a.institution} ${a.country} ${a.region || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export function staffGetAmbassadorAdmin(
  ambassadors: Ambassador[],
  idOrSlug: string,
  actor?: User | null
): Ambassador | undefined {
  assertStaff(actor);
  return ambassadors.find((a) => a.id === idOrSlug || a.slug === idOrSlug || a.ambassadorId === idOrSlug);
}

export function validateAmbassadorForPublish(a: Ambassador): string | null {
  if (!a.displayName.trim()) return 'Display name is required before publishing.';
  if (!a.institution.trim()) return 'Institution is required before publishing.';
  if (!a.country.trim()) return 'Country is required before publishing.';
  if (!a.bio.trim()) return 'Biography is required before publishing.';
  if (!a.photoUrl && !a.useInitialsFallback) {
    return 'Upload a profile photo or approve the monochrome initials fallback before publishing.';
  }
  return null;
}

export function staffUpdateAmbassador(
  ambassadors: Ambassador[],
  id: string,
  data: Partial<Ambassador>,
  actor?: User | null
): { ambassadors: Ambassador[]; ambassador: Ambassador; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = ambassadors.find((a) => a.id === id);
  if (!existing) throw new Error('Ambassador record not found.');

  const displayName = (data.displayName ?? existing.displayName).trim();
  const slug = makeUniqueSlug(data.slug || displayName, existing.id, ambassadors);
  const active = data.active ?? existing.active;
  const candidate: Ambassador = {
    ...existing,
    ...data,
    id: existing.id,
    displayName,
    slug,
    active,
    status: active ? 'Active Ambassador' : 'Inactive',
  };

  if (candidate.published) {
    const err = validateAmbassadorForPublish(candidate);
    if (err) throw new Error(err);
  }

  return {
    ambassadors: ambassadors.map((a) => (a.id === id ? candidate : a)),
    ambassador: candidate,
    auditEntry: makeAudit(
      actor,
      'Updated ambassador profile',
      'ambassador',
      candidate.ambassadorId,
      `Updated profile "${candidate.displayName}" (${candidate.slug}).`
    ),
  };
}

export function staffPublishAmbassador(
  ambassadors: Ambassador[],
  id: string,
  actor?: User | null
): { ambassadors: Ambassador[]; ambassador: Ambassador; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = ambassadors.find((a) => a.id === id);
  if (!existing) throw new Error('Ambassador record not found.');

  const err = validateAmbassadorForPublish(existing);
  if (err) throw new Error(err);

  const updated: Ambassador = { ...existing, published: true };
  return {
    ambassadors: ambassadors.map((a) => (a.id === id ? updated : a)),
    ambassador: updated,
    auditEntry: makeAudit(
      actor,
      'Published ambassador to wall',
      'ambassador',
      updated.ambassadorId,
      `Published "${updated.displayName}" at /ambassadors/${updated.slug}.`
    ),
  };
}

export function staffUnpublishAmbassador(
  ambassadors: Ambassador[],
  id: string,
  actor?: User | null
): { ambassadors: Ambassador[]; ambassador: Ambassador; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = ambassadors.find((a) => a.id === id);
  if (!existing) throw new Error('Ambassador record not found.');
  const updated: Ambassador = { ...existing, published: false };
  return {
    ambassadors: ambassadors.map((a) => (a.id === id ? updated : a)),
    ambassador: updated,
    auditEntry: makeAudit(
      actor,
      'Unpublished ambassador from wall',
      'ambassador',
      updated.ambassadorId,
      `Unpublished "${updated.displayName}". Record retained.`
    ),
  };
}

export function staffActivateAmbassador(
  ambassadors: Ambassador[],
  id: string,
  actor?: User | null
): { ambassadors: Ambassador[]; ambassador: Ambassador; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = ambassadors.find((a) => a.id === id);
  if (!existing) throw new Error('Ambassador record not found.');
  const updated: Ambassador = { ...existing, active: true, status: 'Active Ambassador' };
  return {
    ambassadors: ambassadors.map((a) => (a.id === id ? updated : a)),
    ambassador: updated,
    auditEntry: makeAudit(actor, 'Activated ambassador', 'ambassador', updated.ambassadorId, `Set "${updated.displayName}" to Active.`),
  };
}

export function staffDeactivateAmbassador(
  ambassadors: Ambassador[],
  id: string,
  actor?: User | null
): { ambassadors: Ambassador[]; ambassador: Ambassador; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = ambassadors.find((a) => a.id === id);
  if (!existing) throw new Error('Ambassador record not found.');
  const updated: Ambassador = { ...existing, active: false, status: 'Inactive' };
  return {
    ambassadors: ambassadors.map((a) => (a.id === id ? updated : a)),
    ambassador: updated,
    auditEntry: makeAudit(actor, 'Deactivated ambassador', 'ambassador', updated.ambassadorId, `Set "${updated.displayName}" to Inactive.`),
  };
}

export function staffRemoveAmbassador(
  ambassadors: Ambassador[],
  id: string,
  actor?: User | null
): { ambassadors: Ambassador[]; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = ambassadors.find((a) => a.id === id);
  if (!existing) throw new Error('Ambassador record not found.');
  return {
    ambassadors: ambassadors.filter((a) => a.id !== id),
    auditEntry: makeAudit(
      actor,
      'Removed ambassador from wall',
      'ambassador',
      existing.ambassadorId,
      `Removed "${existing.displayName}" from Ambassador Wall management. Application history retained.`
    ),
  };
}

// ===================== STAFF: HONORARY ADVISORS & PRESIDENTS =====================

export type AdvisorInput = Omit<Advisor, 'id' | 'slug' | 'order'> & { slug?: string; order?: number };

export function staffListAdvisorsAdmin(
  advisors: Advisor[],
  filters: AdvisorAdminFilters = {},
  actor?: User | null
): Advisor[] {
  assertStaff(actor);
  const q = (filters.q || '').trim().toLowerCase();
  const country = (filters.country || '').trim().toLowerCase();
  return advisors
    .filter((a) => {
      if (filters.roleType && filters.roleType !== 'all' && a.roleType !== filters.roleType) return false;
      if (filters.published === 'published' && !a.published) return false;
      if (filters.published === 'unpublished' && a.published) return false;
      if (country && country !== 'all' && a.country.toLowerCase() !== country) return false;
      if (q) {
        const hay = `${a.fullName} ${a.slug} ${a.institution} ${a.country} ${a.roleType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.roleType !== b.roleType) return a.roleType === 'president' ? -1 : 1;
      return a.order - b.order || a.fullName.localeCompare(b.fullName);
    });
}

export function staffGetAdvisorAdmin(
  advisors: Advisor[],
  idOrSlug: string,
  actor?: User | null
): Advisor | undefined {
  assertStaff(actor);
  return advisors.find((a) => a.id === idOrSlug || a.slug === idOrSlug);
}

export function validateAdvisorForPublish(a: Pick<Advisor, 'fullName' | 'roleType' | 'institution' | 'country' | 'bio'>): string | null {
  if (!a.fullName.trim()) return 'Full name is required.';
  if (a.roleType !== 'president' && a.roleType !== 'honorary_advisor') return 'Role type must be President or Honorary Advisor.';
  if (!a.institution.trim()) return 'Institution is required.';
  if (!a.country.trim()) return 'Country is required.';
  if (!a.bio.trim()) return 'Biography is required before publishing.';
  return null;
}

export function staffCreateAdvisor(
  advisors: Advisor[],
  data: AdvisorInput,
  actor?: User | null
): { advisors: Advisor[]; advisor: Advisor; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  if (data.published) {
    const err = validateAdvisorForPublish(data);
    if (err) throw new Error(err);
  }
  const maxOrder = advisors
    .filter((a) => a.roleType === data.roleType)
    .reduce((m, a) => Math.max(m, a.order), 0);
  const id = `adv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const slug = makeUniqueSlug(data.slug || data.fullName, undefined, advisors);
  const advisor: Advisor = {
    ...data,
    id,
    slug,
    order: data.order ?? maxOrder + 1,
  };
  return {
    advisors: [...advisors, advisor],
    advisor,
    auditEntry: makeAudit(
      actor,
      `Created ${advisor.roleType === 'president' ? 'President' : 'Honorary Advisor'}`,
      advisor.roleType,
      advisor.slug,
      `Created "${advisor.fullName}" (published: ${advisor.published}).`
    ),
  };
}

export function staffUpdateAdvisor(
  advisors: Advisor[],
  id: string,
  data: Partial<Advisor>,
  actor?: User | null
): { advisors: Advisor[]; advisor: Advisor; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = advisors.find((a) => a.id === id);
  if (!existing) throw new Error('Advisor or President entry not found.');
  const fullName = (data.fullName ?? existing.fullName).trim();
  const slug = makeUniqueSlug(data.slug || fullName, existing.id, advisors);
  const updated: Advisor = { ...existing, ...data, id: existing.id, fullName, slug };
  if (updated.published) {
    const err = validateAdvisorForPublish(updated);
    if (err) throw new Error(err);
  }
  return {
    advisors: advisors.map((a) => (a.id === id ? updated : a)),
    advisor: updated,
    auditEntry: makeAudit(
      actor,
      `Updated ${updated.roleType === 'president' ? 'President' : 'Honorary Advisor'}`,
      updated.roleType,
      updated.slug,
      `Updated "${updated.fullName}".`
    ),
  };
}

export function staffPublishAdvisor(
  advisors: Advisor[],
  id: string,
  actor?: User | null
): { advisors: Advisor[]; advisor: Advisor; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = advisors.find((a) => a.id === id);
  if (!existing) throw new Error('Entry not found.');
  const err = validateAdvisorForPublish(existing);
  if (err) throw new Error(err);
  const updated: Advisor = { ...existing, published: true };
  return {
    advisors: advisors.map((a) => (a.id === id ? updated : a)),
    advisor: updated,
    auditEntry: makeAudit(
      actor,
      `Published ${updated.roleType === 'president' ? 'President' : 'Honorary Advisor'}`,
      updated.roleType,
      updated.slug,
      `Published "${updated.fullName}" at /advisors/${updated.slug}.`
    ),
  };
}

export function staffUnpublishAdvisor(
  advisors: Advisor[],
  id: string,
  actor?: User | null
): { advisors: Advisor[]; advisor: Advisor; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = advisors.find((a) => a.id === id);
  if (!existing) throw new Error('Entry not found.');
  const updated: Advisor = { ...existing, published: false };
  return {
    advisors: advisors.map((a) => (a.id === id ? updated : a)),
    advisor: updated,
    auditEntry: makeAudit(
      actor,
      `Unpublished ${updated.roleType === 'president' ? 'President' : 'Honorary Advisor'}`,
      updated.roleType,
      updated.slug,
      `Unpublished "${updated.fullName}".`
    ),
  };
}

export function staffDeleteAdvisor(
  advisors: Advisor[],
  id: string,
  actor?: User | null
): { advisors: Advisor[]; auditEntry: AuditLogEntry } {
  assertStaff(actor);
  const existing = advisors.find((a) => a.id === id);
  if (!existing) throw new Error('Entry not found.');
  return {
    advisors: advisors.filter((a) => a.id !== id),
    auditEntry: makeAudit(
      actor,
      `Deleted ${existing.roleType === 'president' ? 'President' : 'Honorary Advisor'}`,
      existing.roleType,
      existing.slug,
      `Deleted "${existing.fullName}".`
    ),
  };
}

export function staffReorderAdvisor(
  advisors: Advisor[],
  id: string,
  direction: 'up' | 'down',
  actor?: User | null
): { advisors: Advisor[]; auditEntry?: AuditLogEntry } {
  assertStaff(actor);
  const target = advisors.find((a) => a.id === id);
  if (!target) return { advisors };
  const sameRole = advisors
    .filter((a) => a.roleType === target.roleType)
    .sort((a, b) => a.order - b.order || a.fullName.localeCompare(b.fullName));
  const idx = sameRole.findIndex((a) => a.id === id);
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sameRole.length) return { advisors };

  const swapped = [...sameRole];
  const temp = swapped[idx];
  swapped[idx] = swapped[swapIdx];
  swapped[swapIdx] = temp;

  const orderMap = new Map<string, number>();
  swapped.forEach((item, i) => orderMap.set(item.id, i + 1));
  return {
    advisors: advisors.map((a) => (orderMap.has(a.id) ? { ...a, order: orderMap.get(a.id)! } : a)),
    auditEntry: makeAudit(
      actor,
      `Reordered ${target.roleType === 'president' ? 'President' : 'Honorary Advisor'}`,
      target.roleType,
      target.slug,
      `Moved "${target.fullName}" ${direction}.`
    ),
  };
}

// Keep backwards-compat wrappers for any existing imports
export const staffApproveAmbassador = staffApproveAmbassadorApplication;

export function staffGetApplication(
  memApps: MembershipApplication[],
  ambApps: AmbassadorApplication[],
  idOrAppId: string,
  actor?: User | null
): CommunityApplication | undefined {
  assertStaff(actor);
  return getApplication(memApps, ambApps, idOrAppId, actor);
}
