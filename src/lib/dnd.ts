import type {
  AbilityKey,
  AbilityScores,
  ActiveCondition,
  ActionItem,
  Character,
  CreatureCategory,
  ExtraCreature,
  Feature,
  InventoryItem,
  SaveEntry,
  SavingThrows,
  SkillEntry,
  SkillKey,
  Skills,
  Senses,
  Spell,
  SpellSection,
} from './types';
import { normalizeConditionEffectList, normalizeModifierList, normalizeScalingList } from './spell-library';
import { isAvatarDataUrl } from './portrait';
import { BASE_EQUIPMENT } from '../data/dnd/equipment';

export const ABILITIES: { key: AbilityKey; label: string }[] = [
  { key: 'str', label: 'Strength' },
  { key: 'dex', label: 'Dexterity' },
  { key: 'con', label: 'Constitution' },
  { key: 'int', label: 'Intelligence' },
  { key: 'wis', label: 'Wisdom' },
  { key: 'cha', label: 'Charisma' },
];

export const ABILITY_KEYS = ABILITIES.map((a) => a.key);

export const SKILLS: { id: SkillKey; name: string; ability: AbilityKey }[] = [
  { id: 'acrobatics', name: 'Acrobatics', ability: 'dex' },
  { id: 'animal-handling', name: 'Animal Handling', ability: 'wis' },
  { id: 'arcana', name: 'Arcana', ability: 'int' },
  { id: 'athletics', name: 'Athletics', ability: 'str' },
  { id: 'deception', name: 'Deception', ability: 'cha' },
  { id: 'history', name: 'History', ability: 'int' },
  { id: 'insight', name: 'Insight', ability: 'wis' },
  { id: 'intimidation', name: 'Intimidation', ability: 'cha' },
  { id: 'investigation', name: 'Investigation', ability: 'int' },
  { id: 'medicine', name: 'Medicine', ability: 'wis' },
  { id: 'nature', name: 'Nature', ability: 'int' },
  { id: 'perception', name: 'Perception', ability: 'wis' },
  { id: 'performance', name: 'Performance', ability: 'cha' },
  { id: 'persuasion', name: 'Persuasion', ability: 'cha' },
  { id: 'religion', name: 'Religion', ability: 'int' },
  { id: 'sleight-of-hand', name: 'Sleight of Hand', ability: 'dex' },
  { id: 'stealth', name: 'Stealth', ability: 'dex' },
  { id: 'survival', name: 'Survival', ability: 'wis' },
];

export const SKILL_IDS = SKILLS.map((s) => s.id);

/** Cumulative XP needed to reach each level (2024 Player's Handbook). */
export const XP_THRESHOLDS = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000,
  195000, 225000, 265000, 305000, 355000,
];

export const CONDITION_SHORT: Record<string, string> = {
  Blinded: 'Can’t see; attacks against you have Advantage, yours have Disadvantage.',
  Charmed: 'Can’t attack the charmer; the charmer has Advantage on social checks.',
  Deafened: 'Can’t hear; fail checks that require hearing.',
  Exhaustion: '−2 to D20 Tests and −5 ft. Speed per level. Level 6 is death.',
  Frightened: 'Disadvantage on checks and attacks while the source is in sight.',
  Grappled: 'Speed 0; Disadvantage on attacks against anyone but the grappler.',
  Incapacitated: 'No action, Bonus Action, or Reaction; Concentration broken; can’t speak.',
  Invisible: 'Attacks against you have Disadvantage; your attacks have Advantage.',
  Paralyzed: 'Incapacitated; fail STR and DEX saves; nearby hits are critical.',
  Petrified: 'Incapacitated; Resistance to all damage; immune to Poisoned.',
  Poisoned: 'Disadvantage on attack rolls and ability checks.',
  Prone: 'Disadvantage on attack rolls; attacks within 5 ft. have Advantage against you.',
  Restrained: 'Speed 0; Disadvantage on DEX saves and attack rolls.',
  Stunned: 'Incapacitated; fail STR and DEX saves.',
  Unconscious: 'Incapacitated and Prone; fail STR and DEX saves.',
};

