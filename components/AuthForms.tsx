'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from './AppContext';
import { DEMO_USERS } from '@/lib/mock-data';

export function LoginForm() {
  const { login, setPreviewRole, showNotice } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password.trim()) {
      setError('Enter your password.');
      return;
    }
    const user = login(email, password);
    if (!user) {
      setError('Invalid credentials.');
      return;
    }
    showNotice(`Signed in as ${user.name} (${user.role}).`);
    router.push(user.role === 'admin' || user.role === 'editor' ? '/admin' : '/account');
  };

  return (
    <div className="obrc-container py-8 max-w-[520px]">
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Log in to OBRC</h1>
      <p className="text-[13px] text-[#555555] mb-5">
        Sign in to register research protocols, manage saved drafts, or access editorial
        functions.
      </p>

      <form onSubmit={handleSubmit} noValidate className="border border-[#D7DBE0] p-5 bg-white space-y-4">
        {error && (
          <div
            role="alert"
            className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-[13px] font-bold mb-1">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="obrc-input w-full"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-[13px] font-bold mb-1">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="obrc-input w-full"
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <button type="submit" className="obrc-btn obrc-btn-primary px-5">
            Log in
          </button>
          <Link href="/forgot-password" className="obrc-link text-[13px]">
            Forgot password?
          </Link>
        </div>
      </form>

      <p className="mt-4 text-[13px] text-[#1A1A1A]">
        Do not have an account?{' '}
        <Link href="/signup" className="obrc-link font-semibold">
          Sign up
        </Link>
      </p>

      <div className="mt-6 border border-[#D7DBE0] bg-[#F7F8FA] p-4 text-[13px]">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#1A1A1A] mb-2">
          Demo quick sign-in (frontend preview)
        </h2>
        <p className="text-[12px] text-[#555555] mb-3">
          This frontend-only build includes sample roles so you can test protocol
          registration and editorial permissions immediately:
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="obrc-btn obrc-btn-sm"
            onClick={() => {
              setPreviewRole('user');
              router.push('/account');
            }}
          >
            User ({DEMO_USERS.user.email})
          </button>
          <button
            type="button"
            className="obrc-btn obrc-btn-sm"
            onClick={() => {
              setPreviewRole('editor');
              router.push('/admin');
            }}
          >
            Editor ({DEMO_USERS.editor.email})
          </button>
          <button
            type="button"
            className="obrc-btn obrc-btn-sm"
            onClick={() => {
              setPreviewRole('admin');
              router.push('/admin');
            }}
          >
            Admin ({DEMO_USERS.admin.email})
          </button>
        </div>
      </div>
    </div>
  );
}

export function SignupForm() {
  const { signup, showNotice } = useApp();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const created = signup(name, email, affiliation);
    showNotice(`Account created for ${created.name}.`);
    router.push('/account');
  };

  return (
    <div className="obrc-container py-8 max-w-[540px]">
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Create an OBRC account</h1>
      <p className="text-[13px] text-[#555555] mb-5">
        Standard accounts can register protocols and manage saved drafts. Manuscripts and
        journal publications are managed solely by OBRC editors and administrators.
      </p>

      <form onSubmit={handleSubmit} noValidate className="border border-[#D7DBE0] p-5 bg-white space-y-4">
        {error && (
          <div
            role="alert"
            className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="signup-name" className="block text-[13px] font-bold mb-1">
            Full name <span className="text-[#8B1E1E]">*</span>
          </label>
          <input
            id="signup-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="obrc-input w-full"
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-[13px] font-bold mb-1">
            Email address <span className="text-[#8B1E1E]">*</span>
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="obrc-input w-full"
          />
        </div>

        <div>
          <label htmlFor="signup-affiliation" className="block text-[13px] font-bold mb-1">
            Institutional affiliation (optional)
          </label>
          <input
            id="signup-affiliation"
            type="text"
            value={affiliation}
            onChange={(e) => setAffiliation(e.target.value)}
            className="obrc-input w-full"
          />
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-[13px] font-bold mb-1">
            Password (minimum 8 characters) <span className="text-[#8B1E1E]">*</span>
          </label>
          <input
            id="signup-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="obrc-input w-full"
          />
        </div>

        <div>
          <label htmlFor="signup-confirm" className="block text-[13px] font-bold mb-1">
            Confirm password <span className="text-[#8B1E1E]">*</span>
          </label>
          <input
            id="signup-confirm"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="obrc-input w-full"
          />
        </div>

        <button type="submit" className="obrc-btn obrc-btn-primary px-5">
          Create account
        </button>
      </form>

      <p className="mt-4 text-[13px]">
        Already registered?{' '}
        <Link href="/login" className="obrc-link font-semibold">
          Log in
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="obrc-container py-8 max-w-[520px]">
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Reset password</h1>
      <p className="text-[13px] text-[#555555] mb-5">
        Enter the email address associated with your OBRC account.
      </p>

      {submitted ? (
        <div className="border border-[#244B73] bg-[#F7F8FA] p-5 text-[14px] space-y-3">
          <p className="font-bold text-[#1A1A1A]">Reset request recorded</p>
          <p className="text-[13px] text-[#1A1A1A]">
            In a production deployment, a password reset link would be dispatched to{' '}
            <strong>{email}</strong>. Because this is a frontend-only demonstration build, no
            email has been sent.
          </p>
          <Link href="/login" className="obrc-btn">
            Return to Log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="border border-[#D7DBE0] p-5 bg-white space-y-4">
          {error && (
            <div
              role="alert"
              className="border border-[#8B1E1E] bg-[#FBEAEA] px-3 py-2 text-[13px] text-[#7A1C1C]"
            >
              {error}
            </div>
          )}
          <div>
            <label htmlFor="reset-email" className="block text-[13px] font-bold mb-1">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="obrc-input w-full"
            />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className="obrc-btn obrc-btn-primary">
              Send reset instructions
            </button>
            <Link href="/login" className="obrc-link text-[13px]">
              Back to Log in
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
