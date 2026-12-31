'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { listSpellLibrary } from '@/lib/backend';
import type { Spell, SpellLibraryEntry } from '@/lib/types';
import { spellFromLibrary, spellListClass, spellPickerEntries, type SpellGrantSpec } from '@/lib/builder/spells';
import { Accordion } from './BuilderBits';

/** One shared library load for every picker on the page. */
let libraryPromise: Promise<SpellLibraryEntry[]> | null = null;
function loadLibrary(): Promise<SpellLibraryEntry[]> {
  if (!libraryPromise) {
    libraryPromise = listSpellLibrary().catch((error) => {
      libraryPromise = null;
      throw error;
    });
  }
  return libraryPromise;
}

interface Props {
  spec: SpellGrantSpec;
  picks: Spell[];
  /** Class picked for a grant that lets the player choose the list (e.g. Magic Initiate). */
  chosenClass: string | null;
  onChange: (picks: Spell[]) => void;
  onClassChange: (className: string) => void;
  defaultOpen?: boolean;
}

function spellKey(spell: { name: string; level: number }): string {
  return `${spell.level}:${spell.name.trim().toLowerCase()}`;
}

function levelLabel(level: number): string {
  return level === 0 ? 'Cantrips' : 'Level 1 Spells';
}

/**
 * Builder spell picker. Shows the Akashic Record spell list for the class that grants the
 * spells (e.g. Wizard for Magic Initiate (Wizard)) and stores the picks in the draft, so the
 * sheet has the chosen cantrips and spells as soon as the builder is saved.
 */
