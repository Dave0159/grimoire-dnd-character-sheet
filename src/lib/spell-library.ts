import type {
  Spell,
  SpellConditionEffect,
  SpellConditionMode,
  SpellLibraryEntry,
  SpellModifier,
  SpellScaling,
} from './types';

/** Shared spell library helpers. Pure functions: safe on the server and in tests. */

export const SPELL_CLASSES = ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'] as const;

export const SPELL_SCHOOLS = [
  'Abjuration',
  'Conjuration',
  'Divination',
  'Enchantment',
  'Evocation',
  'Illusion',
  'Necromancy',
  'Transmutation',
] as const;

export const DAMAGE_TYPES = [
  'Acid',
  'Bludgeoning',
  'Cold',
  'Fire',
  'Force',
  'Lightning',
  'Necrotic',
  'Piercing',
  'Poison',
  'Psychic',
  'Radiant',
  'Slashing',
  'Thunder',
] as const;

export const DIE_TYPES = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'] as const;

export const CASTING_TIME_UNITS = [
  { value: 'action', label: 'Action' },
  { value: 'bonus action', label: 'Bonus Action' },
  { value: 'reaction', label: 'Reaction' },
  { value: 'minute', label: 'Minute(s)' },
  { value: 'hour', label: 'Hour(s)' },
] as const;

export const RANGE_TYPES = [
  { value: 'self', label: 'Self' },
  { value: 'touch', label: 'Touch' },
  { value: 'ranged', label: 'Ranged (distance)' },
  { value: 'sight', label: 'Sight' },
  { value: 'unlimited', label: 'Unlimited' },
  { value: 'special', label: 'Special' },
] as const;

export const DURATION_TYPES = [
  { value: 'instantaneous', label: 'Instantaneous' },
  { value: 'concentration', label: 'Concentration' },
  { value: 'timed', label: 'Timed' },
  { value: 'until-dispelled', label: 'Until dispelled' },
  { value: 'special', label: 'Special' },
] as const;

export const DURATION_UNITS = [
  { value: 'round', label: 'Round(s)' },
  { value: 'minute', label: 'Minute(s)' },
  { value: 'hour', label: 'Hour(s)' },
  { value: 'day', label: 'Day(s)' },
] as const;

export const MODIFIER_TYPES = [
  'Damage',
  'Healing',
  'Temporary Hit Points',
  'Bonus',
  'Proficiency',
  'Armor Class',
  'Saving Throw',
  'Speed',
  'Other',
] as const;

export const SCALING_TYPES = [
  { value: 'spell-slot', label: 'Spell Slot Level' },
  { value: 'character-level', label: 'Character Level (Cantrip)' },
  { value: 'both', label: 'Spell Slot or Character Level' },
] as const;

export const SCALE_EFFECTS = [
  'Add Dice',
  'Add Fixed Value',
  'Add Dice and Fixed Value',
  'Add Target',
  'Double Dice',
  'Other',
] as const;

export const CONDITION_EFFECTS: { value: SpellConditionMode; label: string }[] = [
  { value: 'apply', label: 'Apply: give the condition to the target' },
  { value: 'remove', label: 'Remove: end the condition on the target' },
  { value: 'suppress', label: 'Suppress: pause the condition temporarily' },
];

export function libraryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'spell-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function int(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : fallback;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  const number = int(value, fallback);
  return Math.min(max, Math.max(min, number));
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    const clean = text(item);
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    result.push(clean);
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function normalizeModifier(input: unknown): SpellModifier | null {
  if (!isRecord(input)) return null;
  const type = text(input.type) || 'Other';
  return {
    id: text(input.id) || libraryId(),
    type,
    subtype: text(input.subtype),
    diceCount: clampInt(input.diceCount, 0, 100, 0),
    dieType: text(input.dieType) || 'd6',
    fixedValue: int(input.fixedValue, 0),
    usePrimaryStat: Boolean(input.usePrimaryStat),
    durationValue: clampInt(input.durationValue, 0, 100000, 0),
    durationUnit: text(input.durationUnit),
    details: text(input.details),
  };
}

