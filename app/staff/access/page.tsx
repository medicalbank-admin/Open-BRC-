import type { Metadata } from 'next';
import { StaffAccessForm } from '@/components/StaffAccessForm';

export const metadata: Metadata = {
  title: 'OBRC Staff Access',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function StaffAccessPage() {
  return <StaffAccessForm />;
}
