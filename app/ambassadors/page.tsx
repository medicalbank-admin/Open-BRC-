import type { Metadata } from 'next';
import { AmbassadorWall } from '@/components/community/AmbassadorWall';

export const metadata: Metadata = {
  title: 'OBRC Ambassador Wall — OBRC',
  description:
    'OBRC Ambassadors represent and promote the repository platform within their institutions and regions.',
};

export default function AmbassadorsPage() {
  return <AmbassadorWall />;
}