export function normalizeScaling(input: unknown): SpellScaling | null {
  if (!isRecord(input)) return null;
  return {
    id: text(input.id) || libraryId(),
    scalingLevelValue: clampInt(input.scalingLevelValue, 1, 20, 1),
    modifierId: text(input.modifierId),
    scaleEffect: text(input.scaleEffect) || 'Add Dice',
    diceCount: clampInt(input.diceCount, 0, 100, 0),
    dieType: text(input.dieType) || 'd6',
    fixedValue: int(input.fixedValue, 0),
    details: text(input.details),
  };
}

export function normalizeConditionEffect(input: unknown): SpellConditionEffect | null {
  if (!isRecord(input)) return null;
  const effect = input.effect === 'remove' || input.effect === 'suppress' || input.effect === 'apply' ? input.effect : 'apply';
  return {
    id: text(input.id) || libraryId(),
    hide: Boolean(input.hide),
    effect,
    condition: text(input.condition),
    durationValue: clampInt(input.durationValue, 0, 100000, 0),
    durationUnit: text(input.durationUnit),
    details: text(input.details),
  };
}

export function normalizeModifierList(value: unknown): SpellModifier[] {
  return Array.isArray(value) ? value.map(normalizeModifier).filter((item): item is SpellModifier => !!item) : [];
}

export function normalizeScalingList(value: unknown): SpellScaling[] {
  return Array.isArray(value) ? value.map(normalizeScaling).filter((item): item is SpellScaling => !!item) : [];
}

export function normalizeConditionEffectList(value: unknown): SpellConditionEffect[] {
  return Array.isArray(value)
    ? value.map(normalizeConditionEffect).filter((item): item is SpellConditionEffect => !!item)
    : [];
}

/** Normalize a library row (built-in JSON, database row, or form draft). */
export function normalizeLibraryEntry(input: unknown): SpellLibraryEntry | null {
  if (!isRecord(input)) return null;
  const name = text(input.name);
  if (!name) return null;
  const components = isRecord(input.components) ? input.components : {};
  const rollRaw = input.roll;
  const roll = rollRaw === 'attack' || rollRaw === 'save' ? rollRaw : null;
  const seedKey = text(input.seedKey ?? input.seed_key);
  return {
    id: text(input.id) || libraryId(),
    seedKey: seedKey || null,
    name,
    version: text(input.version) || '1',
    level: clampInt(input.level, 0, 9, 0),
    school: text(input.school) || 'Evocation',
    castingTimeValue: clampInt(input.castingTimeValue, 0, 1000, 1),
    castingTimeUnit: text(input.castingTimeUnit) || 'action',
    reactionDescription: text(input.reactionDescription),
    components: { v: Boolean(components.v), s: Boolean(components.s), m: Boolean(components.m) },
    materialDescription: text(input.materialDescription),
    rangeType: text(input.rangeType) || 'self',
    rangeDistance: clampInt(input.rangeDistance, 0, 100000, 0),
    durationType: text(input.durationType) || 'instantaneous',
    durationValue: clampInt(input.durationValue, 0, 100000, 0),
    durationUnit: text(input.durationUnit) || 'minute',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    ritual: Boolean(input.ritual),
    higherLevelScaling: Boolean(input.higherLevelScaling),
    higherLevelScalingType: text(input.higherLevelScalingType) || 'spell-slot',
    classes: stringList(input.classes),
    modifiers: normalizeModifierList(input.modifiers),
    higherLevels: normalizeScalingList(input.higherLevels),
    conditions: normalizeConditionEffectList(input.conditions),
    homebrew: Boolean(input.homebrew),
    source: text(input.source) || (input.homebrew ? 'Homebrew' : 'PHB 2024 (SRD 5.2)'),
    roll,
    owner_id: input.owner_id == null ? null : text(input.owner_id),
    created_at: text(input.created_at) || undefined,
    updated_at: text(input.updated_at) || undefined,
  };
}

