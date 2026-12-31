/**
 * Shared types for the modular D&D builder catalog.
 * All entries carry a `ruleset` so the same store can serve 2014 and 2024 side by side.
 */
import type { AbilityKey, Ruleset, SkillKey } from '../../lib/types';

export type { AbilityKey, Ruleset, SkillKey };

/** Query value accepted by the catalog API and service layer. */
export type RulesetFilterValue = Ruleset | 'all';

/** One selectable value inside a trait or feature choice. */
export interface ChoiceOption {
  value: string;
  label: string;
  description?: string;
  /** Damage type granted when this option is picked (for species resistances). */
  resistance?: string;
  /** Skill proficiency (skill id) granted when this option is picked. */
  skill?: SkillKey;
  /** Ability score increases granted by this option (2014 subraces). */
  abilityBonuses?: Partial<Record<AbilityKey, number>>;
  /** Speed override granted by this option (2014 subraces). */
  speed?: number;
  /** Darkvision override granted by this option (2014 subraces). */
  darkvision?: number;
  /** True for expanded-rules content (Xanathar's Guide); shown only when that source is on. */
  expanded?: boolean;
}

/**
 * Manual choice attached to a trait or feature.
 * - `single`: pick one option.
 * - `multi`: pick `count` different options.
 * - `asi`: ability score increase (2014 species and backgrounds).
 */
export interface TraitChoice {
  id: string;
  label: string;
  kind: 'single' | 'multi' | 'asi';
  required: boolean;
  /** How many values the user must pick. Defaults to 1 for single, `count` for multi. */
  count?: number;
  options?: ChoiceOption[];
  help?: string;
  /** For `asi`: fixed bonuses applied without a pick. */
  fixed?: Partial<Record<AbilityKey, number>>;
  /** For `asi`: each pick adds `amount` to the chosen ability. */
  picks?: { count: number; amount: number }[];
}

/** Level-scaled replacement for a class feature's text and tracker (e.g. Rage uses grow with level). */
export interface TraitScaling {
  /** Class level at which this entry takes effect (the highest entry at or below the class level wins). */
  level: number;
  description: string;
  /** Limited-use tracker override; null means at will. Omit to keep guessing from the text. */
  uses?: { max: number; recharge: 'short' | 'long' } | null;
}

/** A trait or feature shown as an accordion card in the wizard. */
export interface Trait {
  id: string;
  name: string;
  description: string;
  /** Class features: level at which the feature is gained. Species traits use 1. */
  level?: number;
  choice?: TraitChoice;
  /** Level-scaled text and tracker for class features. */
  scaling?: TraitScaling[];
  /** Subclass option value this feature belongs to (from the class's subclass picker). */
  subclass?: string;
  /** Marks the class trait that holds the subclass picker. */
  subclassChoice?: boolean;
  /** Resolved limited-use tracker (set by availableClassFeatures when scaling applies). */
  uses?: { max: number; used: number; recharge: 'short' | 'long' } | null;
}

/** A selectable feat from the PHB or an expanded source (Xanathar's Guide to Everything). */
export interface FeatOption {
  id: string;
  name: string;
  ruleset: Ruleset;
  /** Short source label shown on cards, e.g. "PHB 2024" or "XGE 2024". */
  source: string;
  /** "Origin", "General", "Fighting Style", "Epic Boon" (2024) or "General" / "Racial" (2014). */
  category: string;
  prerequisite: string;
  description: string;
  /** Abilities this feat can increase by 1 each pick. Empty when the feat has no increase. */
  abilityOptions?: AbilityKey[];
  /** How many +1 picks the feat grants. Defaults to 1 when abilityOptions is set. */
  abilityPicks?: number;
  /** True when the same ability may be picked twice (Ability Score Improvement: +2 or +1/+1). */
  abilityRepeat?: boolean;
  /** Highest score the increase can reach. Defaults to 20 (Epic Boons use 30). */
  abilityCap?: number;
  /** True for Xanathar's Guide (expanded) feats; gated by the Expanded Rules setting. */
  expanded?: boolean;
}

