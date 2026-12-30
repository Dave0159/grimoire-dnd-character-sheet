/**
 * Character Builder logic. Everything here is pure (no React, no DOM) so the wizard,
 * the save step, and the tests share one source of truth.
 */
import {
  LANGUAGE_OPTIONS,
  POINT_BUY_COSTS,
  POINT_BUY_MAX,
  POINT_BUY_MIN,
  STANDARD_ARRAY,
  WEAPON_MASTERIES,
  skillName,
} from '../../data/dnd/options';
import { resolveEquipmentItem } from '../../data/dnd/equipment';
import type {
  BackgroundOption,
  ChoiceOption,
  ClassEquipment,
  ClassOption,
  EquipmentItem,
  EquipmentItemGrant,
  Ruleset,
  SkillKey,
  SpeciesOption,
  Trait,
  TraitChoice,
} from '../../data/dnd/types';
import { getBackgroundBySlug, getClassBySlug, getEquipmentByClass, getSpeciesBySlug } from '../dnd/catalogService';
import { cryptoRandomInt } from '../dice';
import {
  ABILITIES,
  ABILITY_KEYS,
  SKILL_IDS,
  SKILLS,
  XP_THRESHOLDS,
  abilityModifier,
  characterSubtitle,
  clamp,
  proficiencyBonus,
  uid,
} from '../dnd';
import type {
  AbilityKey,
  ActionItem,
  Character,
  Coins,
  Feature,
  InventoryItem,
  SaveEntry,
  SavingThrows,
  Skills,
  Uses,
} from '../types';
import {
  BUILDER_STEPS,
  type BackgroundAsiMode,
  type BuilderDraft,
  type BuilderEquipmentState,
  type BuilderStepId,
  type ChoiceOwner,
  type DraftDetails,
} from './types';

export const EMPTY_COINS: Coins = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };

export function blankCoins(): Coins {
  return { ...EMPTY_COINS };
}

export const DEFAULT_DETAILS: DraftDetails = {
  alignment: '',
  lifestyle: '',
  faith: '',
  age: '',
  gender: '',
  height: '',
  weight: '',
  eyes: '',
  skin: '',
  hair: '',
  personality: '',
  ideals: '',
  bonds: '',
  flaws: '',
  backstory: '',
  allies: '',
  notes: '',
};

/** A valid Standard Array layout so the Abilities step always starts complete. */
export const DEFAULT_STANDARD_ARRAY: Record<AbilityKey, number> = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
export const DEFAULT_BASE_SCORES: Record<AbilityKey, number> = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };

export function blankDraft(ruleset: Ruleset = '2024'): BuilderDraft {
  return {
    version: 1,
    step: 0,
    name: '',
    avatarBase64: null,
    ruleset,
    speciesSlug: null,
    backgroundSlug: null,
    classSlug: null,
    classSlug2: null,
    choices: {},
    backgroundAsiMode: '+2/+1',
    backgroundAsiPlus2: null,
    backgroundAsiPlus1: [],
    backgroundCustom: {
      name: '',
      originFeatName: '',
      originFeatDescription: '',
      featureName: '',
      featureDescription: '',
      tool: '',
      equipmentText: '',
    },
    details: { ...DEFAULT_DETAILS },
    classLevel: 1,
    classLevel2: 0,
    abilityMethod: 'standard-array',
    abilityBase: { ...DEFAULT_BASE_SCORES },
    abilityArray: { ...DEFAULT_STANDARD_ARRAY },
    abilityOther: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    abilityOverride: { str: null, dex: null, con: null, int: null, wis: null, cha: null },
    equipment: { classPack: null, backgroundMode: null, items: [], otherPossessions: '', coins: blankCoins() },
  };
}

type Loose = Record<string, unknown>;

function isRecord(value: unknown): value is Loose {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function intOr(value: unknown, fallback: number): number {
  const n = typeof value === 'string' ? Number(value) : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)).filter(Boolean) : [];
}

function normalizeAbilityKey(value: unknown): AbilityKey | null {
  return ABILITY_KEYS.includes(value as AbilityKey) ? (value as AbilityKey) : null;
}

function normalizeCoins(value: unknown): Coins {
  const raw = isRecord(value) ? value : {};
  return {
    cp: Math.max(0, intOr(raw.cp, 0)),
    sp: Math.max(0, intOr(raw.sp, 0)),
    ep: Math.max(0, intOr(raw.ep, 0)),
    gp: Math.max(0, intOr(raw.gp, 0)),
    pp: Math.max(0, intOr(raw.pp, 0)),
  };
}

function normalizeInventoryItem(value: unknown): InventoryItem | null {
  if (!isRecord(value)) return null;
  const name = text(value.name).trim();
  if (!name) return null;
  const category = ['equipment', 'backpack', 'attunement', 'other'].includes(String(value.category))
    ? (value.category as InventoryItem['category'])
    : 'backpack';
  const mastery = isRecord(value.mastery) && text(value.mastery.name)
    ? { name: text(value.mastery.name), description: text(value.mastery.description) }
    : null;
  return {
    id: text(value.id) || uid(),
    name,
    category,
    description: text(value.description),
    quantity: Math.max(1, intOr(value.quantity, 1)),
    weight: Math.max(0, Number(value.weight) || 0),
    cost: text(value.cost),
    equipped: Boolean(value.equipped),
    attuned: Boolean(value.attuned),
    notes: text(value.notes),
    properties: stringList(value.properties),
    source: text(value.source),
    tags: stringList(value.tags),
    ...(text(value.damage) ? { damage: text(value.damage) } : {}),
    ...(text(value.damageType) ? { damageType: text(value.damageType) } : {}),
    ...(text(value.range) ? { range: text(value.range) } : {}),
    ...(mastery ? { mastery } : {}),
  };
}

