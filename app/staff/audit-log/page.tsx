import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffAuditLogView } from '@/components/community/StaffAuditLogView';

export const metadata: Metadata = {
  title: 'Audit Log — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default function StaffAuditLogPage() {
  return (
    <StaffShell>
      <StaffAuditLogView />
    </StaffShell>
  );
}
