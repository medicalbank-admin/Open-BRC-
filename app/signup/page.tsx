import type { Metadata } from 'next';
import { SignupForm } from '@/components/AuthForms';

export const metadata: Metadata = {
  title: 'Author registration — OBRC',
  description:
    'Create an author account to submit research manuscripts for repository deposit or register protocols.',
};

export default function SignupPage() {
  return <SignupForm />;
}