export function SpellPicker({ spec, picks, chosenClass, onChange, onClassChange, defaultOpen = false }: Props) {
  const [entries, setEntries] = useState<SpellLibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    loadLibrary()
      .then((list) => {
        if (active) setEntries(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load the spell list.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeClass = spec.className ?? spellListClass(chosenClass ?? '');
  const pickedKeys = useMemo(() => new Set(picks.map(spellKey)), [picks]);
  const cantripPicks = picks.filter((spell) => spell.level === 0);
  const leveledPicks = picks.filter((spell) => spell.level > 0);
  const needle = query.trim().toLowerCase();

  const sections = useMemo(
    () =>
      [0, 1].map((level) => {
        const options = activeClass
          ? spellPickerEntries(entries, activeClass, spec.ruleset, level).filter(
              (entry) =>
                !needle ||
                `${entry.name} ${entry.school} ${entry.source} ${entry.classes.join(' ')}`.toLowerCase().includes(needle),
            )
          : [];
        return { level, options };
      }),
    [entries, activeClass, spec.ruleset, needle],
  );

  function toggle(entry: SpellLibraryEntry) {
    const key = spellKey(entry);
    if (pickedKeys.has(key)) {
      onChange(picks.filter((spell) => spellKey(spell) !== key));
      return;
    }
    const list = entry.level === 0 ? cantripPicks : leveledPicks;
    const max = entry.level === 0 ? spec.cantripCount : spec.leveledCount;
    if (max > 0 && list.length >= max) return;
    onChange([...picks, spellFromLibrary(entry, spec, spec.ruleset)]);
  }

  const metaParts: string[] = [];
  if (activeClass) {
    metaParts.push(`${activeClass} spell list`);
    if (spec.cantripCount > 0) metaParts.push(`${cantripPicks.length}/${spec.cantripCount} cantrips`);
    else metaParts.push(`${cantripPicks.length} cantrips`);
    metaParts.push(
      spec.leveledCount > 0
        ? `${leveledPicks.length}/${spec.leveledCount} level 1`
        : `${leveledPicks.length} level 1 spells`,
    );
  } else {
    metaParts.push('Choose a spell list class');
  }

  return (
    <Accordion
      title={`Spells · ${spec.title}`}
      meta={metaParts.join(' · ')}
      defaultOpen={defaultOpen || picks.length > 0}
    >
      <p className="text-[12px] leading-relaxed text-ink/65">{spec.hint}</p>

      {!spec.className && spec.classOptions.length > 0 ? (
        <label htmlFor={`spell-class-${spec.key}`} className="mt-2 block sm:max-w-xs">
          <span className="sheet-label mb-1 block">Spell List Class</span>
          <select
            id={`spell-class-${spec.key}`}
            value={activeClass ?? ''}
            onChange={(event) => onClassChange(event.target.value)}
            className="field min-h-9 text-sm"
          >
            <option value="">— Choose —</option>
            {spec.classOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {picks.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Chosen spells">
          {picks.map((spell) => (
            <li key={spell.id} className="chip border-crimson/30 bg-crimson-soft text-crimson-dark">
              <span>
                {spell.name}
                {spell.level > 0 && spec.freeCastLeveled ? ' · 1/Long Rest free' : ''}
              </span>
              <button
                type="button"
                onClick={() => onChange(picks.filter((entry) => entry.id !== spell.id))}
                aria-label={`Remove ${spell.name}`}
                title={`Remove ${spell.name}`}
                className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-crimson hover:text-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {!activeClass ? (
        <p className="mt-3 rounded-md border border-dashed border-stone-300 bg-stone-50 px-3 py-2 text-[12px] text-ink/55">
          Choose a spell list class to see its cantrips and level 1 spells.
        </p>
      ) : (
        <>
          <div className="relative mt-3">
            <label htmlFor={`spell-search-${spec.key}`} className="sr-only">
              Search {activeClass} spells
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
            <input
              id={`spell-search-${spec.key}`}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${activeClass} cantrips and level 1 spells…`}
              className="field min-h-9 pl-9 text-sm"
              autoComplete="off"
            />
          </div>

          {error ? (
            <p role="alert" className="mt-2 rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2 text-[12px] text-crimson-ink">
              {error}
            </p>
          ) : null}

          {loading ? (
            <p className="mt-2 text-[12px] text-ink/50">Loading the spell list…</p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {sections.map(({ level, options }) => {
                const count = level === 0 ? cantripPicks.length : leveledPicks.length;
                const max = level === 0 ? spec.cantripCount : spec.leveledCount;
                const full = max > 0 && count >= max;
                return (
                  <div key={level}>
                    <p className="sheet-label mb-1 flex items-center justify-between gap-2">
                      <span>{levelLabel(level)}</span>
                      <span className="font-semibold normal-case tracking-normal text-ink/45">
                        {count}
                        {max > 0 ? ` / ${max}` : ''} chosen
                      </span>
                    </p>
                    {options.length === 0 ? (
                      <p className="rounded-md border border-dashed border-stone-300 bg-stone-50 px-3 py-2 text-[11px] text-ink/50">
                        {loading ? 'Loading…' : `No ${activeClass} ${level === 0 ? 'cantrips' : 'level 1 spells'} match.`}
                      </p>
                    ) : (
                      <ul className="max-h-60 divide-y divide-crimson/10 overflow-y-auto rounded-lg border border-crimson/12">
                        {options.map((entry) => {
                          const added = pickedKeys.has(spellKey(entry));
                          const disabled = !added && full;
                          return (
                            <li key={entry.id}>
                              <button
                                type="button"
                                onClick={() => toggle(entry)}
                                disabled={disabled}
                                aria-pressed={added}
                                aria-label={
                                  added
                                    ? `Remove ${entry.name}`
                                    : disabled
                                      ? `${entry.name} (maximum picked)`
                                      : `Add ${entry.name}`
                                }
                                className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs transition-colors ${
                                  added
                                    ? 'bg-crimson-soft/60 text-crimson-dark'
                                    : disabled
                                      ? 'cursor-not-allowed text-ink/30'
                                      : 'text-ink/80 hover:bg-stone-50'
                                }`}
                              >
                                {added ? (
                                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                                ) : (
                                  <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-semibold">{entry.name}</span>
                                  <span className="block truncate text-[10px] text-ink/45">
                                    {[entry.school, entry.source, entry.ritual ? 'Ritual' : null].filter(Boolean).join(' · ')}
                                  </span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {full ? (
                      <p className="mt-1 text-[10px] text-ink/45">Maximum picked. Remove one to choose another.</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Accordion>
  );
}