export function uid(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function asInt(value: unknown, fallback = 0): number {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function abilityModifier(score: number): number {
  return Math.floor((asInt(score, 10) - 10) / 2);
}

export function formatMod(value: number): string {
  const n = asInt(value);
  return n >= 0 ? `+${n}` : `${n}`;
}

export function proficiencyBonus(level: number): number {
  return 2 + Math.floor((clamp(asInt(level, 1), 1, 20) - 1) / 4);
}

export function levelFromXp(xp: number): number {
  const safe = Math.max(0, asInt(xp));
  let level = 1;
  for (let i = 0; i < XP_THRESHOLDS.length; i += 1) {
    if (safe >= XP_THRESHOLDS[i]) level = i + 1;
  }
  return level;
}

export function xpProgress(character: Pick<Character, 'xp' | 'level'>): {
  level: number;
  nextLevel: number;
  floor: number;
  ceiling: number;
  percent: number;
  toNext: number;
} {
  const level = clamp(asInt(character.level, 1), 1, 20);
  const floor = XP_THRESHOLDS[level - 1] ?? 0;
  if (level >= 20) {
    return { level: 20, nextLevel: 20, floor, ceiling: floor, percent: 100, toNext: 0 };
  }
  const ceiling = XP_THRESHOLDS[level] ?? floor + 300;
  const xp = Math.max(floor, asInt(character.xp));
  const percent = clamp(Math.round(((xp - floor) / Math.max(1, ceiling - floor)) * 100), 0, 100);
  return { level, nextLevel: level + 1, floor, ceiling, percent, toNext: Math.max(0, ceiling - xp) };
}

export function abilityItems(scores: AbilityScores): Record<AbilityKey, { score: number; mod: number }> {
  return ABILITY_KEYS.reduce(
    (acc, key) => {
      const score = asInt(scores[key], 10);
      acc[key] = { score, mod: abilityModifier(score) };
      return acc;
    },
    {} as Record<AbilityKey, { score: number; mod: number }>,
  );
}

export function saveTotal(character: Character, key: AbilityKey): number {
  const entry = character.saving_throws[key];
  if (entry?.bonusOverride !== null && entry?.bonusOverride !== undefined) return entry.bonusOverride;
  const mod = abilityModifier(character.ability_scores[key]);
  // Danger Sense (Barbarian 2) is modeled as a manual Advantage badge; 2024 rules do not add proficiency.
  return mod + (entry?.proficient ? character.proficiency_bonus : 0);
}

export function skillTotal(character: Character, id: SkillKey): number {
  const entry = character.skills[id];
  const def = SKILLS.find((s) => s.id === id);
  if (entry?.bonusOverride !== null && entry?.bonusOverride !== undefined) return entry.bonusOverride;
  const mod = abilityModifier(character.ability_scores[def?.ability ?? 'wis']);
  const multiplier = entry?.expertise ? 2 : entry?.proficient ? 1 : 0;
  return mod + character.proficiency_bonus * multiplier;
}

export function passiveScore(character: Character, id: 'perception' | 'investigation' | 'insight'): number {
  const override = character.senses.passiveOverrides?.[id];
  if (override !== null && override !== undefined) return override;
  return 10 + skillTotal(character, id);
}

export function initiativeTotal(character: Character): number {
  return abilityModifier(character.ability_scores.dex) + asInt(character.initiative_bonus);
}

export interface ArmorStats {
  kind: 'armor' | 'shield';
  ac: number;
  dex: boolean;
  maxDex: number | null;
}

/** Armor stats for an inventory item: saved fields first, then the base equipment table by name. */
export function armorStatsFor(item: InventoryItem): ArmorStats | null {
  if (item.armorKind && typeof item.acBase === 'number') {
    return {
      kind: item.armorKind,
      ac: item.acBase,
      dex: item.armorKind === 'armor' && Boolean(item.acDexBonus),
      maxDex: item.armorKind === 'armor' ? item.acMaxBonus ?? null : null,
    };
  }
  const base = BASE_EQUIPMENT[item.name.trim()];
  if (base && (base.kind === 'armor' || base.kind === 'shield') && typeof base.ac === 'number') {
    return {
      kind: base.kind,
      ac: base.ac,
      dex: base.kind === 'armor' && Boolean(base.acDex),
      maxDex: base.kind === 'armor' ? base.acMaxDex ?? null : null,
    };
  }
  return null;
}

type ArmorFeature = Pick<Feature, 'name'> & Partial<Pick<Feature, 'description' | 'source'>>;

interface ArmorInput {
  ability_scores: AbilityScores;
  inventory: Character['inventory'];
  features?: ArmorFeature[];
  spells?: Pick<SpellSection, 'items'>;
  proficiencies?: Pick<Character['proficiencies'], 'armor'>;
  class_line?: string;
}

interface AcBaseOption {
  value: number;
  allowsShield: boolean;
}

function armorFeatureName(feature: ArmorFeature): string {
  return feature.name.trim().toLowerCase();
}

function hasFeatureNamed(features: ArmorFeature[] | undefined, name: string): boolean {
  const target = name.trim().toLowerCase();
  return (features ?? []).some((feature) => armorFeatureName(feature) === target);
}

function armorFeatureText(features: ArmorFeature[] | undefined): string {
  return (features ?? [])
    .map((feature) => `${feature.name} ${feature.source ?? ''} ${feature.description ?? ''}`)
    .join(' ')
    .toLowerCase();
}

/** Fighting Style: Defense adds +1 AC while wearing armor. */
function hasDefenseStyle(features: ArmorFeature[] | undefined): boolean {
  return (features ?? []).some(
    (feature) =>
      armorFeatureName(feature) === 'defense' ||
      /chosen fighting style:[^\n]*\bdefense\b/i.test(feature.description ?? ''),
  );
}

function hasMediumArmorMaster(features: ArmorFeature[] | undefined): boolean {
  return hasFeatureNamed(features, 'Medium Armor Master') || /\bmedium armor master\b/i.test(armorFeatureText(features));
}

function hasArmorOfShadows(features: ArmorFeature[] | undefined): boolean {
  return (features ?? []).some((feature) => {
    if (armorFeatureName(feature) === 'armor of shadows') return true;
    return /eldritch invocation/i.test(armorFeatureName(feature)) && /armor of shadows/i.test(feature.description ?? '');
  });
}

/** Mage Armor (spell or Armor of Shadows invocation) gives a 13 + DEX base AC while unarmored. */
function hasMageArmor(input: ArmorInput): boolean {
  if ((input.spells?.items ?? []).some((spell) => spell.name.trim().toLowerCase() === 'mage armor')) return true;
  if (hasFeatureNamed(input.features, 'Mage Armor')) return true;
  return hasArmorOfShadows(input.features);
}

/** Barkskin sets a floor of 17 on the final AC. */
function hasBarkskin(input: ArmorInput): boolean {
  if ((input.spells?.items ?? []).some((spell) => spell.name.trim().toLowerCase() === 'barkskin')) return true;
  return hasFeatureNamed(input.features, 'Barkskin');
}

/** Alternative unarmored base formulas. All are valid only while no armor is worn. */
function unarmoredBaseOptions(input: ArmorInput, dexMod: number): AcBaseOption[] {
  const options: AcBaseOption[] = [];
  const scores = input.ability_scores;
  for (const feature of input.features ?? []) {
    if (armorFeatureName(feature) !== 'unarmored defense') continue;
    const text = `${feature.description ?? ''} ${feature.source ?? ''} ${input.class_line ?? ''}`.toLowerCase();
    // Barbarian: 10 + DEX + CON, Shield allowed. Monk: 10 + DEX + WIS, no Shield.
    if (/\bconstitution\b|\bbarbarian\b/.test(text)) {
      options.push({ value: 10 + dexMod + abilityModifier(scores.con), allowsShield: true });
    }
    if (/\bwisdom\b|\bmonk\b/.test(text)) {
      options.push({ value: 10 + dexMod + abilityModifier(scores.wis), allowsShield: false });
    }
  }
  if (hasFeatureNamed(input.features, 'Draconic Resilience')) {
    options.push({ value: 10 + dexMod + abilityModifier(scores.cha), allowsShield: true });
  }
  if (hasFeatureNamed(input.features, 'Dazzling Footwork')) {
    options.push({ value: 10 + dexMod + abilityModifier(scores.cha), allowsShield: false });
  }
  if (hasFeatureNamed(input.features, 'Iron Chin')) {
    options.push({ value: 12 + abilityModifier(scores.con), allowsShield: false });
  }
  if (hasMageArmor(input)) {
    options.push({ value: 13 + dexMod, allowsShield: true });
  }
  return options;
}

/** null means the sheet has no armor proficiency text yet, so assume Shield training. */
function shieldTraining(input: ArmorInput): boolean | null {
  const armor = (input.proficiencies?.armor ?? '').trim();
  if (!armor) return null;
  return /shield/i.test(armor);
}

/**
 * Final AC: choose one valid base formula (highest wins, formulas never stack), then add stacking
 * bonuses (Shield, Defense), then apply an AC floor (Barkskin).
 */
export function armorClassFor(input: ArmorInput): number {
  const dexMod = abilityModifier(input.ability_scores.dex);
  const dexScore = asInt(input.ability_scores.dex, 10);
  let shield = 0;
  let hasShield = false;
  let bestArmor: number | null = null;
  const mediumMaster = hasMediumArmorMaster(input.features);
  for (const item of input.inventory.items) {
    if (!item.equipped) continue;
    const stats = armorStatsFor(item);
    if (!stats) continue;
    if (stats.kind === 'shield') {
      hasShield = true;
      shield = Math.max(shield, stats.ac);
    } else {
      // Medium Armor Master raises the DEX cap from +2 to +3 when DEX is 16+.
      const cap = stats.dex ? (mediumMaster && stats.maxDex === 2 && dexScore >= 16 ? 3 : stats.maxDex ?? 99) : 0;
      const value = stats.ac + (stats.dex ? Math.min(dexMod, cap) : 0);
      if (bestArmor === null || value > bestArmor) bestArmor = value;
    }
  }
  let base: number;
  let allowsShield = true;
  if (bestArmor !== null) {
    // Worn armor replaces the unarmored base; other base formulas never stack with it.
    base = bestArmor;
  } else {
    const candidates: AcBaseOption[] = [{ value: 10 + dexMod, allowsShield: true }, ...unarmoredBaseOptions(input, dexMod)];
    // A Shield blocks base formulas that require no Shield (Monk, Dazzling Footwork, Iron Chin).
    const valid = hasShield ? candidates.filter((option) => option.allowsShield) : candidates;
    let chosen = valid[0];
    for (const option of valid) {
      if (option.value > chosen.value) chosen = option;
    }
    base = chosen.value;
    allowsShield = chosen.allowsShield;
  }
  // Bonuses stack on the chosen base formula.
  const trained = shieldTraining(input);
  const shieldBonus = hasShield && allowsShield && trained !== false ? shield : 0;
  const defenseBonus = bestArmor !== null && hasDefenseStyle(input.features) ? 1 : 0;
  let ac = base + shieldBonus + defenseBonus;
  // Barkskin sets a floor on the final AC, after bonuses and penalties.
  if (hasBarkskin(input)) ac = Math.max(ac, 17);
  return ac;
}

/** Changes that can move AC: ability scores, AC features, Mage Armor, Barkskin, shield training, or worn gear. */
function armorKey(input: ArmorInput): string {
  const dexMod = abilityModifier(input.ability_scores.dex);
  return JSON.stringify([
    asInt(input.ability_scores.dex, 10),
    asInt(input.ability_scores.con, 10),
    asInt(input.ability_scores.wis, 10),
    asInt(input.ability_scores.cha, 10),
    unarmoredBaseOptions(input, dexMod).map((option) => [option.value, option.allowsShield]),
    hasDefenseStyle(input.features),
    hasMediumArmorMaster(input.features),
    hasBarkskin(input),
    shieldTraining(input),
    input.inventory.items.flatMap((item) => {
      const stats = armorStatsFor(item);
      return stats ? [[item.id, item.name, item.equipped, stats]] : [];
    }),
  ]);
}

/** Recompute AC when equipment, ability scores, or AC features changed. A manual AC edit wins. */
export function syncArmorClass(next: Character, previous: Character): Character {
  if (next.ac !== previous.ac) return next;
  if (armorKey(next) === armorKey(previous)) return next;
  const ac = armorClassFor(next);
  return ac === next.ac ? next : { ...next, ac };
}

export function spellStats(character: Pick<Character, 'ability_scores' | 'proficiency_bonus' | 'spells'>): {
  ability: AbilityKey;
  modifier: number;
  attack: number;
  dc: number;
} {
  const ability = character.spells.ability;
  const modifier = abilityModifier(character.ability_scores[ability]);
  return {
    ability,
    modifier,
    attack: modifier + character.proficiency_bonus,
    dc: 8 + modifier + character.proficiency_bonus,
  };
}

export function spellGroupLabels(spells: SpellSection): { key: string; label: string }[] {
  const levels = new Set(spells.items.map((s) => s.level));
  return [...levels]
    .sort((a, b) => a - b)
    .map((level) => ({ key: String(level), label: level === 0 ? '-0-' : ordinal(level) }));
}

export function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'TH' : n % 10 === 1 ? 'ST' : n % 10 === 2 ? 'ND' : n % 10 === 3 ? 'RD' : 'TH';
  return `${n}${suffix}`;
}

export function spellBadge(spell: Spell): 'AT WILL' | 'USE' | 'CAST' {
  if (spell.level === 0) return 'AT WILL';
  return spell.freeCast ? 'CAST' : 'USE';
}

export function actionHit(action: ActionItem): string {
  if (action.bonusOverride !== null && action.bonusOverride !== undefined) return formatMod(action.bonusOverride);
  if (typeof action.attackBonus === 'number') return formatMod(action.attackBonus);
  if (typeof action.hitDc === 'number') return `DC ${action.hitDc}`;
  return '—';
}

export function inventoryWeight(items: InventoryItem[]): number {
  return Math.round(items.reduce((sum, item) => sum + Math.max(0, Number(item.weight) || 0) * Math.max(0, Number(item.quantity) || 0), 0) * 10) / 10;
}

export function encumbrance(character: Pick<Character, 'ability_scores' | 'inventory'>): {
  carried: number;
  capacity: number;
  encumberedAt: number;
  heavilyEncumberedAt: number;
  percent: number;
  status: 'Unencumbered' | 'Encumbered' | 'Heavily Encumbered' | 'Over Capacity';
} {
  const carried = inventoryWeight(character.inventory.items);
  const strength = Math.max(0, asInt(character.ability_scores.str, 10));
  const capacity = strength * 15;
  const encumberedAt = strength * 5;
  const heavilyEncumberedAt = strength * 10;
  let status: 'Unencumbered' | 'Encumbered' | 'Heavily Encumbered' | 'Over Capacity' = 'Unencumbered';
  if (carried > capacity) status = 'Over Capacity';
  else if (carried > heavilyEncumberedAt) status = 'Heavily Encumbered';
  else if (carried > encumberedAt) status = 'Encumbered';
  return {
    carried,
    capacity,
    encumberedAt,
    heavilyEncumberedAt,
    percent: capacity > 0 ? clamp(Math.round((carried / capacity) * 100), 0, 100) : 100,
    status,
  };
}

export function applyDamage(currentHp: number, tempHp: number, amount: number): { current_hp: number; temp_hp: number } {
  const dmg = Math.max(0, asInt(amount));
  const temp = Math.max(0, asInt(tempHp));
  const current = Math.max(0, asInt(currentHp));
  const absorbed = Math.min(temp, dmg);
  return { current_hp: Math.max(0, current - (dmg - absorbed)), temp_hp: temp - absorbed };
}

export function applyHeal(currentHp: number, maxHp: number, amount: number): number {
  return Math.min(Math.max(0, asInt(maxHp)), Math.max(0, asInt(currentHp)) + Math.max(0, asInt(amount)));
}

/** Returns only HP fields. Shared RPC applies the same clamps in Postgres. */
export function sanitizeHp(
  currentHp: number,
  maxHp: number,
  tempHp: number,
): { current_hp: number; max_hp: number; temp_hp: number } {
  const max = Math.max(0, asInt(maxHp));
  return {
    current_hp: clamp(asInt(currentHp), 0, max),
    max_hp: max,
    temp_hp: Math.max(0, asInt(tempHp)),
  };
}

export function shortRest(character: Character): Character {
  return {
    ...character,
    spells: {
      ...character.spells,
      pact: { ...character.spells.pact, used: 0 },
      items: character.spells.items,
    },
    features: character.features.map((f) =>
      f.uses ? { ...f, uses: { ...f.uses, used: f.uses.recharge === 'short' ? 0 : f.uses.used } } : f,
    ),
    actions: character.actions.map((a) =>
      a.uses ? { ...a, uses: { ...a.uses, used: a.uses.recharge === 'short' ? 0 : a.uses.used } } : a,
    ),
  };
}

export function longRest(character: Character): Character {
  const conditions: ActiveCondition[] = character.conditions.flatMap((c) => {
    if (c.conditionId !== 'exhaustion') return [c];
    if (!c.level || c.level <= 1) return [];
    return [{ ...c, level: c.level - 1, name: 'Exhaustion' }];
  });
  return {
    ...character,
    current_hp: character.max_hp,
    temp_hp: 0,
    conditions,
    spells: {
      ...character.spells,
      slots: character.spells.slots.map((slot) => ({ ...slot, used: 0 })),
      pact: { ...character.spells.pact, used: 0 },
    },
    features: character.features.map((f) => (f.uses ? { ...f, uses: { ...f.uses, used: 0 } } : f)),
    actions: character.actions.map((a) => (a.uses ? { ...a, uses: { ...a.uses, used: 0 } } : a)),
  };
}

export function characterSubtitle(character: Pick<Character, 'gender' | 'species' | 'class_line' | 'level'>): string {
  const parts: string[] = [];
  if (character.gender.trim()) parts.push(character.gender.trim());
  if (character.species.trim()) parts.push(character.species.trim());
  if (character.class_line.trim()) parts.push(character.class_line.trim());
  return parts.join(' ') || `Level ${character.level} Adventurer`;
}

export function defaultSavingThrows(): SavingThrows {
  return {
    str: { proficient: false },
    dex: { proficient: false },
    con: { proficient: false },
    int: { proficient: false },
    wis: { proficient: false },
    cha: { proficient: false },
  };
}

export function defaultSkills(): Skills {
  return SKILLS.reduce((acc, skill) => {
    acc[skill.id] = { proficient: false, expertise: false };
    return acc;
  }, {} as Skills);
}

export function defaultSpells(): SpellSection {
  return {
    ability: 'cha',
    className: '',
    slots: [],
    pact: { enabled: false, level: 1, max: 2, used: 0 },
    items: [],
  };
}

export function normalizeUses(input: unknown): import('./types').Uses | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const max = Math.max(0, asInt(raw.max, 0));
  if (max <= 0) return null;
  return {
    max,
    used: clamp(asInt(raw.used, 0), 0, max),
    recharge: raw.recharge === 'short' ? 'short' : 'long',
  };
}

