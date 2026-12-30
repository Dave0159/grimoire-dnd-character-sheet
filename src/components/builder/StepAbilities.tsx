'use client';

import { Dices, Minus, Plus } from 'lucide-react';
import { ABILITY_LABELS, ABILITY_METHODS, ABILITY_SHORT, POINT_BUY_BUDGET, POINT_BUY_MAX, POINT_BUY_MIN, STANDARD_ARRAY } from '@/data/dnd/options';
import type { AbilityKey, BackgroundOption, SpeciesOption } from '@/data/dnd/types';
import { ABILITY_KEYS, clamp, formatMod } from '@/lib/dnd';
import {
  abilityBreakdown,
  clampPointBuyScores,
  pointBuyCost,
  pointBuyRemaining,
  roll4d6DropLowest,
} from '@/lib/builder/logic';
import type { BuilderDraft } from '@/lib/builder/types';
import { BuilderCard } from './BuilderBits';

interface Props {
  draft: BuilderDraft;
  species: SpeciesOption | null;
  background: BackgroundOption | null;
  onPatch: (patch: Partial<BuilderDraft>) => void;
}

/** Step 4: Abilities with Standard Array, Manual/Rolled, and Point Buy. */
export function StepAbilities({ draft, species, background, onPatch }: Props) {
  const rows = abilityBreakdown(draft, species, background);
  const method = draft.abilityMethod;
  const scores = ABILITY_KEYS.reduce(
    (acc, key) => {
      acc[key] = draft.abilityBase[key];
      return acc;
    },
    {} as Record<AbilityKey, number>,
  );
  const remaining = pointBuyRemaining(scores);
  const spent = POINT_BUY_BUDGET - remaining;
  const usedArray = ABILITY_KEYS.map((key) => draft.abilityArray[key]).filter((value): value is number => value !== null);
  const speciesBonus = ABILITY_KEYS.some((key) => rows[key].species !== 0);
  const backgroundBonus = ABILITY_KEYS.some((key) => rows[key].background !== 0);

  function setMethod(next: BuilderDraft['abilityMethod']) {
    if (next === method) return;
    if (next === 'point-buy') {
      onPatch({ abilityMethod: next, abilityBase: clampPointBuyScores(draft.abilityBase) });
      return;
    }
    if (next === 'standard-array') {
      // Make sure the array is valid when returning from another method.
      const values = ABILITY_KEYS.map((key) => draft.abilityArray[key]);
      const valid =
        values.every((value) => value !== null && (STANDARD_ARRAY as readonly number[]).includes(value)) &&
        [...values].sort((a, b) => (a ?? 0) - (b ?? 0)).join(',') === [...STANDARD_ARRAY].sort((a, b) => a - b).join(',');
      onPatch({
        abilityMethod: next,
        ...(valid ? {} : { abilityArray: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } }),
      });
      return;
    }
    onPatch({ abilityMethod: next });
  }

  function setArray(key: AbilityKey, value: number) {
    const next = { ...draft.abilityArray };
    // If the value is already on another ability, swap the two values (never duplicate).
    const holder = ABILITY_KEYS.find((other) => other !== key && next[other] === value);
    const previous = next[key];
    next[key] = value;
    if (holder) next[holder] = previous;
    onPatch({ abilityArray: next });
  }

  function setOther(key: AbilityKey, value: number) {
    onPatch({ abilityOther: { ...draft.abilityOther, [key]: clamp(Number.isFinite(value) ? Math.trunc(value) : 0, -10, 10) } });
  }

  function setOverride(key: AbilityKey, raw: string) {
    const next = { ...draft.abilityOverride };
    if (raw.trim() === '') next[key] = null;
    else {
      const value = Number(raw);
      if (!Number.isFinite(value)) return;
      next[key] = clamp(Math.trunc(value), 1, 30);
    }
    onPatch({ abilityOverride: next });
  }

  function setManual(key: AbilityKey, raw: string) {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    onPatch({ abilityBase: { ...draft.abilityBase, [key]: clamp(Math.trunc(value), 1, 20) } });
  }

  function stepPointBuy(key: AbilityKey, direction: 1 | -1) {
    const current = scores[key];
    const next = clamp(current + direction, POINT_BUY_MIN, POINT_BUY_MAX);
    if (next === current) return;
    const nextScores = clampPointBuyScores({ ...scores, [key]: next });
    if (pointBuyRemaining(nextScores) < 0) return;
    onPatch({ abilityBase: nextScores });
  }

  function rollAll() {
    const next = { ...draft.abilityBase };
    for (const key of ABILITY_KEYS) next[key] = clamp(roll4d6DropLowest(), 1, 20);
    onPatch({ abilityBase: next });
  }

  return (
    <div className="space-y-3">
      <BuilderCard
        title="Ability Scores"
        subtitle="Total Score = base + species bonus + background bonus + other modifiers. The modifier is Math.floor((Total − 10) / 2)."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label htmlFor="ability-method" className="block">
            <span className="sheet-label mb-1 block">Generation Method</span>
            <select
              id="ability-method"
              value={method}
              onChange={(event) => setMethod(event.target.value as BuilderDraft['abilityMethod'])}
              className="field min-h-10 text-sm"
            >
              {ABILITY_METHODS.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-lg border border-stone-200 bg-[#fbf6ec] px-3 py-2">
            {method === 'standard-array' ? (
              <>
                <p className="sheet-label">Standard Array Pool</p>
                <ul className="mt-1 flex flex-wrap gap-1.5" aria-label="Standard Array values">
                  {STANDARD_ARRAY.map((value) => (
                    <li
                      key={value}
                      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-1.5 text-sm font-bold ${
                        usedArray.includes(value)
                          ? 'border-stone-200 bg-stone-100 text-ink/35 line-through'
                          : 'border-crimson/35 bg-white text-crimson-dark'
                      }`}
                    >
                      {value}
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] text-ink/50">Picking a value already in use swaps the two abilities.</p>
              </>
            ) : method === 'point-buy' ? (
              <>
                <div className="flex items-baseline justify-between">
                  <p className="sheet-label">Points Remaining</p>
                  <p className="text-sm font-extrabold text-ink">
                    {remaining} <span className="text-[11px] font-semibold text-ink/50">/ {POINT_BUY_BUDGET}</span>
                  </p>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-200" role="presentation">
                  <div
                    className={`h-full rounded-full transition-all ${remaining < 0 ? 'bg-crimson' : remaining === 0 ? 'bg-emerald-600' : 'bg-gold'}`}
                    style={{ width: `${clamp((spent / POINT_BUY_BUDGET) * 100, 0, 100)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-ink/50">Spent {spent} of {POINT_BUY_BUDGET} points. Scores stay between 8 and 15.</p>
              </>
            ) : (
              <>
                <p className="sheet-label">Manual / Rolled</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink/55">
                  Enter any score from 1 to 20, or roll 4d6 and drop the lowest die for each ability (crypto-random).
                </p>
                <button type="button" onClick={rollAll} className="btn btn-outline btn-sm mt-2 min-h-8">
                  <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                  Roll 4d6 Drop Lowest
                </button>
              </>
            )}
          </div>
        </div>

        {(speciesBonus || backgroundBonus) ? (
          <p className="mt-3 text-[11px] leading-relaxed text-ink/55">
            {backgroundBonus ? 'Background bonuses come from Step 2 (PHB 2024: +2/+1 or +1/+1/+1). ' : ''}
            {speciesBonus ? 'Species bonuses come from Step 1 (PHB 2014). ' : ''}
            Change those choices to update the Bonus column.
          </p>
        ) : null}
      </BuilderCard>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ABILITY_KEYS.map((key) => {
          const row = rows[key];
          const canDecrease = scores[key] > POINT_BUY_MIN;
          const nextCost = pointBuyCost(scores[key] + 1);
          const currentCost = pointBuyCost(scores[key]) ?? 0;
          const canIncrease = scores[key] < POINT_BUY_MAX && nextCost !== null && remaining >= nextCost - currentCost;
          const usedElsewhere = ABILITY_KEYS.filter((other) => other !== key).map((other) => draft.abilityArray[other]);
          return (
            <section key={key} className="rounded-xl border border-stone-200 bg-white p-3 shadow-sm sm:p-4" aria-label={`${ABILITY_LABELS[key]} score`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.14em] text-crimson-dark">{ABILITY_SHORT[key]}</h3>
                <span className="text-[11px] font-medium text-ink/45">{ABILITY_LABELS[key]}</span>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <div>
                  <p className="sheet-label">Total Score</p>
                  <p className="text-4xl font-extrabold leading-none text-ink">
                    {row.total}
                    <span className="ml-2 align-middle text-sm font-bold text-ink/50">{formatMod(row.modifier)}</span>
                  </p>
                </div>
                <span className="chip border-crimson/25 bg-crimson-soft text-crimson-dark" title="Modifier">
                  MOD {formatMod(row.modifier)}
                </span>
              </div>

              <div className="mt-3">
                {method === 'standard-array' ? (
                  <label htmlFor={`ability-array-${key}`} className="block">
                    <span className="sheet-label mb-1 block">Base Score (Standard Array)</span>
                    <select
                      id={`ability-array-${key}`}
                      value={draft.abilityArray[key] ?? ''}
                      onChange={(event) => setArray(key, Number(event.target.value))}
                      className="field min-h-9 text-sm"
                    >
                      {STANDARD_ARRAY.map((value) => (
                        <option key={value} value={value} disabled={usedElsewhere.includes(value)}>
                          {value}
                          {usedElsewhere.includes(value) ? ' (in use)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : method === 'manual' ? (
                  <label htmlFor={`ability-manual-${key}`} className="block">
                    <span className="sheet-label mb-1 block">Base Score (1–20)</span>
                    <input
                      id={`ability-manual-${key}`}
                      type="number"
                      min={1}
                      max={20}
                      value={draft.abilityBase[key]}
                      onChange={(event) => setManual(key, event.target.value)}
                      className="field min-h-9 text-sm"
                    />
                  </label>
                ) : (
                  <div>
                    <span className="sheet-label mb-1 block">Base Score (Point Buy · 8–15)</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => stepPointBuy(key, -1)}
                        disabled={!canDecrease}
                        className="icon-btn h-9 w-9 border border-stone-200 bg-white text-ink/75 disabled:opacity-35"
                        aria-label={`Decrease ${ABILITY_LABELS[key]} by 1`}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-10 text-center text-lg font-extrabold tabular-nums text-ink" aria-live="polite">
                        {scores[key]}
                      </span>
                      <button
                        type="button"
                        onClick={() => stepPointBuy(key, 1)}
                        disabled={!canIncrease}
                        className="icon-btn h-9 w-9 border border-stone-200 bg-white text-ink/75 disabled:opacity-35"
                        aria-label={`Increase ${ABILITY_LABELS[key]} by 1`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="ml-1 text-[11px] font-medium text-ink/50">
                        cost {currentCost}
                        {scores[key] < POINT_BUY_MAX && nextCost !== null ? ` → ${nextCost}` : ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <dl className="mt-3 grid grid-cols-4 gap-1.5 rounded-md border border-stone-200 bg-[#fbf6ec] px-2 py-2 text-center text-[11px]">
                <div>
                  <dt className="sheet-label">Base</dt>
                  <dd className="font-bold text-ink">{row.base}</dd>
                </div>
                <div>
                  <dt className="sheet-label" title="Species bonus">Species</dt>
                  <dd className={`font-bold ${row.species ? 'text-emerald-700' : 'text-ink/40'}`}>
                    {row.species > 0 ? `+${row.species}` : row.species}
                  </dd>
                </div>
                <div>
                  <dt className="sheet-label" title="Background bonus">Bkgd</dt>
                  <dd className={`font-bold ${row.background ? 'text-emerald-700' : 'text-ink/40'}`}>
                    {row.background > 0 ? `+${row.background}` : row.background}
                  </dd>
                </div>
                <div>
                  <dt className="sheet-label" title="Other modifier">Other</dt>
                  <dd className={`font-bold ${row.other ? 'text-ink' : 'text-ink/40'}`}>{formatMod(row.other)}</dd>
                </div>
              </dl>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <label htmlFor={`ability-other-${key}`} className="block">
                  <span className="sheet-label mb-1 block">Other Modifier</span>
                  <input
                    id={`ability-other-${key}`}
                    type="number"
                    min={-10}
                    max={10}
                    value={draft.abilityOther[key]}
                    onChange={(event) => setOther(key, Number(event.target.value))}
                    className="field min-h-9 text-sm"
                  />
                </label>
                <label htmlFor={`ability-override-${key}`} className="block">
                  <span className="sheet-label mb-1 block">Override Score</span>
                  <input
                    id={`ability-override-${key}`}
                    type="number"
                    min={1}
                    max={30}
                    placeholder="—"
                    value={row.override ?? ''}
                    onChange={(event) => setOverride(key, event.target.value)}
                    className="field min-h-9 text-sm"
                  />
                </label>
              </div>
              {row.override !== null ? (
                <p className="mt-1.5 text-[11px] text-ink/50">
                  Override is active. Clear the field to use the computed total ({clamp(row.base + row.species + row.background + row.other, 1, 30)}).
                </p>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
