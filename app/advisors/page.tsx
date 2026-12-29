import type { Metadata } from 'next';
import { AdvisorsDirectory } from '@/components/community/AdvisorsDirectory';

export const metadata: Metadata = {
  title: 'Honorary Advisors and Presidents — OBRC',
  description:
    'Honorary Advisors and Presidents are appointed by OBRC administrators in recognition of guidance and leadership. They are listed for recognition only.',
};

export default function AdvisorsPage() {
  return <AdvisorsDirectory />;
}