export interface SpeciesOption {
  slug: string;
  name: string;
  ruleset: Ruleset;
  /** Short source label shown on cards, e.g. "PHB 2024". */
  source: string;
  creatureType: string;
  size: string;
  speed: number;
  summary: string;
  traits: Trait[];
  /** 2014 fixed ability score increases. 2024 species do not add ability scores. */
  fixedAbilityBonuses?: Partial<Record<AbilityKey, number>>;
  /** Always-on resistances. Trait choice options can add more. */
  resistances?: string[];
  darkvision?: number;
  /** Languages known without a choice (2014 species). */
  languages?: string[];
}

/* -------------------------------------------------------------------------- */
/* Equipment                                                                  */
/* -------------------------------------------------------------------------- */

export type EquipmentKind = 'weapon' | 'armor' | 'shield' | 'pack' | 'gear' | 'tool' | 'focus' | 'ammo';

/**
 * A starting-equipment entry. Only `name` and `quantity` are required; weight,
 * damage, and armor stats are resolved from the base item table in equipment.ts.
 * Any stat given here overrides the base item.
 */
export interface EquipmentItemGrant {
  name: string;
  quantity?: number;
  weight?: number;
  cost?: string;
  kind?: EquipmentKind;
  category?: 'equipment' | 'backpack' | 'other';
  damage?: string;
  damageType?: string;
  range?: string;
  properties?: string[];
  description?: string;
  /** Weapon mastery (2024), e.g. "Cleave". */
  mastery?: string;
  /** Armor class base and whether DEX is added (armor only). */
  ac?: number;
  acDex?: boolean;
  acMaxDex?: number;
}

/** A resolved item with every stat filled in. */
export interface EquipmentItem extends EquipmentItemGrant {
  weight: number;
  kind: EquipmentKind;
  quantity: number;
}

export interface EquipmentPack {
  id: 'A' | 'B';
  label: string;
  items: EquipmentItemGrant[];
  gold?: number;
  /** True when this option only grants coins. */
  goldOnly?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Background                                                                 */
/* -------------------------------------------------------------------------- */

export interface BackgroundDetail {
  name: string;
  description: string;
}

export interface BackgroundOption {
  slug: string;
  name: string;
  ruleset: Ruleset;
  source: string;
  summary: string;
  /** True for the free-form "Custom Background" entry. */
  custom?: boolean;

  /** 2024: the three abilities that may receive the background increases. */
  abilityScores?: AbilityKey[];
  /** 2024: the origin feat granted by the background. */
  originFeat?: BackgroundDetail;
  /** 2024: fixed skill proficiencies (names from SKILLS). */
  skills?: string[];
  /** 2014 (and custom): pick `count` skills from `from`. */
  skillChoices?: { count: number; from: SkillKey[] };
  /** 2024: fixed tool proficiency. */
  toolProficiency?: string;
  /** 2014 (and custom): pick `count` tools from `from`. */
  toolChoices?: { count: number; from: string[]; label?: string };
  /** 2014: how many extra languages the background grants. */
  languageChoices?: number;
  /** 2014: the background feature. */
  feature?: BackgroundDetail;
  /** Coins granted together with the starting equipment (e.g. 15 GP). */
  equipmentGold?: number;
  /** 2024: coins granted instead of the background equipment (50 GP). */
  goldAlternative?: number;
  /** Starting equipment granted by the background (both editions). */
  equipment?: EquipmentItemGrant[];
  equipmentText?: string;
}

/* -------------------------------------------------------------------------- */
/* Class                                                                      */
/* -------------------------------------------------------------------------- */

export interface ClassOption {
  slug: string;
  name: string;
  ruleset: Ruleset;
  source: string;
  tagline: string;
  description: string;
  primaryAbility: AbilityKey[];
  hitDie: number;
  savingThrows: AbilityKey[];
  armorTraining: string[];
  weaponTraining: string[];
  toolTraining: string[];
  spellcasting?: { ability: AbilityKey; note?: string } | null;
  /** Level 1 and higher features. Trait choices carry manual picks (skills, mastery, styles). */
  features: Trait[];
}

/** Response of the equipment endpoint for one class. */
export interface ClassEquipment {
  ruleset: Ruleset;
  classSlug: string;
  className: string;
  packs: EquipmentPack[];
}
