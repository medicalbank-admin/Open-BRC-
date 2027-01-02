import type { Metadata } from 'next';
import { ResearcherProfileEditor } from '@/components/ResearcherProfileEditor';

export const metadata: Metadata = { title: 'Researcher Profile — OBRC', robots: { index: false, follow: false } };

export default function ResearcherProfilePage() { return <ResearcherProfileEditor />; }
