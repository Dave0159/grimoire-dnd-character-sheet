'use client';

import { Dices } from 'lucide-react';
import { ABILITY_LABELS, ABILITY_METHODS, ABILITY_SHORT, POINT_BUY_BUDGET, POINT_BUY_MAX, POINT_BUY_MIN, STANDARD_ARRAY } from '@/data/dnd/options';
import type { AbilityKey, BackgroundOption, SpeciesOption } from '@/data/dnd/types';
import { ABILITY_KEYS, clamp, formatMod, uid } from '@/lib/dnd';
import {
  abilityBreakdown,
  blankRollGroup,
  clampPointBuyScores,
  pointBuyCost,
  pointBuyRemaining,
  roll4d6Dice,
} from '@/lib/builder/logic';
import type { AbilityRollGroup, BuilderDraft } from '@/lib/builder/types';
import { Accordion, BuilderCard } from './BuilderBits';

interface Props {
  draft: BuilderDraft;
  species: SpeciesOption | null;
  background: BackgroundOption | null;
  onPatch: (patch: Partial<BuilderDraft>) => void;
}

/** Sorted ascending list for the Standard Array picker (8, 10, 12, 13, 14, 15). */
const ARRAY_VALUES = [...STANDARD_ARRAY].sort((a, b) => a - b);
/** Point Buy scores 8..15 for the picker. */
const POINT_BUY_VALUES = Array.from({ length: POINT_BUY_MAX - POINT_BUY_MIN + 1 }, (_, index) => POINT_BUY_MIN + index);

/** Total of a 4d6 roll: sum of the dice minus the lowest die. */
function diceTotal(dice: number[]): number {
  return dice.reduce((sum, value) => sum + value, 0) - Math.min(...dice);
}

