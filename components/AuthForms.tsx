'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from './AppContext';

export function LoginForm() {
  const { login, showNotice } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@') || !password.trim()) {
      setError('Invalid email or password.');
      return;
    }
    const user = login(email, password);
    if (!user) {
      // Generic message for invalid or non-author credentials; never disclose staff portal
      setError('Invalid email or password.');
      return;
    }
    showNotice(`Signed in as ${user.name}.`);
    router.push('/account');
  };

  return (
    <div className="obrc-container py-8 max-w-[520px]">
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Author sign in</h1>
      <p className="text-[13px] text-[#555555] mb-5">
        Author accounts are for researchers submitting manuscripts for repository deposit or
        registering research protocols. OBRC is a repository platform and does not operate a
        journal or provide peer review.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="border border-[#D7DBE0] p-5 bg-white space-y-4"
      >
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
            Sign in
          </button>
          <Link href="/forgot-password" className="obrc-link text-[13px]">
            Forgot password?
          </Link>
        </div>
      </form>

      <p className="mt-4 text-[13px] text-[#1A1A1A]">
        New author?{' '}
        <Link href="/signup" className="obrc-link font-semibold">
          Author registration
        </Link>
      </p>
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
    try {
      const created = signup(name, email, affiliation);
      showNotice(`Author account created for ${created.name}.`);
      router.push('/account');
    } catch {
      setError('Unable to complete registration with that email address.');
    }
  };

  return (
    <div className="obrc-container py-8 max-w-[540px]">
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Author registration</h1>
      <p className="text-[13px] text-[#555555] mb-5">
        Public registration creates an author account only. Use your account to submit
        manuscripts for repository deposit or register research protocols.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="border border-[#D7DBE0] p-5 bg-white space-y-4"
      >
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
          Register author account
        </button>
      </form>

      <p className="mt-4 text-[13px]">
        Already have an author account?{' '}
        <Link href="/login" className="obrc-link font-semibold">
          Author sign in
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
      <h1 className="text-[24px] font-bold text-[#1A1A1A] mb-2">Reset author password</h1>
      <p className="text-[13px] text-[#555555] mb-5">
        Enter the email address associated with your OBRC author account.
      </p>

      {submitted ? (
        <div className="border border-[#244B73] bg-[#F7F8FA] p-5 text-[14px] space-y-3">
          <p className="font-bold text-[#1A1A1A]">Reset request recorded</p>
          <p className="text-[13px] text-[#1A1A1A]">
            In a production deployment, a password reset link would be dispatched if{' '}
            <strong>{email}</strong> matches an author account. Because this is a
            frontend-only build, no email has been sent.
          </p>
          <Link href="/login" className="obrc-btn">
            Return to Author sign in
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="border border-[#D7DBE0] p-5 bg-white space-y-4"
        >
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
              Back to Author sign in
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
