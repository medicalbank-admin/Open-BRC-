'use client';

import React, { useState } from 'react';
import { StaffShell, StaffPlainNotFound } from '@/components/StaffShell';
import { useApp } from '@/components/AppContext';

const KEYS = {
  applications: 'obrc_ambassador_apps_v1',
  profiles: 'obrc_ambassadors_v1',
} as const;

function RecoveryPanel() {
  const { staffUser, staffRole, hydrated } = useApp();
  const [message, setMessage] = useState('');
  const [counts, setCounts] = useState<{ applications: number; profiles: number } | null>(null);

  const exportRecords = () => {
    setMessage('');
    try {
      const rawApplications = window.localStorage.getItem(KEYS.applications);
      const rawProfiles = window.localStorage.getItem(KEYS.profiles);
      const applications = rawApplications ? JSON.parse(rawApplications) : [];
      const profiles = rawProfiles ? JSON.parse(rawProfiles) : [];
      if (!Array.isArray(applications) || !Array.isArray(profiles)) {
        throw new Error('The stored ambassador data is not in the expected list format. No data was changed.');
      }
      const backup = {
        format: 'OBRC_AMBASSADOR_LEGACY_EXPORT',
        version: 1,
        exportedAt: new Date().toISOString(),
        source: 'This browser localStorage; original values preserved without modification.',
        storageKeys: KEYS,
        applications,
        profiles,
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `obrc-ambassador-recovery-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setCounts({ applications: applications.length, profiles: profiles.length });
      setMessage('Export created. Your original browser records have not been changed or deleted.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to export local records.');
    }
  };

  if (!hydrated) return <div className="obrc-container py-8">Loading…</div>;
  if (!staffUser || !staffRole) return <StaffPlainNotFound />;

  return (
    <div className="obrc-container py-7 space-y-4">
      <div className="border-b border-[#D7DBE0] pb-3">
        <h1 className="text-[23px] font-bold">Ambassador Legacy Record Recovery</h1>
        <p className="text-[13px] text-[#555] mt-1">Export records retained in this browser before the Supabase migration.</p>
      </div>
      <div className="border border-[#D7DBE0] p-4 space-y-3 text-[14px]">
        <p><strong>Important:</strong> Open this page on the same device and browser where the earlier Ambassador applications were reviewed or approved. Browser storage is device/browser-specific.</p>
        <p>This export reads only <code>obrc_ambassador_apps_v1</code> and <code>obrc_ambassadors_v1</code>. It does not delete, modify, or upload anything.</p>
        <button type="button" onClick={exportRecords} className="obrc-btn obrc-btn-primary">Download legacy records (JSON)</button>
        {message && <p role="status" className="text-[13px] text-[#244B73]">{message}</p>}
        {counts && <p className="text-[13px]">Exported {counts.applications} application record(s) and {counts.profiles} profile record(s).</p>}
      </div>
      <p className="text-[12px] text-[#666]">Keep the downloaded JSON file private. It may contain applicant contact details and referee information. Do not share it publicly. Do not clear browser data after export; the import/reconciliation step is still pending.</p>
    </div>
  );
}

export default function AmbassadorRecoveryPage() {
  return <StaffShell><RecoveryPanel /></StaffShell>;
}
