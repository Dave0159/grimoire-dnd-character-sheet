'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Dices,
  FileUp,
  Heart,
  LogOut,
  Plus,
  Share2,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Portrait } from '@/components/Portrait';
import { ShareModal } from '@/components/ShareModal';
import {
  createCharacter,
  deleteCharacter,
  getCurrentUser,
  isDemoMode,
  listCharacters,
  signOut,
  type AppUser,
} from '@/lib/backend';
import { sampleCharacter } from '@/lib/sample';
import type { Character } from '@/lib/types';

type BusyKind = 'blank' | 'sample' | null;

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AppUser | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<BusyKind>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<Character | null>(null);
  const [toast, setToast] = useState('');
  const demo = isDemoMode();

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await getCurrentUser();
        if (!active) return;
        if (!current) {
          router.replace('/login');
          return;
        }
        setUser(current);
        const rows = await listCharacters();
        if (active) setCharacters(rows);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load your characters.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  async function create(kind: Exclude<BusyKind, null>) {
    setBusy(kind);
    setError('');
    try {
      const draft = kind === 'sample' ? sampleCharacter() : {};
      const saved = await createCharacter(draft);
      router.push(`/characters/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the character.');
      setBusy(null);
    }
  }

  async function remove(character: Character) {
    const ok = window.confirm(`Delete “${character.name}”? This cannot be undone.`);
    if (!ok) return;
    setDeletingId(character.id);
    setError('');
    try {
      await deleteCharacter(character.id);
      setCharacters((rows) => rows.filter((row) => row.id !== character.id));
      notify('Character deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the character.');
    } finally {
      setDeletingId(null);
    }
  }

  async function logout() {
    await signOut();
    router.replace('/login');
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-ink/65" role="status" aria-live="polite">
          <Dices className="h-8 w-8 animate-pulse text-crimson" aria-hidden="true" />
          <p className="text-sm font-medium">Opening your character folio…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-charcoal text-stone-100 shadow-lg shadow-black/15">
        <div className="mx-auto flex min-h-16 max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Grimoire dashboard">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-crimson-dark">
              <Dices className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-base font-semibold tracking-[0.2em] text-white">GRIMOIRE</span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">Character folio</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {demo ? (
              <span className="hidden rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-200 sm:inline-flex">
                Demo mode
              </span>
            ) : null}
            <span className="hidden max-w-[220px] truncate text-xs text-stone-400 md:inline" title={user?.email}>
              {user?.email}
            </span>
            <button type="button" onClick={() => void logout()} className="btn btn-dark min-h-9 px-2.5 text-[10px]">
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-crimson-dark">Your characters</p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              Choose your next adventurer
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink/65 sm:text-base">
              Open a sheet to track combat, spells, and conditions. Share a live link with your DM while only Hit
              Points stay editable.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:justify-end">
            <button type="button" onClick={() => void create('blank')} disabled={busy !== null} className="btn btn-crimson min-h-11">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Blank Sheet
            </button>
            <button type="button" onClick={() => void create('sample')} disabled={busy !== null} className="btn btn-outline min-h-11 bg-white">
              {busy === 'sample' ? <Sparkles className="h-4 w-4 animate-pulse" aria-hidden="true" /> : <Dices className="h-4 w-4" aria-hidden="true" />}
              Try Sample Character
            </button>
            <Link href="/import" className="btn btn-outline min-h-11 bg-white">
              <FileUp className="h-4 w-4" aria-hidden="true" />
              Upload PDF Sheet
            </Link>
          </div>
        </section>

        {error ? (
          <div role="alert" className="mt-6 rounded-lg border border-crimson/25 bg-crimson-soft px-4 py-3 text-sm text-crimson-ink">
            {error}
          </div>
        ) : null}

        <div className="mt-8 flex items-center gap-3">
          <h2 className="section-title">Characters</h2>
          <span className="h-px flex-1 bg-crimson/15" />
          <span className="text-xs font-medium text-ink/50">
            {characters.length} {characters.length === 1 ? 'sheet' : 'sheets'}
          </span>
        </div>

        {characters.length === 0 ? (
          <div className="mx-auto mt-8 max-w-xl ornate">
            <div className="ornate-inner">
              <div className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-crimson-soft text-crimson-dark">
                  <Shield className="h-8 w-8" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-semibold text-ink">Your folio is empty</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/65">
                  Start with a blank sheet, load the Level 4 Goliath sample, or import a PDF character sheet. You can
                  rename and adjust everything later.
                </p>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={() => void create('sample')} disabled={busy !== null} className="btn btn-crimson min-h-11">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Try the sample
                  </button>
                  <button type="button" onClick={() => void create('blank')} disabled={busy !== null} className="btn btn-outline min-h-11">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Start blank
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <ul className="mt-6 grid list-none grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {characters.map((character) => (
              <li key={character.id}>
                <article className="ornate h-full">
                  <div className="ornate-inner flex h-full flex-col">
                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <div className="flex items-start gap-4">
                        <Portrait name={character.name} src={character.portrait_url} size="md" />
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/characters/${character.id}`}
                            className="block truncate font-display text-xl font-semibold leading-tight text-ink underline-offset-4 hover:text-crimson-dark hover:underline"
                          >
                            {character.name}
                          </Link>
                          <p className="mt-1 line-clamp-2 text-sm text-ink/60">{character.subtitle}</p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <span className="chip border-crimson/30 bg-crimson text-white">
                              <Heart className="h-3 w-3" aria-hidden="true" />
                              HP {character.current_hp}/{character.max_hp}
                            </span>
                            <span className="chip border-stone-200 bg-stone-50 text-ink/65">LVL {character.level}</span>
                          </div>
                        </div>
                      </div>

                      <dl className="mt-5 grid grid-cols-3 gap-2 rounded-lg border border-crimson/10 bg-[#fbf6ec] p-3 text-center">
                        <div>
                          <dt className="sheet-label">Armor Class</dt>
                          <dd className="mt-0.5 text-lg font-bold text-ink">{character.ac}</dd>
                        </div>
                        <div className="border-x border-crimson/10">
                          <dt className="sheet-label">Speed</dt>
                          <dd className="mt-0.5 text-lg font-bold text-ink">{character.speed} ft.</dd>
                        </div>
                        <div>
                          <dt className="sheet-label">Prof. Bonus</dt>
                          <dd className="mt-0.5 text-lg font-bold text-ink">+{character.proficiency_bonus}</dd>
                        </div>
                      </dl>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/45">
                        <span>Updated {formatDate(character.updated_at)}</span>
                        {character.share_enabled ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                            Sharing on
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-crimson/10 bg-[#fdf8f0] px-4 py-3 sm:px-5">
                      <Link href={`/characters/${character.id}`} className="btn btn-crimson min-h-10 flex-1">
                        Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button type="button" onClick={() => setShareTarget(character)} className="btn btn-outline min-h-10">
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Share
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(character)}
                        disabled={deletingId === character.id}
                        className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
                        aria-label={`Delete ${character.name}`}
                        title="Delete character"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}

        <footer className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-crimson/10 pt-5 text-xs text-ink/45 sm:flex-row">
          <span>Grimoire · D&amp;D 5e (2024) digital character sheet</span>
          <span>{demo ? 'Local demo mode — data stays in this browser.' : 'Owner data is protected by Supabase Row Level Security.'}</span>
        </footer>
      </main>

      {shareTarget ? (
        <ShareModal
          character={shareTarget}
          onClose={() => setShareTarget(null)}
          onUpdated={(share) => {
            setCharacters((rows) => rows.map((row) => (row.id === shareTarget.id ? { ...row, ...share } : row)));
            setShareTarget((current) => (current ? { ...current, ...share } : current));
          }}
          onToast={(message) => notify(message)}
        />
      ) : null}

      {toast ? (
        <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-[90] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-pop-in rounded-full bg-charcoal px-4 py-2.5 text-sm font-medium text-white shadow-xl">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
