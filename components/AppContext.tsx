'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createClient as createSupabaseClient } from '@/lib/supabase/client';
import {
  AdminRecordInput,
  CreateProtocolInput,
  adminSaveRecord,
  authenticateAuthor,
  authenticateStaff,
  createOrUpdateProtocol,
  loadAuditLogFromStorage,
  loadAuthorSession,
  loadRecordsFromStorage,
  loadStaffSession,
  registerAuthor,
  resetDemoData,
  saveAuditLogToStorage,
  saveAuthorSession,
  saveRecordsToStorage,
  saveStaffSession,
  updateEditorialWorkflow,
  updateRecordFiles,
} from '@/lib/api';
import {
  SubmitRevisionInput,
  adminAcceptSubmission,
  adminAssignEditor,
  adminInviteReviewer,
  adminPublishSubmission,
  adminRecordReviewerReport,
  adminRejectSubmission,
  adminRequestRevision,
  createSubmissionDraft,
  loadSubmissionsFromStorage,
  resetSubmissionsStorage,
  saveSubmissionsToStorage,
  submitManuscript,
  submitRevision,
  updateSubmissionDraft,
  withdrawSubmission,
} from '@/lib/submissions-api';
import {
  AdvisorInput,
  AmbassadorAppInput,
  MembershipAppInput,
  createAmbassadorApplication,
  createMembershipApplication,
  loadAdvisorsFromStorage,
  loadAmbassadorAppsFromStorage,
  loadAmbassadorsFromStorage,
  loadMembersFromStorage,
  loadMembershipAppsFromStorage,
  resetCommunityStorage,
  saveAdvisorsToStorage,
  saveAmbassadorAppsToStorage,
  saveAmbassadorsToStorage,
  saveMembersToStorage,
  saveMembershipAppsToStorage,
  staffActivateAmbassador,
  staffAddAmbassadorNote,
  staffAddMembershipNote,
  staffApproveAmbassadorApplication,
  staffCreateAdvisor,
  staffDeactivateAmbassador,
  staffDeleteAdvisor,
  staffPublishAdvisor,
  staffPublishAmbassador,
  staffRemoveAmbassador,
  staffReorderAdvisor,
  staffUnpublishAdvisor,
  staffUnpublishAmbassador,
  staffUpdateAdvisor,
  staffUpdateAmbassador,
  staffUpdateAmbassadorStatus,
  staffUpdateMembershipStatus,
  submitAdditionalInformation,
  withdrawApplication,
} from '@/lib/community-api';
import { INITIAL_AUDIT_LOG, INITIAL_RECORDS } from '@/lib/mock-data';
import {
  INITIAL_ADVISORS,
  INITIAL_AMBASSADORS,
  INITIAL_AMBASSADOR_APPLICATIONS,
  INITIAL_MEMBERS,
  INITIAL_MEMBERSHIP_APPLICATIONS,
} from '@/lib/mock-community';
import { INITIAL_SUBMISSIONS } from '@/lib/mock-submissions';

function mapAmbassadorApplicationRow(row: any): AmbassadorApplication {
  const d = row.application_data || {};
  return {
    ...d, id: row.id, applicationId: row.application_code || row.id,
    type: 'ambassador', userId: row.applicant_id, fullName: d.fullName || '',
    email: d.email || '', affiliation: row.institution || d.affiliation || '',
    position: d.position || '', country: d.country || '', status: row.workflow_status || 'Submitted',
    timeline: [], adminNotes: row.decision_note ? [{id:'db-note',timestamp:row.reviewed_at||row.updated_at,author:'OBRC Staff',text:row.decision_note,visibleToApplicant:true}] : [],
    submittedAt: row.submitted_at ? String(row.submitted_at).slice(0,10) : undefined,
    updatedAt: String(row.updated_at || row.created_at || '').slice(0,10),
  } as AmbassadorApplication;
}
function mapAmbassadorProfileRow(row: any): Ambassador {
  return {
    id: row.id, slug: row.slug, userId: row.applicant_id || '', ambassadorId: row.ambassador_code,
    status: row.active ? 'Active Ambassador' : 'Inactive', displayName: row.display_name,
    title: row.title || 'OBRC Ambassador', ambassadorType: row.ambassador_type || 'research', institution: row.institution || '',
    department: row.department || undefined, position: row.position || undefined,
    country: row.country || '', region: row.region || undefined, languages: row.languages || [],
    focusAreas: row.focus_areas || [], photoUrl: row.photo_url || undefined,
    photoAlt: row.photo_alt || undefined, useInitialsFallback: row.use_initials_fallback,
    publicEmail: row.public_email || undefined, orcid: row.orcid || undefined,
    profileUrl: row.profile_url || undefined, bio: row.bio || '', activities: row.activities || '',
    appointedAt: row.appointed_at || '', termEnd: row.term_end || undefined,
    active: Boolean(row.active), published: Boolean(row.published),
  };
}

