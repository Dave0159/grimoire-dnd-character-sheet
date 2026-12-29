'use client';

import { useMemo, useState } from 'react';
import { BookOpenText, Diamond, Plus, Search, Settings2, Sparkles } from 'lucide-react';
import { ABILITY_KEYS, clamp, formatMod, ordinal, spellBadge, spellStats } from '@/lib/dnd';
import type { Character, Spell } from '@/lib/types';
import { ITEM_LABELS } from '@/lib/items';
import { EmptyHint } from './SheetBits';
import { RulesetBadge } from './RulesetBits';
import type { TabProps } from './tabTypes';

function shortTime(value: string): string {
  return value
    .replace(/\b1 bonus action\b/i, '1BA')
    .replace(/\b1 reaction\b/i, '1R')
    .replace(/\b1 action\b/i, '1A')
    .replace(/\bbonus action\b/i, 'BA')
    .replace(/\breaction\b/i, 'R')
    .replace(/\baction\b/i, 'A');
}

function shortDuration(value: string): string {
  return value
    .replace(/^Concentration,\s*up to\s*/i, 'C: ')
    .replace(/^Concentration\b/i, 'C:')
    .replace(/\bInstantaneous\b/i, 'Instant')
    .replace(/\bseconds?\b/i, 's')
    .replace(/\bminutes?\b/i, 'm')
    .replace(/\bhours?\b/i, 'h')
    .replace(/\brounds?\b/i, 'r')
    .replace(/\bup to\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function componentLetters(components: string): string {
  const letters = components.toUpperCase().match(/\b[VSM]\b/g);
  if (letters && letters.length) return letters.join('/');
  return components.replace(/\s+/g, '').replace(/,/g, '/');
}

function spellNotes(spell: Spell): string {
  const parts: string[] = [];
  const duration = shortDuration(spell.duration);
  if (duration) parts.push(duration);
  if (spell.components) parts.push(componentLetters(spell.components));
  if (spell.ritual) parts.push('Ritual');
  return parts.join(', ') || '—';
}

function hitOrDc(character: Character, spell: Spell): string {
  const stats = spellStats(character);
  if (spell.attackBonus != null) return formatMod(spell.attackBonus);
  if (spell.saveDc != null) return `DC ${spell.saveDc}`;
  if (spell.roll === 'attack') return formatMod(stats.attack);
  if (spell.roll === 'save') return `DC ${stats.dc}`;
  return '—';
}

function SpellBadge({ spell }: { spell: Spell }) {
  const label = spellBadge(spell);
  const cls =
    label === 'AT WILL'
      ? 'border-stone-200 bg-stone-50 text-ink/50'
      : label === 'CAST'
        ? 'border-amber-300 bg-amber-50 text-amber-800'
        : 'border-crimson/25 bg-crimson-soft text-crimson-dark';
  const title =
    label === 'AT WILL'
      ? 'Cantrip: cast at will without a spell slot.'
      : label === 'CAST'
        ? 'Cast without a spell slot.'
        : 'Uses a spell slot when cast.';
  return (
    <span className={`chip !px-1.5 !py-0 !text-[8px] !tracking-[0.06em] ${cls}`} title={title}>
      {label}
    </span>
  );
}

export function SpellsTab({ character, readOnly, onOpen, onManage, onChange, onOpenSpellLibrary, onCreateHomebrewSpell }: TabProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const stats = spellStats(character);
  const { pact, slots, items } = character.spells;

  const levelOptions = useMemo(() => {
    const levels = [...new Set(items.map((spell) => spell.level))].sort((a, b) => a - b);
    return levels;
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((spell) => {
      if (filter === 'pact' && spell.level !== pact.level) return false;
      if (filter !== 'all' && filter !== 'pact' && spell.level !== Number(filter)) return false;
      if (!needle) return true;
      const haystack = [
        spell.name,
        spell.school,
        spell.castingTime,
        spell.range,
        spell.damage,
        spell.damageType,
        spell.description,
        spell.source,
        ...(spell.classes ?? []),
        ...spell.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [items, query, filter, pact.level]);

  const grouped = useMemo(() => {
    const map = new Map<number, Spell[]>();
    for (const spell of filtered) {
      const list = map.get(spell.level) ?? [];
      list.push(spell);
      map.set(spell.level, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtered]);

  function usedFor(level: number): number {
    return slots.find((slot) => slot.level === level)?.used ?? 0;
  }

  function setNonPactUsed(level: number, used: number) {
    if (readOnly) return;
    onChange((previous) => ({
      ...previous,
      spells: {
        ...previous.spells,
        slots: previous.spells.slots.map((slot) =>
          slot.level === level ? { ...slot, used: clamp(used, 0, slot.max) } : slot,
        ),
      },
    }));
  }

  function setPactUsed(used: number) {
    if (readOnly) return;
    onChange((previous) => ({
      ...previous,
      spells: {
        ...previous.spells,
        pact: { ...previous.spells.pact, used: clamp(used, 0, previous.spells.pact.max) },
      },
    }));
  }

  function togglePact() {
    if (readOnly) return;
    onChange((previous) => ({
      ...previous,
      spells: {
        ...previous.spells,
        pact: { ...previous.spells.pact, enabled: !previous.spells.pact.enabled },
      },
    }));
  }

  function slotBoxes(level: number, max: number, used: number, isPact: boolean, setUsed: (used: number) => void) {
    const available = Math.max(0, max - used);
    return (
      <span className="inline-flex items-center gap-0.5" role="group" aria-label={`${isPact ? 'Pact' : `Level ${level}`} spell slots`}>
        {Array.from({ length: max }, (_, index) => {
          const isAvailable = index < available;
          const label = `${isPact ? 'Pact' : `Level ${level}`} spell slot ${index + 1} of ${max}, ${isAvailable ? 'available. Tap to spend' : 'spent. Tap to recover'}`;
          const visual = (
            <span
              className={`block h-3.5 w-3.5 border-2 border-crimson ${isPact ? 'rotate-45 rounded-[2px]' : 'rounded-[3px]'} ${
                isAvailable ? 'bg-crimson' : 'bg-transparent'
              }`}
            />
          );
          if (readOnly) {
            return (
              <span key={index} role="img" aria-label={label} title={label} className="flex h-6 w-6 items-center justify-center">
                {visual}
              </span>
            );
          }
          return (
            <button
              key={index}
              type="button"
              role="checkbox"
              aria-checked={isAvailable}
              aria-label={label}
              title={label}
              onClick={() => setUsed(isAvailable ? used + 1 : used - 1)}
              className="flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-crimson-soft"
            >
              {visual}
            </button>
          );
        })}
      </span>
    );
  }

  function pactToggle() {
    const checked = pact.enabled;
    const label = `Pact Magic for level ${pact.level} spells: ${checked ? 'enabled' : 'disabled'}`;
    if (readOnly) {
      return (
        <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/55" title={label}>
          <span
            role="img"
            aria-label={label}
            className={`flex h-4 w-4 items-center justify-center rounded-[3px] border-2 border-crimson ${checked ? 'bg-crimson' : 'bg-transparent'}`}
          >
            {checked ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
          </span>
          Pact
        </span>
      );
    }
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        title="Toggle Pact Magic slots for this spell level. Warlock Pact Magic slots return on a Short Rest."
        onClick={togglePact}
        className="inline-flex min-h-7 items-center gap-1 rounded px-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/60 hover:bg-crimson-soft"
      >
        <span className={`flex h-4 w-4 items-center justify-center rounded-[3px] border-2 border-crimson ${checked ? 'bg-crimson' : 'bg-transparent'}`}>
          {checked ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
        </span>
        Pact
      </button>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" aria-label="Spellcasting stats">
          {[
            ['Modifier', formatMod(stats.modifier), ABILITY_KEYS.includes(stats.ability) ? stats.ability.toUpperCase() : ''],
            ['Spell Attack', formatMod(stats.attack), ''],
            ['Save DC', String(stats.dc), ''],
          ].map(([label, value, hint]) => (
            <div key={label} className="min-w-[72px] rounded-md border border-crimson/15 bg-[#fbf6ec] px-2.5 py-1.5 text-center">
              <span className="block text-base font-extrabold leading-tight text-ink">{value}</span>
              <span className="block text-[8px] font-bold uppercase tracking-[0.1em] text-ink/45">
                {label}
                {hint ? ` · ${hint}` : ''}
              </span>
            </div>
          ))}
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-1.5">
            {onOpenSpellLibrary ? (
              <button type="button" onClick={onOpenSpellLibrary} className="btn btn-outline btn-sm min-h-8 px-2.5" title="Open the Akashic Record spell library">
                <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                Akashic Record
              </button>
            ) : null}
            {onCreateHomebrewSpell ? (
              <button type="button" onClick={onCreateHomebrewSpell} className="btn btn-outline btn-sm min-h-8 px-2.5" title="Create a homebrew spell and share it with other users">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Homebrew
              </button>
            ) : null}
            <button type="button" onClick={() => onManage('spell')} className="btn btn-outline btn-sm min-h-8 px-2.5">
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              {ITEM_LABELS.spell.manage}
            </button>
          </div>
        ) : null}
      </div>

      <div className="relative">
        <label htmlFor="spell-search" className="sr-only">
          Search spells
        </label>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
        <input
          id="spell-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search spell names, casting times, damage types, or tags"
          className="field min-h-10 pl-9 text-sm"
        />
      </div>

      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-2" role="group" aria-label="Filter spells">
        <button
          type="button"
          onClick={() => setFilter('all')}
          aria-pressed={filter === 'all'}
          className={`min-h-8 shrink-0 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
            filter === 'all' ? 'border-crimson bg-crimson text-white' : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
          }`}
        >
          All
        </button>
        {levelOptions.map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setFilter(String(level))}
            aria-pressed={filter === String(level)}
            className={`min-h-8 shrink-0 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
              filter === String(level) ? 'border-crimson bg-crimson text-white' : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
            }`}
          >
            {level === 0 ? '-0-' : ordinal(level)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilter('pact')}
          aria-pressed={filter === 'pact'}
          title="Show spells at your Pact Magic level"
          className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
            filter === 'pact' ? 'border-crimson bg-crimson text-white' : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
          }`}
        >
          <Diamond className="h-3 w-3" aria-hidden="true" />
          Pact
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyHint>
          {readOnly ? 'No spells are listed on this sheet.' : 'No spells yet. Use Manage Spells to add cantrips and leveled spells.'}
        </EmptyHint>
      ) : grouped.length === 0 ? (
        <EmptyHint>No spells match your search or filter.</EmptyHint>
      ) : (
        grouped.map(([level, spells]) => {
          const isPactHere = level > 0 && level === pact.level;
          const pactActiveHere = isPactHere && pact.enabled;
          const regular = slots.find((slot) => slot.level === level);
          const regularMax = regular?.max ?? 0;
          return (
            <section key={level} aria-label={level === 0 ? 'Cantrips' : `${ordinal(level)} level spells`} className="mt-3 first:mt-1">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-crimson/15 pb-1.5">
                <h3 className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-crimson-dark">
                  {level === 0 ? 'Cantrip' : `${ordinal(level)} Level`}
                  <span className="font-semibold tracking-normal text-ink/35">({spells.length})</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {isPactHere ? pactToggle() : null}
                  {pactActiveHere && pact.max > 0 ? slotBoxes(level, pact.max, pact.used, true, setPactUsed) : null}
                  {!pactActiveHere && regularMax > 0 ? slotBoxes(level, regularMax, usedFor(level), false, (used) => setNonPactUsed(level, used)) : null}
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-crimson/10">
                <table className="w-full min-w-[660px] table-fixed border-collapse text-left md:min-w-0">
                  <caption className="sr-only">{level === 0 ? 'Cantrips' : `${ordinal(level)} level spells`}. Select a name to open details.</caption>
                  <colgroup>
                    <col className="w-[29%]" />
                    <col className="w-[12%]" />
                    <col className="w-[11%]" />
                    <col className="w-[11%]" />
                    <col className="w-[20%]" />
                    <col className="w-[17%]" />
                  </colgroup>
                  <thead>
                    <tr className="bg-[#fbf6ec]">
                      {['Name', 'Time', 'Range', 'Hit / DC', 'Effect', 'Notes'].map((heading) => (
                        <th key={heading} scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.08em] text-ink/45">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-crimson/[0.08]">
                    {spells.map((spell) => (
                      <tr
                        key={spell.id}
                        onClick={() => onOpen('spell', spell.id)}
                        className="cursor-pointer align-top transition-colors hover:bg-crimson-soft/40"
                      >
                        <td className="px-1.5 py-2 align-top">
                          <SpellBadge spell={spell} />
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpen('spell', spell.id);
                            }}
                            className="mt-1 flex items-start gap-1 break-words text-left font-display text-[13px] font-semibold leading-snug text-crimson-dark underline-offset-2 hover:underline"
                          >
                            <Sparkles className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="break-words">{spell.name}</span>
                          </button>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1 break-words text-[10px] leading-snug text-ink/45">
                            {spell.homebrew ? (
                              <span className="chip border-crimson/30 bg-crimson-soft !px-1.5 !py-0 !text-[8px] !tracking-[0.06em] text-crimson-dark" title="Homebrew spell">
                                HOMEBREW
                              </span>
                            ) : null}
                            <RulesetBadge ruleset={spell.ruleset} />
                            <span>{[spell.school || null, spell.source || null].filter(Boolean).join(' · ') || '—'}</span>
                          </p>
                        </td>
                        <td className="break-words px-1.5 py-2 align-top text-[11px] leading-snug text-ink/70" title={spell.castingTime}>
                          {shortTime(spell.castingTime) || '—'}
                        </td>
                        <td className="break-words px-1.5 py-2 align-top text-[11px] leading-snug text-ink/70">{spell.range || '—'}</td>
                        <td className="whitespace-nowrap px-1.5 py-2 align-top text-xs font-extrabold text-ink">{hitOrDc(character, spell)}</td>
                        <td className="px-1.5 py-2 align-top">
                          {spell.damage ? (
                            <>
                              <span className="whitespace-nowrap text-xs font-bold text-ink">{spell.damage}</span>
                              {spell.damageType ? <p className="mt-0.5 break-words text-[10px] leading-snug text-ink/45">{spell.damageType}</p> : null}
                            </>
                          ) : (
                            <span className="text-xs text-ink/35">—</span>
                          )}
                        </td>
                        <td className="break-words px-1.5 py-2 align-top text-[10px] leading-snug text-ink/60" title={spellNotes(spell)}>
                          {spellNotes(spell)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
