/**
 * Spellcasting progression per class level, from the PHB 2014 and PHB 2024 tables.
 * The Character Builder uses this to offer spells up to the level a class has unlocked
 * and to grow the pick counts with class level.
 */
import type { Ruleset } from '../types';

export interface SpellProgression {
  /** Cantrips known or prepared at this class level. */
  cantrips: number;
  /** Leveled spell picks available (spells known, prepared spells, or the Wizard spellbook). */
  spells: number;
  /** Highest spell level unlocked at this class level (0 = no spellcasting yet). */
  maxLevel: number;
  /** Warlock Mystic Arcanum levels unlocked. Each one allows one pick. */
  arcanumLevels: number[];
}

const zeros = (): number[] => Array.from({ length: 20 }, () => 0);

/** Full casters (Bard, Cleric, Druid, Sorcerer, Wizard): new spell level at 1, 3, 5, ..., 17. */
const FULL_MAX = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 9, 9];
/** 2014 Paladin and Ranger spellcasting starts at class level 2. */
const HALF_2014_MAX = [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5];
/** 2024 Paladin and Ranger spellcasting starts at class level 1. */
const HALF_2024_MAX = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5];
/** Eldritch Knight and Arcane Trickster: new spell level at 3, 7, 13, 19. */
const THIRD_MAX = [0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4];
/** Warlock Pact Magic slot level by Warlock level (1-5). */
const PACT_LEVEL = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5];
/** [Warlock level, Mystic Arcanum spell level]. */
const ARCANUM_UNLOCKS: [number, number][] = [
  [11, 6],
  [13, 7],
  [15, 8],
  [17, 9],
];
/** Wizard spellbook: 6 spells at level 1, +2 spells each level after. */
const WIZARD_BOOK = Array.from({ length: 20 }, (_, index) => 6 + index * 2);

const CANTRIPS: Record<string, number[]> = {
  bard: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  cleric: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  druid: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  paladin: zeros(),
  ranger: zeros(),
  sorcerer: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
  warlock: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
  wizard: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
  'third-fighter': [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  'third-rogue': [0, 0, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
};

/** PHB 2024 prepared spells (known for Warlock, spellbook for Wizard). */
const SPELLS_2024: Record<string, number[]> = {
  bard: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  cleric: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  druid: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  sorcerer: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
  wizard: WIZARD_BOOK,
  paladin: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  ranger: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
  warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  'third-fighter': [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13],
  'third-rogue': [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13],
};

/** PHB 2014 spells known (or spellbook for Wizard). Cleric, Druid and Paladin use the prepared formula. */
const SPELLS_2014: Record<string, number[]> = {
  bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  wizard: WIZARD_BOOK,
  ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  'third-fighter': [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13],
  'third-rogue': [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13],
};

/** 2014 prepared casters: spell count = ability modifier + class level (Paladin: half the level, rounded down). */
const PREPARED_LEVEL_2014 = new Set(['cleric', 'druid']);

/**
 * Spellcasting progression for a class at one class level.
 * `subclass` matters for third casters: Eldritch Knight (Fighter) and Arcane Trickster (Rogue)
 * are the only Fighters and Rogues that get spells. `casterModifier` is the spellcasting
 * ability modifier, used by the 2014 prepared casters.
 * Returns null when the class (or subclass) has no spellcasting at this level.
 */
export function spellProgressionFor(
  ruleset: Ruleset,
  classSlug: string,
  level: number,
  subclass: string | null,
  casterModifier = 0,
): SpellProgression | null {
  const lvl = Math.min(20, Math.max(1, Math.trunc(level)));
  let key = classSlug;
  let thirdCaster = false;
  if (classSlug === 'fighter' || classSlug === 'rogue') {
    const expected = classSlug === 'fighter' ? 'Eldritch Knight' : 'Arcane Trickster';
    if (subclass !== expected) return null;
    key = `third-${classSlug}`;
    thirdCaster = true;
  }
  const cantripTable = CANTRIPS[key];
  if (!cantripTable) return null;
  const cantrips = cantripTable[lvl - 1];
  const mod = Math.trunc(casterModifier);

  if (thirdCaster) {
    const spells = (ruleset === '2024' ? SPELLS_2024 : SPELLS_2014)[key][lvl - 1];
    return { cantrips, spells, maxLevel: THIRD_MAX[lvl - 1], arcanumLevels: [] };
  }

  if (key === 'warlock') {
    const pactLevel = PACT_LEVEL[lvl - 1];
    const arcanumLevels = ARCANUM_UNLOCKS.filter(([at]) => lvl >= at).map(([, spellLevel]) => spellLevel);
    const table = ruleset === '2024' ? SPELLS_2024 : SPELLS_2014;
    return {
      cantrips,
      spells: table.warlock[lvl - 1],
      maxLevel: Math.max(pactLevel, arcanumLevels[arcanumLevels.length - 1] ?? 0),
      arcanumLevels,
    };
  }

  if (key === 'paladin' || key === 'ranger') {
    if (ruleset === '2014') {
      const maxLevel = HALF_2014_MAX[lvl - 1];
      if (maxLevel === 0) return null;
      const spells = key === 'paladin' ? Math.max(1, mod + Math.floor(lvl / 2)) : SPELLS_2014.ranger[lvl - 1];
      return { cantrips, spells, maxLevel, arcanumLevels: [] };
    }
    return {
      cantrips,
      spells: SPELLS_2024[key][lvl - 1],
      maxLevel: HALF_2024_MAX[lvl - 1],
      arcanumLevels: [],
    };
  }

  if (ruleset === '2014' && PREPARED_LEVEL_2014.has(key)) {
    return { cantrips, spells: Math.max(1, mod + lvl), maxLevel: FULL_MAX[lvl - 1], arcanumLevels: [] };
  }

  const table = ruleset === '2024' ? SPELLS_2024 : SPELLS_2014;
  const spells = table[key]?.[lvl - 1];
  if (spells === undefined) return null;
  return { cantrips, spells, maxLevel: FULL_MAX[lvl - 1], arcanumLevels: [] };
}
