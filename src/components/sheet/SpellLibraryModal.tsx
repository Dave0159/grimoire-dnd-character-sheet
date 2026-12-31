'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { getCurrentUser, listSpellLibrary } from '@/lib/backend';
import {
  SPELL_CLASSES,
  characterClasses,
  matchesClassFilter,
  toCharacterSpell,
} from '@/lib/spell-library';
import type { Character, Spell, SpellLibraryEntry } from '@/lib/types';
import { EmptyHint } from './SheetBits';
import { ModalShell } from './ModalShell';

interface Props {
  character: Character;
  /** Bump this number to reload the library after a homebrew spell is saved or deleted. */
  refreshKey: number;
  onClose: () => void;
  onAdd: (spell: Spell) => void;
  onEdit: (entry: SpellLibraryEntry) => void;
  onDelete: (entry: SpellLibraryEntry) => Promise<void>;
  onCreate: () => void;
}

const LEVEL_FILTERS = [
  { value: 'all', label: 'All levels' },
  { value: '0', label: 'Cantrip' },
  ...Array.from({ length: 9 }, (_, index) => ({ value: String(index + 1), label: `Level ${index + 1}` })),
];

const PAGE_SIZE = 40;

function entryLevelLabel(level: number): string {
  return level === 0 ? 'Cantrip' : `Level ${level}`;
}

