'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/app/utils/apiFetch';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'https://dev.api.ecosystem.jovianex.com';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // Check Existing Authentication Session
  // ============================================
  useEffect(() => {
    let mounted = true;

    const checkExistingSession = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/auth/sessions`,
          {
            method: 'GET',
            credentials: 'include',
            headers: {
              Accept: 'application/json',
            },
            cache: 'no-store',
          },
        );

        if (!mounted) {
          return;
        }

        // Valid session exists
        if (response.ok) {
          router.replace('/dashboard');
          return;
        }

        // 401 means there is no valid session.
        // Now it is safe to show the login form.
        if (response.status === 401) {
          setIsCheckingSession(false);
          return;
        }

        console.error(
          'Session check failed:',
          response.status,
        );

        setIsCheckingSession(false);
      } catch (error) {
        console.error(
          'Existing session check failed:',
          error,
        );

        if (mounted) {
          setIsCheckingSession(false);
        }
      }
    };

    checkExistingSession();

    return () => {
      mounted = false;
    };
  }, [router]);



  // ============================================
  // Load Remembered Email
  // ============================================
  useEffect(() => {
    const savedRememberMe =
      localStorage.getItem('rememberMe');

    const savedEmail =
      localStorage.getItem('rememberedEmail');

    if (savedRememberMe === 'true' && savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);


  // ============================================


  // ============================================
  // Login
  // ============================================
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const response = await apiFetch(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        },
      );

      const data = await response.json();

      // ============================================
      // Backend Error
      // ============================================
      if (!response.ok) {
        throw new Error(
          data?.error?.message ||
          data?.message ||
          'Invalid email or password.',
        );
      }

      // ============================================
      // Login Success
      // ============================================
      if (!data?.success) {
        throw new Error(
          data?.message || 'Unable to sign in.',
        );
      }

      // ============================================
      // Remember Me
      // ============================================
      // Only remember email.
      // NEVER store the user's password.
      if (rememberMe) {
        localStorage.setItem(
          'rememberMe',
          'true',
        );

        localStorage.setItem(
          'rememberedEmail',
          email.trim(),
        );
      } else {
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('rememberedEmail');
      }

      // ============================================
      // Clear Password From React State
      // ============================================
      setPassword('');

      // ============================================
      // Redirect
      // ============================================
      router.replace('/dashboard');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(
          'Unable to sign in. Please try again.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ============================================
  // Remember Me
  // ============================================
  const handleRememberMeChange = (
    checked: boolean,
  ) => {
    setRememberMe(checked);

    if (!checked) {
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('rememberedEmail');
    }
  };
  if (isCheckingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f111a] font-sans text-white">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#2e354f] border-t-indigo-500" />

          <p className="mt-4 text-sm text-gray-400">
            Checking your session...
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f111a] px-4 font-sans text-white">
      <div className="w-full max-w-md rounded-2xl border border-[#2e354f] bg-[#181b28]/80 p-8 shadow-2xl backdrop-blur-md">

        {/* Header */}
        <div className="mb-8 text-center">
          <h2 className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            JovianeX
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            One Account. Every JovianeX Service.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-400"
          >
            {error}
          </div>
        )}

        {/* Login Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
          autoComplete="on"
        >
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-400"
            >
              Email Address
            </label>

            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              autoComplete="username"
              required
              disabled={isLoading}
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          {/* Password */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-gray-400"
              >
                Password
              </label>

              <Link
                href="/forgot-password"
                className="text-xs text-indigo-400 hover:underline"
              >
                Forgot?
              </Link>
            </div>

            <input
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              disabled={isLoading}
              className="w-full rounded-lg border border-[#2e354f] bg-[#0f111a] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          {/* Remember Me */}
          <div className="flex items-center">
            <input
              id="remember"
              name="remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) =>
                handleRememberMeChange(e.target.checked)
              }
              disabled={isLoading}
              className="h-4 w-4 rounded border-[#2e354f] bg-[#0f111a] accent-indigo-500 outline-none"
            />

            <label
              htmlFor="remember"
              className="ml-2 cursor-pointer select-none text-sm text-gray-400"
            >
              Remember me on this device
            </label>
          </div>

          {/* Login Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-semibold tracking-wide text-white transition hover:bg-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          Not registered?{' '}

          <Link
            href="/register"
            className="text-indigo-400 hover:underline"
          >
            Create an Account
          </Link>
        </div>

      </div>
    </div>
  );
}