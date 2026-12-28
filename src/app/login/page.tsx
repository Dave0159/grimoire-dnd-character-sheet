'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, LoaderCircle, Mail } from 'lucide-react';
import { AuthFrame } from '@/components/AuthFrame';
import {
  getCurrentUser,
  isDemoMode,
  sendPasswordReset,
  signIn,
  signInWithGoogle,
  signUp,
} from '@/lib/backend';

type Mode = 'signin' | 'signup' | 'reset';

function safeNext(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const demo = isDemoMode();

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active && user) router.replace(safeNext());
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [router]);

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    setMessage('');
    setConfirm('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'reset') {
        const info = await sendPasswordReset(email);
        setMessage(info);
        return;
      }
      if (mode === 'signup' && password !== confirm) {
        setError('The two passwords do not match.');
        return;
      }
      const result = mode === 'signin' ? await signIn(email, password) : await signUp(email, password);
      if (result.needsConfirmation) {
        setMessage(result.message ?? 'Check your email to confirm your account.');
        return;
      }
      if (result.user) {
        router.replace(safeNext());
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      if (demo) {
        router.replace(safeNext());
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign in failed.');
      setBusy(false);
    }
  }

  async function handleDemo() {
    setError('');
    setBusy(true);
    try {
      await signIn('demo@local.test', 'demo123');
      router.replace('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enter demo mode.');
      setBusy(false);
    }
  }

  return (
    <AuthFrame>
      <div className="ornate">
        <div className="ornate-inner" style={{ background: 'linear-gradient(180deg,#232427 0%,#191a1c 100%)' }}>
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-300">
                  {mode === 'signup' ? 'New adventurer' : mode === 'reset' ? 'Account recovery' : 'Welcome back'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white sm:text-3xl">
                  {mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Sign in to your sheet'}
                </h2>
              </div>
              <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-red-300 sm:flex">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            {mode !== 'reset' ? (
              <div className="mt-6 grid grid-cols-2 rounded-lg border border-white/10 bg-black/20 p-1" role="tablist" aria-label="Account action">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => switchMode('signin')}
                  className={`min-h-10 rounded-md px-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                    mode === 'signin' ? 'bg-crimson text-white shadow' : 'text-stone-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => switchMode('signup')}
                  className={`min-h-10 rounded-md px-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                    mode === 'signup' ? 'bg-crimson text-white shadow' : 'text-stone-400 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-stone-300 hover:text-white"
              >
                ← Back to sign in
              </button>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-h-11 w-full rounded-md border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/25"
                />
              </div>

              {mode !== 'reset' ? (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="password" className="block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                      Password
                    </label>
                    {mode === 'signin' ? (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="min-h-8 text-xs font-medium text-red-300 underline-offset-2 hover:underline"
                      >
                        Forgot password?
                      </button>
                    ) : null}
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="min-h-11 w-full rounded-md border border-white/15 bg-black/25 px-3 py-2.5 pr-12 text-sm text-white placeholder:text-stone-500 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-stone-400 hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-stone-400">
                  Enter your email and we&apos;ll send a link to choose a new password.
                </p>
              )}

              {mode === 'signup' ? (
                <div>
                  <label htmlFor="confirm" className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                    Confirm password
                  </label>
                  <input
                    id="confirm"
                    name="confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    className="min-h-11 w-full rounded-md border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/25"
                  />
                </div>
              ) : null}

              {error ? (
                <div role="alert" className="flex items-start gap-2 rounded-md border border-red-400/35 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}
              {message ? (
                <div role="status" className="flex items-start gap-2 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{message}</span>
                </div>
              ) : null}

              <button type="submit" disabled={busy} className="btn btn-crimson min-h-11 w-full text-xs">
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
                {!busy ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </button>
            </form>

            {mode !== 'reset' ? (
              <>
                <div className="my-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-white/10" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">or continue with</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
                <button type="button" onClick={handleGoogle} disabled={busy} className="btn btn-dark min-h-11 w-full text-xs">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm font-extrabold text-charcoal" aria-hidden="true">
                    G
                  </span>
                  Google
                </button>
              </>
            ) : null}

            {demo ? (
              <div className="mt-6 rounded-lg border border-amber-300/20 bg-amber-300/[0.06] p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200">Local demo mode</p>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-300">
                  Supabase keys are not set. Accounts and sheets stay in this browser. Any email and 6+ character
                  password works.
                </p>
                <button type="button" onClick={handleDemo} disabled={busy} className="btn btn-outline mt-3 min-h-10 w-full border-amber-200/30 bg-transparent text-amber-100 hover:border-amber-200/60 hover:bg-amber-200/10">
                  Enter Demo Account
                </button>
              </div>
            ) : null}

            <p className="mt-6 text-center text-[11px] leading-relaxed text-stone-500">
              By continuing you agree to keep your table&apos;s secrets. Shared links show your sheet read-only except for Hit Points.
            </p>
          </div>
        </div>
      </div>
    </AuthFrame>
  );
}
