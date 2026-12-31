'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Loader2, Search } from 'lucide-react';
import type { Trait, TraitChoice } from '@/data/dnd/types';
import { ABILITY_LABELS, ABILITY_SHORT } from '@/data/dnd/options';
import {
  availableChoiceOptions,
  choiceIsComplete,
  choiceRequiredCount,
  featAbilityPicks,
  featByKey,
  setChoiceSlot,
} from '@/lib/builder/logic';

/** Round blue "!" badge used on every card or step that still needs a manual pick. */
export function AttentionBadge({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-sky-700">
      <span
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-[12px] font-extrabold leading-none text-white"
        aria-hidden="true"
      >
        !
      </span>
      {label ? <span>{label}</span> : <span className="sr-only">Needs a choice</span>}
    </span>
  );
}

export function choiceCountLabel(choice: TraitChoice | undefined): string {
  const need = choiceRequiredCount(choice);
  if (!need) return '';
  return `${need} Choice${need === 1 ? '' : 's'}`;
}

/** Accordion card. A missing required pick gives it a blue border and the round "!" badge. */
export function Accordion({
  title,
  attention = false,
  meta,
  children,
  defaultOpen = false,
  level,
}: {
  title: string;
  attention?: boolean;
  meta?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  level?: number;
}) {
  const [open, setOpen] = useState(defaultOpen || attention);
  const wasAttention = useRef(attention);
  useEffect(() => {
    if (attention && !wasAttention.current) setOpen(true);
    wasAttention.current = attention;
  }, [attention]);

  return (
    <div className={`overflow-hidden rounded-lg border bg-white ${attention ? 'border-sky-400 ring-1 ring-sky-200' : 'border-stone-200'}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-stone-50 sm:px-4"
      >
        {attention ? <AttentionBadge /> : null}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-bold text-ink">
            {title}
            {level && level > 1 ? (
              <span className="rounded-full border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-ink/55">
                Level {level}
              </span>
            ) : null}
          </span>
          {meta ? <span className="mt-0.5 block text-[11px] font-medium text-ink/55">{meta}</span> : null}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink/45 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open ? <div className="border-t border-stone-200/80 px-3 py-3 sm:px-4">{children}</div> : null}
    </div>
  );
}

/**
 * Dropdown pickers for a TraitChoice.
 * Multi picks get one dropdown per slot; an option already chosen in another slot is
 * removed from the list, so duplicate picks cannot happen.
 */
export function ChoiceFields({
  choice,
  values,
  onChange,
  labelPrefix,
}: {
  choice: TraitChoice;
  values: string[];
  onChange: (next: string[]) => void;
  labelPrefix?: string;
}) {
  const slots = Math.max(1, choiceRequiredCount(choice));
  const selected = Array.from({ length: slots }, (_, index) => values[index] ?? '');
  const optionsAll = choice.options ?? [];

  return (
    <div className="space-y-2">
      {choice.help ? <p className="text-[11px] leading-relaxed text-ink/50">{choice.help}</p> : null}
      <div className={slots > 1 ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : 'grid grid-cols-1 gap-2'}>
        {selected.map((value, index) => {
          const options = availableChoiceOptions(choice, selected, index);
          const id = `${labelPrefix ?? choice.id}-slot-${index}`;
          return (
            <label key={id} htmlFor={id} className="block">
              <span className="sheet-label mb-1 block">
                {choice.label}
                {slots > 1 ? ` ${index + 1}` : ''}
                {choice.required ? '' : ' (optional)'}
              </span>
              <select
                id={id}
                value={value}
                onChange={(event) => onChange(setChoiceSlot(selected, index, event.target.value, slots))}
                className="field min-h-9 text-sm"
              >
                <option value="">— Choose —</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
                {/* Keep an unknown saved value visible instead of silently clearing it. */}
                {value && !optionsAll.some((option) => option.value === value) ? <option value={value}>{value}</option> : null}
              </select>
            </label>
          );
        })}
      </div>
      {selected.some(Boolean) ? (
        <ul className="space-y-1 rounded-md bg-stone-50 px-3 py-2 text-[11px] leading-relaxed text-ink/65">
          {selected.map((value, index) => {
            if (!value) return null;
            const option = optionsAll.find((entry) => entry.value === value);
            if (!option?.description) return null;
            return (
              <li key={`${value}-${index}`}>
                <span className="font-bold text-ink/80">{option.label}:</span> {option.description}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** One trait/feature as an accordion card with its choice dropdowns. */
export function TraitAccordion({
  trait,
  values,
  onChange,
  featAbilities = [],
  onFeatAbilitiesChange,
  defaultOpen = false,
  readOnly = false,
  ownerLabel,
}: {
  trait: Trait;
  values: string[];
  onChange: (next: string[]) => void;
  /** Ability score increase picks of the feat chosen in an ASI feat menu. */
  featAbilities?: string[];
  onFeatAbilitiesChange?: (next: string[]) => void;
  defaultOpen?: boolean;
  readOnly?: boolean;
  ownerLabel?: string;
}) {
  const choice = trait.choice;
  const complete = choiceIsComplete(choice, values);
  const attention = !readOnly && !!choice?.required && !complete;
  // Ability Score Improvement features carry a feat menu (choice id "asi-feat").
  const isAsiFeat = choice?.id === 'asi-feat';
  const pickedFeat = isAsiFeat ? featByKey(values[0]) : null;
  const featPicks = pickedFeat ? featAbilityPicks(pickedFeat) : 0;
  const abilitySlots = Array.from({ length: featPicks }, (_, index) => featAbilities[index] ?? '');
  const meta = choice
    ? isAsiFeat
      ? `${pickedFeat ? pickedFeat.name : 'Choose a feat'} · optional`
      : `${choiceCountLabel(choice)}${choice.required ? '' : ' · optional'}`
    : 'Automatic';

  return (
    <Accordion title={trait.name} attention={attention} meta={meta} defaultOpen={defaultOpen} level={trait.level}>
      <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink/75">{trait.description}</p>
      {choice && !readOnly ? (
        <div className="mt-3">
          <ChoiceFields choice={choice} values={values} onChange={onChange} labelPrefix={`${ownerLabel ?? 'trait'}-${trait.id}`} />
          {pickedFeat ? (
            <div className="mt-3 rounded-lg border border-crimson/15 bg-crimson-soft/25 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-ink/60">
                {pickedFeat.category}
                {pickedFeat.prerequisite && !/^none$/i.test(pickedFeat.prerequisite)
                  ? ` · Prerequisite: ${pickedFeat.prerequisite}`
                  : ''}
              </p>
              <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-ink/75">{pickedFeat.description}</p>
              {featPicks > 0 ? (
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {abilitySlots.map((value, slotIndex) => {
                    const id = `${ownerLabel ?? 'asi'}-feat-ability-${slotIndex}`;
                    const taken = pickedFeat.abilityRepeat
                      ? []
                      : abilitySlots.filter((entry, index) => index !== slotIndex && entry);
                    return (
                      <label key={id} htmlFor={id} className="block">
                        <span className="sheet-label mb-1 block">
                          {featPicks > 1 ? `Ability Score Increase ${slotIndex + 1} (+1)` : 'Ability Score Increase (+1)'}
                        </span>
                        <select
                          id={id}
                          value={value}
                          onChange={(event) =>
                            onFeatAbilitiesChange?.(
                              abilitySlots.map((entry, index) => (index === slotIndex ? event.target.value : entry)),
                            )
                          }
                          className="field min-h-9 text-sm"
                        >
                          <option value="">— Choose —</option>
                          {(pickedFeat.abilityOptions ?? []).map((ability) => (
                            <option key={ability} value={ability} disabled={taken.includes(ability)}>
                              {ABILITY_SHORT[ability]} — {ABILITY_LABELS[ability]}
                            </option>
                          ))}
                        </select>
                      </label>
                    );
                  })}
                  {featPicks > 1 ? (
                    <p className="text-[11px] leading-relaxed text-ink/50 sm:col-span-2">
                      Pick the same ability twice for +2, or two different abilities for +1/+1.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Accordion>
  );
}

export function BuilderCard({ title, subtitle, children, action }: { title?: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white/85 p-3 shadow-sm sm:p-4">
      {title ? (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold leading-tight text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs leading-relaxed text-ink/55">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function SourceSelect({
  value,
  onChange,
  includeAll = true,
  label = 'Filter Source',
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  includeAll?: boolean;
  label?: string;
  id: string;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="sheet-label mb-1 block">{label}</span>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="field min-h-10 text-sm">
        {includeAll ? <option value="all">All Sources</option> : null}
        <option value="2024">PHB 2024 (5.5e Core Rules)</option>
        <option value="2014">PHB 2014 (5e Core Rules)</option>
      </select>
    </label>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search…',
  id,
  label = 'Search',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id: string;
  label?: string;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="sheet-label mb-1 block">{label}</span>
      <span className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="field min-h-10 pl-9 text-sm"
          autoComplete="off"
        />
      </span>
    </label>
  );
}

export function SourceBadge({ ruleset, source }: { ruleset: '2014' | '2024'; source?: string }) {
  // Third-party sources (e.g. "Pugilist 2024") show their own label instead of "PHB".
  const label = source && !/^PHB\b/i.test(source) ? source : `PHB ${ruleset}`;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
        ruleset === '2024' ? 'border-crimson/30 bg-crimson-soft text-crimson-dark' : 'border-amber-300/70 bg-amber-50 text-amber-800'
      }`}
    >
      {label}
    </span>
  );
}

/** Loading / error / empty line for catalog lists. */
export function ListStatus({ loading, error, empty, emptyText = 'No matches.' }: { loading: boolean; error: string; empty: boolean; emptyText?: string }) {
  if (loading) {
    return (
      <p role="status" className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-6 text-sm text-ink/60">
        <Loader2 className="h-4 w-4 animate-spin text-crimson" aria-hidden="true" />
        Loading the catalog…
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-crimson/25 bg-crimson-soft px-4 py-3 text-sm text-crimson-ink">
        {error}
      </p>
    );
  }
  if (empty) {
    return <p className="rounded-lg border border-dashed border-stone-300 bg-white/70 px-4 py-6 text-center text-sm text-ink/55">{emptyText}</p>;
  }
  return null;
}
