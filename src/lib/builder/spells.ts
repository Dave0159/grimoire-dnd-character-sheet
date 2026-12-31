/**
 * Builder spell helpers. Pure functions shared by the wizard and its tests.
 *
 * The builder lets the player choose spells at once when the character gains them
 * (class Spellcasting / Pact Magic, Magic Initiate from a background, Human Versatile,
 * or an Ability Score Improvement feat). Spell lists come from the Akashic Record
 * library and are filtered by the class that grants them.
 */
import type { AbilityKey, Ruleset, Spell, SpellLibraryEntry } from '../types';
import { SPELL_CLASSES, toCharacterSpell } from '../spell-library';
import { spellLevelForName } from '../../data/dnd/classes/spellLevels';

/** Magic Initiate list choices: 2024 names three lists, 2014 lets you pick any caster list. */
export const MAGIC_INITIATE_CLASSES_2024 = ['Cleric', 'Druid', 'Wizard'] as const;
export const MAGIC_INITIATE_CLASSES_2014 = ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Warlock', 'Wizard'] as const;

/** Spellcasting ability that goes with each class spell list. */
export const SPELL_CLASS_ABILITY: Record<string, AbilityKey> = {
  Bard: 'cha',
  Cleric: 'wis',
  Druid: 'wis',
  Paladin: 'cha',
  Ranger: 'wis',
  Sorcerer: 'cha',
  Warlock: 'cha',
  Wizard: 'int',
};

/** One place where the builder offers spell picks (class spellcasting, Magic Initiate, ...). */
export interface SpellGrantSpec {
  /** Draft key: "background:origin-feat", "class:spellcasting", "feat:<key>", "species:versatile". */
  key: string;
  title: string;
  /** Source label written on the chosen spells (e.g. "Magic Initiate (Wizard)"). */
  source: string;
  /** Fixed spell list class, or null when the player picks a class from classOptions. */
  className: string | null;
  classOptions: string[];
  ability: AbilityKey | null;
  ruleset: Ruleset;
  /** Cantrip picks offered; 0 means open-ended. */
  cantripCount: number;
  /** Leveled spell picks offered; 0 means open-ended. Picks at arcanum levels count apart. */
  leveledCount: number;
  /** Highest spell level unlocked (1 for Magic Initiate). */
  maxLevel: number;
  /** Spell levels that each allow one extra pick (Warlock Mystic Arcanum, levels 6-9). */
  arcanumLevels: number[];
  /** Always-prepared subclass spells (domain, oath, patron, origin spells) up to the unlocked level. */
  alwaysPrepared: AlwaysPreparedSpell[];
  /** Source label for the always-prepared spells (e.g. "Cleric · Life Domain Spells"), or null. */
  alwaysPreparedSource: string | null;
  /** Magic Initiate: the level 1 spell can be cast once per Long Rest without a slot. */
  freeCastLeveled: boolean;
  hint: string;
}

/** One always-prepared spell from a subclass feature. */
export interface AlwaysPreparedSpell {
  name: string;
  level: number;
}