type LooseRecord = Record<string, unknown>;

function isRecord(value: unknown): value is LooseRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v)).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
}

export function blankCharacter(): Character {
  const now = new Date().toISOString();
  return {
    id: uid(),
    share_token: uid(),
    share_enabled: false,
    name: 'Unnamed Adventurer',
    subtitle: 'Level 1 Adventurer',
    gender: '',
    species: '',
    class_line: '',
    portrait_url: null,
    avatar_base64: null,
    level: 1,
    xp: 0,
    xp_next: 300,
    current_hp: 10,
    max_hp: 10,
    temp_hp: 0,
    ac: 10,
    speed: 30,
    initiative_bonus: 0,
    proficiency_bonus: 2,
    heroic_inspiration: false,
    ruleset: '2024',
    ruleset_source: null,
    character_details: { lifestyle: '', eyes: '', skin: '', hair: '' },
    builder_state: null,
    ability_method: null,
    currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    is_complete: false,
    ability_scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    saving_throws: defaultSavingThrows(),
    skills: defaultSkills(),
    senses: { extras: '', passiveOverrides: {} },
    proficiencies: { armor: '', weapons: '', tools: '', languages: '' },
    defenses: { resistances: '', immunities: '', vulnerabilities: '' },
    conditions: [],
    actions: [],
    spells: defaultSpells(),
    inventory: { coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }, items: [] },
    features: [],
    background: {
      background: '',
      species: '',
      originFeat: '',
      alignment: '',
      age: '',
      height: '',
      weight: '',
      size: '',
      faith: '',
      appearance: '',
      personality: '',
      ideals: '',
      bonds: '',
      flaws: '',
      backstory: '',
    },
    notes: [],
    extras: { allies: '', organizations: '', contacts: '', enemies: '', other: '', creatures: [] },
    created_at: now,
    updated_at: now,
  };
}