/** Merge any stored JSON over a fresh draft. Unknown or broken fields fall back safely. */
export function normalizeDraft(input: unknown): BuilderDraft {
  const base = blankDraft();
  if (!isRecord(input)) return base;
  const draft: BuilderDraft = { ...base };
  draft.ruleset = input.ruleset === '2014' ? '2014' : '2024';
  draft.step = clamp(intOr(input.step, 0), 0, BUILDER_STEPS.length - 1);
  draft.name = text(input.name).slice(0, 120);
  draft.avatarBase64 = typeof input.avatarBase64 === 'string' && input.avatarBase64.startsWith('data:image/') ? input.avatarBase64 : null;
  draft.speciesSlug = text(input.speciesSlug) || null;
  draft.backgroundSlug = text(input.backgroundSlug) || null;
  draft.classSlug = text(input.classSlug) || null;
  draft.classSlug2 = text(input.classSlug2) || null;
  draft.choices = {};
  if (isRecord(input.choices)) {
    for (const [key, value] of Object.entries(input.choices)) draft.choices[key] = stringList(value);
  }
  draft.backgroundAsiMode = input.backgroundAsiMode === '+1/+1/+1' ? '+1/+1/+1' : '+2/+1';
  draft.backgroundAsiPlus2 = normalizeAbilityKey(input.backgroundAsiPlus2);
  draft.backgroundAsiPlus1 = stringList(input.backgroundAsiPlus1).map(normalizeAbilityKey).filter((key): key is AbilityKey => !!key);
  const custom = isRecord(input.backgroundCustom) ? input.backgroundCustom : {};
  draft.backgroundCustom = {
    name: text(custom.name),
    originFeatName: text(custom.originFeatName),
    originFeatDescription: text(custom.originFeatDescription),
    featureName: text(custom.featureName),
    featureDescription: text(custom.featureDescription),
    tool: text(custom.tool),
    equipmentText: text(custom.equipmentText),
  };
  const details = isRecord(input.details) ? input.details : {};
  draft.details = Object.fromEntries(
    (Object.keys(DEFAULT_DETAILS) as (keyof DraftDetails)[]).map((key) => [key, text(details[key])]),
  ) as unknown as DraftDetails;
  // Two classes at most; the class levels add up to the character level (max 20).
  draft.classLevel = clamp(intOr(input.classLevel, 1), 1, draft.classSlug2 ? 19 : 20);
  draft.classLevel2 = draft.classSlug2 ? clamp(intOr(input.classLevel2, 1), 1, 20 - draft.classLevel) : 0;
  draft.abilityMethod =
    input.abilityMethod === 'manual' || input.abilityMethod === 'point-buy' ? input.abilityMethod : 'standard-array';

  const abilityBase = isRecord(input.abilityBase) ? input.abilityBase : {};
  const abilityArray = isRecord(input.abilityArray) ? input.abilityArray : {};
  const abilityOther = isRecord(input.abilityOther) ? input.abilityOther : {};
  const abilityOverride = isRecord(input.abilityOverride) ? input.abilityOverride : {};
  for (const key of ABILITY_KEYS) {
    draft.abilityBase[key] = clamp(intOr(abilityBase[key], DEFAULT_BASE_SCORES[key]), 1, 20);
    const arrayValue = abilityArray[key];
    draft.abilityArray[key] = arrayValue === null || arrayValue === undefined ? null : clamp(intOr(arrayValue, 8), 1, 20);
    draft.abilityOther[key] = clamp(intOr(abilityOther[key], 0), -10, 10);
    const overrideValue = abilityOverride[key];
    draft.abilityOverride[key] = overrideValue === null || overrideValue === undefined || overrideValue === ''
      ? null
      : clamp(intOr(overrideValue, 10), 1, 30);
  }

  const equipment = isRecord(input.equipment) ? input.equipment : {};
  const classPack = equipment.classPack === 'A' || equipment.classPack === 'B' || equipment.classPack === 'skip' ? equipment.classPack : null;
  const backgroundMode =
    equipment.backgroundMode === 'equipment' || equipment.backgroundMode === 'gold' || equipment.backgroundMode === 'none'
      ? equipment.backgroundMode
      : null;
  draft.equipment = {
    classPack,
    backgroundMode,
    items: Array.isArray(equipment.items)
      ? equipment.items.map(normalizeInventoryItem).filter((item): item is InventoryItem => !!item)
      : [],
    otherPossessions: text(equipment.otherPossessions),
    coins: normalizeCoins(equipment.coins),
  };
  return draft;
}

/** Catalog slug guess from a sheet label, e.g. "Hill Dwarf" -> "hill-dwarf". */
function slugFromLabel(label: string): string {
  return label
    .replace(/\([^)]*\)/g, ' ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Total character level: both class levels add up and never pass 20. */
export function classTotalLevel(draft: Pick<BuilderDraft, 'classLevel' | 'classLevel2' | 'classSlug2'>): number {
  const first = clamp(intOr(draft.classLevel, 1), 1, 20);
  const second = draft.classSlug2 ? Math.max(0, intOr(draft.classLevel2, 0)) : 0;
  return clamp(first + second, 1, 20);
}

/** Start (or resume) a draft from a saved sheet. Stored builder_state wins when present. */
export function draftFromCharacter(character: Character): BuilderDraft {
  if (character.builder_state) {
    const normalized = normalizeDraft(character.builder_state);
    if (!normalized.name && character.name && character.name !== 'Unnamed Adventurer') normalized.name = character.name;
    if (!normalized.avatarBase64 && character.avatar_base64) normalized.avatarBase64 = character.avatar_base64;
    return normalized;
  }
  const draft = blankDraft(character.ruleset === '2014' ? '2014' : '2024');
  draft.name = character.name === 'Unnamed Adventurer' ? '' : character.name;
  draft.avatarBase64 = character.avatar_base64;
  // Characters that were not made in the builder (imports, samples) still open in the builder:
  // guess the slugs from the sheet labels. Unknown slugs fall back to the picker.
  if (character.species.trim()) draft.speciesSlug = slugFromLabel(character.species) || null;
  const classParts = character.class_line
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^(.+?)\s+(\d+)$/);
      return match ? { slug: slugFromLabel(match[1]), level: clamp(intOr(match[2], 1), 1, 20) } : null;
    })
    .filter((entry): entry is { slug: string; level: number } => !!entry && !!entry.slug);
  if (classParts[0]) {
    draft.classSlug = classParts[0].slug;
    draft.classLevel = classParts[0].level;
  }
  if (classParts[1]) {
    draft.classSlug2 = classParts[1].slug;
    draft.classLevel = clamp(draft.classLevel, 1, 19);
    draft.classLevel2 = clamp(classParts[1].level, 1, 20 - draft.classLevel);
  }
  return draft;
}

/* -------------------------------------------------------------------------- */
/* Choices                                                                    */
/* -------------------------------------------------------------------------- */

export function choiceKey(owner: ChoiceOwner, traitId: string): string {
  return `${owner}:${traitId}`;
}

export function selectedValues(draft: Pick<BuilderDraft, 'choices'>, owner: ChoiceOwner, traitId: string): string[] {
  return draft.choices[choiceKey(owner, traitId)] ?? [];
}

/** Number of values a choice needs before it counts as complete. */
export function choiceRequiredCount(choice: TraitChoice | undefined): number {
  if (!choice) return 0;
  if (choice.kind === 'single') return 1;
  if (choice.kind === 'multi') return Math.max(1, choice.count ?? 1);
  return (choice.picks ?? []).reduce((sum, pick) => sum + pick.count, 0);
}

export function choiceIsComplete(choice: TraitChoice | undefined, values: string[] | undefined): boolean {
  if (!choice || !choice.required) return true;
  const need = choiceRequiredCount(choice);
  const picked = new Set((values ?? []).filter(Boolean));
  return need === 0 || picked.size >= need;
}

/** Options a dropdown slot may offer: everything not already picked in another slot. */
export function availableChoiceOptions(choice: TraitChoice, values: string[], slotIndex: number): ChoiceOption[] {
  const taken = new Set(values.filter((_, index) => index !== slotIndex).filter(Boolean));
  return (choice.options ?? []).filter((option) => !taken.has(option.value));
}

