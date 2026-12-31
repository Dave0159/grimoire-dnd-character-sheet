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
  FeatOption,
  Ruleset,
  SkillKey,
  SpeciesOption,
  Trait,
  TraitChoice,
} from '../../data/dnd/types';
import {
  getBackgroundBySlug,
  getBackgrounds,
  getClassBySlug,
  getClasses,
  getEquipmentByClass,
  getSpecies,
  getSpeciesBySlug,
} from '../dnd/catalogService';
import { SUBCLASS_FEATURES_2014 } from '../../data/dnd/classes/subclasses2014';
import { SUBCLASS_FEATURES_2024 } from '../../data/dnd/classes/subclasses2024';
import { PUGILIST_SUBCLASS_FEATURES_2024 } from '../../data/dnd/classes/pugilistSubclasses2024';
import { XGE_SUBCLASS_FEATURES_2014 } from '../../data/dnd/classes/xge2014';
import { XGE_SUBCLASS_FEATURES_2024 } from '../../data/dnd/classes/xge2024';
import { XGE_FEATS_2014, XGE_FEATS_2024 } from '../../data/dnd/feats/xge';
import { ASI_2014_FEAT, PHB_FEATS, PHB_FEATS_2014, PHB_FEATS_2024 } from '../../data/dnd/feats/phb';
import { spellProgressionFor } from '../../data/dnd/classes/spellProgression';
import { cryptoRandomInt } from '../dice';
import {
  ABILITIES,
  ABILITY_KEYS,
  SKILL_IDS,
  SKILLS,
  XP_THRESHOLDS,
  abilityModifier,
  armorClassFor,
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
  Spell,
  Uses,
} from '../types';
import { normalizeConditionEffectList, normalizeModifierList, normalizeScalingList } from '../spell-library';
import {
  MAGIC_INITIATE_CLASSES_2024,
  SPELL_CLASS_ABILITY,
  alwaysPreparedSpellsFromText,
  canonicalSpellName,
  magicInitiateGrant,
  spellListClass,
  type AlwaysPreparedSpell,
  type SpellGrantSpec,
} from './spells';
import {
  BUILDER_STEPS,
  type AbilityRollGroup,
  type BackgroundAsiMode,
  type BuilderDraft,
  type BuilderEquipmentState,
  type BuilderSettings,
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

/** Every ability starts unassigned; the player picks the values on the Abilities step. */
export const DEFAULT_STANDARD_ARRAY: Record<AbilityKey, number | null> = { str: null, dex: null, con: null, int: null, wis: null, cha: null };
export const DEFAULT_BASE_SCORES: Record<AbilityKey, number | null> = { str: null, dex: null, con: null, int: null, wis: null, cha: null };
/** Used only to repair broken stored numbers from older drafts. */
export const FALLBACK_BASE_SCORES: Record<AbilityKey, number> = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };

/** A fresh Manual/Rolled dice group: six unrolled, unassigned cells. */
export function blankRollGroup(id: string): AbilityRollGroup {
  return { id, cells: Array.from({ length: 6 }, () => ({ dice: null, assign: null })) };
}

