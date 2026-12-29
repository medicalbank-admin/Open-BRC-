'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminRecordInput,
  CreateProtocolInput,
  DEMO_USERS,
  adminSaveRecord,
  authenticateDemoUser,
  createOrUpdateProtocol,
  loadAuditLogFromStorage,
  loadRecordsFromStorage,
  loadSessionUser,
  registerDemoUser,
  resetDemoData,
  saveAuditLogToStorage,
  saveRecordsToStorage,
  saveSessionUser,
  updateEditorialWorkflow,
  updateRecordFiles,
} from '@/lib/api';
import { INITIAL_AUDIT_LOG, INITIAL_RECORDS } from '@/lib/mock-data';
import {
  AuditLogEntry,
  EditorialStatus,
  ObrcRecord,
  RecordFile,
  ReviewerAssignment,
  User,
  UserRole,
} from '@/lib/types';

interface AppContextValue {
  records: ObrcRecord[];
  auditLog: AuditLogEntry[];
  user: User | null;
  role: UserRole;
  hydrated: boolean;
  notice: string | null;
  showNotice: (message: string) => void;
  clearNotice: () => void;
  setPreviewRole: (role: UserRole) => void;
  login: (email: string, password: string) => User | null;
  signup: (name: string, email: string, affiliation?: string) => User;
  logout: () => void;
  saveProtocol: (input: CreateProtocolInput) => ObrcRecord;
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
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<ObrcRecord[]>(INITIAL_RECORDS);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOG);
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setRecords(loadRecordsFromStorage());
      setAuditLog(loadAuditLogFromStorage());
      setUser(loadSessionUser());
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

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

  const setPreviewRole = useCallback(
    (nextRole: UserRole) => {
      if (nextRole === 'guest') {
        setUser(null);
        saveSessionUser(null);
        showNotice('Viewing as Guest (unauthenticated).');
        return;
      }
      const nextUser = DEMO_USERS[nextRole];
      setUser(nextUser);
      saveSessionUser(nextUser);
      showNotice(`Viewing as ${nextUser.name} (${nextRole}).`);
    },
    [showNotice]
  );

  const login = useCallback((email: string, password: string) => {
    const authUser = authenticateDemoUser(email, password);
    if (authUser) {
      setUser(authUser);
      saveSessionUser(authUser);
    }
    return authUser;
  }, []);

  const signup = useCallback((name: string, email: string, affiliation?: string) => {
    const created = registerDemoUser(name, email, affiliation);
    setUser(created);
    saveSessionUser(created);
    return created;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    saveSessionUser(null);
    showNotice('You have been signed out.');
  }, [showNotice]);

  const saveProtocol = useCallback(
    (input: CreateProtocolInput) => {
      if (!user) {
        throw new Error('You must be logged in to register a protocol.');
      }
      const res = createOrUpdateProtocol(records, input, user);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      const nextLog = [res.auditEntry, ...auditLog];
      setAuditLog(nextLog);
      saveAuditLogToStorage(nextLog);
      return res.record;
    },
    [records, auditLog, user]
  );

  const saveAdminRecord = useCallback(
    (input: AdminRecordInput) => {
      if (!user || (user.role !== 'admin' && user.role !== 'editor')) {
        throw new Error('Editorial or administrator role required.');
      }
      const res = adminSaveRecord(records, input, user);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      const nextLog = [res.auditEntry, ...auditLog];
      setAuditLog(nextLog);
      saveAuditLogToStorage(nextLog);
      return res.record;
    },
    [records, auditLog, user]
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
      if (!user || (user.role !== 'admin' && user.role !== 'editor')) {
        throw new Error('Editorial or administrator role required.');
      }
      const res = updateEditorialWorkflow(records, obrcId, updates, user);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      const nextLog = [res.auditEntry, ...auditLog];
      setAuditLog(nextLog);
      saveAuditLogToStorage(nextLog);
    },
    [records, auditLog, user]
  );

  const updateFiles = useCallback(
    (obrcId: string, files: RecordFile[], note: string) => {
      if (!user) throw new Error('Authentication required.');
      const res = updateRecordFiles(records, obrcId, files, user, note);
      setRecords(res.records);
      saveRecordsToStorage(res.records);
      const nextLog = [res.auditEntry, ...auditLog];
      setAuditLog(nextLog);
      saveAuditLogToStorage(nextLog);
    },
    [records, auditLog, user]
  );

  const resetAllDemoData = useCallback(() => {
    const res = resetDemoData();
    setRecords(res.records);
    setAuditLog(res.auditLog);
    showNotice('Demo repository data reset to default records.');
  }, [showNotice]);

  const role: UserRole = user ? user.role : 'guest';

  return (
    <AppContext.Provider
      value={{
        records,
        auditLog,
        user,
        role,
        hydrated,
        notice,
        showNotice,
        clearNotice,
        setPreviewRole,
        login,
        signup,
        logout,
        saveProtocol,
        saveAdminRecord,
        updateWorkflow,
        updateFiles,
        resetAllDemoData,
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
