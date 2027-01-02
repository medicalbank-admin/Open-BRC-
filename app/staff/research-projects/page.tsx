import type { Metadata } from 'next';
import { StaffShell } from '@/components/StaffShell';
import { StaffResearchProjects } from '@/components/StaffResearchProjects';

export const metadata: Metadata = {
  title: 'Research Projects — OBRC Staff',
  robots: { index: false, follow: false },
};

export default function StaffResearchProjectsPage() {
  return <StaffShell><StaffResearchProjects /></StaffShell>;
}