export function blankDraft(ruleset: Ruleset = '2024'): BuilderDraft {
  return {
    version: 2,
    step: 0,
    name: '',
    avatarBase64: null,
    ruleset,
    settings: { expanded2024: false, expanded2014: false },
    feats: [],
    speciesSlug: null,
    speciesRuleset: null,
    backgroundSlug: null,
    backgroundRuleset: null,
    classSlug: null,
    classRuleset: null,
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
    abilityRollGroups: [],
    abilityOther: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    abilityOverride: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    equipment: { classPack: null, backgroundMode: null, items: [], otherPossessions: '', coins: blankCoins() },
    spellPicks: {},
    spellClasses: {},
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

function normalizeRollGroups(value: unknown): AbilityRollGroup[] {
  if (!Array.isArray(value)) return [];
  const groups: AbilityRollGroup[] = [];
  for (const [index, raw] of value.slice(0, 8).entries()) {
    if (!isRecord(raw)) continue;
    const id = text(raw.id) || `group-${index + 1}`;
    const cellsRaw = Array.isArray(raw.cells) ? raw.cells : [];
    const cells = Array.from({ length: 6 }, (_, cellIndex) => {
      const cell = isRecord(cellsRaw[cellIndex]) ? (cellsRaw[cellIndex] as Loose) : {};
      const diceRaw = Array.isArray(cell.dice) ? cell.dice.slice(0, 4).map((die) => clamp(intOr(die, 1), 1, 6)) : [];
      const dice = diceRaw.length === 4 ? diceRaw : null;
      return { dice, assign: normalizeAbilityKey(cell.assign) };
    });
    groups.push({ id, cells });
  }
  return groups;
}

/** Repair one builder-selected spell stored in the draft. */
function normalizeDraftSpell(value: unknown): Spell | null {
  if (!isRecord(value)) return null;
  const name = text(value.name).trim();
  if (!name) return null;
  const roll = value.roll === 'attack' || value.roll === 'save' ? value.roll : null;
  const ruleset = value.ruleset === '2014' || value.ruleset === '2024' ? value.ruleset : undefined;
  return {
    id: text(value.id) || uid(),
    name,
    level: clamp(intOr(value.level, 0), 0, 9),
    school: text(value.school),
    castingTime: text(value.castingTime),
    range: text(value.range),
    components: text(value.components),
    duration: text(value.duration),
    concentration: Boolean(value.concentration),
    ritual: Boolean(value.ritual),
    roll,
    attackBonus: typeof value.attackBonus === 'number' && Number.isFinite(value.attackBonus) ? value.attackBonus : null,
    saveDc: typeof value.saveDc === 'number' && Number.isFinite(value.saveDc) ? value.saveDc : null,
    damage: text(value.damage),
    damageType: text(value.damageType),
    description: text(value.description),
    source: text(value.source),
    tags: stringList(value.tags),
    freeCast: Boolean(value.freeCast),
    ...(value.alwaysPrepared ? { alwaysPrepared: true } : {}),
    ...(value.homebrew === undefined ? {} : { homebrew: Boolean(value.homebrew) }),
    ...(text(value.version) ? { version: text(value.version) } : {}),
    classes: stringList(value.classes),
    modifiers: normalizeModifierList(value.modifiers),
    higherLevels: normalizeScalingList(value.higherLevels),
    spellConditions: normalizeConditionEffectList(value.spellConditions),
    ...(text(value.libraryId) ? { libraryId: text(value.libraryId) } : {}),
    ...(ruleset ? { ruleset } : {}),
  };
}

/** Merge any stored JSON over a fresh draft. Unknown or broken fields fall back safely. */
export function normalizeDraft(input: unknown): BuilderDraft {
  const base = blankDraft();
  if (!isRecord(input)) return base;
  const draft: BuilderDraft = { ...base };
  draft.ruleset = input.ruleset === '2014' ? '2014' : '2024';
  const settings = isRecord(input.settings) ? input.settings : {};
  draft.settings = { expanded2024: settings.expanded2024 === true, expanded2014: settings.expanded2014 === true };
  draft.feats = stringList(input.feats).filter((key) => /^(2014|2024):[a-z0-9-]+$/.test(key)).slice(0, 40);
  draft.step = clamp(intOr(input.step, 0), 0, BUILDER_STEPS.length - 1);
  // Version 1 drafts copied the sheet score into Override Score when they opened. Clear that
  // once, so the override starts at 0 and only changes when the player sets it.
  const legacyOverride = intOr(input.version, 1) < 2;
  draft.name = text(input.name).slice(0, 120);
  draft.avatarBase64 = typeof input.avatarBase64 === 'string' && input.avatarBase64.startsWith('data:image/') ? input.avatarBase64 : null;
  draft.speciesSlug = text(input.speciesSlug) || null;
  draft.backgroundSlug = text(input.backgroundSlug) || null;
  draft.classSlug = text(input.classSlug) || null;
  const rulesetOrNull = (value: unknown): Ruleset | null => (value === '2014' || value === '2024' ? value : null);
  draft.speciesRuleset = rulesetOrNull(input.speciesRuleset);
  draft.backgroundRuleset = rulesetOrNull(input.backgroundRuleset);
  draft.classRuleset = rulesetOrNull(input.classRuleset);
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
    const baseValue = abilityBase[key];
    const parsedBase = baseValue === null || baseValue === undefined || baseValue === ''
      ? null
      : clamp(intOr(baseValue, FALLBACK_BASE_SCORES[key]), 1, 20);
    draft.abilityBase[key] = draft.abilityMethod === 'point-buy' ? parsedBase ?? POINT_BUY_MIN : parsedBase;
    const arrayValue = abilityArray[key];
    draft.abilityArray[key] = arrayValue === null || arrayValue === undefined || arrayValue === ''
      ? null
      : clamp(intOr(arrayValue, 8), 1, 20);
    draft.abilityOther[key] = clamp(intOr(abilityOther[key], 0), -10, 10);
    const overrideValue = abilityOverride[key];
    const parsedOverride = overrideValue === null || overrideValue === undefined || overrideValue === ''
      ? 0
      : clamp(intOr(overrideValue, 0), 0, 30);
    draft.abilityOverride[key] = legacyOverride ? 0 : parsedOverride;
  }
  draft.abilityRollGroups = normalizeRollGroups(input.abilityRollGroups);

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
  // Spells picked in the builder, keyed by the grant that gave them (class list, Magic Initiate, ...).
  draft.spellPicks = {};
  if (isRecord(input.spellPicks)) {
    for (const [key, value] of Object.entries(input.spellPicks)) {
      if (!/^[a-z0-9:_-]{1,120}$/i.test(key) || !Array.isArray(value)) continue;
      const picks = value.map(normalizeDraftSpell).filter((spell): spell is Spell => !!spell).slice(0, 80);
      if (picks.length > 0) draft.spellPicks[key] = picks;
    }
  }
  draft.spellClasses = {};
  if (isRecord(input.spellClasses)) {
    for (const [key, value] of Object.entries(input.spellClasses)) {
      if (!/^[a-z0-9:_-]{1,120}$/i.test(key)) continue;
      const klass = spellListClass(text(value));
      if (klass) draft.spellClasses[key] = klass;
    }
  }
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

function normLabel(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Order entries so the character's ruleset comes first. */
function preferRuleset<T extends { ruleset: Ruleset }>(entries: T[], ruleset: Ruleset): T[] {
  return [...entries].sort((a, b) => Number(b.ruleset === ruleset) - Number(a.ruleset === ruleset));
}

/** Pick option values from the sheet first, then fill the rest with the first free options. */
function sheetPicks(options: ChoiceOption[], fromSheet: string[], count: number): string[] {
  const pool = [...fromSheet];
  const picked: string[] = [];
  for (const option of options) {
    if (picked.length >= count) break;
    const index = pool.findIndex((value) => normLabel(value) === normLabel(option.value) || normLabel(value) === normLabel(option.label));
    if (index >= 0) {
      picked.push(option.value);
      pool.splice(index, 1);
    }
  }
  for (const option of options) {
    if (picked.length >= count) break;
    if (!picked.includes(option.value)) picked.push(option.value);
  }
  return picked;
}

/**
 * Start (or resume) a draft from a saved sheet. Stored builder_state wins when present.
 * Sheets without a builder draft (PDF imports, samples, older sheets) are filled from the sheet:
 * species, background, class levels, ability scores, inventory, details, and the required picks
 * are pre-filled so the wizard opens complete and "Save & View Sheet" works right away.
 */
export async function draftFromCharacter(character: Character): Promise<BuilderDraft> {
  if (character.builder_state) {
    const normalized = normalizeDraft(character.builder_state);
    if (!normalized.name && character.name && character.name !== 'Unnamed Adventurer') normalized.name = character.name;
    if (!normalized.avatarBase64 && character.avatar_base64) normalized.avatarBase64 = character.avatar_base64;
    return normalized;
  }
  const draft = blankDraft(character.ruleset === '2014' ? '2014' : '2024');
  draft.name = character.name === 'Unnamed Adventurer' ? '' : character.name;
  draft.avatarBase64 = character.avatar_base64;

  // A brand-new character starts from an empty draft: no sheet values are copied into the
  // Override column, so every ability follows the builder choices until the player sets one.
  const untouched =
    !character.species &&
    !character.class_line &&
    !character.background.background &&
    character.inventory.items.length === 0 &&
    ABILITY_KEYS.every((key) => character.ability_scores[key] === 10);
  if (untouched) return draft;

  const [speciesList, backgroundList, classList] = await Promise.all([
    getSpecies({ ruleset: 'all' }),
    getBackgrounds({ ruleset: 'all' }),
    getClasses({ ruleset: 'all' }),
  ]);

  // Species (also match 2014 subraces such as "Hill Dwarf" -> Dwarf + subrace pick).
  const speciesLabel = normLabel(character.species);
  if (speciesLabel) {
    const ordered = preferRuleset(speciesList, draft.ruleset);
    let found = ordered.find((entry) => normLabel(entry.name) === speciesLabel) ?? null;
    let subraceTrait: { species: SpeciesOption; traitId: string; option: string } | null = null;
    if (!found) {
      for (const entry of ordered) {
        for (const trait of entry.traits) {
          const option = trait.choice?.options?.find(
            (choice) => normLabel(choice.value) === speciesLabel || normLabel(choice.label) === speciesLabel,
          );
          if (option) {
            subraceTrait = { species: entry, traitId: trait.id, option: option.value };
            break;
          }
        }
        if (subraceTrait) break;
      }
    }
    const picked = found ?? subraceTrait?.species ?? null;
    if (picked) {
      found = picked;
      draft.speciesSlug = picked.slug;
      draft.speciesRuleset = picked.ruleset;
      draft.ruleset = picked.ruleset;
      if (subraceTrait) draft.choices[choiceKey('species', subraceTrait.traitId)] = [subraceTrait.option];
    } else {
      draft.speciesSlug = slugFromLabel(character.species) || null;
    }
  }

  // Background
  const backgroundLabel = normLabel(character.background.background);
  if (backgroundLabel) {
    const ordered = preferRuleset(backgroundList, draft.ruleset);
    const found = ordered.find((entry) => !entry.custom && normLabel(entry.name) === backgroundLabel);
    if (found) {
      draft.backgroundSlug = found.slug;
      draft.backgroundRuleset = found.ruleset;
    } else if (/custom/i.test(character.background.background)) {
      draft.backgroundSlug = 'custom';
      draft.backgroundRuleset = draft.ruleset;
      draft.backgroundCustom.name = character.background.background;
    } else {
      const guessed = slugFromLabel(character.background.background);
      draft.backgroundSlug = ordered.some((entry) => entry.slug === guessed) ? guessed : null;
    }
  }

  // Classes: "Fighter 3 / Wizard 2", "Fighter (Champion) 3", or just "Fighter".
  const classNames = preferRuleset(classList, draft.ruleset);
  const classParts = character.class_line
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const subclass = part.match(/\(([^)]+)\)/)?.[1]?.trim() ?? '';
      const clean = part.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
      const match = clean.match(/^(.+?)\s+(\d+)$/);
      const name = match ? match[1] : clean;
      const klass =
        classNames.find((entry) => normLabel(entry.name) === normLabel(name)) ??
        classNames.find((entry) => entry.slug === slugFromLabel(name)) ??
        null;
      return { klass, level: match ? clamp(intOr(match[2], 1), 1, 20) : null, subclass, name };
    });
  const pickSubclass = (klass: ClassOption | null, subclass: string, owner: ChoiceOwner) => {
    if (!klass || !subclass) return;
    const picker = klass.features.find((trait) => trait.subclassChoice);
    const option = picker?.choice?.options?.find(
      (choice) => normLabel(choice.value) === normLabel(subclass) || normLabel(choice.label) === normLabel(subclass),
    );
    if (picker && option) {
      draft.choices[choiceKey(owner, picker.id)] = [option.value];
      // An expanded subclass from the sheet keeps its source enabled.
      if (option.expanded) {
        if (klass.ruleset === '2014') draft.settings.expanded2014 = true;
        else draft.settings.expanded2024 = true;
      }
    }
  };
  const first = classParts[0];
  if (first) {
    draft.classSlug = first.klass ? first.klass.slug : slugFromLabel(first.name) || null;
    draft.classLevel = first.level ?? clamp(character.level, 1, 20);
    if (first.klass) draft.classRuleset = first.klass.ruleset;
    pickSubclass(first.klass, first.subclass, 'class');
  }
  const second = classParts[1];
  if (second) {
    draft.classSlug2 = second.klass ? second.klass.slug : slugFromLabel(second.name) || null;
    draft.classLevel = clamp(draft.classLevel, 1, 19);
    draft.classLevel2 = clamp(second.level ?? Math.max(1, clamp(character.level, 1, 20) - draft.classLevel), 1, 19);
    if (draft.classLevel + draft.classLevel2 > 20) draft.classLevel = 20 - draft.classLevel2;
    pickSubclass(second.klass, second.subclass, 'class2');
  }

  // Inventory and coins: keep the sheet items; no pack or background gear is added again.
  draft.equipment = {
    classPack: 'skip',
    backgroundMode: 'none',
    items: character.inventory.items.map((item) => ({ ...item })),
    otherPossessions: character.extras.other ?? '',
    coins: normalizeCoins(character.inventory.coins),
  };

  // Details
  const bg = character.background;
  draft.details = {
    ...draft.details,
    alignment: bg.alignment,
    faith: bg.faith,
    age: bg.age,
    height: bg.height,
    weight: bg.weight,
    personality: bg.personality,
    ideals: bg.ideals,
    bonds: bg.bonds,
    flaws: bg.flaws,
    backstory: bg.backstory,
    allies: character.extras.allies,
    notes: character.notes.map((note) => note.body).filter(Boolean).join('\n\n'),
    gender: character.gender.trim() || draft.details.gender,
  };

  // Pre-fill required picks from the sheet (skills, tools, languages) and sensible defaults
  // for the rest, so the draft is complete. The subclass picker stays open for the player.
  const sheetSkills = SKILLS.filter((skill) => character.skills[skill.id]?.proficient).map((skill) => skill.name);
  const sheetTools = character.proficiencies.tools.split(',').map((value) => value.trim()).filter(Boolean);
  const sheetLanguages = character.proficiencies.languages.split(',').map((value) => value.trim()).filter(Boolean);
  const fillPicks = (owner: ChoiceOwner, traits: Trait[], maxLevel = 20) => {
    for (const trait of traits) {
      if (!trait.choice?.required || trait.subclassChoice) continue;
      if ((trait.level ?? 1) > maxLevel) continue;
      const key = choiceKey(owner, trait.id);
      if ((draft.choices[key] ?? []).filter(Boolean).length > 0) continue;
      const options = trait.choice.options ?? [];
      if (options.length === 0) continue;
      const fromSheet = /skill/i.test(trait.id)
        ? sheetSkills
        : /language/i.test(trait.id)
          ? sheetLanguages
          : /tool/i.test(trait.id)
            ? sheetTools
            : [];
      const picked = sheetPicks(options, fromSheet, choiceRequiredCount(trait.choice));
      if (picked.length > 0) draft.choices[key] = picked;
    }
  };
  if (draft.speciesSlug) {
    const species = speciesList.find(
      (entry) => entry.slug === draft.speciesSlug && entry.ruleset === (draft.speciesRuleset ?? draft.ruleset),
    );
    if (species) fillPicks('species', species.traits);
  }
  if (draft.backgroundSlug) {
    const background = backgroundList.find(
      (entry) => entry.slug === draft.backgroundSlug && entry.ruleset === (draft.backgroundRuleset ?? draft.ruleset),
    );
    if (background) {
      fillPicks('background', backgroundTraits(background));
      if (background.ruleset === '2024' && background.abilityScores?.length) {
        draft.backgroundAsiPlus2 = background.abilityScores[0] ?? null;
        draft.backgroundAsiPlus1 = background.abilityScores[1] ? [background.abilityScores[1]] : [];
      }
    }
  }
  for (const entry of [
    { klass: first?.klass ?? null, owner: 'class' as const, level: draft.classLevel },
    { klass: second?.klass ?? null, owner: 'class2' as const, level: draft.classLevel2 },
  ]) {
    if (entry.klass) fillPicks(entry.owner, entry.klass.features, entry.level);
  }

  // Keep PHB and Xanathar feats that already sit on the sheet. Xanathar's Guide feats turn on
  // their Expanded Rules source. Background origin feats are skipped: the background already
  // grants them, so matching them again would add a second copy.
  const featEdition = draft.classRuleset ?? draft.ruleset;
  const sheetFeats = new Set(
    character.features
      .filter((feature) => feature.category === 'feat' && /^(PHB|XGE|Xanathar)/i.test(feature.source))
      .map((feature) => normLabel(feature.name)),
  );
  for (const feat of availableFeats(featEdition, { expanded2024: true, expanded2014: true })) {
    if (!sheetFeats.has(normLabel(feat.name))) continue;
    const key = featKey(feat);
    if (!draft.feats.includes(key)) draft.feats.push(key);
    if (feat.expanded) {
      if (featEdition === '2014') draft.settings.expanded2014 = true;
      else draft.settings.expanded2024 = true;
    }
  }

  // Ability scores: keep the sheet values as base scores. Species, background, and feat
  // bonuses are added again by the picks above, so take them out of the base. The Override
  // Score stays 0 (off) until the player sets it.
  draft.abilityMethod = 'manual';
  const importedSpecies = draft.speciesSlug
    ? speciesList.find(
        (entry) => entry.slug === draft.speciesSlug && entry.ruleset === (draft.speciesRuleset ?? draft.ruleset),
      ) ?? null
    : null;
  const importedBackground = draft.backgroundSlug
    ? backgroundList.find(
        (entry) => entry.slug === draft.backgroundSlug && entry.ruleset === (draft.backgroundRuleset ?? draft.ruleset),
      ) ?? null
    : null;
  const importedBonus: Partial<Record<AbilityKey, number>> = {};
  addBonuses(importedBonus, speciesAbilityBonuses(draft, importedSpecies));
  addBonuses(importedBonus, backgroundAbilityBonuses(draft, importedBackground));
  addBonuses(importedBonus, featAbilityBonuses(draft));
  for (const key of ABILITY_KEYS) {
    const score = clamp(Math.trunc(Number(character.ability_scores[key]) || 10), 1, 30);
    draft.abilityBase[key] = clamp(score - (importedBonus[key] ?? 0), 1, 20);
    draft.abilityOverride[key] = 0;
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

export function pointBuySpent(scores: Record<AbilityKey, number | null>): number | null {
  let total = 0;
  for (const key of ABILITY_KEYS) {
    const cost = pointBuyCost(scores[key] ?? POINT_BUY_MIN);
    if (cost === null) return null;
    total += cost;
  }
  return total;
}

export function pointBuyRemaining(scores: Record<AbilityKey, number | null>): number {
  const spent = pointBuySpent(scores);
  return spent === null ? 0 : 27 - spent;
}

export interface DiceRollResult {
  /** The four d6 results, in roll order. */
  dice: number[];
  /** Sum of the three highest dice (4d6 drop lowest). */
  total: number;
}

/** Roll 4d6 and drop the lowest die, keeping the four dice for display. */
export function roll4d6Dice(random: (maxExclusive: number) => number = cryptoRandomInt): DiceRollResult {
  const dice = [random(6) + 1, random(6) + 1, random(6) + 1, random(6) + 1];
  const lowest = Math.min(...dice);
  return { dice, total: dice.reduce((sum, value) => sum + value, 0) - lowest };
}

/** 4d6 drop the lowest, using the same unbiased crypto source as the dice roller. */
export function roll4d6DropLowest(random: (maxExclusive: number) => number = cryptoRandomInt): number {
  return roll4d6Dice(random).total;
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
  /** null = not assigned yet (the UI shows "--" and the total is null). */
  base: number | null;
  species: number;
  background: number;
  feat: number;
  other: number;
  /** 0 = no override (the computed total is used). */
  override: number;
  total: number | null;
  modifier: number | null;
}

/** How many +1 ability picks a feat grants (0 when the feat has no ability increase). */
export function featAbilityPicks(feat: FeatOption): number {
  if (!feat.abilityOptions?.length) return 0;
  return feat.abilityPicks ?? 1;
}

/** One feat slot: add the picked +1 abilities of `feat` read from `choices[choicesKey]`. */
function addFeatBonuses(
  bonus: Partial<Record<AbilityKey, number>>,
  feat: FeatOption,
  values: string[],
): void {
  const picks = featAbilityPicks(feat);
  if (picks === 0) return;
  for (let index = 0; index < picks; index += 1) {
    const ability = values[index];
    if (!ability || !feat.abilityOptions?.includes(ability as AbilityKey)) continue;
    bonus[ability as AbilityKey] = (bonus[ability as AbilityKey] ?? 0) + 1;
  }
}

/** True when a choices key belongs to an Ability Score Improvement class feature choice. */
function isAsiChoiceKey(key: string): boolean {
  return /^(class|class2):ability-score-improvement-/.test(key);
}

/**
 * Ability score increases granted by feats: the feat picked in each Ability Score
 * Improvement feature (key `class:ability-score-improvement-N`) and any extra feat keys
 * stored in draft.feats. Expanded feats only count while their source is on.
 */
export function featAbilityBonuses(
  draft: Pick<BuilderDraft, 'feats' | 'choices' | 'settings'>,
): Partial<Record<AbilityKey, number>> {
  const bonus: Partial<Record<AbilityKey, number>> = {};
  for (const feat of selectedFeats(draft.feats)) {
    if (feat.expanded && !expandedRulesEnabled(draft.settings, feat.ruleset)) continue;
    addFeatBonuses(bonus, feat, draft.choices[`feat:${featKey(feat)}`] ?? []);
  }
  for (const [key, values] of Object.entries(draft.choices)) {
    if (!isAsiChoiceKey(key)) continue;
    const feat = featByKey(values[0]);
    if (!feat) continue;
    if (feat.expanded && !expandedRulesEnabled(draft.settings, feat.ruleset)) continue;
    addFeatBonuses(bonus, feat, draft.choices[`feat:${key}`] ?? []);
  }
  return bonus;
}

/** Final ability rows: base + species + background + feat + other, with a non-zero override on top. */
export function abilityBreakdown(
  draft: BuilderDraft,
  species: SpeciesOption | null,
  background: BackgroundOption | null,
): Record<AbilityKey, AbilityRow> {
  const speciesBonus = speciesAbilityBonuses(draft, species);
  const backgroundBonus = backgroundAbilityBonuses(draft, background);
  const featBonus = featAbilityBonuses(draft);
  const rows = {} as Record<AbilityKey, AbilityRow>;
  for (const ability of ABILITIES) {
    const key = ability.key;
    const base = draft.abilityMethod === 'standard-array' ? draft.abilityArray[key] ?? null : draft.abilityBase[key] ?? null;
    const other = draft.abilityOther[key] ?? 0;
    const override = draft.abilityOverride[key] ?? 0;
    const computed =
      base === null
        ? null
        : base + (speciesBonus[key] ?? 0) + (backgroundBonus[key] ?? 0) + (featBonus[key] ?? 0) + other;
    const total = override > 0 ? clamp(override, 1, 30) : computed === null ? null : clamp(computed, 1, 30);
    rows[key] = {
      key,
      label: ability.label,
      base,
      species: speciesBonus[key] ?? 0,
      background: backgroundBonus[key] ?? 0,
      feat: featBonus[key] ?? 0,
      other,
      override,
      total,
      modifier: total === null ? null : abilityModifier(total),
    };
  }
  return rows;
}

/** Clamp scores to the Point Buy range; unassigned scores become the 8 minimum. */
export function clampPointBuyScores(scores: Record<AbilityKey, number | null>): Record<AbilityKey, number> {
  const next = {} as Record<AbilityKey, number>;
  for (const key of ABILITY_KEYS) next[key] = clamp(scores[key] ?? POINT_BUY_MIN, POINT_BUY_MIN, POINT_BUY_MAX);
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
  // Armor and shields start unworn, like D&D Beyond. Equip them on the sheet to count them for AC.
  const isArmor = item.kind === 'armor' || item.kind === 'shield';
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
    equipped: equippedDefault && isGear && !isArmor,
    attuned: false,
    notes: '',
    properties: item.properties ?? [],
    source,
    tags: [item.kind === 'weapon' ? 'Weapon' : item.kind === 'armor' ? 'Armor' : item.kind === 'shield' ? 'Shield' : 'Gear', ruleset],
    ...(item.damage ? { damage: item.damage } : {}),
    ...(item.damageType ? { damageType: item.damageType } : {}),
    ...(item.range ? { range: item.range } : {}),
    ...(mastery ? { mastery } : {}),
    ...(isArmor && typeof item.ac === 'number'
      ? {
          armorKind: item.kind as 'armor' | 'shield',
          acBase: item.ac,
          ...(item.kind === 'armor' ? { acDexBonus: Boolean(item.acDex), acMaxBonus: item.acMaxDex ?? null } : {}),
        }
      : {}),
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
  const fromPacks = gear.map((item) => equipmentItemToInventoryItem(item, packSource, klass?.ruleset ?? draft.ruleset, true));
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
  draft: Pick<BuilderDraft, 'ruleset' | 'speciesSlug' | 'backgroundSlug' | 'classSlug'> &
    Partial<Pick<BuilderDraft, 'classSlug2' | 'speciesRuleset' | 'backgroundRuleset' | 'classRuleset'>>,
): Promise<BuilderCatalog> {
  const speciesRuleset = draft.speciesRuleset ?? draft.ruleset;
  const backgroundRuleset = draft.backgroundRuleset ?? draft.ruleset;
  const classRuleset = draft.classRuleset ?? draft.ruleset;
  const [species, background, klass, klass2] = await Promise.all([
    draft.speciesSlug ? getSpeciesBySlug(draft.speciesSlug, speciesRuleset) : Promise.resolve(null),
    draft.backgroundSlug ? getBackgroundBySlug(draft.backgroundSlug, backgroundRuleset) : Promise.resolve(null),
    draft.classSlug ? getClassBySlug(draft.classSlug, classRuleset) : Promise.resolve(null),
    draft.classSlug2 ? getClassBySlug(draft.classSlug2, classRuleset) : Promise.resolve(null),
  ]);
  const equipment = klass ? await getEquipmentByClass(klass.slug, classRuleset) : null;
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

function withExpandedSubclasses(
  core: Record<string, Trait[]>,
  expanded: Record<string, Trait[]>,
): Record<string, Trait[]> {
  const merged: Record<string, Trait[]> = {};
  for (const key of new Set([...Object.keys(core), ...Object.keys(expanded)])) {
    merged[key] = [...(core[key] ?? []), ...(expanded[key] ?? [])];
  }
  return merged;
}

const SUBCLASS_FEATURES: Record<Ruleset, Record<string, Trait[]>> = {
  '2014': withExpandedSubclasses(SUBCLASS_FEATURES_2014, XGE_SUBCLASS_FEATURES_2014),
  '2024': withExpandedSubclasses(
    withExpandedSubclasses(SUBCLASS_FEATURES_2024, PUGILIST_SUBCLASS_FEATURES_2024),
    XGE_SUBCLASS_FEATURES_2024,
  ),
};

/** True when the Expanded Rules source (Xanathar's Guide) for this edition is on. */
export function expandedRulesEnabled(settings: BuilderSettings | undefined, ruleset: Ruleset): boolean {
  if (!settings) return false;
  return ruleset === '2024' ? settings.expanded2024 : settings.expanded2014;
}

/** Feats for an edition: PHB core feats, plus Xanathar's Guide feats while Expanded Rules is on. */
export function availableFeats(ruleset: Ruleset, settings: BuilderSettings | undefined): FeatOption[] {
  const core = PHB_FEATS[ruleset] ?? [];
  if (!expandedRulesEnabled(settings, ruleset)) return [...core];
  return [...core, ...(ruleset === '2024' ? XGE_FEATS_2024 : XGE_FEATS_2014)];
}

/** Stable key used in BuilderDraft.feats. */
export function featKey(feat: FeatOption): string {
  return `${feat.ruleset}:${feat.id}`;
}

/** True when the key belongs to a PHB core feat (always available, not gated by Settings). */
export function isCoreFeat(key: string): boolean {
  return [...PHB_FEATS_2014, ...PHB_FEATS_2024].some((feat) => featKey(feat) === key);
}

/** Every feat the builder can resolve: PHB 2014/2024, the 2014 Ability Score Improvement, Xanathar's Guide. */
export function allFeatOptions(): FeatOption[] {
  return [ASI_2014_FEAT, ...PHB_FEATS_2014, ...PHB_FEATS_2024, ...XGE_FEATS_2014, ...XGE_FEATS_2024];
}

/** Resolve one feat key (e.g. "2024:actor") to its feat data, or null when unknown. */
export function featByKey(key: string | undefined): FeatOption | null {
  if (!key) return null;
  return allFeatOptions().find((feat) => featKey(feat) === key) ?? null;
}

/**
 * Feats offered by the Ability Score Improvement feature menu: the edition's PHB feats,
 * Xanathar's Guide feats (hidden while Expanded Rules is off), and for 2014 the direct
 * Ability Score Improvement (+2 or +1/+1). Fighting Style feats are not ASI picks.
 */
export function asiFeatOptions(ruleset: Ruleset): FeatOption[] {
  const core = [...(ruleset === '2014' ? [ASI_2014_FEAT] : []), ...PHB_FEATS[ruleset]].filter(
    (feat) => feat.category !== 'Fighting Style',
  );
  return [...core, ...(ruleset === '2014' ? XGE_FEATS_2014 : XGE_FEATS_2024).filter((feat) => feat.category !== 'Fighting Style')];
}

/** Resolve picked feat keys to their feat data (unknown keys are ignored). */
export function selectedFeats(keys: string[] | undefined): FeatOption[] {
  const wanted = new Set(keys ?? []);
  return allFeatOptions().filter((feat) => wanted.has(featKey(feat)));
}

function magicInitiateSpec(
  key: string,
  title: string,
  source: string,
  ruleset: Ruleset,
  grant: { className: string | null; classOptions: string[] },
): SpellGrantSpec {
  const klass = grant.className;
  const listName = klass ? `${klass} ` : '';
  return {
    key,
    title,
    source,
    className: klass,
    classOptions: grant.classOptions,
    ability: klass ? SPELL_CLASS_ABILITY[klass] ?? null : null,
    ruleset,
    cantripCount: 2,
    leveledCount: 1,
    maxLevel: 1,
    arcanumLevels: [],
    alwaysPrepared: [],
    alwaysPreparedSource: null,
    freeCastLeveled: true,
    hint: `Choose 2 ${listName}cantrips and 1 level 1 ${listName}spell from the same spell list. The level 1 spell can be cast once per Long Rest without a spell slot.`,
  };
}

/**
 * Every place in the draft where the character gains spells and may pick them now:
 * class Spellcasting / Pact Magic, the background's Magic Initiate origin feat, Human
 * Versatile (2024), and Magic Initiate picked at an Ability Score Improvement feat.
 */
export function spellGrantSpecs(
  draft: BuilderDraft,
  catalog: Pick<BuilderCatalog, 'species' | 'background' | 'klass' | 'klass2'>,
): SpellGrantSpec[] {
  const specs: SpellGrantSpec[] = [];

  // Background origin feat (PHB 2024): Magic Initiate (Cleric), (Druid), or (Wizard).
  const background = catalog.background;
  const originFeatName = background?.custom
    ? draft.backgroundCustom.originFeatName.trim()
    : background?.originFeat?.name ?? '';
  if (originFeatName && background) {
    const grant = magicInitiateGrant(originFeatName, background.ruleset);
    if (grant) {
      specs.push(magicInitiateSpec('background:origin-feat', originFeatName, originFeatName, background.ruleset, grant));
    }
  }

  // Human (2024) Versatile: Origin feat picked in Step 1.
  const species = catalog.species;
  if (species?.slug === 'human' && species.ruleset === '2024') {
    const versatile = selectedValues(draft, 'species', 'versatile')[0] ?? '';
    const grant = magicInitiateGrant(versatile, species.ruleset);
    if (grant) {
      specs.push(magicInitiateSpec('species:versatile', 'Magic Initiate', 'Magic Initiate · Human Versatile', species.ruleset, grant));
    }
  }

  // Class spellcasting: the class spell list for the class level, up to the unlocked spell level.
  const classes: { klass: ClassOption | null | undefined; owner: ChoiceOwner; level: number }[] = [
    { klass: catalog.klass, owner: 'class', level: draft.classLevel },
  ];
  const hasSecond = !!(draft.classSlug2 && catalog.klass2 && catalog.klass2.slug !== catalog.klass?.slug);
  if (hasSecond) classes.push({ klass: catalog.klass2, owner: 'class2', level: draft.classLevel2 });
  const abilities = abilityBreakdown(draft, catalog.species, catalog.background);
  for (const entry of classes) {
    const klass = entry.klass;
    if (!klass) continue;
    const subclass = chosenSubclass(klass, draft.choices, entry.owner);
    const thirdCaster = !klass.spellcasting && (subclass === 'Eldritch Knight' || subclass === 'Arcane Trickster');
    if (!klass.spellcasting && !thirdCaster) continue;
    // Eldritch Knight and Arcane Trickster cast from the Wizard spell list.
    const listClass = spellListClass(thirdCaster ? 'Wizard' : klass.name);
    if (!listClass) continue;
    const feature = availableClassFeatures(klass, entry.level, draft.choices, entry.owner).find(
      (trait) => trait.id === 'spellcasting' || trait.id === 'pact-magic',
    );
    if (klass.spellcasting && !feature) continue;
    const ability = klass.spellcasting?.ability ?? 'int';
    const progression = spellProgressionFor(
      klass.ruleset,
      klass.slug,
      entry.level,
      subclass,
      abilities[ability]?.modifier ?? 0,
    );
    if (!progression) continue;
    let cantripCount = progression.cantrips;
    // 2024 Cleric Divine Order (Thaumaturge) and Druid Primal Order (Magician) add one cantrip.
    if (klass.ruleset === '2024') {
      if (selectedValues(draft, entry.owner, 'divine-order').includes('Thaumaturge')) cantripCount += 1;
      if (selectedValues(draft, entry.owner, 'primal-order').includes('Magician')) cantripCount += 1;
    }
    // Always-prepared subclass spells (domain, oath, patron, origin spells) up to the unlocked level.
    // They are added on the sheet for free and do not count against the pick counts.
    const alwaysPrepared: AlwaysPreparedSpell[] = [];
    let alwaysPreparedFeature = '';
    const alwaysNames = new Set<string>();
    for (const trait of availableClassFeatures(klass, entry.level, draft.choices, entry.owner)) {
      if (trait.subclass !== subclass) continue;
      const spells = alwaysPreparedSpellsFromText(trait.description, progression.maxLevel);
      if (spells.length === 0) continue;
      if (!alwaysPreparedFeature) alwaysPreparedFeature = trait.name;
      for (const spell of spells) {
        const key = canonicalSpellName(spell.name);
        if (alwaysNames.has(key)) continue;
        alwaysNames.add(key);
        alwaysPrepared.push(spell);
      }
    }
    const alwaysPreparedSource = alwaysPrepared.length > 0 ? `${klass.name} · ${alwaysPreparedFeature}` : null;
    const alwaysHint =
      alwaysPrepared.length > 0
        ? ` Always prepared (${alwaysPreparedFeature}) and not counted in these picks: ${alwaysPrepared.map((spell) => spell.name).join(', ')}.`
        : '';
    const spellScope = progression.maxLevel <= 1 ? 'level 1' : `level ${progression.maxLevel} or lower`;
    const parts: string[] = [];
    if (cantripCount > 0) parts.push(`${cantripCount} ${listClass} cantrip${cantripCount === 1 ? '' : 's'}`);
    if (progression.spells > 0) {
      parts.push(`${progression.spells} ${listClass} spell${progression.spells === 1 ? '' : 's'} (${spellScope})`);
    } else {
      parts.push(`${spellScope} ${listClass} spells from your prepared list`);
    }
    if (progression.arcanumLevels.length > 0) {
      parts.push(`1 Mystic Arcanum spell at each of levels ${progression.arcanumLevels.join(', ')}`);
    }
    const featureName = thirdCaster ? `${subclass} Spellcasting` : feature?.name ?? 'Spellcasting';
    specs.push({
      key: `${entry.owner}:spellcasting`,
      title: `${klass.name} ${featureName}`,
      source: `${klass.name} · ${featureName}`,
      className: listClass,
      classOptions: [listClass],
      ability,
      ruleset: klass.ruleset,
      cantripCount,
      leveledCount: progression.spells,
      maxLevel: progression.maxLevel,
      arcanumLevels: progression.arcanumLevels,
      alwaysPrepared,
      alwaysPreparedSource,
      freeCastLeveled: false,
      hint: `Choose ${parts.join(', ')}. Highest spell level unlocked at ${klass.name} level ${entry.level}: ${progression.maxLevel}.${alwaysHint}`,
    });
  }

  // Feats: Ability Score Improvement picks and extra feat keys (Magic Initiate, 2014 or 2024).
  const featEntries: { key: string; feat: FeatOption }[] = [];
  for (const [key, values] of Object.entries(draft.choices)) {
    if (!isAsiChoiceKey(key)) continue;
    const feat = featByKey(values[0]);
    if (feat) featEntries.push({ key: `feat:${key}`, feat });
  }
  for (const feat of selectedFeats(draft.feats)) {
    if (feat.expanded && !expandedRulesEnabled(draft.settings, feat.ruleset)) continue;
    featEntries.push({ key: `feat:${featKey(feat)}`, feat });
  }
  for (const { key, feat } of featEntries) {
    const grant = magicInitiateGrant(feat.name, feat.ruleset);
    if (!grant) continue;
    specs.push(
      magicInitiateSpec(
        key,
        feat.ruleset === '2014' ? 'Magic Initiate' : `Magic Initiate · ${feat.source}`,
        'Magic Initiate',
        feat.ruleset,
        grant,
      ),
    );
  }

  return specs;
}

/** Drop expanded (Xanathar's Guide) options from a trait while its source is off. */
export function filterExpandedTrait(
  trait: Trait,
  settings: BuilderSettings | undefined,
  ruleset: Ruleset,
): Trait {
  if (!trait.choice?.options?.some((option) => option.expanded)) return trait;
  if (expandedRulesEnabled(settings, ruleset)) return trait;
  return {
    ...trait,
    choice: { ...trait.choice, options: trait.choice.options.filter((option) => !option.expanded) },
  };
}

/** The subclass option value picked for a class, or null when none is picked yet. */
export function chosenSubclass(
  klass: ClassOption | null,
  choices: BuilderDraft['choices'] | undefined,
  owner: ChoiceOwner = 'class',
): string | null {
  if (!klass || !choices) return null;
  const picker = klass.features.find((trait) => trait.subclassChoice);
  if (!picker) return null;
  return (choices[choiceKey(owner, picker.id)] ?? []).find(Boolean) ?? null;
}

/** Concrete features of the chosen subclass (all levels). Empty when no subclass is picked. */
export function subclassFeaturesFor(
  klass: ClassOption | null,
  choices?: BuilderDraft['choices'],
  owner: ChoiceOwner = 'class',
): Trait[] {
  if (!klass) return [];
  const chosen = chosenSubclass(klass, choices, owner);
  if (!chosen) return [];
  return (SUBCLASS_FEATURES[klass.ruleset]?.[klass.slug] ?? []).filter((trait) => trait.subclass === chosen);
}

/**
 * Every feature of a class, including the chosen subclass's features. Generic placeholder
 * features ("Subclass Feature") are dropped at levels where the chosen subclass has real features.
 */
/**
 * Turn an Ability Score Improvement class feature into a feat menu: the player picks the
 * Ability Score Improvement feat (or another feat they qualify for), or the direct 2014
 * Ability Score Improvement (+2 or +1/+1). Fighting Style feats are not offered.
 */
function withAsiFeatChoice(trait: Trait, klass: ClassOption): Trait {
  if (!trait.id.startsWith('ability-score-improvement-') || trait.choice) return trait;
  const options = asiFeatOptions(klass.ruleset).map((feat) => ({
    value: featKey(feat),
    label: `${feat.name} · ${feat.category}`,
    description: feat.prerequisite && !/^none$/i.test(feat.prerequisite) ? `Prerequisite: ${feat.prerequisite}` : undefined,
    ...(feat.expanded ? { expanded: true } : {}),
  }));
  return {
    ...trait,
    choice: {
      id: 'asi-feat',
      label: klass.ruleset === '2014' ? 'Ability Score Improvement or Feat' : 'Feat',
      kind: 'single',
      required: false,
      options,
      help:
        klass.ruleset === '2014'
          ? 'Pick Ability Score Improvement (+2 one ability or +1/+1) or another feat you qualify for. Leave it empty to decide later.'
          : 'Pick the Ability Score Improvement feat or another feat you qualify for. Leave it empty to decide later.',
    },
  };
}

export function classFeaturesFor(
  klass: ClassOption | null,
  choices?: BuilderDraft['choices'],
  owner: ChoiceOwner = 'class',
): Trait[] {
  if (!klass) return [];
  const extra = subclassFeaturesFor(klass, choices, owner);
  const concreteLevels = new Set(extra.map((trait) => trait.level ?? 1));
  const base = klass.features.filter(
    (trait) => !(trait.id.startsWith('subclass-feature-') && concreteLevels.has(trait.level ?? 1)),
  );
  return [...base, ...extra]
    .map((trait, index) => ({ trait, index }))
    .sort((a, b) => (a.trait.level ?? 1) - (b.trait.level ?? 1) || a.index - b.index)
    .map((entry) => withAsiFeatChoice(entry.trait, klass));
}

/** Class features available at or below the chosen level, scaled to that level. */
export function availableClassFeatures(
  klass: ClassOption | null,
  level: number,
  choices?: BuilderDraft['choices'],
  owner: ChoiceOwner = 'class',
): Trait[] {
  return classFeaturesFor(klass, choices, owner)
    .filter((trait) => (trait.level ?? 1) <= level)
    .map((trait) => traitAtLevel(trait, level));
}

/** Features that unlock above the current class level (for "Available at Higher Levels"). */
export function higherClassFeatures(
  klass: ClassOption | null,
  level: number,
  choices?: BuilderDraft['choices'],
  owner: ChoiceOwner = 'class',
): Trait[] {
  return classFeaturesFor(klass, choices, owner).filter((trait) => (trait.level ?? 1) > level);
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

  // 4. Abilities: unassigned scores are allowed, so the sheet can be viewed at any time.
  if (draft.abilityMethod === 'standard-array') {
    const used = ABILITY_KEYS.map((key) => draft.abilityArray[key]).filter((value): value is number => value !== null);
    const valid =
      used.every((value) => (STANDARD_ARRAY as readonly number[]).includes(value)) && new Set(used).size === used.length;
    if (!valid) issues.abilities.push('Standard Array: use each value (15, 14, 13, 12, 10, 8) at most once.');
  } else if (draft.abilityMethod === 'manual') {
    if (ABILITY_KEYS.some((key) => {
      const value = draft.abilityBase[key];
      return value !== null && (value < 1 || value > 20);
    })) {
      issues.abilities.push('Manual scores must be between 1 and 20.');
    }
  } else {
    const spent = pointBuySpent(draft.abilityBase);
    if (spent === null) issues.abilities.push('Point Buy scores must stay between 8 and 15.');
    else if (spent > 27) issues.abilities.push('Point Buy: spend at most 27 points.');
  }
  if (Object.values(draft.abilityOverride).some((value) => value !== 0 && (value < 1 || value > 30))) {
    issues.abilities.push('Override scores must be between 0 (off) and 30.');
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

/** Short text for the ability picks of a feat, e.g. "STR +2" or "STR +1, CON +1". */
function featIncreaseSummary(feat: FeatOption, values: string[]): string {
  const picks = featAbilityPicks(feat);
  if (picks === 0) return '';
  const counts = new Map<AbilityKey, number>();
  for (const value of values.slice(0, picks)) {
    if (!value || !feat.abilityOptions?.includes(value as AbilityKey)) continue;
    counts.set(value as AbilityKey, (counts.get(value as AbilityKey) ?? 0) + 1);
  }
  if (counts.size === 0) return '';
  const parts = [...counts.entries()].map(([key, count]) => `${key.toUpperCase()} +${count}`);
  return `\n\nAbility Score Increase: ${parts.join(', ')}.`;
}

/** Add the feature card for a feat picked at an Ability Score Improvement level. */
function pushAsiFeatFeatures(features: Feature[], draft: BuilderDraft): void {
  for (const [key, picked] of Object.entries(draft.choices)) {
    if (!isAsiChoiceKey(key)) continue;
    const feat = featByKey(picked[0]);
    if (!feat) continue;
    if (feat.expanded && !expandedRulesEnabled(draft.settings, feat.ruleset)) continue;
    const abilities = draft.choices[`feat:${key}`] ?? [];
    const prerequisite = feat.prerequisite && !/^none$/i.test(feat.prerequisite) ? `\n\nPrerequisite: ${feat.prerequisite}` : '';
    features.push({
      id: uid(),
      name: feat.name,
      category: 'feat',
      source: feat.source,
      description: `${feat.description}${featIncreaseSummary(feat, abilities)}${prerequisite}`,
      uses: null,
      tags: [feat.category],
    });
  }
}

/**
 * Spells chosen in the builder, resolved against the current grants. Picks that no longer
 * match their grant's spell list are dropped. When the player has not picked builder spells
 * yet, the spells already on the sheet stay as they are.
 */
function draftSpellsFor(draft: BuilderDraft, catalog: BuilderCatalog, existing: Spell[]): Spell[] {
  const specs = spellGrantSpecs(draft, catalog);
  const hasAnyPicks = specs.some(
    (spec) => (draft.spellPicks[spec.key]?.length ?? 0) > 0 || spec.alwaysPrepared.length > 0,
  );
  if (!hasAnyPicks) return existing;
  const picked: Spell[] = [];
  const seen = new Set<string>();
  for (const spec of specs) {
    const picks = draft.spellPicks[spec.key] ?? [];
    if (picks.length === 0) continue;
    const listClass = spec.className ?? spellListClass(draft.spellClasses[spec.key] ?? '');
    if (!listClass) continue;
    const wanted = listClass.toLowerCase();
    const valid = picks.filter(
      (spell) =>
        spell.level <= spec.maxLevel &&
        (!spell.classes?.length || spell.classes.some((name) => name.toLowerCase() === wanted)),
    );
    // Always-prepared subclass spells come first: they are free and do not use a pick.
    for (const spell of valid.filter((entry) => entry.alwaysPrepared)) {
      const key = `${spell.level}:${spell.name.trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push({
        ...spell,
        source: spec.alwaysPreparedSource ?? spec.source,
        freeCast: false,
        alwaysPrepared: true,
        ...(spell.version === '2014' || spell.version === '2024' ? { ruleset: spell.version } : {}),
      });
    }
    const manual = valid.filter((entry) => !entry.alwaysPrepared);
    const cantrips = manual.filter((spell) => spell.level === 0);
    const arcanumLevels = spec.arcanumLevels;
    const leveled = manual.filter((spell) => spell.level > 0 && !arcanumLevels.includes(spell.level));
    const arcanum = arcanumLevels.flatMap((level) => manual.filter((spell) => spell.level === level).slice(0, 1));
    const chosen = [
      ...(spec.cantripCount > 0 ? cantrips.slice(0, spec.cantripCount) : cantrips),
      ...(spec.leveledCount > 0 ? leveled.slice(0, spec.leveledCount) : leveled),
      ...arcanum,
    ];
    for (const spell of chosen) {
      const key = `${spell.level}:${spell.name.trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push({
        ...spell,
        source: spec.source,
        freeCast: spec.freeCastLeveled && spell.level > 0,
        ...(spell.version === '2014' || spell.version === '2024' ? { ruleset: spell.version } : {}),
      });
    }
  }
  // Keep spells that came from the sheet (species, subclass, Akashic Record) unless they belong
  // to a builder grant or repeat a picked spell.
  const grantSources = new Set(specs.map((spec) => spec.source.trim().toLowerCase()));
  const extras = existing.filter((spell) => {
    if (grantSources.has((spell.source || '').trim().toLowerCase())) return false;
    return !seen.has(`${spell.level}:${spell.name.trim().toLowerCase()}`);
  });
  return [...picked, ...extras];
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
      // Unassigned scores fall back to 10 so the sheet stays usable.
      acc[key] = abilities[key].total ?? 10;
      return acc;
    },
    {} as Record<AbilityKey, number>,
  );
  const profBonus = proficiencyBonus(level);
  // The character's ruleset follows its primary class, then species, then background.
  const ruleset: Ruleset = klass?.ruleset ?? species?.ruleset ?? background?.ruleset ?? draft.ruleset;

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
    addSkills(collectSelectedSkills(draft, entry.owner, availableClassFeatures(entry.klass, entry.level, draft.choices, entry.owner)));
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
    for (const trait of availableClassFeatures(entry.klass, entry.level, draft.choices, entry.owner)) {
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

  // Hit points: max Hit Die at level 1, average (die/2 + 1) per level after, + CON each level.
  // With a second class, levels in that class always use the average roll.
  const hitDie = klass?.hitDie ?? 8;
  const conMod = abilities.con.modifier ?? 0;
  let maxHp = Math.max(1, hitDie + conMod);
  for (let lvl = 2; lvl <= firstLevel; lvl += 1) maxHp += Math.max(1, Math.floor(hitDie / 2) + 1 + conMod);
  if (hasSecond && klass2) {
    for (let lvl = 1; lvl <= secondLevel; lvl += 1) {
      maxHp += Math.max(1, Math.floor(klass2.hitDie / 2) + 1 + conMod);
    }
  }
  // Dwarven Toughness (2024 Dwarf, 2014 Hill Dwarf): +1 HP per level.
  const hillDwarf = species?.ruleset === '2014' && selectedValues(draft, 'species', 'subrace').includes('Hill Dwarf');
  if ((species?.slug === 'dwarf' && species.ruleset === '2024') || hillDwarf) maxHp += level;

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
  if (species?.slug === 'human' && species.ruleset === '2024') {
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
    for (const trait of availableClassFeatures(entry.klass, entry.level, draft.choices, entry.owner)) {
      features.push(
        featureFromTrait(trait, entry.owner, draft, 'class', `${entry.klass.name} · Level ${trait.level ?? 1}`),
      );
    }
  }
  // Feats picked in the Ability Score Improvement class features (one per ASI level).
  pushAsiFeatFeatures(features, draft);
  // Extra feat keys stored in draft.feats (older drafts and Xanathar's Guide picks).
  for (const feat of selectedFeats(draft.feats)) {
    if (feat.expanded && !expandedRulesEnabled(draft.settings, feat.ruleset)) continue;
    const prerequisite = feat.prerequisite && !/^none$/i.test(feat.prerequisite) ? `\n\nPrerequisite: ${feat.prerequisite}` : '';
    const abilities = draft.choices[`feat:${featKey(feat)}`] ?? [];
    features.push({
      id: uid(),
      name: feat.name,
      category: 'feat',
      source: feat.source,
      description: `${feat.description}${featIncreaseSummary(feat, abilities)}${prerequisite}`,
      uses: null,
      tags: [feat.category],
    });
  }

  // Armor class: only worn armor and shields count. New characters start with no armor worn,
  // so they begin at 10 + DEX (or 12 + CON for Iron Chin) until the player equips gear on the sheet.
  const ac = armorClassFor({ ability_scores: abilityScores, inventory: { coins, items }, features });

  // --- Actions -------------------------------------------------------------
  const classLabel = joinParts(classes.map((entry) => entry.klass.name), ' / ');
  const actions = buildActions(items, abilityScores, profBonus, ruleset, classLabel || 'Starting equipment');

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
    ruleset,
    ruleset_source: background?.custom ? 'Custom' : ruleset === '2014' ? 'PHB 2014' : 'PHB 2024',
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
      ability:
        klass?.spellcasting?.ability ??
        klass2?.spellcasting?.ability ??
        spellGrantSpecs(draft, catalog)
          .map((spec) => spec.ability ?? (spec.className ? SPELL_CLASS_ABILITY[spec.className] : null))
          .find(Boolean) ??
        'cha',
      className: classLabel,
      items: draftSpellsFor(draft, catalog, base.spells.items),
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
      creatures: [],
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