function normalizeSaveEntry(input: unknown): SaveEntry {
  const raw = isRecord(input) ? input : {};
  const override = raw.bonusOverride;
  return {
    proficient: Boolean(raw.proficient),
    bonusOverride: override === null || override === undefined || override === '' ? null : asInt(override),
    ad: raw.ad === 'A' || raw.ad === 'D' ? raw.ad : null,
    note: typeof raw.note === 'string' ? raw.note : '',
  };
}

function normalizeSkillEntry(input: unknown): SkillEntry {
  const raw = isRecord(input) ? input : {};
  return { ...normalizeSaveEntry(raw), expertise: Boolean(raw.expertise) };
}

function normalizeAction(input: unknown): ActionItem | null {
  if (!isRecord(input)) return null;
  const name = String(input.name ?? '').trim();
  if (!name) return null;
  const categories: ActionItem['category'][] = ['attack', 'action', 'bonus', 'reaction', 'other', 'limited'];
  const category = categories.includes(input.category as ActionItem['category']) ? (input.category as ActionItem['category']) : 'action';
  const masteryRaw = isRecord(input.mastery) ? input.mastery : null;
  const mastery = masteryRaw && String(masteryRaw.name ?? '').trim()
    ? { name: String(masteryRaw.name), description: String(masteryRaw.description ?? '') }
    : null;
  const numOrNull = (v: unknown) => (v === null || v === undefined || v === '' ? null : asInt(v, 0));
  return {
    id: String(input.id ?? uid()),
    name,
    category,
    type: String(input.type ?? ''),
    attackBonus: numOrNull(input.attackBonus),
    bonusOverride: numOrNull(input.bonusOverride),
    range: String(input.range ?? ''),
    hitDc: numOrNull(input.hitDc),
    damage: String(input.damage ?? ''),
    damageType: String(input.damageType ?? ''),
    notes: String(input.notes ?? ''),
    description: String(input.description ?? ''),
    properties: stringArray(input.properties),
    mastery,
    source: String(input.source ?? ''),
    tags: stringArray(input.tags),
    equipped: input.equipped === undefined ? true : Boolean(input.equipped),
    uses: normalizeUses(input.uses),
    custom: isRecord(input.custom)
      ? {
          pactWeapon: Boolean(input.custom.pactWeapon),
          ...(typeof input.custom.inventoryId === 'string' && input.custom.inventoryId ? { inventoryId: input.custom.inventoryId } : {}),
        }
      : undefined,
    ...(input.ruleset === '2024' || input.ruleset === '2014' ? { ruleset: input.ruleset } : {}),
  };
}