/** Put `value` into a fixed-length slot array without duplicates. */
export function setChoiceSlot(values: string[], slotIndex: number, value: string, slots: number): string[] {
  const next = Array.from({ length: slots }, (_, index) => values[index] ?? '');
  for (let i = 0; i < next.length; i += 1) {
    if (i !== slotIndex && next[i] === value) next[i] = '';
  }
  next[slotIndex] = value;
  return next;
}

export interface MissingChoice {
  key: string;
  label: string;
  traitName: string;
  need: number;
  selected: number;
}

/** Required manual choices that are still incomplete for a trait list. */
export function missingTraitChoices(
  owner: ChoiceOwner,
  traits: Trait[],
  choices: BuilderDraft['choices'],
  maxLevel = 20,
): MissingChoice[] {
  const missing: MissingChoice[] = [];
  for (const trait of traits) {
    if ((trait.level ?? 1) > maxLevel) continue;
    const choice = trait.choice;
    if (!choice || !choice.required) continue;
    const key = choiceKey(owner, trait.id);
    const values = (choices[key] ?? []).filter(Boolean);
    if (choiceIsComplete(choice, values)) continue;
    missing.push({ key, label: choice.label, traitName: trait.name, need: choiceRequiredCount(choice), selected: new Set(values).size });
  }
  return missing;
}

/** Human-readable list of picked values for a trait (used in feature descriptions). */
export function describeSelection(trait: Trait, values: string[]): string {
  if (!trait.choice || values.length === 0) return '';
  const labels = values.map((value) => trait.choice?.options?.find((option) => option.value === value)?.label ?? value);
  return `Chosen ${trait.choice.label}: ${labels.join(', ')}.`;
}

/* -------------------------------------------------------------------------- */
/* Ability scores                                                             */
/* -------------------------------------------------------------------------- */

export function pointBuyCost(score: number): number | null {
  if (!Number.isInteger(score) || score < POINT_BUY_MIN || score > POINT_BUY_MAX) return null;
  return POINT_BUY_COSTS[score] ?? null;
}

export function pointBuySpent(scores: Record<AbilityKey, number>): number | null {
  let total = 0;
  for (const key of ABILITY_KEYS) {
    const cost = pointBuyCost(scores[key]);
    if (cost === null) return null;
    total += cost;
  }
  return total;
}

export function pointBuyRemaining(scores: Record<AbilityKey, number>): number {
  const spent = pointBuySpent(scores);
  return spent === null ? 0 : 27 - spent;
}

/** 4d6 drop the lowest, using the same unbiased crypto source as the dice roller. */
export function roll4d6DropLowest(random: (maxExclusive: number) => number = cryptoRandomInt): number {
  const rolls = [random(6) + 1, random(6) + 1, random(6) + 1, random(6) + 1];
  const lowest = Math.min(...rolls);
  return rolls.reduce((sum, value) => sum + value, 0) - lowest;
}

/** Apply 2014-style ASI picks: fixed bonuses plus `picks` blocks of flat increases. */
function asiBonuses(choice: TraitChoice, values: string[]): Partial<Record<AbilityKey, number>> {
  const bonus: Partial<Record<AbilityKey, number>> = {};
  for (const [key, value] of Object.entries(choice.fixed ?? {})) {
    if (typeof value === 'number' && value !== 0) bonus[key as AbilityKey] = (bonus[key as AbilityKey] ?? 0) + value;
  }
  let cursor = 0;
  for (const pick of choice.picks ?? []) {
    for (let i = 0; i < pick.count; i += 1) {
      const ability = values[cursor];
      cursor += 1;
      if (!ability || !ABILITY_KEYS.includes(ability as AbilityKey)) continue;
      bonus[ability as AbilityKey] = (bonus[ability as AbilityKey] ?? 0) + pick.amount;
    }
  }
  return bonus;
}

function addBonuses(target: Partial<Record<AbilityKey, number>>, extra: Partial<Record<AbilityKey, number>> | undefined): void {
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (typeof value === 'number' && value !== 0) target[key as AbilityKey] = (target[key as AbilityKey] ?? 0) + value;
  }
}

/** Trait choices of one owner that grant fixed ASI blocks (2014 species and backgrounds). */
function traitAsiBonuses(traits: Trait[], owner: 'species' | 'background', choices: BuilderDraft['choices']): Partial<Record<AbilityKey, number>> {
  const bonus: Partial<Record<AbilityKey, number>> = {};
  for (const trait of traits) {
    if (trait.choice?.kind !== 'asi') continue;
    addBonuses(bonus, asiBonuses(trait.choice, choices[choiceKey(owner, trait.id)] ?? []));
  }
  return bonus;
}

/** Ability score increases granted by the chosen species (2014 fixed bonuses, subrace, ASI picks). */
export function speciesAbilityBonuses(draft: Pick<BuilderDraft, 'choices'>, species: SpeciesOption | null): Partial<Record<AbilityKey, number>> {
  if (!species) return {};
  const bonus: Partial<Record<AbilityKey, number>> = {};
  for (const trait of species.traits) {
    if (trait.choice) {
      const picked = new Set(draft.choices[choiceKey('species', trait.id)] ?? []);
      for (const option of trait.choice.options ?? []) {
        if (picked.has(option.value)) addBonuses(bonus, option.abilityBonuses);
      }
    }
  }
  // Species with an ASI choice (Half-Elf 2014) carry their fixed bonus inside the trait;
  // the others keep it in fixedAbilityBonuses. Never add both, or the bonus doubles.
  if (species.traits.some((trait) => trait.choice?.kind === 'asi')) {
    addBonuses(bonus, traitAsiBonuses(species.traits, 'species', draft.choices));
  } else {
    addBonuses(bonus, species.fixedAbilityBonuses);
  }
  return bonus;
}

/** Background ability increases. Only PHB 2024 backgrounds (and the 2024 custom background) grant them. */
export function backgroundAbilityBonuses(
  draft: Pick<BuilderDraft, 'choices' | 'backgroundAsiMode' | 'backgroundAsiPlus2' | 'backgroundAsiPlus1'>,
  background: BackgroundOption | null,
): Partial<Record<AbilityKey, number>> {
  if (!background || background.ruleset !== '2024' || !background.abilityScores?.length) return {};
  const allowed = new Set(background.abilityScores);
  const bonus: Partial<Record<AbilityKey, number>> = {};
  if (draft.backgroundAsiMode === '+1/+1/+1') {
    for (const ability of background.abilityScores.slice(0, 3)) bonus[ability] = (bonus[ability] ?? 0) + 1;
    return bonus;
  }
  const plus2 = draft.backgroundAsiPlus2;
  if (plus2 && allowed.has(plus2)) bonus[plus2] = (bonus[plus2] ?? 0) + 2;
  const plus1 = draft.backgroundAsiPlus1.find((ability) => ability !== plus2 && allowed.has(ability));
  if (plus1) bonus[plus1] = (bonus[plus1] ?? 0) + 1;
  return bonus;
}

export interface AbilityRow {
  key: AbilityKey;
  label: string;
  base: number;
  species: number;
  background: number;
  other: number;
  override: number | null;
  total: number;
  modifier: number;
}