export function normalizeLibraryList(value: unknown): SpellLibraryEntry[] {
  return Array.isArray(value)
    ? value.map(normalizeLibraryEntry).filter((item): item is SpellLibraryEntry => !!item)
    : [];
}

// ---------------------------------------------------------------------------
// Display text builders
// ---------------------------------------------------------------------------

function plural(value: number, unit: string): string {
  return value === 1 || unit === 'action' || unit === 'bonus action' || unit === 'reaction' ? unit : `${unit}s`;
}

export function castingTimeText(entry: Pick<SpellLibraryEntry, 'castingTimeValue' | 'castingTimeUnit' | 'reactionDescription'>): string {
  const value = Math.max(1, entry.castingTimeValue || 1);
  const unit = entry.castingTimeUnit || 'action';
  const base = `${value} ${plural(value, unit)}`;
  if (unit === 'reaction' && entry.reactionDescription.trim()) {
    const extra = entry.reactionDescription.trim();
    return `${base} (${/^which\b/i.test(extra) ? extra : `which you take ${extra}`})`;
  }
  return base;
}

export function componentsText(entry: Pick<SpellLibraryEntry, 'components' | 'materialDescription'>): string {
  const letters = [
    entry.components.v ? 'V' : null,
    entry.components.s ? 'S' : null,
    entry.components.m ? 'M' : null,
  ].filter(Boolean) as string[];
  const material = entry.components.m && entry.materialDescription.trim() ? ` (${entry.materialDescription.trim()})` : '';
  return letters.join(', ') + material;
}

export function rangeText(entry: Pick<SpellLibraryEntry, 'rangeType' | 'rangeDistance'>): string {
  const distance = entry.rangeDistance;
  switch (entry.rangeType) {
    case 'self':
      return 'Self';
    case 'touch':
      return 'Touch';
    case 'ranged':
      return distance > 0 ? `${distance} feet` : 'Ranged';
    case 'sight':
      return 'Sight';
    case 'unlimited':
      return 'Unlimited';
    default:
      return 'Special';
  }
}

export function durationText(entry: Pick<SpellLibraryEntry, 'durationType' | 'durationValue' | 'durationUnit'>): string {
  const value = Math.max(0, entry.durationValue);
  const unit = entry.durationUnit || 'minute';
  switch (entry.durationType) {
    case 'instantaneous':
      return 'Instantaneous';
    case 'concentration':
      return value > 0 ? `Concentration, up to ${value} ${plural(value, unit)}` : 'Concentration';
    case 'timed':
      return value > 0 ? `${value} ${plural(value, unit)}` : 'Special';
    case 'until-dispelled':
      return 'Until dispelled';
    default:
      return 'Special';
  }
}

export function diceText(diceCount: number, dieType: string, fixedValue: number): string {
  const dice = diceCount > 0 ? `${diceCount}${dieType || 'd6'}` : '';
  const fixed = fixedValue !== 0 ? `${fixedValue > 0 ? '+' : ''}${fixedValue}` : '';
  return `${dice}${fixed}` || '0';
}

export function modifierLabel(modifier: SpellModifier): string {
  return [modifier.type, modifier.subtype].filter(Boolean).join(' ');
}

export function modifierText(modifier: SpellModifier): string {
  const amount = diceText(modifier.diceCount, modifier.dieType, modifier.fixedValue);
  const withStat = modifier.usePrimaryStat ? `${amount} + spellcasting modifier` : amount;
  let summary: string;
  if (modifier.type === 'Damage') summary = `${withStat} ${modifier.subtype || ''} damage`.replace(/\s+/g, ' ');
  else if (modifier.type === 'Healing') summary = `Heal ${withStat}${modifier.subtype ? ` (${modifier.subtype})` : ''}`;
  else if (modifier.type === 'Temporary Hit Points') summary = `Gain ${withStat} Temporary Hit Points`;
  else summary = `${modifierLabel(modifier)}: ${withStat}`;
  const duration =
    modifier.durationValue > 0 ? ` for ${modifier.durationValue} ${plural(modifier.durationValue, modifier.durationUnit || 'minute')}` : '';
  return `${summary}${duration}${modifier.details ? `. ${modifier.details}` : ''}`;
}