const CREATURE_CATEGORIES: CreatureCategory[] = ['mount', 'familiar', 'companion', 'wild-shape', 'summon', 'sidekick', 'vehicle', 'other'];

function normalizeCreature(input: unknown): ExtraCreature | null {
  if (!isRecord(input)) return null;
  const name = String(input.name ?? '').trim();
  if (!name) return null;
  return {
    id: String(input.id ?? uid()),
    name,
    category: CREATURE_CATEGORIES.includes(input.category as CreatureCategory)
      ? (input.category as CreatureCategory)
      : 'other',
    sizeType: String(input.sizeType ?? ''),
    ac: String(input.ac ?? ''),
    hp: String(input.hp ?? ''),
    speed: String(input.speed ?? ''),
    cr: String(input.cr ?? ''),
    notes: String(input.notes ?? ''),
  };
}

function normalizeSpell(input: unknown): Spell | null {
  if (!isRecord(input)) return null;
  const name = String(input.name ?? '').trim();
  if (!name) return null;
  const numOrNull = (v: unknown) => (v === null || v === undefined || v === '' ? null : asInt(v, 0));
  const base: Spell = {
    id: String(input.id ?? uid()),
    name,
    level: clamp(asInt(input.level, 0), 0, 9),
    school: String(input.school ?? ''),
    castingTime: String(input.castingTime ?? ''),
    range: String(input.range ?? ''),
    components: String(input.components ?? ''),
    duration: String(input.duration ?? ''),
    concentration: Boolean(input.concentration),
    ritual: Boolean(input.ritual),
    roll: input.roll === 'attack' || input.roll === 'save' ? input.roll : null,
    attackBonus: numOrNull(input.attackBonus),
    saveDc: numOrNull(input.saveDc),
    damage: String(input.damage ?? ''),
    damageType: String(input.damageType ?? ''),
    description: String(input.description ?? ''),
    source: String(input.source ?? ''),
    tags: stringArray(input.tags),
    freeCast: Boolean(input.freeCast),
  };
  // Library / homebrew metadata is optional so older saved sheets stay valid.
  if (input.alwaysPrepared) base.alwaysPrepared = true;
  if (input.homebrew) base.homebrew = true;
  if (input.version) base.version = String(input.version);
  if (Array.isArray(input.classes)) base.classes = stringArray(input.classes);
  if (Array.isArray(input.modifiers)) base.modifiers = normalizeModifierList(input.modifiers);
  if (Array.isArray(input.higherLevels)) base.higherLevels = normalizeScalingList(input.higherLevels);
  if (Array.isArray(input.spellConditions)) base.spellConditions = normalizeConditionEffectList(input.spellConditions);
  if (input.libraryId) base.libraryId = String(input.libraryId);
  if (input.ruleset === '2024' || input.ruleset === '2014') base.ruleset = input.ruleset;
  return base;
}

