import type { Metadata } from 'next';
import { ResearcherSignupForm } from '@/components/ResearcherSignupForm';

export const metadata: Metadata = {
  title: 'Researcher registration — OBRC',
  description: 'Create an OBRC researcher account and academic profile for biomedical research collaboration.',
};

export default function SignupPage() {
  return <ResearcherSignupForm />;
}