/** Final ability rows: base + species + background + other, with the optional override on top. */
export function abilityBreakdown(
  draft: BuilderDraft,
  species: SpeciesOption | null,
  background: BackgroundOption | null,
): Record<AbilityKey, AbilityRow> {
  const speciesBonus = speciesAbilityBonuses(draft, species);
  const backgroundBonus = backgroundAbilityBonuses(draft, background);
  const rows = {} as Record<AbilityKey, AbilityRow>;
  for (const ability of ABILITIES) {
    const key = ability.key;
    const base = draft.abilityMethod === 'standard-array' ? draft.abilityArray[key] ?? 0 : draft.abilityBase[key];
    const other = draft.abilityOther[key] ?? 0;
    const override = draft.abilityOverride[key];
    const computed = base + (speciesBonus[key] ?? 0) + (backgroundBonus[key] ?? 0) + other;
    const total = clamp(override ?? computed, 1, 30);
    rows[key] = {
      key,
      label: ability.label,
      base,
      species: speciesBonus[key] ?? 0,
      background: backgroundBonus[key] ?? 0,
      other,
      override,
      total,
      modifier: abilityModifier(total),
    };
  }
  return rows;
}

/** Clamp scores to the Point Buy range, keeping the first ability at 8 minimum. */
export function clampPointBuyScores(scores: Record<AbilityKey, number>): Record<AbilityKey, number> {
  const next = { ...scores };
  for (const key of ABILITY_KEYS) next[key] = clamp(next[key], POINT_BUY_MIN, POINT_BUY_MAX);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Equipment helpers                                                          */
/* -------------------------------------------------------------------------- */

/** Coins that go with the current (A)/(B)/background choice. Players can edit them afterwards. */
export function recommendedEquipmentCoins(
  draft: Pick<BuilderDraft, 'equipment' | 'backgroundSlug' | 'classSlug' | 'ruleset'>,
  background: BackgroundOption | null,
  equipment: ClassEquipment | null,
): Coins {
  const coins = blankCoins();
  const pack = equipment?.packs.find((entry) => entry.id === draft.equipment.classPack);
  if (pack) coins.gp += pack.gold ?? 0;
  if (draft.equipment.classPack === 'B') {
    // Option B is only coins, so no gear items are added.
  }
  if (background) {
    if (background.ruleset === '2024' && background.goldAlternative) {
      if (draft.equipment.backgroundMode === 'gold') coins.gp += background.goldAlternative;
      else if (draft.equipment.backgroundMode === 'equipment') coins.gp += background.equipmentGold ?? 0;
    } else if (background.equipment?.length) {
      coins.gp += background.equipmentGold ?? 0;
    }
  }
  return coins;
}

/** The class pack items for the current choice (empty for "skip", "B", or no choice). */
export function classPackItems(draft: Pick<BuilderDraft, 'equipment'>, equipment: ClassEquipment | null): EquipmentItemGrant[] {
  if (draft.equipment.classPack !== 'A') return [];
  return equipment?.packs.find((entry) => entry.id === 'A')?.items ?? [];
}

/** Background items that are granted by the chosen background and mode. */
export function backgroundEquipmentItems(draft: Pick<BuilderDraft, 'equipment' | 'backgroundSlug'>, background: BackgroundOption | null): EquipmentItemGrant[] {
  if (!background?.equipment?.length) return [];
  // "none" is set by Clear All in the Equipment step.
  if (draft.equipment.backgroundMode === 'none') return [];
  if (background.ruleset === '2024') {
    if (draft.equipment.backgroundMode !== 'equipment') return [];
    if (draft.backgroundSlug === 'custom') return [];
  }
  return background.equipment;
}

function equipmentItemToInventoryItem(item: EquipmentItem, source: string, ruleset: Ruleset, equippedDefault: boolean): InventoryItem {
  const isGear = item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'shield';
  const mastery = ruleset === '2024' && item.mastery
    ? { name: item.mastery, description: WEAPON_MASTERIES[item.mastery]?.description ?? '' }
    : null;
  return {
    id: uid(),
    name: item.name,
    category: isGear ? 'equipment' : 'backpack',
    description: item.description ?? '',
    quantity: item.quantity,
    weight: item.weight,
    cost: item.cost ?? '',
    equipped: equippedDefault && isGear,
    attuned: false,
    notes: '',
    properties: item.properties ?? [],
    source,
    tags: [item.kind === 'weapon' ? 'Weapon' : item.kind === 'armor' ? 'Armor' : item.kind === 'shield' ? 'Shield' : 'Gear', ruleset],
    ...(item.damage ? { damage: item.damage } : {}),
    ...(item.damageType ? { damageType: item.damageType } : {}),
    ...(item.range ? { range: item.range } : {}),
    ...(mastery ? { mastery } : {}),
    ruleset,
  };
}

/** Full inventory for the draft: starting gear + hand-added items. */
export function draftInventoryItems(
  draft: BuilderDraft,
  background: BackgroundOption | null,
  klass: ClassOption | null,
  equipment: ClassEquipment | null,
): InventoryItem[] {
  const packSource = klass ? `${klass.name} starting equipment` : 'Starting equipment';
  const gear = [
    ...(draft.equipment.classPack === 'A' ? (equipment?.packs.find((entry) => entry.id === 'A')?.items ?? []) : []),
    ...backgroundEquipmentItems(draft, background),
  ].map((grant) => resolveEquipmentItem(grant));
  const fromPacks = gear.map((item) => equipmentItemToInventoryItem(item, packSource, draft.ruleset, true));
  return [...fromPacks, ...draft.equipment.items];
}

/* -------------------------------------------------------------------------- */
/* Catalog bundle + progress                                                  */
/* -------------------------------------------------------------------------- */

export interface BuilderCatalog {
  species: SpeciesOption | null;
  background: BackgroundOption | null;
  klass: ClassOption | null;
  /** Optional second (multiclass) class. */
  klass2?: ClassOption | null;
  equipment: ClassEquipment | null;
}

export const EMPTY_CATALOG: BuilderCatalog = { species: null, background: null, klass: null, klass2: null, equipment: null };

/** Load the catalog entries referenced by the draft through the catalog service. */
export async function loadDraftCatalog(
  draft: Pick<BuilderDraft, 'ruleset' | 'speciesSlug' | 'backgroundSlug' | 'classSlug'> & Partial<Pick<BuilderDraft, 'classSlug2'>>,
): Promise<BuilderCatalog> {
  const [species, background, klass, klass2] = await Promise.all([
    draft.speciesSlug ? getSpeciesBySlug(draft.speciesSlug, draft.ruleset) : Promise.resolve(null),
    draft.backgroundSlug ? getBackgroundBySlug(draft.backgroundSlug, draft.ruleset) : Promise.resolve(null),
    draft.classSlug ? getClassBySlug(draft.classSlug, draft.ruleset) : Promise.resolve(null),
    draft.classSlug2 ? getClassBySlug(draft.classSlug2, draft.ruleset) : Promise.resolve(null),
  ]);
  const equipment = klass ? await getEquipmentByClass(klass.slug, draft.ruleset) : null;
  return { species, background, klass, klass2, equipment };
}

/** Resolve a class feature's level-scaled text and tracker for the chosen class level. */
export function traitAtLevel(trait: Trait, level: number): Trait {
  if (!trait.scaling?.length) return trait;
  const active = [...trait.scaling]
    .filter((entry) => entry.level <= level)
    .sort((a, b) => a.level - b.level)
    .at(-1);
  if (!active) return trait;
  const { scaling: _scaling, ...base } = trait;
  return {
    ...base,
    description: active.description,
    ...(active.uses !== undefined ? { uses: active.uses ? { ...active.uses, used: 0 } : null } : {}),
  };
}

/** Class features available at or below the chosen level, scaled to that level. */
export function availableClassFeatures(klass: ClassOption | null, level: number): Trait[] {
  if (!klass) return [];
  return klass.features
    .filter((trait) => (trait.level ?? 1) <= level)
    .map((trait) => traitAtLevel(trait, level));
}

export type BuilderIssues = Record<BuilderStepId, string[]>;

/** Required items still missing, grouped by wizard step. Empty list = step is complete. */
export function draftIssues(draft: BuilderDraft, catalog: BuilderCatalog): BuilderIssues {
  const { species, background, klass } = catalog;
  const issues: BuilderIssues = { species: [], background: [], class: [], abilities: [], equipment: [], next: [] };

  // 1. Species
  if (!draft.speciesSlug || !species) issues.species.push('Choose a species.');
  else {
    for (const missing of missingTraitChoices('species', species.traits, draft.choices)) {
      issues.species.push(`${missing.traitName}: pick ${missing.need - missing.selected} more (${missing.label}).`);
    }
  }

  // 2. Background & details
  if (!draft.name.trim()) issues.background.push('Enter a character name.');
  if (!draft.backgroundSlug || !background) issues.background.push('Choose a background.');
  else {
    for (const missing of missingTraitChoices('background', backgroundTraits(background), draft.choices)) {
      issues.background.push(`${missing.traitName}: pick ${missing.need - missing.selected} more (${missing.label}).`);
    }
    if (background.custom) {
      if (!draft.backgroundCustom.name.trim()) issues.background.push('Custom Background: enter a name.');
      if (draft.backgroundCustom.originFeatName && !draft.backgroundCustom.originFeatDescription.trim()) {
        issues.background.push('Custom Background: describe the origin feat.');
      }
    }
    if (background.ruleset === '2024' && background.abilityScores?.length) {
      if (draft.backgroundAsiMode === '+2/+1') {
        if (!draft.backgroundAsiPlus2 || !background.abilityScores.includes(draft.backgroundAsiPlus2)) {
          issues.background.push('Ability Score Increases: choose the +2 ability.');
        }
        const plus1 = draft.backgroundAsiPlus1.find((key) => key !== draft.backgroundAsiPlus2 && background.abilityScores?.includes(key));
        if (!plus1) issues.background.push('Ability Score Increases: choose the +1 ability.');
      }
    }
  }

  // 3. Class (first class, plus the optional second class for multiclassing)
  if (!draft.classSlug || !klass) issues.class.push('Choose a class.');
  else {
    for (const missing of missingTraitChoices('class', klass.features, draft.choices, draft.classLevel)) {
      issues.class.push(`${missing.traitName}: pick ${missing.need - missing.selected} more (${missing.label}).`);
    }
    if (draft.classSlug2) {
      const klass2 = catalog.klass2;
      if (!klass2) issues.class.push('Second class not found. Choose it again.');
      else {
        for (const missing of missingTraitChoices('class2', klass2.features, draft.choices, draft.classLevel2)) {
          issues.class.push(`${klass2.name} — ${missing.traitName}: pick ${missing.need - missing.selected} more (${missing.label}).`);
        }
      }
      if (draft.classLevel + draft.classLevel2 > 20) {
        issues.class.push('Total character level cannot be more than 20 (first class + second class).');
      }
    }
  }

  // 4. Abilities
  if (draft.abilityMethod === 'standard-array') {
    const used = ABILITY_KEYS.map((key) => draft.abilityArray[key]);
    const pool: number[] = [...STANDARD_ARRAY];
    const valid = used.every((value) => value !== null && pool.includes(value)) &&
      [...pool].sort((a, b) => a - b).join(',') === used.map((value) => value ?? -1).sort((a, b) => a - b).join(',');
    if (!valid) issues.abilities.push('Standard Array: assign all six values (15, 14, 13, 12, 10, 8) once each.');
  } else if (draft.abilityMethod === 'manual') {
    if (ABILITY_KEYS.some((key) => draft.abilityBase[key] < 1 || draft.abilityBase[key] > 20)) {
      issues.abilities.push('Manual scores must be between 1 and 20.');
    }
  } else {
    const spent = pointBuySpent(draft.abilityBase);
    if (spent === null) issues.abilities.push('Point Buy scores must stay between 8 and 15.');
    else if (spent !== 27) issues.abilities.push(`Point Buy: spend all 27 points (${27 - spent} left).`);
  }
  if (Object.values(draft.abilityOverride).some((value) => value !== null && (value < 1 || value > 30))) {
    issues.abilities.push('Override scores must be between 1 and 30.');
  }

  // 5. Equipment: a conscious choice is required (Skip counts as a choice).
  if (draft.equipment.classPack === null) issues.equipment.push('Choose a starting equipment option (A or B) or Skip Starting Equipment.');
  if (background?.ruleset === '2024' && background.goldAlternative && draft.equipment.backgroundMode === null) {
    issues.equipment.push('Background equipment: choose the listed gear or the gold.');
  }

  return issues;
}

export function stepComplete(issues: BuilderIssues, step: BuilderStepId): boolean {
  return issues[step].length === 0;
}

/** First step that still has a missing required choice (or null when the character is complete). */
export function firstIncompleteStep(issues: BuilderIssues): BuilderStepId | null {
  for (const step of BUILDER_STEPS) {
    if (step.id === 'next') continue;
    if (issues[step.id].length > 0) return step.id;
  }
  return null;
}

export function isDraftComplete(issues: BuilderIssues): boolean {
  return firstIncompleteStep(issues) === null;
}

/* -------------------------------------------------------------------------- */
/* Background traits (Step 2 accordions)                                      */
/* -------------------------------------------------------------------------- */

/**
 * Background manual choices as generic traits, so the same validation and
 * dropdown renderer work for backgrounds, species, and classes.
 */
export function backgroundTraits(background: BackgroundOption): Trait[] {
  const traits: Trait[] = [];
  if (background.skillChoices) {
    traits.push({
      id: 'skill-proficiencies',
      name: 'Skill Proficiencies',
      description: `Choose ${background.skillChoices.count} skills.`,
      choice: {
        id: 'skills',
        label: 'Skill Proficiencies',
        kind: 'multi',
        required: true,
        count: background.skillChoices.count,
        options: background.skillChoices.from.map((id) => ({ value: id, label: skillOptionLabel(id) })),
        help: 'Pick a different skill for each slot.',
      },
    });
  }
  if (background.toolChoices) {
    traits.push({
      id: 'tool-proficiencies',
      name: background.toolChoices.label ?? 'Tool Proficiencies',
      description: `Choose ${background.toolChoices.count} ${background.toolChoices.label ?? 'tool'} option${background.toolChoices.count === 1 ? '' : 's'}.`,
      choice: {
        id: 'tools',
        label: background.toolChoices.label ?? 'Tool Proficiencies',
        kind: 'multi',
        required: true,
        count: background.toolChoices.count,
        options: background.toolChoices.from.map((name) => ({ value: name, label: name })),
        help: 'Pick a different option for each slot.',
      },
    });
  }
  if (background.languageChoices) {
    traits.push({
      id: 'languages',
      name: 'Languages',
      description: `Choose ${background.languageChoices} extra language${background.languageChoices === 1 ? '' : 's'}.`,
      choice: {
        id: 'languages',
        label: 'Languages',
        kind: 'multi',
        required: true,
        count: background.languageChoices,
        options: LANGUAGE_OPTIONS.filter((option) => option.value !== 'Common'),
        help: 'Pick a different language for each slot.',
      },
    });
  }
  return traits;
}

function skillOptionLabel(value: string): string {
  return SKILLS.find((skill) => skill.id === value)?.name ?? skillName(value);
}

/* -------------------------------------------------------------------------- */
/* Draft -> Character mapping (the single door)                               */
/* -------------------------------------------------------------------------- */

function skillIdFrom(value: string): SkillKey | null {
  if ((SKILL_IDS as string[]).includes(value)) return value as SkillKey;
  const byName = SKILLS.find((skill) => skill.name.toLowerCase() === value.trim().toLowerCase());
  return byName?.id ?? null;
}

function selectedOptions(draft: BuilderDraft, owner: ChoiceOwner, traits: Trait[], traitId?: string): ChoiceOption[] {
  const picked: ChoiceOption[] = [];
  for (const trait of traits) {
    if (!trait.choice) continue;
    if (traitId && trait.id !== traitId) continue;
    const values = selectedValues(draft, owner, trait.id);
    for (const value of values) {
      const option = trait.choice.options?.find((entry) => entry.value === value);
      if (option) picked.push(option);
    }
  }
  return picked;
}

/** Limited-use tracker guessed from feature text, e.g. "2 uses per Long Rest". */
export function usesFromText(description: string): Uses | null {
  const clean = (description ?? '').replace(/\s+/g, ' ');
  if (!clean) return null;
  const multi = clean.match(/(\d+)\s+(?:uses?|times?)\b[^.]{0,60}?\bper\s+(short|long)\s+rest/i)
    ?? clean.match(/can use (?:this feature|it) (\d+) times? per (short|long) rest/i);
  if (multi) {
    return { max: clamp(parseInt(multi[1], 10), 1, 20), used: 0, recharge: multi[2].toLowerCase() === 'short' ? 'short' : 'long' };
  }
  const once = clean.match(/once per (short|long) rest/i);
  if (once) return { max: 1, used: 0, recharge: once[1].toLowerCase() === 'short' ? 'short' : 'long' };
  return null;
}

function featureFromTrait(
  trait: Trait,
  owner: ChoiceOwner,
  draft: BuilderDraft,
  category: Feature['category'],
  source: string,
): Feature {
  const chosen = describeSelection(trait, selectedValues(draft, owner, trait.id));
  return {
    id: uid(),
    name: trait.name,
    category,
    source,
    description: chosen ? `${trait.description}\n\n${chosen}` : trait.description,
    uses: trait.uses !== undefined ? trait.uses : usesFromText(trait.description),
    tags: trait.choice ? ['Choice'] : [],
  };
}

function collectSelectedSkills(draft: BuilderDraft, owner: ChoiceOwner, traits: Trait[]): Set<SkillKey> {
  const result = new Set<SkillKey>();
  for (const trait of traits) {
    if (!trait.choice) continue;
    for (const value of selectedValues(draft, owner, trait.id)) {
      const id = skillIdFrom(value);
      if (id) result.add(id);
    }
    for (const option of selectedOptions(draft, owner, traits, trait.id)) {
      if (option.skill) result.add(option.skill);
      const id = skillIdFrom(option.value);
      if (id) result.add(id);
    }
  }
  return result;
}

function buildActions(items: InventoryItem[], abilityScores: Record<AbilityKey, number>, profBonus: number, ruleset: Ruleset, source: string): ActionItem[] {
  const actions: ActionItem[] = [];
  for (const item of items) {
    if (!item.damage || item.quantity <= 0) continue;
    if (!item.tags.includes('Weapon') && !item.properties.some((p) => /finesse|light|thrown|versatile|heavy|reach|two-handed|ammunition/i.test(p))) continue;
    const properties = item.properties;
    const finesse = properties.some((p) => /finesse/i.test(p));
    const ranged = properties.some((p) => /ammunition/i.test(p));
    const strMod = abilityModifier(abilityScores.str);
    const dexMod = abilityModifier(abilityScores.dex);
    const mod = finesse ? Math.max(strMod, dexMod) : ranged ? dexMod : strMod;
    const damageSuffix = mod === 0 ? '' : mod > 0 ? `+${mod}` : `${mod}`;
    actions.push({
      id: uid(),
      name: item.name,
      category: 'attack',
      type: ranged ? 'Ranged Weapon' : 'Melee Weapon',
      attackBonus: mod + profBonus,
      bonusOverride: null,
      range: item.range || '5 ft.',
      hitDc: null,
      damage: /^\d*d\d+/i.test(item.damage) ? `${item.damage}${damageSuffix}` : item.damage,
      damageType: item.damageType ?? '',
      notes: properties.join(', '),
      description: item.description,
      properties,
      mastery: ruleset === '2024' ? item.mastery ?? null : null,
      source,
      tags: ['Weapon', ...(ruleset === '2024' && item.mastery ? ['Mastery'] : [])],
      equipped: item.equipped,
      uses: null,
    });
  }
  return actions;
}

function defaultSavingThrowsFor(abilities: AbilityKey[]): SavingThrows {
  return ABILITY_KEYS.reduce((acc, key) => {
    acc[key] = { proficient: abilities.includes(key) } satisfies SaveEntry;
    return acc;
  }, {} as SavingThrows);
}

function defaultSkillsFor(proficient: Set<SkillKey>, expertise: Set<SkillKey>): Skills {
  return SKILLS.reduce((acc, skill) => {
    acc[skill.id] = { proficient: proficient.has(skill.id), expertise: expertise.has(skill.id) };
    return acc;
  }, {} as Skills);
}

function joinParts(values: (string | undefined | null)[], separator = ', '): string {
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const value of values) {
    const clean = (value ?? '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(clean);
  }
  return parts.join(separator);
}

/**
 * Map the finished draft onto a full Character sheet.
 * The base character keeps its id, share token/settings, owner, created_at, and portrait_url.
 */
export function buildCharacterFromDraft(base: Character, draft: BuilderDraft, catalog: BuilderCatalog, now: Date = new Date()): Character {
  const { species, background, klass, klass2 } = catalog;
  // Multiclass: two classes at most. Their levels add up to the character level (max 20).
  const hasSecond = !!(draft.classSlug2 && klass2 && klass2.slug !== klass?.slug);
  const firstLevel = clamp(draft.classLevel, 1, hasSecond ? 19 : 20);
  const secondLevel = hasSecond ? clamp(draft.classLevel2, 1, 20 - firstLevel) : 0;
  const level = clamp(firstLevel + secondLevel, 1, 20);
  const classes: { klass: ClassOption; owner: ChoiceOwner; level: number }[] = [];
  if (klass) classes.push({ klass, owner: 'class', level: firstLevel });
  if (hasSecond && klass2) classes.push({ klass: klass2, owner: 'class2', level: secondLevel });
  const nowIso = now.toISOString();
  const abilities = abilityBreakdown(draft, species, background);
  const abilityScores = ABILITY_KEYS.reduce(
    (acc, key) => {
      acc[key] = abilities[key].total;
      return acc;
    },
    {} as Record<AbilityKey, number>,
  );
  const profBonus = proficiencyBonus(level);

  // --- Choices and derived traits -----------------------------------------
  const speciesChoices = species ? selectedOptions(draft, 'species', species.traits) : [];
  const classChoices = classes.flatMap((entry) => selectedOptions(draft, entry.owner, entry.klass.features));
  const backgroundChoiceOptions = background ? selectedOptions(draft, 'background', backgroundTraits(background)) : [];
  const allPicked = [...speciesChoices, ...classChoices, ...backgroundChoiceOptions];

  // --- Skills --------------------------------------------------------------
  const proficient = new Set<SkillKey>();
  const expertise = new Set<SkillKey>();
  const addSkills = (set: Set<SkillKey>) => set.forEach((id) => proficient.add(id));
  if (species) addSkills(collectSelectedSkills(draft, 'species', species.traits));
  for (const entry of classes) {
    addSkills(collectSelectedSkills(draft, entry.owner, availableClassFeatures(entry.klass, entry.level)));
  }
  if (background) {
    addSkills(collectSelectedSkills(draft, 'background', backgroundTraits(background)));
    for (const name of background.skills ?? []) {
      const id = skillIdFrom(name);
      if (id) proficient.add(id);
    }
  }
  for (const option of allPicked) {
    if (option.skill) proficient.add(option.skill);
  }
  // Class features named "Expertise" (expertise, expertise-3, expertise-6, ...) upgrade already-proficient
  // skills (class skill picks) to expertise.
  for (const entry of classes) {
    for (const trait of availableClassFeatures(entry.klass, entry.level)) {
      if (trait.id !== 'expertise' && !trait.id.startsWith('expertise-')) continue;
      const values = selectedValues(draft, entry.owner, trait.id);
      const ids = values.map(skillIdFrom).filter((id): id is SkillKey => !!id);
      const targets = ids.length > 0 ? ids : [...proficient];
      for (const id of targets.slice(0, 2)) {
        if (proficient.has(id)) expertise.add(id);
      }
    }
  }

  // --- Proficiencies, languages, senses, defenses --------------------------
  const armor = new Set<string>();
  const weapons = new Set<string>();
  const tools: string[] = [];
  for (const entry of classes) {
    entry.klass.armorTraining.forEach((value) => armor.add(value));
    entry.klass.weaponTraining.forEach((value) => weapons.add(value));
    tools.push(...entry.klass.toolTraining);
    if (selectedValues(draft, entry.owner, 'divine-order').includes('Protector')) {
      armor.add('Heavy Armor');
      weapons.add('Martial Weapons');
    }
    if (selectedValues(draft, entry.owner, 'primal-order').includes('Warden')) {
      armor.add('Medium Armor');
      weapons.add('Martial Weapons');
    }
  }
  if (species) {
    // 2014 species tool picks (Dwarf Tool Proficiency) are plain tool names.
    for (const trait of species.traits) {
      if (trait.id === 'tool-proficiency' && trait.choice) tools.push(...selectedValues(draft, 'species', trait.id));
    }
  }
  if (background) {
    if (background.toolProficiency) tools.push(background.toolProficiency);
    for (const option of backgroundChoiceOptions) {
      // Tool picks are plain names; skill/language picks are handled elsewhere.
      if (background.toolChoices?.from.includes(option.value)) tools.push(option.value);
    }
    if (background.custom && draft.backgroundCustom.tool.trim()) tools.push(draft.backgroundCustom.tool.trim());
  }

  const languages: string[] = ['Common'];
  if (species?.languages?.length) languages.push(...species.languages.filter((lang) => lang !== 'Common'));
  for (const trait of species?.traits ?? []) {
    if (trait.id !== 'languages' || !trait.choice) continue;
    languages.push(...selectedValues(draft, 'species', trait.id));
  }
  if (background) languages.push(...selectedValues(draft, 'background', 'languages'));

  const darkvisionCandidates = [species?.darkvision ?? 0];
  const speedCandidates: number[] = [];
  for (const option of speciesChoices) {
    if (option.darkvision) darkvisionCandidates.push(option.darkvision);
    if (option.speed) speedCandidates.push(option.speed);
  }
  const darkvision = Math.max(0, ...darkvisionCandidates);
  const speed = speedCandidates.length > 0 ? Math.max(...speedCandidates) : species?.speed ?? 30;

  const resistances = joinParts([
    ...(species?.resistances ?? []),
    ...speciesChoices.map((option) => option.resistance),
  ]);

  // --- Equipment, inventory, coins -----------------------------------------
  const items = draftInventoryItems(draft, background, klass, catalog.equipment);
  const coins = normalizeCoins(draft.equipment.coins);

  // Armor class: best worn armor (if any) + shield, otherwise 10 + DEX.
  const dexMod = abilities.dex.modifier;
  let ac = 10 + dexMod;
  if (klass && draft.equipment.classPack === 'A') {
    const resolved = [
      ...(catalog.equipment?.packs.find((entry) => entry.id === 'A')?.items ?? []),
      ...backgroundEquipmentItems(draft, background),
    ].map((grant) => resolveEquipmentItem(grant));
    const armorCandidates = resolved
      .filter((item) => item.kind === 'armor' && typeof item.ac === 'number')
      .map((item) => item.ac! + (item.acDex ? Math.min(dexMod, item.acMaxDex ?? 99) : 0));
    if (armorCandidates.length > 0) ac = Math.max(...armorCandidates);
    const shields = resolved.filter((item) => item.kind === 'shield' && (item.ac ?? 0) > 0).length;
    ac += shields * 2;
  }

  // Hit points: max Hit Die at level 1, average (die/2 + 1) per level after, + CON each level.
  // With a second class, levels in that class always use the average roll.
  const hitDie = klass?.hitDie ?? 8;
  const conMod = abilities.con.modifier;
  let maxHp = Math.max(1, hitDie + conMod);
  for (let lvl = 2; lvl <= firstLevel; lvl += 1) maxHp += Math.max(1, Math.floor(hitDie / 2) + 1 + conMod);
  if (hasSecond && klass2) {
    for (let lvl = 1; lvl <= secondLevel; lvl += 1) {
      maxHp += Math.max(1, Math.floor(klass2.hitDie / 2) + 1 + conMod);
    }
  }
  // Dwarven Toughness (2024 Dwarf, 2014 Hill Dwarf): +1 HP per level.
  const hillDwarf = draft.ruleset === '2014' && selectedValues(draft, 'species', 'subrace').includes('Hill Dwarf');
  if ((species?.slug === 'dwarf' && draft.ruleset === '2024') || hillDwarf) maxHp += level;

  // --- Features ------------------------------------------------------------
  const features: Feature[] = [];
  if (species) {
    for (const trait of species.traits) {
      // Languages live in proficiencies.languages; the Languages card stays as a reminder.
      features.push(featureFromTrait(trait, 'species', draft, 'species', species.source));
    }
  }
  if (background) {
    if (background.custom) {
      if (draft.backgroundCustom.originFeatName.trim()) {
        features.push({
          id: uid(),
          name: draft.backgroundCustom.originFeatName.trim(),
          category: 'feat',
          source: 'Custom Background',
          description: draft.backgroundCustom.originFeatDescription.trim(),
          uses: null,
          tags: [],
        });
      }
      if (draft.backgroundCustom.featureName.trim() || draft.backgroundCustom.featureDescription.trim()) {
        features.push({
          id: uid(),
          name: draft.backgroundCustom.featureName.trim() || 'Background Feature',
          category: 'feat',
          source: 'Custom Background',
          description: draft.backgroundCustom.featureDescription.trim(),
          uses: null,
          tags: [],
        });
      }
    } else if (background.originFeat) {
      features.push({
        id: uid(),
        name: background.originFeat.name,
        category: 'feat',
        source: background.name,
        description: background.originFeat.description,
        uses: null,
        tags: ['Origin Feat'],
      });
    } else if (background.feature) {
      features.push({
        id: uid(),
        name: background.feature.name,
        category: 'feat',
        source: background.name,
        description: background.feature.description,
        uses: null,
        tags: ['Background Feature'],
      });
    }
  }
  // Human (2024) Versatile: the Origin feat picked in Step 1 becomes a feat on the sheet.
  if (species?.slug === 'human' && draft.ruleset === '2024') {
    const versatile = selectedValues(draft, 'species', 'versatile')[0];
    if (versatile) {
      const option = species.traits.find((trait) => trait.id === 'versatile')?.choice?.options?.find((entry) => entry.value === versatile);
      features.push({
        id: uid(),
        name: versatile,
        category: 'feat',
        source: 'Human · Versatile',
        description: option?.description ?? 'Origin feat chosen through the Human Versatile trait.',
        uses: null,
        tags: ['Origin Feat'],
      });
    }
  }
  for (const entry of classes) {
    for (const trait of availableClassFeatures(entry.klass, entry.level)) {
      features.push(
        featureFromTrait(trait, entry.owner, draft, 'class', `${entry.klass.name} · Level ${trait.level ?? 1}`),
      );
    }
  }

  // --- Actions -------------------------------------------------------------
  const classLabel = joinParts(classes.map((entry) => entry.klass.name), ' / ');
  const actions = buildActions(items, abilityScores, profBonus, draft.ruleset, classLabel || 'Starting equipment');

  // --- Background / details ------------------------------------------------
  const backgroundName = background
    ? background.custom
      ? draft.backgroundCustom.name.trim() || 'Custom Background'
      : background.name
    : '';
  const originFeatName = background?.custom
    ? draft.backgroundCustom.originFeatName.trim()
    : background?.originFeat?.name ?? '';
  const appearance = joinParts(
    [
      draft.details.eyes.trim() ? `Eyes: ${draft.details.eyes.trim()}` : '',
      draft.details.skin.trim() ? `Skin: ${draft.details.skin.trim()}` : '',
      draft.details.hair.trim() ? `Hair: ${draft.details.hair.trim()}` : '',
    ],
    ' · ',
  );

  const character: Character = {
    ...base,
    name: draft.name.trim() || 'Unnamed Adventurer',
    subtitle: '',
    gender: draft.details.gender.trim(),
    species: species?.name ?? '',
    class_line: classes.length
      ? classes.map((entry) => `${entry.klass.name} ${entry.level}`).join(' / ')
      : '',
    avatar_base64: draft.avatarBase64,
    level,
    xp: XP_THRESHOLDS[level - 1] ?? 0,
    xp_next: XP_THRESHOLDS[level] ?? XP_THRESHOLDS[XP_THRESHOLDS.length - 1],
    current_hp: maxHp,
    max_hp: maxHp,
    temp_hp: 0,
    ac,
    speed,
    initiative_bonus: 0,
    proficiency_bonus: profBonus,
    heroic_inspiration: false,
    ruleset: draft.ruleset,
    ruleset_source: background?.custom ? 'Custom' : draft.ruleset === '2014' ? 'PHB 2014' : 'PHB 2024',
    character_details: {
      lifestyle: draft.details.lifestyle,
      eyes: draft.details.eyes.trim(),
      skin: draft.details.skin.trim(),
      hair: draft.details.hair.trim(),
    },
    builder_state: { ...draft, step: 5 },
    ability_method: draft.abilityMethod,
    is_complete: true,
    ability_scores: abilityScores,
    saving_throws: defaultSavingThrowsFor(klass?.savingThrows ?? []),
    skills: defaultSkillsFor(proficient, expertise),
    senses: { extras: darkvision > 0 ? `Darkvision ${darkvision} ft.` : '', passiveOverrides: {} },
    proficiencies: {
      armor: joinParts([...armor]),
      weapons: joinParts([...weapons]),
      tools: joinParts(tools),
      languages: joinParts(languages),
    },
    defenses: { resistances: resistances || '—', immunities: '', vulnerabilities: '' },
    conditions: [],
    actions,
    spells: {
      ...base.spells,
      ability: klass?.spellcasting?.ability ?? klass2?.spellcasting?.ability ?? 'cha',
      className: classLabel,
      items: [],
    },
    inventory: { coins, items },
    currency: { ...coins },
    features,
    background: {
      background: backgroundName,
      species: species?.name ?? '',
      originFeat: originFeatName,
      alignment: draft.details.alignment,
      age: draft.details.age,
      height: draft.details.height,
      weight: draft.details.weight,
      size: species?.size ?? '',
      faith: draft.details.faith,
      appearance,
      personality: draft.details.personality,
      ideals: draft.details.ideals,
      bonds: draft.details.bonds,
      flaws: draft.details.flaws,
      backstory: draft.details.backstory,
    },
    notes: draft.details.notes.trim()
      ? [{ id: uid(), title: 'Character Notes', body: draft.details.notes, updated_at: nowIso }]
      : [],
    extras: {
      allies: draft.details.allies,
      organizations: '',
      contacts: '',
      enemies: '',
      other: draft.equipment.otherPossessions,
    },
    updated_at: nowIso,
  };
  character.subtitle = characterSubtitle(character);
  return character;
}

/** Human-readable ruleset source label. */
export function rulesetSourceLabel(ruleset: Ruleset): string {
  return ruleset === '2014' ? 'PHB 2014' : 'PHB 2024';
}
