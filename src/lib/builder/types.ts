/**
 * Character Builder draft model. A draft lives in the character's `builder_state` JSON
 * column while the wizard is open, and is mapped to the real sheet in one place
 * (`buildCharacterFromDraft` in logic.ts).
 */
import type { AbilityKey, Coins, InventoryItem, Ruleset, Spell } from '../types';

export type BuilderStepId = 'species' | 'background' | 'class' | 'abilities' | 'equipment' | 'next';

/** Owner of a manual choice. "class2" is the optional second (multiclass) class. */
export type ChoiceOwner = 'species' | 'background' | 'class' | 'class2' | 'feat';

/** One rolled cell of a Manual/Rolled dice group: four d6 dice and the ability it is assigned to. */
export interface AbilityRollCell {
  /** The four d6 results (null until rolled). */
  dice: number[] | null;
  /** Ability this rolled total is assigned to (null until assigned). */
  assign: AbilityKey | null;
}

/** One "Dice Roll Group" in the Manual/Rolled method: six cells, one per rolled score. */
export interface AbilityRollGroup {
  id: string;
  cells: AbilityRollCell[];
}

export interface BuilderStepDef {
  id: BuilderStepId;
  label: string;
  short: string;
}

/** Required step order of the wizard. */
export const BUILDER_STEPS: BuilderStepDef[] = [
  { id: 'species', label: 'Species', short: '1. SPECIES' },
  { id: 'background', label: 'Background', short: '2. BACKGROUND' },
  { id: 'class', label: 'Class', short: '3. CLASS' },
  { id: 'abilities', label: 'Abilities', short: '4. ABILITIES' },
  { id: 'equipment', label: 'Equipment', short: '5. EQUIPMENT' },
  { id: 'next', label: "What's Next", short: "6. WHAT'S NEXT" },
];

/** Step 2 manual details. Identity/background fields map onto Character.background and the Notes details. */
export interface DraftDetails {
  alignment: string;
  lifestyle: string;
  faith: string;
  age: string;
  gender: string;
  height: string;
  weight: string;
  eyes: string;
  skin: string;
  hair: string;
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  backstory: string;
  allies: string;
  notes: string;
}

/** Free-text fields for the "Custom Background" option. */
export interface BuilderBackgroundCustom {
  name: string;
  originFeatName: string;
  originFeatDescription: string;
  featureName: string;
  featureDescription: string;
  tool: string;
  equipmentText: string;
}

export type ClassPackChoice = 'A' | 'B' | 'skip';
/** "none" is set by Clear All in the Equipment step; Step 2 offers equipment or gold. */
export type BackgroundEquipmentMode = 'equipment' | 'gold' | 'none';
export type BackgroundAsiMode = '+2/+1' | '+1/+1/+1';

export interface BuilderEquipmentState {
  /** (A) class gear, (B) starting gold, "skip", or null while nothing is chosen. */
  classPack: ClassPackChoice | null;
  /** 2024 background: take the listed gear or the gold alternative. */
  backgroundMode: BackgroundEquipmentMode | null;
  /** Items added by hand in "Add Items". Starting-pack items are derived from the catalog. */
  items: InventoryItem[];
  otherPossessions: string;
  coins: Coins;
}

/** Expanded source toggles from the builder Settings panel (Xanathar's Guide to Everything). */
export interface BuilderSettings {
  expanded2024: boolean;
  expanded2014: boolean;
}

export interface BuilderDraft {
  version: 2;
  /** Index of the step the player is on (0-5). */
  step: number;
  name: string;
  avatarBase64: string | null;
  /** Main ruleset of the character (last picked class/species/background). */
  ruleset: Ruleset;
  /** Expanded-rules sources enabled in Settings; gates Xanathar subclasses and feats. */
  settings: BuilderSettings;
  /** Picked expanded feats, keyed `${ruleset}:${featId}`. */
  feats: string[];
  speciesSlug: string | null;
  /** Edition of each pick, so 2014 and 2024 entries can be mixed without clearing the others. */
  speciesRuleset: Ruleset | null;
  backgroundSlug: string | null;
  backgroundRuleset: Ruleset | null;
  classSlug: string | null;
  classRuleset: Ruleset | null;
  /** Optional second class for multiclassing. Total character level is classLevel + classLevel2 (max 20). */
  classSlug2: string | null;
  classLevel2: number;
  /**
   * Manual choices, keyed `${owner}:${traitId}`:
   * "species:subrace", "species:ancestry", "species:asi", "species:languages",
   * "background:skills", "class:skill-proficiencies", "class:weapon-mastery", and so on.
   */
  choices: Record<string, string[]>;
  /** PHB 2024 background ability score increases. */
  backgroundAsiMode: BackgroundAsiMode;
  backgroundAsiPlus2: AbilityKey | null;
  backgroundAsiPlus1: AbilityKey[];
  backgroundCustom: BuilderBackgroundCustom;
  details: DraftDetails;
  classLevel: number;
  abilityMethod: 'standard-array' | 'manual' | 'point-buy';
  /** Base scores for Manual/Rolled and Point Buy. null = not assigned yet. */
  abilityBase: Record<AbilityKey, number | null>;
  /** Standard Array assignment (each pool value is used once). null = not assigned yet. */
  abilityArray: Record<AbilityKey, number | null>;
  /** Manual/Rolled dice groups (each group rolls six scores, then assigns them to abilities). */
  abilityRollGroups: AbilityRollGroup[];
  /** Optional flat "Other Modifier" per ability. */
  abilityOther: Record<AbilityKey, number>;
  /** Optional final "Override Score" per ability. 0 = off: the computed total is used. */
  abilityOverride: Record<AbilityKey, number>;
  equipment: BuilderEquipmentState;
  /** Spells selected in the builder, keyed by spell grant (e.g. "background:origin-feat", "class:spellcasting"). */
  spellPicks: Record<string, Spell[]>;
  /** Chosen spell list class for grants that let the player pick the list (e.g. Magic Initiate). */
  spellClasses: Record<string, string>;
}