export function scalingText(scaling: SpellScaling, modifiers: SpellModifier[]): string {
  const target = modifiers.find((modifier) => modifier.id === scaling.modifierId);
  const targetLabel = target ? modifierLabel(target) : 'modifier';
  const amount = diceText(scaling.diceCount, scaling.dieType, scaling.fixedValue);
  let effect: string;
  if (scaling.scaleEffect === 'Add Target') {
    effect = `Add ${scaling.fixedValue > 0 ? scaling.fixedValue : 1} additional target`;
  } else if (scaling.scaleEffect === 'Double Dice') {
    effect = 'Double the dice';
  } else if (scaling.scaleEffect === 'Add Fixed Value') {
    effect = `+${scaling.fixedValue}`;
  } else if (scaling.scaleEffect === 'Add Dice' || scaling.scaleEffect === 'Add Dice and Fixed Value') {
    effect = `+${amount}`;
  } else {
    effect = [amount !== '0' ? amount : '', scaling.details].filter(Boolean).join(' ') || 'Special';
  }
  const step = scaling.scalingLevelValue || 1;
  const every = `per ${step} level${step > 1 ? 's' : ''} above the base`;
  const detail = scaling.details && scaling.scaleEffect !== 'Other' ? `. ${scaling.details}` : '';
  return `${targetLabel}: ${effect} ${every}${detail}`.replace(/\s+/g, ' ').trim();
}

export function conditionEffectText(condition: SpellConditionEffect): string {
  const verb = condition.effect === 'apply' ? 'Apply' : condition.effect === 'remove' ? 'Remove' : 'Suppress';
  const duration =
    condition.durationValue > 0
      ? ` for ${condition.durationValue} ${plural(condition.durationValue, condition.durationUnit || 'minute')}`
      : '';
  return `${verb} ${condition.condition || 'condition'}${duration}${condition.details ? `. ${condition.details}` : ''}`;
}

/** Guess whether a spell needs an attack roll or a save from its rules text. */
export function inferRoll(description: string): 'attack' | 'save' | null {
  if (/saving throw/i.test(description)) return 'save';
  if (/spell attack/i.test(description)) return 'attack';
  return null;
}

// ---------------------------------------------------------------------------
// Library entry -> character sheet spell
// ---------------------------------------------------------------------------

export function toCharacterSpell(entry: SpellLibraryEntry): Spell {
  const firstDamage = entry.modifiers.find((modifier) => modifier.type === 'Damage' && (modifier.diceCount > 0 || modifier.fixedValue !== 0));
  return {
    id: libraryId(),
    name: entry.name,
    level: entry.level,
    school: entry.school,
    castingTime: castingTimeText(entry),
    range: rangeText(entry),
    components: componentsText(entry),
    duration: durationText(entry),
    concentration: entry.durationType === 'concentration',
    ritual: entry.ritual,
    roll: entry.roll ?? inferRoll(entry.description),
    attackBonus: null,
    saveDc: null,
    damage: firstDamage ? diceText(firstDamage.diceCount, firstDamage.dieType, firstDamage.fixedValue) : '',
    damageType: firstDamage?.subtype ?? '',
    description: entry.description,
    source: entry.homebrew ? `Homebrew${entry.version ? ` v${entry.version}` : ''}` : entry.source,
    tags: entry.homebrew ? ['Homebrew'] : [],
    freeCast: false,
    homebrew: entry.homebrew,
    version: entry.version,
    classes: [...entry.classes],
    modifiers: entry.modifiers.map((modifier) => ({ ...modifier })),
    higherLevels: entry.higherLevels.map((scaling) => ({ ...scaling })),
    spellConditions: entry.conditions.map((condition) => ({ ...condition })),
    libraryId: entry.id,
  };
}