export function SpellLibraryModal({ character, refreshKey, onClose, onAdd, onEdit, onDelete, onCreate }: Props) {
  const [entries, setEntries] = useState<SpellLibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [myClass] = useState(() => characterClasses(character.spells.className || character.class_line)[0] ?? 'all');
  const [classFilter, setClassFilter] = useState<string>(() => characterClasses(character.spells.className || character.class_line)[0] ?? 'all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'phb' | 'homebrew'>('all');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [library, user] = await Promise.all([listSpellLibrary(), getCurrentUser()]);
        if (!active) return;
        setEntries(library);
        setUserId(user?.id ?? null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load the Akashic Record.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [query, classFilter, levelFilter, sourceFilter]);

  const sheetKeys = useMemo(() => {
    const ids = new Set<string>();
    const names = new Set<string>();
    for (const spell of character.spells.items) {
      if (spell.libraryId) ids.add(spell.libraryId);
      names.add(`${spell.level}:${spell.name.trim().toLowerCase()}`);
    }
    return { ids, names };
  }, [character.spells.items]);

  function isAdded(entry: SpellLibraryEntry): boolean {
    return sheetKeys.ids.has(entry.id) || sheetKeys.names.has(`${entry.level}:${entry.name.trim().toLowerCase()}`);
  }

  const classCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const name of SPELL_CLASSES) {
      counts.set(name, entries.filter((entry) => matchesClassFilter(entry, name)).length);
    }
    return counts;
  }, [entries]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .filter((entry) => {
        if (!matchesClassFilter(entry, classFilter)) return false;
        if (levelFilter !== 'all' && entry.level !== Number(levelFilter)) return false;
        if (sourceFilter === 'homebrew' && !entry.homebrew) return false;
        if (sourceFilter === 'phb' && entry.homebrew) return false;
        if (!needle) return true;
        const haystack = [
          entry.name,
          entry.school,
          entry.source,
          entry.description,
          ...entry.classes,
          ...entry.modifiers.map((modifier) => `${modifier.type} ${modifier.subtype}`),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  }, [entries, query, classFilter, levelFilter, sourceFilter]);

  async function handleDelete(entry: SpellLibraryEntry) {
    const ok = window.confirm(`Delete the homebrew spell "${entry.name}" from the Akashic Record? Sheets that already added it keep their copy.`);
    if (!ok) return;
    setBusyId(entry.id);
    setError('');
    try {
      await onDelete(entry);
      setEntries((previous) => previous.filter((item) => item.id !== entry.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the homebrew spell.');
    } finally {
      setBusyId('');
    }
  }

  const homebrewCount = entries.filter((entry) => entry.homebrew).length;
  const bookCount = entries.length - homebrewCount;

  return (
    <ModalShell
      eyebrow="Owner tools · Akashic Record"
      title="Akashic Record"
      icon={<BookOpenText className="h-4 w-4" aria-hidden="true" />}
      onClose={onClose}
      maxWidth="xl"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="max-w-xl text-[11px] leading-relaxed text-ink/50">
            Spells are grouped by class. The Akashic Record holds the core lists — PHB 2024 and Xanathar&apos;s Guide to Everything
            (2014 and 2024), {bookCount} spells — and {homebrewCount} homebrew {homebrewCount === 1 ? 'spell' : 'spells'} shared by users.
            Added spells appear in the PDF import review too.
          </p>
          <button type="button" onClick={onCreate} className="btn btn-crimson btn-sm min-h-9 shrink-0">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Homebrew spell
          </button>
        </div>

        <div className="relative">
          <label htmlFor="library-search" className="sr-only">
            Search the Akashic Record
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
          <input
            id="library-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search spell names, damage types, or rules text"
            className="field min-h-10 pl-9 text-sm"
          />
        </div>

        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by class">
          {[{ key: 'all', label: 'All classes' }, ...SPELL_CLASSES.map((name) => ({ key: name, label: name }))].map((item) => {
            const active = classFilter === item.key;
            const count = item.key === 'all' ? entries.length : classCounts.get(item.key) ?? 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setClassFilter(item.key)}
                aria-pressed={active}
                className={`min-h-8 shrink-0 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
                  active ? 'border-crimson bg-crimson text-white' : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
                }`}
              >
                {item.label}
                {item.key === myClass && myClass !== 'all' && !active ? ' · yours' : ''} <span className={active ? 'text-white/70' : 'text-ink/35'}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:max-w-md">
          <div>
            <label htmlFor="library-level" className="sheet-label mb-1 block">
              Level
            </label>
            <select id="library-level" value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)} className="field min-h-10 text-sm">
              {LEVEL_FILTERS.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="library-source" className="sheet-label mb-1 block">
              Source
            </label>
            <select id="library-source" value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value as 'all' | 'phb' | 'homebrew')} className="field min-h-10 text-sm">
              <option value="all">All sources</option>
              <option value="phb">PHB + Xanathar&apos;s only</option>
              <option value="homebrew">Homebrew only</option>
            </select>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2.5 text-sm text-crimson-ink">
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="py-6 text-center text-sm text-ink/45">Loading the Akashic Record…</p>
        ) : filtered.length === 0 ? (
          <EmptyHint>{entries.length === 0 ? 'The Akashic Record is empty.' : 'No spells match these filters. Try another class, level, or search word.'}</EmptyHint>
        ) : (
          <>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/40" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? 'spell' : 'spells'}
              {classFilter !== 'all' ? ` · ${classFilter}` : ''}
            </p>
            <ul className="divide-y divide-crimson/10 rounded-lg border border-crimson/12">
              {filtered.slice(0, visible).map((entry) => {
                const added = isAdded(entry);
                const mine = entry.homebrew && !!userId && entry.owner_id === userId;
                return (
                  <li key={entry.id} className="flex flex-wrap items-start gap-2 px-3 py-2.5 sm:flex-nowrap">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="break-words text-sm font-semibold text-ink">
                          {entry.name}
                          {entry.homebrew && entry.version ? <span className="ml-1 text-[11px] font-normal text-ink/45">v{entry.version}</span> : null}
                        </p>
                        {entry.homebrew ? (
                          <span className="chip border-crimson/30 bg-crimson-soft !px-1.5 !py-0 !text-[8px] !tracking-[0.08em] text-crimson-dark" title="Homebrew spell shared by a user">
                            HOMEBREW
                          </span>
                        ) : null}
                        {entry.ritual ? (
                          <span className="chip border-stone-200 bg-stone-50 !px-1.5 !py-0 !text-[8px] !tracking-[0.08em] text-ink/50">RITUAL</span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 break-words text-[11px] leading-snug text-ink/50">
                        {[entryLevelLabel(entry.level), entry.school, entry.classes.join(', ') || 'No class', entry.homebrew ? 'Homebrew' : entry.source].join(' · ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {mine ? (
                        <>
                          <button type="button" className="icon-btn" onClick={() => onEdit(entry)} aria-label={`Edit homebrew spell ${entry.name}`} title="Edit homebrew spell">
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
                            onClick={() => void handleDelete(entry)}
                            disabled={busyId === entry.id}
                            aria-label={`Delete homebrew spell ${entry.name}`}
                            title="Delete homebrew spell"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        disabled={added}
                        onClick={() => onAdd(toCharacterSpell(entry))}
                        className={`inline-flex min-h-8 items-center gap-1 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
                          added
                            ? 'cursor-default border-stone-200 bg-stone-50 text-ink/35'
                            : 'border-crimson bg-white text-crimson-dark hover:bg-crimson hover:text-white'
                        }`}
                        aria-label={added ? `${entry.name} is already on this sheet` : `Add ${entry.name} to this sheet`}
                      >
                        {added ? <Check className="h-3 w-3" aria-hidden="true" /> : <Plus className="h-3 w-3" aria-hidden="true" />}
                        {added ? 'Added' : 'Add'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {filtered.length > visible ? (
              <div className="text-center">
                <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="btn btn-outline btn-sm min-h-9">
                  Show more ({filtered.length - visible} left)
                </button>
              </div>
            ) : null}
          </>
        )}

        <div className="flex justify-end border-t border-crimson/10 pt-4">
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
            Close
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