const WEAPON_ITEM_NAME =
  /\b(?:sword|longsword|shortsword|greatsword|axe|battleaxe|greataxe|handaxe|dagger|javelin|mace|club|greatclub|quarterstaff|staff|sickle|spear|dart|darts|sling|blowgun|musket|pistol|whip|glaive|halberd|lance|pike|rapier|scimitar|trident|flail|maul|morningstar|warhammer|hammer|war pick|net|crossbow|longbow|shortbow|bow|blade|knife)\b/i;
const ARMOR_ITEM_NAME = /\b(?:armor|armour|shield|shields|chain shirt|scale mail|ring mail|chain mail|breastplate|half plate|splint)\b/i;

function isArmorOrWeaponItem(name: string, properties: string[], tags: string[]): boolean {
  if (WEAPON_ITEM_NAME.test(name) || ARMOR_ITEM_NAME.test(name)) return true;
  return [...properties, ...tags].some((tag) => /^(?:weapon|weapons|armor|armour|shield|shields)$/i.test(tag.trim()));
}

function normalizeInventoryItem(input: unknown): InventoryItem | null {
  if (!isRecord(input)) return null;
  const name = String(input.name ?? '').trim();
  if (!name) return null;
  const categories: InventoryItem['category'][] = ['equipment', 'backpack', 'attunement', 'other'];
  const properties = stringArray(input.properties);
  const tags = stringArray(input.tags);
  const parsedCategory = categories.includes(input.category as InventoryItem['category'])
    ? (input.category as InventoryItem['category'])
    : 'backpack';
  const masteryRaw = isRecord(input.mastery) ? input.mastery : null;
  const mastery = masteryRaw && String(masteryRaw.name ?? '').trim()
    ? { name: String(masteryRaw.name), description: String(masteryRaw.description ?? '') }
    : null;
  return {
    id: String(input.id ?? uid()),
    name,
    category: isArmorOrWeaponItem(name, properties, tags) ? 'equipment' : parsedCategory,
    description: String(input.description ?? ''),
    quantity: Math.max(0, asInt(input.quantity, 1)),
    weight: Math.max(0, Number(input.weight) || 0),
    cost: String(input.cost ?? ''),
    equipped: Boolean(input.equipped),
    attuned: Boolean(input.attuned),
    notes: String(input.notes ?? ''),
    properties,
    source: String(input.source ?? ''),
    tags,
    custom: isRecord(input.custom) ? { pactWeapon: Boolean(input.custom.pactWeapon) } : undefined,
    ...(typeof input.damage === 'string' && input.damage ? { damage: input.damage } : {}),
    ...(typeof input.damageType === 'string' && input.damageType ? { damageType: input.damageType } : {}),
    ...(typeof input.range === 'string' && input.range ? { range: input.range } : {}),
    ...(mastery ? { mastery } : input.mastery === null ? { mastery: null } : {}),
    ...(input.armorKind === 'armor' || input.armorKind === 'shield' ? { armorKind: input.armorKind } : {}),
    ...(typeof input.acBase === 'number' ? { acBase: Math.trunc(input.acBase) } : {}),
    ...(typeof input.acDexBonus === 'boolean' ? { acDexBonus: input.acDexBonus } : {}),
    ...(typeof input.acMaxBonus === 'number' ? { acMaxBonus: Math.trunc(input.acMaxBonus) } : input.acMaxBonus === null ? { acMaxBonus: null } : {}),
    ...(input.ruleset === '2024' || input.ruleset === '2014' ? { ruleset: input.ruleset } : {}),
  };
}

