'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Link2, LoaderCircle, RefreshCw, X } from 'lucide-react';
import { isDemoMode, setShare } from '@/lib/backend';
import { siteUrl } from '@/lib/supabase';

interface Props {
  character: { id: string; name: string; share_token: string; share_enabled: boolean };
  onClose: () => void;
  onUpdated?: (share: { share_enabled: boolean; share_token: string }) => void;
  onToast?: (message: string, tone?: 'info' | 'error') => void;
}

export function ShareModal({ character, onClose, onUpdated, onToast }: Props) {
  const [mounted, setMounted] = useState(false);
  const [token, setToken] = useState(character.share_token);
  const [enabled, setEnabled] = useState(character.share_enabled);
  const [busy, setBusy] = useState<'enable' | 'revoke' | 'regenerate' | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const demo = isDemoMode();

  useEffect(() => {
    setMounted(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // Prefer NEXT_PUBLIC_SITE_URL so links copied from a preview URL still point at the public site.
  const shareUrl = typeof window !== 'undefined' ? `${siteUrl()}/share/${token}` : '';

  async function apply(nextEnabled: boolean, regenerate: boolean) {
    setBusy(regenerate ? 'regenerate' : nextEnabled ? 'enable' : 'revoke');
    setError('');
    setCopied(false);
    try {
      const saved = await setShare(character.id, token, nextEnabled, regenerate);
      setToken(saved.share_token);
      setEnabled(saved.share_enabled);
      onUpdated?.(saved);
      if (regenerate) onToast?.('New share link created. The old link no longer works.');
      else if (nextEnabled) onToast?.('Sharing is on. HP can now be edited from the link.');
      else onToast?.('Sharing is off. The link no longer shows this sheet.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update sharing.';
      setError(message);
      onToast?.(message, 'error');
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    if (!shareUrl) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        inputRef.current?.select();
        document.execCommand('copy');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      onToast?.('Share link copied.');
    } catch {
      inputRef.current?.select();
      setError('Could not copy automatically. Select the link and copy it.');
    }
  }

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" role="presentation">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close share dialog" onClick={onClose} tabIndex={-1} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="relative z-10 max-h-[92vh] w-full animate-pop-in overflow-y-auto sm:max-w-lg"
      >
        <div className="ornate">
          <div className="ornate-inner">
            <div className="flex items-start justify-between gap-4 border-b border-crimson/15 px-5 py-4 sm:px-6">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-crimson-soft text-crimson-dark">
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="section-title">Live share</p>
                  <h2 id="share-title" className="mt-0.5 font-display text-xl font-semibold text-ink">
                    Share {character.name}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink/65">
                    Viewers can read the whole sheet and change <strong className="font-semibold text-ink">Hit Points only</strong>.
                    They cannot edit anything else.
                  </p>
                </div>
              </div>
              <button type="button" className="icon-btn -mr-1 -mt-1" onClick={onClose} aria-label="Close share dialog">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 px-5 py-5 sm:px-6">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-crimson/15 bg-crimson-soft/40 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-ink">Sharing is {enabled ? 'on' : 'off'}</p>
                  <p className="text-xs leading-relaxed text-ink/60">
                    {enabled ? 'Anyone with the link can view the sheet and update HP.' : 'Only you can open this character.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label="Enable sharing"
                  disabled={busy !== null}
                  onClick={() => void apply(!enabled, false)}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                    enabled ? 'border-crimson-dark bg-crimson' : 'border-stone-300 bg-stone-200'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-7' : 'translate-x-1'}`}
                  />
                </button>
              </div>

              {enabled ? (
                <div>
                  <label htmlFor="share-url" className="sheet-label mb-1.5 block">Share link</label>
                  <div className="flex gap-2">
                    <input
                      id="share-url"
                      ref={inputRef}
                      readOnly
                      value={shareUrl}
                      onFocus={(event) => event.currentTarget.select()}
                      className="field min-w-0 flex-1 font-mono text-xs"
                    />
                    <button type="button" onClick={() => void copyLink()} className="btn btn-crimson min-h-10 shrink-0 px-3">
                      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <button
                      type="button"
                      onClick={() => void apply(true, true)}
                      disabled={busy !== null}
                      className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-crimson-dark underline-offset-2 hover:underline disabled:opacity-50"
                    >
                      {busy === 'regenerate' ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                      Create a new link
                    </button>
                    <span className="text-xs text-ink/50">The old link stops working right away.</span>
                  </div>
                </div>
              ) : null}

              {demo ? (
                <p className="rounded-md border border-amber-300/50 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
                  Demo mode: share links work between tabs in this browser. Add Supabase keys to share across devices.
                </p>
              ) : null}

              {error ? (
                <p role="alert" className="rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2.5 text-sm text-crimson-ink">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                {enabled ? (
                  <button
                    type="button"
                    onClick={() => void apply(false, false)}
                    disabled={busy !== null}
                    className="btn btn-outline min-h-10 text-crimson-dark"
                  >
                    {busy === 'revoke' ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    Turn off sharing
                  </button>
                ) : null}
                <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
