'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, LoaderCircle, ShieldCheck } from 'lucide-react';
import { AuthFrame } from '@/components/AuthFrame';
import { isDemoMode, signOut, updatePassword } from '@/lib/backend';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const demo = isDemoMode();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await updatePassword(password);
      await signOut();
      setDone(true);
      router.refresh();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Could not update the password.';
      setError(/session/i.test(raw) ? 'This reset link is invalid or has expired. Request a new one from the sign in page.' : raw);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame>
      <div className="ornate">
        <div className="ornate-inner" style={{ background: 'linear-gradient(180deg,#232427 0%,#191a1c 100%)' }}>
          <div className="p-6 sm:p-8">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-red-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.22em] text-red-300">Account recovery</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-white sm:text-3xl">Choose a new password</h2>

            {done ? (
              <div className="mt-6">
                <div role="status" className="flex items-start gap-2 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-3 py-3 text-sm text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {demo
                      ? 'Demo mode does not store passwords. You can sign in again with any 6+ character password.'
                      : 'Your password is updated. Sign in with the new password.'}
                  </span>
                </div>
                <Link href="/login" className="btn btn-crimson mt-5 min-h-11 w-full text-xs">
                  Go to Sign In <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="new-password" className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                    New password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    className="min-h-11 w-full rounded-md border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/25"
                  />
                </div>
                <div>
                  <label htmlFor="confirm-password" className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                    Confirm new password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    placeholder="Repeat the new password"
                    className="min-h-11 w-full rounded-md border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/25"
                  />
                </div>

                {error ? (
                  <div role="alert" className="flex items-start gap-2 rounded-md border border-red-400/35 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <button type="submit" disabled={busy} className="btn btn-crimson min-h-11 w-full text-xs">
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  Update Password
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-xs text-stone-500">
              <Link href="/login" className="text-stone-300 underline-offset-2 hover:text-white hover:underline">
                Back to sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </AuthFrame>
  );
}
