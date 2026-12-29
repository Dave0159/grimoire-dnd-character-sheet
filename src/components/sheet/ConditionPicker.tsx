'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Minus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { conditionSummary } from '@/lib/conditions';
import { fetchCompendium } from '@/lib/compendium-client';
import type { ActiveCondition, Character, CompendiumEntry, Ruleset, RulesetFilter } from '@/lib/types';
import { RulesetBadge, RulesetToggle } from './RulesetBits';

interface Props {
  character: Character;
  style: React.CSSProperties;
  onClose: () => void;
  onToggleCompendium: (entry: CompendiumEntry) => void;
  onSetExhaustion: (level: number) => void;
  onAddCustom: (name: string, description: string, effectsText: string) => boolean;
  onRemoveCustom: (id: string) => void;
  onEditCustom: (id: string) => void;
}

function rulesetsFor(filter: RulesetFilter): Ruleset[] {
  return filter === 'both' ? ['2024', '2014'] : [filter];
}

export function ConditionPicker({
  character,
  style,
  onClose,
  onToggleCompendium,
  onSetExhaustion,
  onAddCustom,
  onRemoveCustom,
  onEditCustom,
}: Props) {
  const [rulesetFilter, setRulesetFilter] = useState<RulesetFilter>(character.ruleset);
  const [entries, setEntries] = useState<CompendiumEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [query, setQuery] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [effectsText, setEffectsText] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
    // Mount-only: the popover is mounted per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all(rulesetsFor(rulesetFilter).map((ruleset) => fetchCompendium(ruleset, 'conditions')))
      .then((lists) => {
        if (active) setEntries(lists.flat());
      })
      .catch((err: unknown) => {
        if (!active) return;
        setEntries([]);
        setError(err instanceof Error ? err.message : 'Could not load the SRD conditions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rulesetFilter, retryKey]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    // Name matches come first; rules-text matches follow.
    const rank = (entry: CompendiumEntry) => (needle && entry.name.toLowerCase().includes(needle) ? 0 : 1);
    return entries
      .filter((entry) => {
        if (!needle) return true;
        return [entry.name, entry.summary ?? '', entry.description].join(' ').toLowerCase().includes(needle);
      })
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name) || b.ruleset.localeCompare(a.ruleset));
  }, [entries, query]);

  const activeFor = (conditionId: string): ActiveCondition | undefined =>
    character.conditions.find((condition) => condition.conditionId === conditionId || condition.id === conditionId);
  const customActive = character.conditions.filter((condition) => condition.custom);
  const exhaustion = activeFor('exhaustion');

  function submitCustom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    if (onAddCustom(name, description, effectsText)) {
      setName('');
      setDescription('');
      setEffectsText('');
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Add active conditions"
      className="ornate ornate-sm fixed z-40 max-h-[80vh] animate-pop-in"
      style={style}
    >
      <div className="ornate-inner thin-scrollbar max-h-[80vh] overflow-y-auto p-3.5" style={{ maxHeight: style.maxHeight }}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="section-title">Conditions</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold leading-tight text-ink">Add Active Conditions</h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="icon-btn -mr-1 -mt-1 h-8 w-8" aria-label="Close condition picker">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-ink/50">
          Choose a condition from the {rulesetFilter === 'both' ? '2024 or 2014' : rulesetFilter} SRD. Click a condition chip on the sheet to read the exact rules text for its edition.
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <RulesetToggle value={rulesetFilter} onChange={setRulesetFilter} label="Condition ruleset" />
          <span className="text-[10px] text-ink/45">
            Character default: <strong className="font-bold text-ink/65">{character.ruleset}</strong>
          </span>
        </div>

        <div className="relative mt-2.5">
          <label htmlFor="condition-search" className="sr-only">
            Search conditions
          </label>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/40" aria-hidden="true" />
          <input
            id="condition-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search condition names or rules"
            className="field field-sm min-h-9 pl-8 text-sm"
          />
        </div>

        {error ? (
          <div role="alert" className="mt-2 rounded-md border border-crimson/25 bg-crimson-soft px-2.5 py-2 text-[12px] text-crimson-ink">
            <p>{error}</p>
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn btn-outline btn-sm mt-1.5 min-h-7">
              Try again
            </button>
          </div>
        ) : null}

        <ul className="mt-3 space-y-1">
          {loading ? (
            <li className="px-1 py-4 text-center text-[12px] text-ink/45">Loading SRD conditions…</li>
          ) : filtered.length === 0 ? (
            <li className="px-1 py-4 text-center text-[12px] text-ink/45">
              {entries.length === 0 ? 'No SRD conditions found. Use Create Custom below.' : 'No conditions match this search.'}
            </li>
          ) : (
            filtered.map((entry) => {
              const conditionId = entry.conditionId || entry.index;
              const active = activeFor(conditionId);
              if (conditionId === 'exhaustion') {
                const level = exhaustion?.level ?? 1;
                return (
                  <li
                    key={entry.key}
                    className={`rounded-md border px-2.5 py-2 ${exhaustion ? 'border-crimson/30 bg-crimson-soft/60' : 'border-transparent'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-ink">
                          {entry.name}
                          <RulesetBadge ruleset={entry.ruleset} />
                          {exhaustion ? <span className="font-extrabold text-crimson-dark">· Level {level}</span> : null}
                        </p>
                        <p className="mt-0.5 text-[10px] leading-snug text-ink/50">{entry.summary}</p>
                      </div>
                      {exhaustion ? (
                        <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label="Adjust Exhaustion level">
                          <button
                            type="button"
                            onClick={() => onSetExhaustion(level - 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-crimson/25 bg-white text-crimson-dark hover:bg-crimson-soft"
                            aria-label={level <= 1 ? 'Remove Exhaustion' : 'Decrease Exhaustion level'}
                            title={level <= 1 ? 'Remove Exhaustion' : 'Decrease level'}
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-6 text-center text-sm font-extrabold tabular-nums text-ink">{level}</span>
                          <button
                            type="button"
                            onClick={() => onSetExhaustion(level + 1)}
                            disabled={level >= 6}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-crimson/25 bg-white text-crimson-dark hover:bg-crimson-soft disabled:cursor-not-allowed disabled:opacity-35"
                            aria-label="Increase Exhaustion level"
                            title={level >= 6 ? 'Level 6 is the maximum' : 'Increase level'}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleCompendium(entry)}
                          className="btn btn-outline btn-sm min-h-8 shrink-0 px-2"
                          aria-label={`Add ${entry.name} (${entry.ruleset} rules)`}
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          Add
                        </button>
                      )}
                    </div>
                  </li>
                );
              }

              return (
                <li key={entry.key}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={!!active}
                    onClick={() => onToggleCompendium(entry)}
                    className={`flex min-h-11 w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-crimson/30 bg-crimson-soft/70 hover:bg-crimson-soft'
                        : 'border-transparent hover:border-crimson/15 hover:bg-crimson-soft/30'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-2 border-crimson ${
                        active ? 'bg-crimson text-white' : 'bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {active ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold leading-snug text-ink">
                        {entry.name}
                        <RulesetBadge ruleset={entry.ruleset} />
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-snug text-ink/50">{entry.summary}</span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="mt-4 border-t border-crimson/12 pt-3">
          <div className="flex items-center justify-between gap-2">
            <p className="section-title">Custom Conditions</p>
            <button
              type="button"
              onClick={() => setShowCustom((open) => !open)}
              aria-expanded={showCustom}
              className="btn btn-outline btn-sm min-h-8 px-2.5"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Custom
            </button>
          </div>

          {customActive.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {customActive.map((condition) => (
                <li key={condition.id} className="flex items-start gap-1.5 rounded-md border border-crimson/20 bg-crimson-soft/50 px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[13px] font-semibold text-ink">{condition.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-ink/50">{conditionSummary(condition)}</p>
                  </div>
                  <button type="button" className="icon-btn h-8 w-8" onClick={() => onEditCustom(condition.id)} aria-label={`Edit custom condition ${condition.name}`} title="Edit">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn h-8 w-8 text-crimson-dark hover:bg-crimson hover:text-white"
                    onClick={() => onRemoveCustom(condition.id)}
                    aria-label={`Remove custom condition ${condition.name}`}
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {showCustom ? (
            <form onSubmit={submitCustom} className="mt-2.5 space-y-2 rounded-lg border border-crimson/12 bg-[#fbf6ec] p-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink/50">New custom condition</p>
              <div>
                <label htmlFor="custom-cond-name" className="sr-only">Custom condition name</label>
                <input
                  id="custom-cond-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Name (e.g. Marked by the Seer)"
                  maxLength={60}
                  className="field field-sm min-h-9 text-sm"
                />
              </div>
              <div>
                <label htmlFor="custom-cond-desc" className="sr-only">Short description</label>
                <input
                  id="custom-cond-desc"
                  type="text"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Short summary (optional)"
                  className="field field-sm min-h-9 text-sm"
                />
              </div>
              <div>
                <label htmlFor="custom-cond-effects" className="sr-only">Rules effects, one per line</label>
                <textarea
                  id="custom-cond-effects"
                  rows={2}
                  value={effectsText}
                  onChange={(event) => setEffectsText(event.target.value)}
                  placeholder="Effects, one per line (optional)"
                  className="field min-h-16 resize-y text-sm leading-relaxed"
                />
              </div>
              <button type="submit" disabled={!name.trim()} className="btn btn-crimson btn-sm min-h-9 w-full">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Custom Condition
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
