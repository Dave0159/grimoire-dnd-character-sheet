/**
 * Dice roller logic. Unbiased random rolls use crypto.getRandomValues with
 * rejection sampling. History only lives in localStorage on the device.
 */

export type DiceType = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'd100';

export const DICE_TYPES: readonly DiceType[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'];
export const DICE_SIDES: Record<DiceType, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20, d100: 100 };
export const DICE_COUNT_MIN = 1;
export const DICE_COUNT_MAX = 10;
export const DICE_MODIFIER_MIN = -5;
export const DICE_MODIFIER_MAX = 20;
export const DICE_HISTORY_LIMIT = 15;
export const DICE_HISTORY_KEY = 'grimoire.dice.history.v1';

/** Returns a uniform integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

/**
 * Uniform random integer in [0, maxExclusive).
 * Rejection sampling throws away the biased tail so every value is equally likely.
 */
export function cryptoRandomInt(maxExclusive: number): number {
  const max = Math.floor(maxExclusive);
  if (max <= 1) return 0;
  const source = globalThis.crypto;
  if (!source || typeof source.getRandomValues !== 'function') return Math.floor(Math.random() * max);
  const range = 0x100000000;
  const limit = range - (range % max);
  const buffer = new Uint32Array(1);
  for (;;) {
    source.getRandomValues(buffer);
    if (buffer[0] < limit) return buffer[0] % max;
  }
}

export interface D100Breakdown {
  /** Tens die face: 0, 10, 20, ..., 90. */
  tens: number;
  /** Units die face: 0 through 9. */
  units: number;
  /** Final percentile result, 1 through 100 (00 + 0 reads as 100). */
  total: number;
}

/** Roll one percentile die as a tens die and a units die. */
export function rollD100(random: RandomInt = cryptoRandomInt): D100Breakdown {
  const tens = random(10) * 10;
  const units = random(10);
  const sum = tens + units;
  return { tens, units, total: sum === 0 ? 100 : sum };
}

/** Example: "80 + 5". */
export function formatD100Pair(die: Pick<D100Breakdown, 'tens' | 'units'>): string {
  return `${String(die.tens).padStart(2, '0')} + ${die.units}`;
}

export interface DiceRoll {
  id: string;
  type: DiceType;
  count: number;
  modifier: number;
  /** Final value for each die (1 to sides; 1 to 100 for d100). */
  values: number[];
  /** Percentile pairs for d100 rolls; empty for other dice. */
  details: D100Breakdown[];
  total: number;
  /** Any d20 shows 20. */
  natural20: boolean;
  /** Any d20 shows 1. */
  natural1: boolean;
}

export function isDiceType(value: unknown): value is DiceType {
  return typeof value === 'string' && (DICE_TYPES as readonly string[]).includes(value);
}

let rollSequence = 0;

export function rollDice(
  type: DiceType,
  countInput: unknown = 1,
  modifierInput: unknown = 0,
  random: RandomInt = cryptoRandomInt,
): DiceRoll {
  const count = clampInt(countInput, DICE_COUNT_MIN, DICE_COUNT_MAX, 1);
  const modifier = clampInt(modifierInput, DICE_MODIFIER_MIN, DICE_MODIFIER_MAX, 0);
  const details: D100Breakdown[] = [];
  const values: number[] = [];

  if (type === 'd100') {
    for (let i = 0; i < count; i += 1) {
      const die = rollD100(random);
      details.push(die);
      values.push(die.total);
    }
  } else {
    const sides = DICE_SIDES[type] ?? 20;
    for (let i = 0; i < count; i += 1) values.push(random(sides) + 1);
  }

  const total = values.reduce((sum, value) => sum + value, 0) + modifier;
  rollSequence += 1;
  return {
    id: `${Date.now().toString(36)}-${rollSequence.toString(36)}`,
    type,
    count,
    modifier,
    values,
    details,
    total,
    natural20: type === 'd20' && values.some((value) => value === 20),
    natural1: type === 'd20' && values.some((value) => value === 1),
  };
}

function normalizeDiceRoll(raw: unknown): DiceRoll | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !isDiceType(item.type)) return null;
  if (!Array.isArray(item.values) || !item.values.every((value) => typeof value === 'number' && Number.isFinite(value))) return null;
  if (typeof item.total !== 'number' || !Number.isFinite(item.total)) return null;
  const values = item.values as number[];
  const details: D100Breakdown[] = Array.isArray(item.details)
    ? item.details.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const die = entry as Record<string, unknown>;
        if (typeof die.tens !== 'number' || typeof die.units !== 'number' || typeof die.total !== 'number') return [];
        return [{ tens: die.tens, units: die.units, total: die.total }];
      })
    : [];
  return {
    id: item.id,
    type: item.type,
    count: clampInt(item.count, DICE_COUNT_MIN, DICE_COUNT_MAX, values.length || 1),
    modifier: clampInt(item.modifier, DICE_MODIFIER_MIN, DICE_MODIFIER_MAX, 0),
    values,
    details,
    total: item.total,
    natural20: Boolean(item.natural20),
    natural1: Boolean(item.natural1),
  };
}

export function pushDiceHistory(history: DiceRoll[], roll: DiceRoll): DiceRoll[] {
  return [roll, ...history].slice(0, DICE_HISTORY_LIMIT);
}

/** Each character sheet keeps its own history, e.g. "grimoire.dice.history.v1:<characterId>". */
export function diceHistoryKey(scope?: string): string {
  const clean = (scope ?? '').trim();
  return clean ? `${DICE_HISTORY_KEY}:${clean}` : DICE_HISTORY_KEY;
}

export function loadDiceHistory(scope?: string): DiceRoll[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(diceHistoryKey(scope));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeDiceRoll)
      .filter((roll): roll is DiceRoll => !!roll)
      .slice(0, DICE_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function saveDiceHistory(history: DiceRoll[], scope?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(diceHistoryKey(scope), JSON.stringify(history.slice(0, DICE_HISTORY_LIMIT)));
  } catch {
    // Storage can be full or blocked; the roller still works with in-memory history.
  }
}

export function clearDiceHistory(scope?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(diceHistoryKey(scope));
  } catch {
    // Ignore blocked storage.
  }
}