// ---------------------------------------------------------------------------
// PDF import enrichment
// ---------------------------------------------------------------------------

export function lookupName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9]/g, '');
}

export function findLibraryEntry(
  library: SpellLibraryEntry[],
  name: string,
  level?: number,
): SpellLibraryEntry | undefined {
  const key = lookupName(name);
  if (!key) return undefined;
  const matches = library.filter((entry) => lookupName(entry.name) === key);
  if (matches.length === 0) return undefined;
  if (level !== undefined) {
    const sameLevel = matches.find((entry) => entry.level === level);
    if (sameLevel) return sameLevel;
  }
  return matches.find((entry) => !entry.homebrew) ?? matches[0];
}

/**
 * Fill gaps on imported spells from the library (PHB 2024 + shared homebrew).
 * Values read from the PDF always win; only empty fields are filled.
 */
export function enrichImportedSpells(
  spells: Spell[],
  library: SpellLibraryEntry[],
): { spells: Spell[]; matched: number } {
  let matched = 0;
  const result = spells.map((spell) => {
    const entry = findLibraryEntry(library, spell.name, spell.level);
    if (!entry) return spell;
    matched += 1;
    const damageMod = entry.modifiers.find((modifier) => modifier.type === 'Damage' && (modifier.diceCount > 0 || modifier.fixedValue !== 0));
    const inferredRoll = entry.roll ?? inferRoll(entry.description);
    return {
      ...spell,
      school: spell.school || entry.school,
      castingTime: spell.castingTime || castingTimeText(entry),
      range: spell.range || rangeText(entry),
      components: spell.components || componentsText(entry),
      duration: spell.duration || durationText(entry),
      concentration: spell.concentration || entry.durationType === 'concentration',
      ritual: spell.ritual || entry.ritual,
      roll: spell.roll ?? inferredRoll,
      damage: spell.damage || (damageMod ? diceText(damageMod.diceCount, damageMod.dieType, damageMod.fixedValue) : ''),
      damageType: spell.damageType || damageMod?.subtype || '',
      // Some exports put only a component shorthand (e.g. "V/S") in the notes field.
      description: spell.description.trim().length >= 20 ? spell.description : entry.description,
      homebrew: spell.homebrew ?? entry.homebrew,
      version: spell.version ?? entry.version,
      classes: spell.classes?.length ? spell.classes : [...entry.classes],
      modifiers: spell.modifiers?.length ? spell.modifiers : entry.modifiers.map((modifier) => ({ ...modifier })),
      higherLevels: spell.higherLevels?.length ? spell.higherLevels : entry.higherLevels.map((scaling) => ({ ...scaling })),
      spellConditions: spell.spellConditions?.length
        ? spell.spellConditions
        : entry.conditions.map((condition) => ({ ...condition })),
      libraryId: spell.libraryId ?? entry.id,
      tags: entry.homebrew && !spell.tags.some((tag) => /homebrew/i.test(tag)) ? [...spell.tags, 'Homebrew'] : spell.tags,
    } satisfies Spell;
  });
  return { spells: result, matched };
}

/** Class names found in a character's class line, e.g. "Barbarian 3 / Warlock 1" -> ["Warlock"]. */
export function characterClasses(classLine: string): string[] {
  const line = (classLine || '').toLowerCase();
  return SPELL_CLASSES.filter((name) => new RegExp(`\\b${name.toLowerCase()}\\b`).test(line));
}

/** Filter library entries by class. "all" keeps every entry; "" keeps entries with no class. */
export function matchesClassFilter(entry: SpellLibraryEntry, classFilter: string): boolean {
  if (classFilter === 'all') return true;
  if (classFilter === 'any') return true;
  return entry.classes.some((name) => name.toLowerCase() === classFilter.toLowerCase());
}