import {
  Advisor,
  Ambassador,
  AmbassadorApplication,
  ApplicationStatus,
  AuditLogEntry,
  CommunityApplication,
  EditorialStatus,
  Member,
  MembershipApplication,
  ObrcRecord,
  PublishSubmissionData,
  RecordFile,
  ReviewerAssignment,
  Submission,
  SubmissionReviewerAssignment,
  User,
  UserRole,
} from '@/lib/types';

interface AppContextValue {
  records: ObrcRecord[];
  submissions: Submission[];
  auditLog: AuditLogEntry[];
  members: Member[];
  ambassadors: Ambassador[];
  advisors: Advisor[];
  membershipApplications: MembershipApplication[];
  ambassadorApplications: AmbassadorApplication[];

  // Public Author Session (role === 'author' | 'guest')
  user: User | null;
  role: UserRole;

  // Separate Staff Session (role === 'admin' | 'editor' | null)
  staffUser: User | null;
  staffRole: 'admin' | 'editor' | null;

  hydrated: boolean;
  notice: string | null;
  showNotice: (message: string) => void;
  clearNotice: () => void;

  // Author auth (author-only)
  login: (email: string, password: string) => User | null;
  signup: (name: string, email: string, affiliation?: string) => User;
  logout: () => void;

  // Staff auth (separate session; unlinked /staff/access)
  staffLogin: (email: string, password: string) => User | null;
  staffLogout: () => void;

  // Author operations
  saveProtocol: (input: CreateProtocolInput) => ObrcRecord;
  startSubmissionDraft: () => Submission;
  saveSubmissionDraft: (id: string, data: Partial<Submission>) => Submission;
  finalizeManuscriptSubmission: (id: string) => Submission;
  withdrawMySubmission: (id: string, reason?: string) => Submission;
  submitAuthorRevision: (id: string, revisionData: SubmitRevisionInput) => Submission;

  // Staff-only operations (enforced via staffUser session)
  saveAdminRecord: (input: AdminRecordInput) => ObrcRecord;
  updateWorkflow: (
    obrcId: string,
    updates: {
      status?: EditorialStatus;
      decisionNotes?: string;
      addReviewer?: Omit<ReviewerAssignment, 'id' | 'assignedAt'>;
      updateReviewerId?: string;
      reviewerUpdate?: Partial<ReviewerAssignment>;
      withdrawnReason?: string;
      versionNote?: string;
    }
  ) => void;
  updateFiles: (obrcId: string, files: RecordFile[], note: string) => void;
  resetAllDemoData: () => void;

  editorialAssignEditor: (id: string, editorId: string) => Submission;
  editorialInviteReviewer: (
    id: string,
    reviewerData: {
      reviewerName: string;
      reviewerEmail: string;
      affiliation: string;
      dueDate: string;
    }
  ) => Submission;
  editorialRecordReport: (
    id: string,
    reviewerId: string,
    report: {
      reportText: string;
      recommendation: 'Accept' | 'Minor Revision' | 'Major Revision' | 'Reject';
      status?: SubmissionReviewerAssignment['status'];
    }
  ) => Submission;
  editorialRequestRevision: (
    id: string,
    letter: string,
    dueDate: string,
    revisionType: 'Minor Revision' | 'Major Revision'
  ) => Submission;
  editorialAccept: (id: string, letter: string) => Submission;
  editorialReject: (
    id: string,
    letter: string,
    decisionType: 'Reject' | 'Desk Reject'
  ) => Submission;
  editorialPublish: (
    id: string,
    publicationData: PublishSubmissionData
  ) => Promise<{ submission: Submission; record: ObrcRecord }>;

  // Community — Author operations
  saveMembershipApplication: (
    data: MembershipAppInput,
    submitNow: boolean,
    existingId?: string
  ) => MembershipApplication;
  saveAmbassadorApplication: (
    data: AmbassadorAppInput,
    submitNow: boolean,
    existingId?: string
  ) => AmbassadorApplication;
  withdrawMyCommunityApplication: (id: string, reason?: string) => CommunityApplication;
  submitMyApplicationInfo: (id: string, responseText: string) => CommunityApplication;