/** Lowercase letters and digits only, so ' vs ’ and spacing never split a match. */
export function canonicalSpellName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Spell names that carry an owner prefix in 2014 books ("Tasha’s Hideous Laughter"). */
function spellNameAliases(name: string): string[] {
  const wanted = canonicalSpellName(name);
  const short = name.replace(/^[A-Za-z]+['’]s\s+/, '');
  const alias = canonicalSpellName(short);
  return alias && alias !== wanted ? [wanted, alias] : [wanted];
}

/**
 * Spell names from a subclass feature that starts with "You always have these spells prepared."
 * Reads the lists after each "Cantrip:", "Level N:", "Spell level N:" or "<Class> level N:" label.
 */
export function parseAlwaysPreparedSpells(description: string): string[] {
  const text = (description ?? '').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
  if (!/^you always have these spells prepared/i.test(text)) return [];
  const body = text.replace(/^you always have these spells prepared\.?\s*/i, '');
  const names: string[] = [];
  for (const part of body.split(/\.(?:\s+|$)/)) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const label = part.slice(0, colon);
    if (!/\b(?:level|cantrips?)\b/i.test(label)) continue;
    for (const raw of part.slice(colon + 1).split(',')) {
      const name = raw.replace(/\.+$/, '').trim();
      if (name && name.length <= 50) names.push(name);
    }
  }
  return names;
}

/**
 * Always-prepared spells for a subclass feature text, limited to the spell levels the class
 * has unlocked (cantrips always count). Names missing from the built-in list are skipped.
 */
export function alwaysPreparedSpellsFromText(description: string, maxLevel: number): AlwaysPreparedSpell[] {
  const spells: AlwaysPreparedSpell[] = [];
  const seen = new Set<string>();
  for (const name of parseAlwaysPreparedSpells(description)) {
    const level = spellLevelForName(name);
    if (level === null || level > maxLevel) continue;
    const key = canonicalSpellName(name);
    if (seen.has(key)) continue;
    seen.add(key);
    spells.push({ name, level });
  }
  return spells;
}

/** Canonical spell list class name, e.g. "wizard" -> "Wizard". */
export function spellListClass(name: string): string | null {
  const clean = name.trim().toLowerCase();
  if (!clean) return null;
  return SPELL_CLASSES.find((entry) => entry.toLowerCase() === clean) ?? null;
}

/** Parse a Magic Initiate feat name. Returns null when the feat is not Magic Initiate. */
export function magicInitiateGrant(
  featName: string,
  ruleset: Ruleset,
): { className: string | null; classOptions: string[] } | null {
  const clean = featName.trim();
  if (!/^magic initiate\b/i.test(clean)) return null;
  const named = clean.match(/\(\s*([a-z]+)\s*\)/i);
  if (named) {
    const klass = spellListClass(named[1]);
    if (klass) return { className: klass, classOptions: [klass] };
  }
  return {
    className: null,
    classOptions: [...(ruleset === '2014' ? MAGIC_INITIATE_CLASSES_2014 : MAGIC_INITIATE_CLASSES_2024)],
  };
}

/** Read the level 1 cantrip and spell counts from a Spellcasting / Pact Magic feature text. */
export function parseSpellcastingCounts(description: string): { cantrips: number; spells: number } {
  const text = (description ?? '').replace(/\s+/g, ' ');
  const cantripMatch = text.match(/know\s+(\d+)\s+(?:[A-Za-z]+\s+)?cantrips/i);
  const spellMatch =
    text.match(/spellbook\s+containing\s+(\d+)\s+(?:level 1|1st-level)/i) ??
    text.match(/have\s+(\d+)\s+(?:level 1|1st-level)\s+[A-Za-z]+\s+spells\s+in\s+your\s+spellbook/i) ??
    text.match(/(?:prepare|prepares?)\s+(\d+)\s+(?:level 1|1st-level)\s+(?:[A-Za-z]+\s+)?spells/i) ??
    text.match(/(\d+)\s+(?:level 1|1st-level)\s+(?:[A-Za-z]+\s+)?spells/i) ??
    text.match(/(\d+)\s+[A-Za-z]+\s+spells\s+of\s+1st\s+level/i);
  return {
    cantrips: cantripMatch ? Number(cantripMatch[1]) : 0,
    spells: spellMatch ? Number(spellMatch[1]) : 0,
  };
}

function versionRank(entry: SpellLibraryEntry, ruleset: Ruleset): number {
  if (entry.homebrew) return 4;
  if (entry.version === ruleset) return 0;
  if (entry.version === '2014' || entry.version === '2024') return 1;
  return 2;
}

/** One library entry for a spell name and level, preferring the class list and ruleset version. */
export function spellEntryForName(
  entries: SpellLibraryEntry[],
  name: string,
  level: number,
  className: string,
  ruleset: Ruleset,
): SpellLibraryEntry | null {
  const aliases = spellNameAliases(name);
  const inClass = spellPickerEntries(entries, className, ruleset, level).find((entry) =>
    aliases.includes(canonicalSpellName(entry.name)),
  );
  if (inClass) return inClass;
  const anyList = entries
    .filter((entry) => entry.level === level && aliases.includes(canonicalSpellName(entry.name)))
    .sort((a, b) => versionRank(a, ruleset) - versionRank(b, ruleset));
  return anyList[0] ?? null;
}

/**
 * Library entries for one class and spell level. Duplicate names collapse to one row:
 * the character's ruleset wins (PHB 2024 / XGE 2024 or XGE 2014), then books over homebrew.
 */
export function spellPickerEntries(
  entries: SpellLibraryEntry[],
  className: string,
  ruleset: Ruleset,
  level: number,
): SpellLibraryEntry[] {
  const wanted = className.trim().toLowerCase();
  const best = new Map<string, SpellLibraryEntry>();
  for (const entry of entries) {
    if (entry.level !== level) continue;
    if (!entry.classes.some((name) => name.toLowerCase() === wanted)) continue;
    const key = entry.name.trim().toLowerCase();
    const current = best.get(key);
    if (!current || versionRank(entry, ruleset) < versionRank(current, ruleset)) best.set(key, entry);
  }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Convert a library pick to the sheet spell, tagged with the grant that gave it. */
export function spellFromLibrary(entry: SpellLibraryEntry, spec: SpellGrantSpec, ruleset: Ruleset): Spell {
  const spell = toCharacterSpell(entry);
  const version = entry.version === '2014' || entry.version === '2024' ? entry.version : ruleset;
  return {
    ...spell,
    source: spec.source,
    freeCast: spec.freeCastLeveled && spell.level > 0,
    ruleset: version,
  };
}