function normalizeFeature(input: unknown): Feature | null {
  if (!isRecord(input)) return null;
  const name = String(input.name ?? '').trim();
  if (!name) return null;
  const categories: Feature['category'][] = ['class', 'species', 'feat'];
  return {
    id: String(input.id ?? uid()),
    name,
    category: categories.includes(input.category as Feature['category']) ? (input.category as Feature['category']) : 'class',
    source: String(input.source ?? ''),
    description: String(input.description ?? ''),
    uses: normalizeUses(input.uses),
    tags: stringArray(input.tags),
  };
}

export function normalizeCharacter(input: unknown): Character {
  const base = blankCharacter();
  const raw = isRecord(input) ? input : {};
  const c: Character = { ...base };
  c.ruleset = raw.ruleset === '2014' ? '2014' : '2024';

  for (const key of ['id', 'share_token', 'name', 'subtitle', 'gender', 'species', 'class_line'] as const) {
    if (typeof raw[key] === 'string' && raw[key]) c[key] = raw[key] as string;
  }
  if (raw.subtitle === '' && c.name !== base.name) c.subtitle = '';
  c.portrait_url = typeof raw.portrait_url === 'string' && raw.portrait_url ? raw.portrait_url : null;
  c.avatar_base64 = isAvatarDataUrl(raw.avatar_base64) ? raw.avatar_base64 : null;
  c.share_enabled = Boolean(raw.share_enabled);

  for (const key of [
    'level', 'xp', 'xp_next', 'current_hp', 'max_hp', 'temp_hp', 'ac', 'speed', 'initiative_bonus', 'proficiency_bonus',
  ] as const) {
    if (raw[key] !== undefined) c[key] = asInt(raw[key], base[key]);
  }
  c.level = clamp(c.level, 1, 20);
  c.max_hp = Math.max(0, c.max_hp);
  c.xp = Math.max(0, c.xp);
  c.xp_next = Math.max(0, c.xp_next);
  c.proficiency_bonus = Math.max(0, c.proficiency_bonus);
  c.temp_hp = Math.max(0, c.temp_hp);
  c.current_hp = clamp(c.current_hp, 0, c.max_hp);
  c.heroic_inspiration = Boolean(raw.heroic_inspiration);

  const scores = isRecord(raw.ability_scores) ? raw.ability_scores : {};
  c.ability_scores = ABILITY_KEYS.reduce(
    (acc, key) => {
      acc[key] = clamp(asInt(scores[key], 10), 0, 40);
      return acc;
    },
    {} as AbilityScores,
  );

  const saves = isRecord(raw.saving_throws) ? raw.saving_throws : {};
  const skills = isRecord(raw.skills) ? raw.skills : {};
  c.saving_throws = ABILITY_KEYS.reduce((acc, key) => {
    acc[key] = normalizeSaveEntry(saves[key]);
    return acc;
  }, {} as SavingThrows);
  c.skills = SKILLS.reduce((acc, skill) => {
    acc[skill.id] = normalizeSkillEntry(skills[skill.id]);
    return acc;
  }, {} as Skills);

  const senses = isRecord(raw.senses) ? raw.senses : {};
  const overrides = isRecord(senses.passiveOverrides) ? senses.passiveOverrides : {};
  const normalizedOverrides: Senses['passiveOverrides'] = {};
  for (const key of ['perception', 'investigation', 'insight'] as const) {
    const v = overrides[key];
    if (v !== null && v !== undefined && v !== '') normalizedOverrides[key] = asInt(v);
  }
  c.senses = { extras: String(senses.extras ?? ''), passiveOverrides: normalizedOverrides };

  const prof = isRecord(raw.proficiencies) ? raw.proficiencies : {};
  c.proficiencies = {
    armor: String(prof.armor ?? ''),
    weapons: String(prof.weapons ?? ''),
    tools: String(prof.tools ?? ''),
    languages: String(prof.languages ?? ''),
  };
  const def = isRecord(raw.defenses) ? raw.defenses : {};
  c.defenses = {
    resistances: String(def.resistances ?? ''),
    immunities: String(def.immunities ?? ''),
    vulnerabilities: String(def.vulnerabilities ?? ''),
  };

  c.conditions = Array.isArray(raw.conditions)
    ? raw.conditions.flatMap((item) => {
        if (!isRecord(item)) return [];
        const name = String(item.name ?? '').trim();
        if (!name) return [];
        const condition: ActiveCondition = {
          id: String(item.id ?? uid()),
          name,
          conditionId: typeof item.conditionId === 'string' ? item.conditionId : undefined,
          custom: Boolean(item.custom),
          description: typeof item.description === 'string' ? item.description : undefined,
          effects: stringArray(item.effects),
          ...(item.ruleset === '2024' || item.ruleset === '2014' ? { ruleset: item.ruleset } : {}),
        };
        if (item.level !== undefined) condition.level = clamp(asInt(item.level, 1), 1, 6);
        return [condition];
      })
    : [];

  c.actions = Array.isArray(raw.actions) ? raw.actions.map(normalizeAction).filter((x): x is ActionItem => !!x) : [];

  const spellRaw = isRecord(raw.spells) ? raw.spells : {};
  const slotMap = new Map<number, { max: number; used: number }>();
  if (Array.isArray(spellRaw.slots)) {
    for (const slot of spellRaw.slots) {
      if (!isRecord(slot)) continue;
      const level = clamp(asInt(slot.level, 1), 1, 9);
      const max = Math.max(0, asInt(slot.max, 0));
      if (max > 0) slotMap.set(level, { max, used: clamp(asInt(slot.used, 0), 0, max) });
    }
  }
  const pactRaw = isRecord(spellRaw.pact) ? spellRaw.pact : {};
  const pactMax = Math.max(0, asInt(pactRaw.max, 0));
  const pactLevel = clamp(asInt(pactRaw.level, 1), 1, 9);
  c.spells = {
    ability: ABILITY_KEYS.includes(spellRaw.ability as AbilityKey) ? (spellRaw.ability as AbilityKey) : 'cha',
    className: String(spellRaw.className ?? ''),
    slots: [...slotMap.entries()].sort((a, b) => a[0] - b[0]).map(([level, v]) => ({ level, ...v })),
    pact: {
      enabled: Boolean(pactRaw.enabled),
      level: pactLevel,
      max: pactMax,
      used: clamp(asInt(pactRaw.used, 0), 0, pactMax),
    },
    items: Array.isArray(spellRaw.items) ? spellRaw.items.map(normalizeSpell).filter((x): x is Spell => !!x) : [],
  };

  const invRaw = isRecord(raw.inventory) ? raw.inventory : {};
  const coinsRaw = isRecord(invRaw.coins) ? invRaw.coins : {};
  c.inventory = {
    coins: {
      cp: Math.max(0, asInt(coinsRaw.cp, 0)),
      sp: Math.max(0, asInt(coinsRaw.sp, 0)),
      ep: Math.max(0, asInt(coinsRaw.ep, 0)),
      gp: Math.max(0, asInt(coinsRaw.gp, 0)),
      pp: Math.max(0, asInt(coinsRaw.pp, 0)),
    },
    items: Array.isArray(invRaw.items) ? invRaw.items.map(normalizeInventoryItem).filter((x): x is InventoryItem => !!x) : [],
  };

  // Builder columns (added with the Character Builder Wizard migration).
  c.ruleset_source =
    raw.ruleset_source === 'PHB 2024' || raw.ruleset_source === 'PHB 2014' || raw.ruleset_source === 'Custom'
      ? raw.ruleset_source
      : null;
  const detailsRaw = isRecord(raw.character_details) ? raw.character_details : {};
  c.character_details = {
    lifestyle: String(detailsRaw.lifestyle ?? ''),
    eyes: String(detailsRaw.eyes ?? ''),
    skin: String(detailsRaw.skin ?? ''),
    hair: String(detailsRaw.hair ?? ''),
  };
  c.builder_state = isRecord(raw.builder_state) ? (raw.builder_state as unknown as Character['builder_state']) : null;
  c.ability_method =
    raw.ability_method === 'standard-array' || raw.ability_method === 'manual' || raw.ability_method === 'point-buy'
      ? raw.ability_method
      : null;
  const currencyRaw = isRecord(raw.currency) ? raw.currency : c.inventory.coins;
  c.currency = {
    cp: Math.max(0, asInt(currencyRaw.cp, 0)),
    sp: Math.max(0, asInt(currencyRaw.sp, 0)),
    ep: Math.max(0, asInt(currencyRaw.ep, 0)),
    gp: Math.max(0, asInt(currencyRaw.gp, 0)),
    pp: Math.max(0, asInt(currencyRaw.pp, 0)),
  };
  c.is_complete = Boolean(raw.is_complete);

  c.features = Array.isArray(raw.features) ? raw.features.map(normalizeFeature).filter((x): x is Feature => !!x) : [];

  const bg = isRecord(raw.background) ? raw.background : {};
  c.background = Object.fromEntries(
    Object.keys(base.background).map((key) => [key, String(bg[key] ?? '')]),
  ) as unknown as Character['background'];

  c.notes = Array.isArray(raw.notes)
    ? raw.notes.flatMap((n) => {
        if (!isRecord(n)) return [];
        const title = String(n.title ?? '').trim();
        const body = String(n.body ?? '');
        if (!title && !body) return [];
        return [{ id: String(n.id ?? uid()), title, body, updated_at: String(n.updated_at ?? new Date().toISOString()) }];
      })
    : [];

  const ex = isRecord(raw.extras) ? raw.extras : {};
  c.extras = {
    allies: String(ex.allies ?? ''),
    organizations: String(ex.organizations ?? ''),
    contacts: String(ex.contacts ?? ''),
    enemies: String(ex.enemies ?? ''),
    other: String(ex.other ?? ''),
    creatures: Array.isArray(ex.creatures)
      ? ex.creatures.map(normalizeCreature).filter((x): x is ExtraCreature => !!x)
      : [],
  };

  if (typeof raw.created_at === 'string') c.created_at = raw.created_at;
  if (typeof raw.updated_at === 'string') c.updated_at = raw.updated_at;
  if (typeof raw.owner_id === 'string') c.owner_id = raw.owner_id;
  if (!c.subtitle) c.subtitle = characterSubtitle(c);
  return c;
}

/** Strip fields that must never come from an imported backup. */
export function backupCharacter(input: unknown): Character {
  const normalized = normalizeCharacter(input);
  const { owner_id: _owner, share_token: _token, share_enabled: _share, ...safe } = normalized;
  return normalizeCharacter({ ...safe, share_token: uid(), share_enabled: false });
}