  // Community — Staff-only operations (enforced via staffUser session)
  staffUpdateMemStatus: (id: string, status: ApplicationStatus, note: string) => MembershipApplication;
  staffAddMemNote: (id: string, note: string) => MembershipApplication;
  staffUpdateAmbStatus: (id: string, status: ApplicationStatus, note: string) => AmbassadorApplication;
  staffAddAmbNote: (id: string, note: string) => AmbassadorApplication;
  staffApproveAmbassadorApp: (id: string, note: string) => {
    application: AmbassadorApplication;
    ambassador: Ambassador;
  };
  staffEditAmbassador: (id: string, updates: Partial<Ambassador>) => Ambassador;
  staffPublishAmb: (id: string) => Ambassador;
  staffUnpublishAmbassadorProfile: (id: string) => Ambassador;
  staffActivateAmb: (id: string) => Ambassador;
  staffDeactivateAmb: (id: string) => Ambassador;
  staffRemoveAmbassadorProfile: (id: string) => void;
  staffAddAdvisor: (data: AdvisorInput) => Advisor;
  staffEditAdvisor: (id: string, data: Partial<Advisor>) => Advisor;
  staffPublishAdvisorEntry: (id: string) => Advisor;
  staffUnpublishAdvisorEntry: (id: string) => Advisor;
  staffRemoveAdvisorEntry: (id: string) => void;
  staffMoveAdvisorOrder: (id: string, direction: 'up' | 'down') => void;

