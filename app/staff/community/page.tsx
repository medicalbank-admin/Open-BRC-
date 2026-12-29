import type { Metadata } from 'next';
import { StaffCommunityConsole } from '@/components/community/StaffCommunityConsole';

export const metadata: Metadata = {
  title: 'Community Management — OBRC Staff Console',
  robots: { index: false, follow: false, nocache: true },
};

export default function StaffCommunityPage() {
  return <StaffCommunityConsole />;
}
