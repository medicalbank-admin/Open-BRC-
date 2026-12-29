import type { Metadata } from 'next';
import { LoginForm } from '@/components/AuthForms';

export const metadata: Metadata = {
  title: 'Author sign in — OBRC',
  description:
    'Sign in to an OBRC author account to submit research manuscripts or register protocols.',
};

export default function LoginPage() {
  return <LoginForm />;
}