  // Back-compat helpers
  staffUpdateCommunityAppStatus: (
    id: string,
    status: ApplicationStatus,
    note: string,
    visibleToApplicant: boolean
  ) => CommunityApplication;
  staffSavePublishedAmbassador: (id: string, updates: Partial<Ambassador>) => Ambassador;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<ObrcRecord[]>(INITIAL_RECORDS);
  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOG);
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [ambassadors, setAmbassadors] = useState<Ambassador[]>(INITIAL_AMBASSADORS);
  const [advisors, setAdvisors] = useState<Advisor[]>(INITIAL_ADVISORS);
  const [membershipApplications, setMembershipApplications] = useState<MembershipApplication[]>(
    INITIAL_MEMBERSHIP_APPLICATIONS
  );
  const [ambassadorApplications, setAmbassadorApplications] = useState<AmbassadorApplication[]>(
    INITIAL_AMBASSADOR_APPLICATIONS
  );
  const [user, setUser] = useState<User | null>(null);
  const [staffUser, setStaffUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setRecords(loadRecordsFromStorage());
      setSubmissions(loadSubmissionsFromStorage());
      setAuditLog(loadAuditLogFromStorage());
      setMembers(loadMembersFromStorage());
      setAmbassadors(loadAmbassadorsFromStorage());
      setAdvisors(loadAdvisorsFromStorage());
      setMembershipApplications(loadMembershipAppsFromStorage());
      setAmbassadorApplications(loadAmbassadorAppsFromStorage());
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Merge authoritative Supabase repository deposits into the browser's legacy
  // record cache. Retracted IDs are removed so an old local copy cannot remain public.
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const syncRepositoryRecords = async () => {
      try {
        const response = await fetch('/api/repository/records', { cache: 'no-store' });
        if (!response.ok) return;
        const payload = await response.json();
        if (!active) return;
        const hiddenIds = new Set<string>(Array.isArray(payload.retractedIds) ? payload.retractedIds : []);
        const published = Array.isArray(payload.records) ? payload.records as ObrcRecord[] : [];
        setRecords((current) => {
          const merged = new Map<string, ObrcRecord>();
          for (const record of current) {
            if (!hiddenIds.has(record.obrcId)) merged.set(record.obrcId, record);
          }
          for (const record of published) {
            if (record && typeof record.obrcId === 'string') merged.set(record.obrcId, record);
          }
          return Array.from(merged.values());
        });
      } catch (error) {
        console.error('Unable to sync public repository records:', error);
      }
    };
    void syncRepositoryRecords();
    return () => { active = false; };
  }, [hydrated]);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseClient();
    const syncUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!active) return;
      if (!authUser) { setUser(null); setStaffUser(null); setSubmissions([]); return; }
      const { data: profile } = await supabase.from('profiles').select('full_name, affiliation, role, created_at').eq('id', authUser.id).maybeSingle();
      if (!active || !profile) return;
      const mapped: User = { id: authUser.id, name: profile.full_name || authUser.email || 'OBRC Researcher', email: authUser.email || '', role: profile.role === 'admin' || profile.role === 'editor' ? profile.role : 'author', affiliation: profile.affiliation || undefined, createdAt: profile.created_at || new Date().toISOString() };
      if (profile.role === 'admin' || profile.role === 'editor') {
        setStaffUser(mapped);
        setUser(null);
        const response = await fetch('/api/staff/manuscripts', { cache: 'no-store' });
        if (!active) return;
        if (response.ok) {
          const payload = await response.json();
          setSubmissions(Array.isArray(payload.submissions) ? payload.submissions : []);
        } else {
          setSubmissions([]);
          console.error('Unable to load staff manuscript queue:', await response.text());
        }
      } else {
        setUser(mapped);
        setStaffUser(null);
        const response = await fetch('/api/manuscripts', { cache: 'no-store' });
        if (!active) return;
        if (response.ok) {
          const payload = await response.json();
          setSubmissions(Array.isArray(payload.submissions) ? payload.submissions : []);
        } else {
          setSubmissions([]);
          console.error('Unable to load author submissions:', await response.text());
        }
      }
    };
    void syncUser();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { void syncUser(); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);


  // Ambassador records are loaded from Supabase; localStorage is retained only as a
  // temporary recovery source until legacy browser records are explicitly migrated.
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const publicResponse = await fetch('/api/ambassadors', { cache: 'no-store' });
        if (publicResponse.ok) {
          const payload = await publicResponse.json();
          if (active) setAmbassadors((payload.ambassadors || []).map(mapAmbassadorProfileRow));
        }
        // Staff must take priority when both an author and staff session exist in
        // the same browser. Otherwise a reload after an editorial decision can
        // replace the full staff queue with only the signed-in author's own apps.
        if (staffUser) {
          const [appsResponse, profilesResponse] = await Promise.all([
            fetch('/api/staff/ambassador-applications', { cache: 'no-store' }),
            fetch('/api/staff/ambassadors', { cache: 'no-store' }),
          ]);
          if (appsResponse.ok) {
            const payload = await appsResponse.json();
            if (active) setAmbassadorApplications((payload.applications || []).map(mapAmbassadorApplicationRow));
          }
          if (profilesResponse.ok) {
            const payload = await profilesResponse.json();
            if (active) setAmbassadors((payload.ambassadors || []).map(mapAmbassadorProfileRow));
          }
        } else if (user) {
          const response = await fetch('/api/ambassadors/applications', { cache: 'no-store' });
          if (response.ok) {
            const payload = await response.json();
            if (active) setAmbassadorApplications((payload.applications || []).map(mapAmbassadorApplicationRow));
          }
        }
      } catch (error) {
        console.error('Unable to load OBRC ambassador records from Supabase:', error);
      }
    };
    void load();
    return () => { active = false; };
  }, [user?.id, staffUser?.id]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(t);
  }, [notice]);

  const appendAudit = useCallback((entry: AuditLogEntry) => {
    setAuditLog((prev) => {
      const next = [entry, ...prev];
      saveAuditLogToStorage(next);
      return next;
    });
  }, []);

  // ===================== PUBLIC AUTHOR AUTH =====================
  const login = useCallback((email: string, password: string) => {
    const authUser = authenticateAuthor(email, password);
    if (authUser && authUser.role === 'author') {
      setUser(authUser);
      saveAuthorSession(authUser);
      return authUser;
    }
    return null;
  }, []);

  const signup = useCallback((name: string, email: string, affiliation?: string) => {
    const created = registerAuthor(name, email, affiliation);
    setUser(created);
    saveAuthorSession(created);
    return created;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    saveAuthorSession(null);
    showNotice('You have been signed out.');
  }, [showNotice]);

  // ===================== SEPARATE STAFF AUTH =====================
  const staffLogin = useCallback((email: string, password: string) => {
    const staff = authenticateStaff(email, password);
    if (staff && (staff.role === 'admin' || staff.role === 'editor')) {
      setStaffUser(staff);
      saveStaffSession(staff);
      return staff;
    }
    return null;
  }, []);

  const staffLogout = useCallback(() => {
    setStaffUser(null);
    saveStaffSession(null);
    showNotice('Staff session ended.');
  }, [showNotice]);

  // ===================== AUTHOR OPERATIONS =====================
  const saveProtocol = useCallback(
    (input: CreateProtocolInput) => {
      if (!user || user.role !== 'author') {
        throw new Error('You must sign in as an author to register a protocol.');
      }
      const res = createOrUpdateProtocol(records, input, user);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      appendAudit(res.auditEntry);
      return res.record;
    },
    [records, user, appendAudit]
  );

  const startSubmissionDraft = useCallback(() => {
    if (!user || user.role !== 'author') {
      throw new Error('You must sign in as an author to submit a manuscript.');
    }
    const res = createSubmissionDraft(submissions, user);
    setSubmissions(res.submissions);
    saveSubmissionsToStorage(res.submissions);
    appendAudit(res.auditEntry);
    return res.submission;
  }, [submissions, user, appendAudit]);

  const saveSubmissionDraft = useCallback(
    (id: string, data: Partial<Submission>) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author authentication required.');
      }
      const res = updateSubmissionDraft(submissions, id, data, user);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      return res.submission;
    },
    [submissions, user]
  );

  const finalizeManuscriptSubmission = useCallback(
    (id: string) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author authentication required.');
      }
      const res = submitManuscript(submissions, id, user);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, user, appendAudit]
  );

  const withdrawMySubmission = useCallback(
    (id: string, reason?: string) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author authentication required.');
      }
      const res = withdrawSubmission(submissions, id, user, reason);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, user, appendAudit]
  );

  const submitAuthorRevision = useCallback(
    (id: string, revisionData: SubmitRevisionInput) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author authentication required.');
      }
      const res = submitRevision(submissions, id, revisionData, user);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, user, appendAudit]
  );

  // ===================== STAFF-ONLY OPERATIONS =====================
  const requireStaff = useCallback((): User => {
    if (!staffUser || (staffUser.role !== 'admin' && staffUser.role !== 'editor')) {
      throw new Error('Staff authorization required.');
    }
    return staffUser;
  }, [staffUser]);

  const saveAdminRecord = useCallback(
    (input: AdminRecordInput) => {
      const actor = requireStaff();
      const res = adminSaveRecord(records, input, actor);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      appendAudit(res.auditEntry);
      return res.record;
    },
    [records, requireStaff, appendAudit]
  );

  const updateWorkflow = useCallback(
    (
      obrcId: string,
      updates: {
        status?: EditorialStatus;
        decisionNotes?: string;
        addReviewer?: Omit<ReviewerAssignment, 'id' | 'assignedAt'>;
        updateReviewerId?: string;
        reviewerUpdate?: Partial<ReviewerAssignment>;
        withdrawnReason?: string;
        versionNote?: string;
      }
    ) => {
      const actor = requireStaff();
      const res = updateEditorialWorkflow(records, obrcId, updates, actor);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      appendAudit(res.auditEntry);
    },
    [records, requireStaff, appendAudit]
  );

  const updateFiles = useCallback(
    (obrcId: string, files: RecordFile[], note: string) => {
      const actor = staffUser || user;
      if (!actor) throw new Error('Authentication required.');
      const res = updateRecordFiles(records, obrcId, files, actor, note);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      appendAudit(res.auditEntry);
    },
    [records, staffUser, user, appendAudit]
  );

  const editorialAssignEditor = useCallback(
    (id: string, editorId: string) => {
      const actor = requireStaff();
      const res = adminAssignEditor(submissions, id, editorId, actor);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, requireStaff, appendAudit]
  );

  const editorialInviteReviewer = useCallback(
    (
      id: string,
      reviewerData: {
        reviewerName: string;
        reviewerEmail: string;
        affiliation: string;
        dueDate: string;
      }
    ) => {
      const actor = requireStaff();
      const res = adminInviteReviewer(submissions, id, reviewerData, actor);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, requireStaff, appendAudit]
  );

  const editorialRecordReport = useCallback(
    (
      id: string,
      reviewerId: string,
      report: {
        reportText: string;
        recommendation: 'Accept' | 'Minor Revision' | 'Major Revision' | 'Reject';
        status?: SubmissionReviewerAssignment['status'];
      }
    ) => {
      const actor = requireStaff();
      const res = adminRecordReviewerReport(submissions, id, reviewerId, report, actor);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, requireStaff, appendAudit]
  );

  const editorialRequestRevision = useCallback(
    (
      id: string,
      letter: string,
      dueDate: string,
      revisionType: 'Minor Revision' | 'Major Revision'
    ) => {
      const actor = requireStaff();
      const res = adminRequestRevision(submissions, id, letter, dueDate, revisionType, actor);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, requireStaff, appendAudit]
  );

  const editorialAccept = useCallback(
    (id: string, letter: string) => {
      const actor = requireStaff();
      const res = adminAcceptSubmission(submissions, id, letter, actor);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, requireStaff, appendAudit]
  );

  const editorialReject = useCallback(
    (id: string, letter: string, decisionType: 'Reject' | 'Desk Reject') => {
      const actor = requireStaff();
      const res = adminRejectSubmission(submissions, id, letter, decisionType, actor);
      setSubmissions(res.submissions);
      saveSubmissionsToStorage(res.submissions);
      appendAudit(res.auditEntry);
      return res.submission;
    },
    [submissions, requireStaff, appendAudit]
  );

  const editorialPublish = useCallback(
    async (id: string, publicationData: PublishSubmissionData) => {
      const actor = requireStaff();
      const res = adminPublishSubmission(submissions, records, id, publicationData, actor);
      if (!res.submission.backendId) {
        throw new Error('This manuscript is not linked to a production database record. Refresh the staff queue and try again.');
      }

      const response = await fetch('/api/staff/manuscripts/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manuscriptId: res.submission.backendId, record: res.record }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success || !payload.obrcId) {
        throw new Error(payload.error || 'The publication could not be saved to the production repository.');
      }

      const publishedRecord: ObrcRecord = { ...res.record, obrcId: payload.obrcId };
      const publishedSubmission: Submission = {
        ...res.submission,
        publishedRecordId: payload.obrcId,
        status: 'Published',
      };
      const nextSubmissions = submissions.map((item) =>
        item.submissionId === publishedSubmission.submissionId ? publishedSubmission : item
      );
      const nextRecords = [publishedRecord, ...records.filter((item) => item.obrcId !== payload.obrcId)];
      setSubmissions(nextSubmissions);
      saveSubmissionsToStorage(nextSubmissions);
      setRecords(nextRecords);
      saveRecordsToStorage(nextRecords);
      appendAudit({
        ...res.auditEntry,
        targetObrcId: payload.obrcId,
        details: res.auditEntry.details.replace(res.record.obrcId, payload.obrcId),
      });
      return { submission: publishedSubmission, record: publishedRecord };
    },
    [submissions, records, requireStaff, appendAudit]
  );

  // ===================== COMMUNITY: AUTHOR OPERATIONS =====================
  const saveMembershipApplication = useCallback(
    (data: MembershipAppInput, submitNow: boolean, existingId?: string) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author sign in is required to apply for membership.');
      }
      const res = createMembershipApplication(
        membershipApplications,
        user,
        data,
        submitNow,
        existingId
      );
      setMembershipApplications(res.applications);
      saveMembershipAppsToStorage(res.applications);
      if (res.auditEntry) appendAudit(res.auditEntry);
      return res.application;
    },
    [membershipApplications, user, appendAudit]
  );

  const saveAmbassadorApplication = useCallback(
    (data: AmbassadorAppInput, submitNow: boolean, existingId?: string) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author sign in is required to apply to become an OBRC Ambassador.');
      }
      const res = createAmbassadorApplication(
        ambassadorApplications,
        user,
        data,
        submitNow,
        existingId
      );
      setAmbassadorApplications(res.applications);
      saveAmbassadorAppsToStorage(res.applications);
      if (res.auditEntry) appendAudit(res.auditEntry);
      return res.application;
    },
    [ambassadorApplications, user, appendAudit]
  );

  const withdrawMyCommunityApplication = useCallback(
    (id: string, reason?: string) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author sign in is required.');
      }
      const res = withdrawApplication(
        membershipApplications,
        ambassadorApplications,
        id,
        user,
        reason
      );
      setMembershipApplications(res.membershipApplications);
      saveMembershipAppsToStorage(res.membershipApplications);
      setAmbassadorApplications(res.ambassadorApplications);
      saveAmbassadorAppsToStorage(res.ambassadorApplications);
      appendAudit(res.auditEntry);
      return res.application;
    },
    [membershipApplications, ambassadorApplications, user, appendAudit]
  );

  const submitMyApplicationInfo = useCallback(
    (id: string, responseText: string) => {
      if (!user || user.role !== 'author') {
        throw new Error('Author sign in is required.');
      }
      const res = submitAdditionalInformation(
        membershipApplications,
        ambassadorApplications,
        id,
        user,
        responseText
      );
      setMembershipApplications(res.membershipApplications);
      saveMembershipAppsToStorage(res.membershipApplications);
      setAmbassadorApplications(res.ambassadorApplications);
      saveAmbassadorAppsToStorage(res.ambassadorApplications);
      appendAudit(res.auditEntry);
      return res.application;
    },
    [membershipApplications, ambassadorApplications, user, appendAudit]
  );

  // ===================== COMMUNITY: STAFF-ONLY OPERATIONS =====================
  const staffUpdateMemStatus = useCallback(
    (id: string, status: ApplicationStatus, note: string) => {
      const actor = requireStaff();
      const res = staffUpdateMembershipStatus(
        membershipApplications,
        members,
        id,
        status,
        note,
        actor
      );
      setMembershipApplications(res.applications);
      saveMembershipAppsToStorage(res.applications);
      setMembers(res.members);
      saveMembersToStorage(res.members);
      appendAudit(res.auditEntry);
      return res.application;
    },
    [membershipApplications, members, requireStaff, appendAudit]
  );

  const staffAddMemNote = useCallback(
    (id: string, note: string) => {
      const actor = requireStaff();
      const res = staffAddMembershipNote(membershipApplications, id, note, actor);
      setMembershipApplications(res.applications);
      saveMembershipAppsToStorage(res.applications);
      appendAudit(res.auditEntry);
      return res.application;
    },
    [membershipApplications, requireStaff, appendAudit]
  );

  const staffUpdateAmbStatus = useCallback(
    (id: string, status: ApplicationStatus, note: string) => {
      const actor = requireStaff();
      const res = staffUpdateAmbassadorStatus(ambassadorApplications, id, status, note, actor);
      setAmbassadorApplications(res.applications);
      saveAmbassadorAppsToStorage(res.applications);
      appendAudit(res.auditEntry);
      return res.application;
    },
    [ambassadorApplications, requireStaff, appendAudit]
  );

  const staffAddAmbNote = useCallback(
    (id: string, note: string) => {
      const actor = requireStaff();
      const res = staffAddAmbassadorNote(ambassadorApplications, id, note, actor);
      setAmbassadorApplications(res.applications);
      saveAmbassadorAppsToStorage(res.applications);
      appendAudit(res.auditEntry);
      return res.application;
    },
    [ambassadorApplications, requireStaff, appendAudit]
  );

  const staffUpdateCommunityAppStatus = useCallback(
    (id: string, status: ApplicationStatus, note: string, visibleToApplicant: boolean) => {
      const isMem = membershipApplications.some((a) => a.id === id || a.applicationId === id);
      if (isMem) {
        if (!visibleToApplicant && note.trim()) {
          staffAddMemNote(id, note);
          return staffUpdateMemStatus(id, status, '');
        }
        return staffUpdateMemStatus(id, status, note);
      }
      if (!visibleToApplicant && note.trim()) {
        staffAddAmbNote(id, note);
        return staffUpdateAmbStatus(id, status, '');
      }
      return staffUpdateAmbStatus(id, status, note);
    },
    [membershipApplications, staffAddMemNote, staffUpdateMemStatus, staffAddAmbNote, staffUpdateAmbStatus]
  );

  const staffApproveAmbassadorApp = useCallback(
    (id: string, note: string) => {
      const actor = requireStaff();
      const res = staffApproveAmbassadorApplication(
        ambassadorApplications,
        ambassadors,
        id,
        note,
        actor
      );
      setAmbassadorApplications(res.ambassadorApplications);
      saveAmbassadorAppsToStorage(res.ambassadorApplications);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
      return { application: res.application, ambassador: res.ambassador };
    },
    [ambassadorApplications, ambassadors, requireStaff, appendAudit]
  );

  const staffEditAmbassador = useCallback(
    (id: string, updates: Partial<Ambassador>) => {
      const actor = requireStaff();
      const res = staffUpdateAmbassador(ambassadors, id, updates, actor);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
      return res.ambassador;
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffPublishAmb = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffPublishAmbassador(ambassadors, id, actor);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
      return res.ambassador;
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffSavePublishedAmbassador = useCallback(
    (id: string, updates: Partial<Ambassador>) => {
      const actor = requireStaff();
      const updated = staffUpdateAmbassador(ambassadors, id, updates, actor);
      let nextList = updated.ambassadors;
      let finalAmb = updated.ambassador;
      appendAudit(updated.auditEntry);
      if (updates.published === true && !ambassadors.find((a) => a.id === id)?.published) {
        const pub = staffPublishAmbassador(nextList, id, actor);
        nextList = pub.ambassadors;
        finalAmb = pub.ambassador;
        appendAudit(pub.auditEntry);
      }
      setAmbassadors(nextList);
      saveAmbassadorsToStorage(nextList);
      return finalAmb;
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffUnpublishAmbassadorProfile = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffUnpublishAmbassador(ambassadors, id, actor);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
      return res.ambassador;
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffActivateAmb = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffActivateAmbassador(ambassadors, id, actor);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
      return res.ambassador;
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffDeactivateAmb = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffDeactivateAmbassador(ambassadors, id, actor);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
      return res.ambassador;
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffRemoveAmbassadorProfile = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffRemoveAmbassador(ambassadors, id, actor);
      setAmbassadors(res.ambassadors);
      saveAmbassadorsToStorage(res.ambassadors);
      appendAudit(res.auditEntry);
    },
    [ambassadors, requireStaff, appendAudit]
  );

  const staffAddAdvisor = useCallback(
    (data: AdvisorInput) => {
      const actor = requireStaff();
      const res = staffCreateAdvisor(advisors, data, actor);
      setAdvisors(res.advisors);
      saveAdvisorsToStorage(res.advisors);
      appendAudit(res.auditEntry);
      return res.advisor;
    },
    [advisors, requireStaff, appendAudit]
  );

  const staffEditAdvisor = useCallback(
    (id: string, data: Partial<Advisor>) => {
      const actor = requireStaff();
      const res = staffUpdateAdvisor(advisors, id, data, actor);
      setAdvisors(res.advisors);
      saveAdvisorsToStorage(res.advisors);
      appendAudit(res.auditEntry);
      return res.advisor;
    },
    [advisors, requireStaff, appendAudit]
  );

  const staffPublishAdvisorEntry = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffPublishAdvisor(advisors, id, actor);
      setAdvisors(res.advisors);
      saveAdvisorsToStorage(res.advisors);
      appendAudit(res.auditEntry);
      return res.advisor;
    },
    [advisors, requireStaff, appendAudit]
  );

  const staffUnpublishAdvisorEntry = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffUnpublishAdvisor(advisors, id, actor);
      setAdvisors(res.advisors);
      saveAdvisorsToStorage(res.advisors);
      appendAudit(res.auditEntry);
      return res.advisor;
    },
    [advisors, requireStaff, appendAudit]
  );

  const staffRemoveAdvisorEntry = useCallback(
    (id: string) => {
      const actor = requireStaff();
      const res = staffDeleteAdvisor(advisors, id, actor);
      setAdvisors(res.advisors);
      saveAdvisorsToStorage(res.advisors);
      appendAudit(res.auditEntry);
    },
    [advisors, requireStaff, appendAudit]
  );

  const staffMoveAdvisorOrder = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const actor = requireStaff();
      const res = staffReorderAdvisor(advisors, id, direction, actor);
      setAdvisors(res.advisors);
      saveAdvisorsToStorage(res.advisors);
      if (res.auditEntry) appendAudit(res.auditEntry);
    },
    [advisors, requireStaff, appendAudit]
  );

  const resetAllDemoData = useCallback(() => {
    requireStaff();
    const res = resetDemoData();
    const subs = resetSubmissionsStorage();
    const comm = resetCommunityStorage();
    setRecords(res.records);
    setSubmissions(subs);
    setAuditLog(res.auditLog);
    setMembers(comm.members);
    setAmbassadors(comm.ambassadors);
    setAdvisors(comm.advisors);
    setMembershipApplications(comm.membershipApplications);
    setAmbassadorApplications(comm.ambassadorApplications);
    showNotice('Demo repository, submission, and community data reset to defaults.');
  }, [requireStaff, showNotice]);

  const role: UserRole = user ? 'author' : 'guest';
  const staffRole: 'admin' | 'editor' | null =
    staffUser && (staffUser.role === 'admin' || staffUser.role === 'editor')
      ? staffUser.role
      : null;

  return (
    <AppContext.Provider
      value={{
        records,
        submissions,
        auditLog,
        members,
        ambassadors,
        advisors,
        membershipApplications,
        ambassadorApplications,
        user,
        role,
        staffUser,
        staffRole,
        hydrated,
        notice,
        showNotice,
        clearNotice,
        login,
        signup,
        logout,
        staffLogin,
        staffLogout,
        saveProtocol,
        saveAdminRecord,
        updateWorkflow,
        updateFiles,
        resetAllDemoData,
        startSubmissionDraft,
        saveSubmissionDraft,
        finalizeManuscriptSubmission,
        withdrawMySubmission,
        submitAuthorRevision,
        editorialAssignEditor,
        editorialInviteReviewer,
        editorialRecordReport,
        editorialRequestRevision,
        editorialAccept,
        editorialReject,
        editorialPublish,
        saveMembershipApplication,
        saveAmbassadorApplication,
        withdrawMyCommunityApplication,
        submitMyApplicationInfo,
        staffUpdateMemStatus,
        staffAddMemNote,
        staffUpdateAmbStatus,
        staffAddAmbNote,
        staffApproveAmbassadorApp,
        staffEditAmbassador,
        staffPublishAmb,
        staffUnpublishAmbassadorProfile,
        staffActivateAmb,
        staffDeactivateAmb,
        staffRemoveAmbassadorProfile,
        staffAddAdvisor,
        staffEditAdvisor,
        staffPublishAdvisorEntry,
        staffUnpublishAdvisorEntry,
        staffRemoveAdvisorEntry,
        staffMoveAdvisorOrder,
        staffUpdateCommunityAppStatus,
        staffSavePublishedAmbassador,
      }}
    >
      {children}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 border border-[#244B73] bg-white px-4 py-2 text-[13px] text-[#1A1A1A]"
        >
          <div className="flex items-center gap-3">
            <span>{notice}</span>
            <button
              type="button"
              onClick={clearNotice}
              className="text-[#1A5FB4] underline text-[12px] font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