/** Step 4: Abilities with Standard Array, Manual/Rolled, and Point Buy. */
export function StepAbilities({ draft, species, background, onPatch }: Props) {
  const rows = abilityBreakdown(draft, species, background);
  const method = draft.abilityMethod;
  // Point Buy scores: unassigned cells count as the 8 minimum.
  const scores = ABILITY_KEYS.reduce(
    (acc, key) => {
      acc[key] = draft.abilityBase[key] ?? POINT_BUY_MIN;
      return acc;
    },
    {} as Record<AbilityKey, number>,
  );
  const remaining = pointBuyRemaining(scores);
  const groups = draft.abilityRollGroups ?? [];

  function setMethod(next: BuilderDraft['abilityMethod']) {
    if (next === method) return;
    if (next === 'point-buy') {
      onPatch({ abilityMethod: next, abilityBase: clampPointBuyScores(draft.abilityBase) });
      return;
    }
    // Standard Array and Manual/Rolled keep values unassigned until the player picks them.
    onPatch({ abilityMethod: next });
  }

  /** Standard Array pick: a value already held by another ability swaps with it. */
  function setArray(key: AbilityKey, raw: string) {
    const next = { ...draft.abilityArray };
    const previous = next[key];
    if (raw === '') {
      next[key] = null;
      onPatch({ abilityArray: next });
      return;
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const holder = ABILITY_KEYS.find((other) => other !== key && next[other] === value);
    next[key] = value;
    if (holder) next[holder] = previous;
    onPatch({ abilityArray: next });
  }

  function setPointBuy(key: AbilityKey, raw: string) {
    if (raw === '') return;
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const next = { ...scores, [key]: clamp(Math.trunc(value), POINT_BUY_MIN, POINT_BUY_MAX) };
    if (pointBuyRemaining(next) < 0) return;
    onPatch({ abilityBase: clampPointBuyScores(next) });
  }

  function setManual(key: AbilityKey, raw: string) {
    const next = { ...draft.abilityBase };
    if (raw.trim() === '') {
      next[key] = null;
      onPatch({ abilityBase: next });
      return;
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    next[key] = clamp(Math.trunc(value), 1, 20);
    onPatch({ abilityBase: next });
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

  function saveGroups(next: AbilityRollGroup[]) {
    onPatch({ abilityRollGroups: next });
  }

  function addGroup() {
    if (groups.length >= 6) return;
    saveGroups([...groups, blankRollGroup(uid())]);
  }

  function rollCell(groupId: string, cellIndex: number) {
    saveGroups(
      groups.map((group) => {
        if (group.id !== groupId) return group;
        const result = roll4d6Dice();
        return {
          ...group,
          cells: group.cells.map((cell, index) => (index === cellIndex ? { ...cell, dice: result.dice } : cell)),
        };
      }),
    );
  }

  function resetGroup(groupId: string) {
    saveGroups(
      groups.map((group) =>
        group.id === groupId ? { ...group, cells: group.cells.map(() => ({ dice: null, assign: null })) } : group,
      ),
    );
  }

  /** Assign a rolled score to an ability; the ability keeps only one score, so the two swap. */
  function assignCell(groupId: string, cellIndex: number, raw: string) {
    saveGroups(
      groups.map((group) => {
        if (group.id !== groupId) return group;
        const value = raw === '' ? null : (raw as AbilityKey);
        const previous = group.cells[cellIndex]?.assign ?? null;
        return {
          ...group,
          cells: group.cells.map((cell, index) => {
            if (index === cellIndex) return { ...cell, assign: value };
            if (value && cell.assign === value) return { ...cell, assign: previous };
            return cell;
          }),
        };
      }),
    );
  }

  function groupReady(group: AbilityRollGroup): boolean {
    return group.cells.length === 6 && group.cells.every((cell) => !!cell.dice && cell.dice.length === 4 && cell.assign !== null);
  }

  /** Copy the assigned rolled totals into the Manual/Rolled base scores. */
  function applyGroup(group: AbilityRollGroup) {
    if (!groupReady(group)) return;
    const next = { ...draft.abilityBase };
    for (const cell of group.cells) {
      if (!cell.dice || !cell.assign) continue;
      next[cell.assign] = clamp(diceTotal(cell.dice), 1, 20);
    }
    onPatch({ abilityBase: next });
  }

  function abilityControl(key: AbilityKey) {
    const id = `ability-${method}-${key}`;
    if (method === 'standard-array') {
      const value = draft.abilityArray[key];
      return (
        <select
          id={id}
          value={value === null ? '' : String(value)}
          onChange={(event) => setArray(key, event.target.value)}
          className="field min-h-9 text-sm"
          aria-label={`${ABILITY_LABELS[key]} base score`}
        >
          <option value="">--</option>
          {ARRAY_VALUES.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      );
    }
    if (method === 'point-buy') {
      const current = scores[key];
      const currentCost = pointBuyCost(current) ?? 0;
      const spent = POINT_BUY_BUDGET - remaining;
      return (
        <select
          id={id}
          value={String(current)}
          onChange={(event) => setPointBuy(key, event.target.value)}
          className="field min-h-9 text-sm"
          aria-label={`${ABILITY_LABELS[key]} base score`}
        >
          {POINT_BUY_VALUES.map((entry) => {
            const cost = pointBuyCost(entry) ?? 0;
            const affordable = spent - currentCost + cost <= POINT_BUY_BUDGET;
            return (
              <option key={entry} value={entry} disabled={!affordable}>
                {entry}
                {cost > 0 ? ` (${cost} Point${cost === 1 ? '' : 's'})` : ''}
              </option>
            );
          })}
        </select>
      );
    }
    const value = draft.abilityBase[key];
    return (
      <input
        id={id}
        type="number"
        min={1}
        max={20}
        placeholder="--"
        value={value === null ? '' : value}
        onChange={(event) => setManual(key, event.target.value)}
        className="field min-h-9 text-sm"
        aria-label={`${ABILITY_LABELS[key]} base score`}
      />
    );
  }

  return (
    <div className="space-y-4">
      <BuilderCard title="Ability Scores">
        <label htmlFor="ability-method" className="block max-w-md">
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

        {method === 'point-buy' ? (
          <div className="mt-4 text-center">
            <p className="sheet-label uppercase">Points Remaining</p>
            <p className="text-2xl font-extrabold leading-tight text-ink" aria-live="polite">
              {remaining} <span className="text-base font-semibold text-ink/50">/ {POINT_BUY_BUDGET}</span>
            </p>
          </div>
        ) : null}

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ABILITY_KEYS.map((key) => {
            const row = rows[key];
            return (
              <div key={key} className="min-w-0">
                <label htmlFor={`ability-${method}-${key}`} className="sheet-label mb-1 block font-extrabold uppercase tracking-wide text-ink">
                  {ABILITY_LABELS[key]}
                </label>
                {abilityControl(key)}
                <p className="mt-1.5 text-center text-[11px] font-extrabold uppercase tracking-wide text-ink">
                  TOTAL: <span aria-label={`${ABILITY_LABELS[key]} total score`}>{row.total ?? '--'}</span>
                </p>
              </div>
            );
          })}
        </div>

        {method === 'standard-array' ? (
          <p className="mt-3 text-[11px] leading-relaxed text-ink/55">
            Pick a value for each ability (15, 14, 13, 12, 10, 8). Picking a value already on another ability swaps the two abilities. Choose
            “--” to leave an ability unassigned.
          </p>
        ) : null}
        {method === 'manual' ? (
          <p className="mt-3 text-[11px] leading-relaxed text-ink/55">
            Enter any score from 1 to 20, or roll in Dice Roll Groups below. Leave a box blank to keep an ability unassigned.
          </p>
        ) : null}
        {method === 'point-buy' ? (
          <p className="mt-3 text-[11px] leading-relaxed text-ink/55">
            Base scores stay between 8 and 15. Each ability starts at 8; spend up to {POINT_BUY_BUDGET} points.
          </p>
        ) : null}
      </BuilderCard>

      {method === 'manual' ? (
        <Accordion title="Dice Roll Groups" meta="Roll 4d6 and drop the lowest, assign each result to an ability, then apply." defaultOpen>
          <div className="space-y-3">
            <button
              type="button"
              onClick={addGroup}
              disabled={groups.length >= 6}
              className="btn btn-sm min-h-8 bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              + ADD GROUP
            </button>
            {groups.length === 0 ? (
              <p className="text-[12px] text-ink/55">No roll groups yet. Use + ADD GROUP to roll six scores.</p>
            ) : (
              groups.map((group, groupIndex) => {
                const ready = groupReady(group);
                return (
                  <div key={group.id} className="rounded-lg border border-stone-200 bg-[#fbf6ec] p-3">
                    <p className="text-xs font-bold text-ink">
                      <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">+ ADD GROUP</span>{' '}
                      <span className="ml-1">Group {groupIndex + 1}</span>
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      {group.cells.map((cell, cellIndex) => {
                        const dice = cell.dice;
                        const total = dice ? diceTotal(dice) : null;
                        const lowest = dice ? Math.min(...dice) : null;
                        return (
                          <div key={cellIndex} className="flex flex-col items-center gap-2">
                            <p className="text-xl font-extrabold leading-none text-ink" aria-live="polite">
                              {total ?? '--'}
                            </p>
                            {dice ? (
                              <div className="flex flex-wrap justify-center gap-1" aria-label="Dice rolled">
                                {dice.map((die, dieIndex) => (
                                  <span
                                    key={dieIndex}
                                    className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-extrabold text-white ${
                                      die === lowest ? 'bg-stone-600' : 'bg-sky-600'
                                    }`}
                                  >
                                    {die}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                            {dice ? (
                              <select
                                value={cell.assign ?? ''}
                                onChange={(event) => assignCell(group.id, cellIndex, event.target.value)}
                                className="field min-h-9 w-full text-sm"
                                aria-label={`Assign rolled ${total} to an ability`}
                              >
                                <option value="">--</option>
                                {ABILITY_KEYS.map((key) => (
                                  <option key={key} value={key}>
                                    {ABILITY_SHORT[key]}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <button
                                type="button"
                                onClick={() => rollCell(group.id, cellIndex)}
                                className="btn btn-sm min-h-9 min-w-[72px] bg-emerald-500 text-white hover:bg-emerald-600"
                              >
                                ROLL
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => resetGroup(group.id)}
                        className="btn btn-outline btn-sm min-h-8 border-stone-300 bg-stone-200 text-ink/70"
                      >
                        RESET GROUP
                      </button>
                      <button
                        type="button"
                        onClick={() => applyGroup(group)}
                        disabled={!ready}
                        className="btn btn-outline btn-sm min-h-8 border-stone-300 bg-white text-ink/70 disabled:opacity-50"
                      >
                        APPLY ABILITY SCORES
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Accordion>
      ) : null}

      <section className="rounded-xl border border-stone-200 bg-white/85 p-3 shadow-sm sm:p-4" aria-label="Score Calculations">
        <h2 className="font-display text-xl font-semibold leading-tight text-ink">Score Calculations</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink/60">
          Calculations, including the base scores you set above and any modifiers, are found below. You can also override any automatic
          calculations or modify them under each ability summary.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ABILITY_KEYS.map((key) => {
            const row = rows[key];
            return (
              <section key={key} className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm" aria-label={`${ABILITY_LABELS[key]} score`}>
                <div className="flex items-center justify-between gap-2 bg-charcoal px-3 py-2 text-stone-100">
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-[0.12em]">
                    <Dices className="h-3.5 w-3.5 text-stone-300" aria-hidden="true" />
                    {ABILITY_SHORT[key]}
                  </h3>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-400">{ABILITY_LABELS[key]}</span>
                </div>

                <dl className="divide-y divide-stone-200 text-sm">
                  <div className="flex items-center justify-between bg-white px-3 py-1.5">
                    <dt className="font-semibold text-ink/70">Total Score</dt>
                    <dd className="font-extrabold tabular-nums text-ink" aria-label={`${ABILITY_LABELS[key]} total score`}>
                      {row.total ?? '--'}
                      {row.modifier !== null ? (
                        <span className="ml-1.5 text-xs font-bold text-ink/50">{formatMod(row.modifier)}</span>
                      ) : null}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between bg-sky-50 px-3 py-1.5">
                    <dt className="font-semibold text-ink/70">Modifier</dt>
                    <dd className="font-extrabold tabular-nums text-ink">{row.modifier === null ? '--' : formatMod(row.modifier)}</dd>
                  </div>
                  <div className="grid grid-cols-5 gap-1 bg-[#fbf6ec] px-2 py-1.5 text-center text-[11px]">
                    <div>
                      <dt className="sheet-label">Base</dt>
                      <dd className="font-bold text-ink">{row.base ?? '--'}</dd>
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
                      <dt className="sheet-label" title="Feat ability increase">Feat</dt>
                      <dd className={`font-bold ${row.feat ? 'text-emerald-700' : 'text-ink/40'}`}>
                        {row.feat > 0 ? `+${row.feat}` : row.feat}
                      </dd>
                    </div>
                    <div>
                      <dt className="sheet-label" title="Other modifier">Other</dt>
                      <dd className={`font-bold ${row.other ? 'text-ink' : 'text-ink/40'}`}>{formatMod(row.other)}</dd>
                    </div>
                  </div>
                </dl>

                <div className="grid grid-cols-2 gap-2 p-3">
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
                  <p className="px-3 pb-3 text-[11px] text-ink/50">
                    Override is active. Clear the field to use the computed total
                    {row.base !== null
                      ? ` (${clamp(row.base + row.species + row.background + row.feat + row.other, 1, 30)})`
                      : ''}
                    .
                  </p>
                ) : null}
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
