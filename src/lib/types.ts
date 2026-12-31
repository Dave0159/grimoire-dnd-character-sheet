import type { BuilderDraft } from './builder/types';

export type Ruleset = '2024' | '2014';
export type RulesetFilter = Ruleset | 'both';

/** How the builder generated ability scores. */
export type AbilityMethod = 'standard-array' | 'manual' | 'point-buy';

/** Builder-only physical details that do not fit the Background fields. */
export interface CharacterDetails {
  lifestyle: string;
  eyes: string;
  skin: string;
  hair: string;
}

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type SkillKey =
  | 'acrobatics'
  | 'animal-handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight-of-hand'
  | 'stealth'
  | 'survival';

export type AbilityScores = Record<AbilityKey, number>;
export type ADBadge = 'A' | 'D';

export interface SaveEntry {
  proficient: boolean;
  bonusOverride?: number | null;
  ad?: ADBadge | null;
  note?: string;
}

export interface SkillEntry extends SaveEntry {
  expertise?: boolean;
}

export type SavingThrows = Record<AbilityKey, SaveEntry>;
export type Skills = Record<SkillKey, SkillEntry>;

export interface Senses {
  extras: string;
  passiveOverrides: Partial<Record<'perception' | 'investigation' | 'insight', number | null>>;
}

export interface Proficiencies {
  armor: string;
  weapons: string;
  tools: string;
  languages: string;
}

export interface Defenses {
  resistances: string;
  immunities: string;
  vulnerabilities: string;
}

export interface Reminder {
  condition: string;
  scope: 'save' | 'skill' | 'attack' | 'initiative';
  target?: string;
  mode: 'A' | 'D' | 'FAIL';
  reason: string;
}

export interface ConditionDefinition {
  id: string;
  name: string;
  summary: string;
  effects: string[];
  reminders: Reminder[];
  exhaustion?: boolean;
}

export interface ActiveCondition {
  id: string;
  conditionId?: string;
  name: string;
  level?: number;
  custom?: boolean;
  description?: string;
  effects?: string[];
  ruleset?: Ruleset;
}

export type ActionCategory = 'attack' | 'action' | 'bonus' | 'reaction' | 'other' | 'limited';

export interface Uses {
  max: number;
  used: number;
  recharge: 'short' | 'long';
}

export interface Mastery {
  name: string;
  description: string;
}

export interface ActionItem {
  id: string;
  name: string;
  category: ActionCategory;
  type: string;
  attackBonus?: number | null;
  bonusOverride?: number | null;
  range: string;
  hitDc?: number | null;
  damage: string;
  damageType: string;
  notes: string;
  description: string;
  properties: string[];
  mastery?: Mastery | null;
  source: string;
  tags: string[];
  equipped: boolean;
  uses?: Uses | null;
  custom?: { pactWeapon?: boolean; inventoryId?: string };
  ruleset?: Ruleset;
}

export interface SpellComponentFlags {
  v: boolean;
  s: boolean;
  m: boolean;
}

export interface SpellModifier {
  id: string;
  type: string;
  subtype: string;
  diceCount: number;
  dieType: string;
  fixedValue: number;
  usePrimaryStat: boolean;
  durationValue: number;
  durationUnit: string;
  details: string;
}

export interface SpellScaling {
  id: string;
  scalingLevelValue: number;
  modifierId: string;
  scaleEffect: string;
  diceCount: number;
  dieType: string;
  fixedValue: number;
  details: string;
}

export type SpellConditionMode = 'apply' | 'remove' | 'suppress';

export interface SpellConditionEffect {
  id: string;
  hide: boolean;
  effect: SpellConditionMode;
  condition: string;
  durationValue: number;
  durationUnit: string;
  details: string;
}

/** One entry in the shared spell library: a seeded PHB spell or a user's homebrew spell. */
export interface SpellLibraryEntry {
  id: string;
  seedKey?: string | null;
  name: string;
  version: string;
  level: number;
  school: string;
  castingTimeValue: number;
  castingTimeUnit: string;
  reactionDescription: string;
  components: SpellComponentFlags;
  materialDescription: string;
  rangeType: string;
  rangeDistance: number;
  durationType: string;
  durationValue: number;
  durationUnit: string;
  description: string;
  ritual: boolean;
  higherLevelScaling: boolean;
  higherLevelScalingType: string;
  classes: string[];
  modifiers: SpellModifier[];
  higherLevels: SpellScaling[];
  conditions: SpellConditionEffect[];
  homebrew: boolean;
  source: string;
  roll?: 'attack' | 'save' | null;
  owner_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Spell {
  id: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  roll?: 'attack' | 'save' | null;
  attackBonus?: number | null;
  saveDc?: number | null;
  damage: string;
  damageType: string;
  description: string;
  source: string;
  tags: string[];
  freeCast: boolean;
  /** Builder: given by a subclass feature and always prepared (does not use a pick). */
  alwaysPrepared?: boolean;
  /** Homebrew / library metadata. Optional so old saved sheets stay valid. */
  homebrew?: boolean;
  version?: string;
  classes?: string[];
  modifiers?: SpellModifier[];
  higherLevels?: SpellScaling[];
  spellConditions?: SpellConditionEffect[];
  libraryId?: string;
  /** Ruleset the spell came from when it was added from the SRD compendium. */
  ruleset?: Ruleset;
}

export interface SpellSlot {
  level: number;
  max: number;
  used: number;
}

export interface PactMagic {
  enabled: boolean;
  level: number;
  max: number;
  used: number;
}

export interface SpellSection {
  ability: AbilityKey;
  className: string;
  slots: SpellSlot[];
  pact: PactMagic;
  items: Spell[];
}

export type InventoryCategory = 'equipment' | 'backpack' | 'attunement' | 'other';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  description: string;
  quantity: number;
  weight: number;
  cost: string;
  equipped: boolean;
  attuned: boolean;
  notes: string;
  properties: string[];
  source: string;
  tags: string[];
  custom?: { pactWeapon?: boolean };
  /** Weapon data from the SRD compendium. Optional so old saved sheets stay valid. */
  damage?: string;
  damageType?: string;
  range?: string;
  mastery?: Mastery | null;
  /** Armor data from the builder or SRD compendium. Optional so old saved sheets stay valid. */
  armorKind?: 'armor' | 'shield';
  acBase?: number;
  acDexBonus?: boolean;
  acMaxBonus?: number | null;
  ruleset?: Ruleset;
}

export type CoinKey = 'cp' | 'sp' | 'ep' | 'gp' | 'pp';
export type Coins = Record<CoinKey, number>;

export interface InventorySection {
  coins: Coins;
  items: InventoryItem[];
}

export type FeatureCategory = 'class' | 'species' | 'feat';

export interface Feature {
  id: string;
  name: string;
  category: FeatureCategory;
  source: string;
  description: string;
  uses?: Uses | null;
  tags: string[];
}

export interface Background {
  background: string;
  species: string;
  originFeat: string;
  alignment: string;
  age: string;
  height: string;
  weight: string;
  size: string;
  faith: string;
  appearance: string;
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  backstory: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updated_at: string;
}

export type CreatureCategory = 'mount' | 'familiar' | 'companion' | 'wild-shape' | 'summon' | 'sidekick' | 'vehicle' | 'other';

/** One creature stat block on the Extras tab (mount, familiar, wild shape, and so on). */
export interface ExtraCreature {
  id: string;
  name: string;
  category: CreatureCategory;
  /** Size and type, e.g. "Large Beast". */
  sizeType: string;
  ac: string;
  hp: string;
  speed: string;
  /** Challenge Rating, e.g. "2 (450 XP)". */
  cr: string;
  /** Traits, actions, and other notes. */
  notes: string;
}

/**
 * Sheet extras. The text fields are shown on the Notes tab (like D&D Beyond);
 * `creatures` is the Extras tab list.
 */
export interface Extras {
  allies: string;
  organizations: string;
  contacts: string;
  enemies: string;
  other: string;
  creatures: ExtraCreature[];
}

export interface Character {
  id: string;
  owner_id?: string;
  share_token: string;
  share_enabled: boolean;
  name: string;
  subtitle: string;
  gender: string;
  species: string;
  class_line: string;
  portrait_url: string | null;
  /** Cropped, compressed portrait uploaded from the header as a small data URL. Null means use the URL or initials. */
  avatar_base64: string | null;
  level: number;
  xp: number;
  xp_next: number;
  current_hp: number;
  max_hp: number;
  temp_hp: number;
  ac: number;
  speed: number;
  initiative_bonus: number;
  proficiency_bonus: number;
  heroic_inspiration: boolean;
  /** Default ruleset for the compendium browser. Editable by the owner only. */
  ruleset: Ruleset;
  /** Source the Character Builder used: "PHB 2024", "PHB 2014", or "Custom". Null for non-builder sheets. */
  ruleset_source: string | null;
  /** Builder details: lifestyle, eyes, skin, hair. */
  character_details: CharacterDetails;
  /** Saved wizard draft while building, or the final draft after completion. */
  builder_state: BuilderDraft | null;
  /** Ability score generation method chosen in the builder. */
  ability_method: AbilityMethod | null;
  /** Mirror of inventory.coins written by the builder for easy querying. */
  currency: Coins;
  /** True after the builder finishes the character. */
  is_complete: boolean;
  ability_scores: AbilityScores;
  saving_throws: SavingThrows;
  skills: Skills;
  senses: Senses;
  proficiencies: Proficiencies;
  defenses: Defenses;
  conditions: ActiveCondition[];
  actions: ActionItem[];
  spells: SpellSection;
  inventory: InventorySection;
  features: Feature[];
  background: Background;
  notes: Note[];
  extras: Extras;
  created_at: string;
  updated_at: string;
}

export type SheetTab = 'actions' | 'spells' | 'inventory' | 'features' | 'background' | 'notes' | 'extras';

export type DrawerKind = 'action' | 'spell' | 'inventory' | 'feature' | 'condition';

export interface DrawerTarget {
  kind: DrawerKind;
  id: string;
}

export interface ReviewField {
  key: string;
  label: string;
  group: string;
  status: 'ok' | 'uncertain' | 'missing';
  note?: string;
  value?: string;
}

export interface ImportResult {
  draft: Character;
  fields: ReviewField[];
  source: 'acroform' | 'text';
  warnings: string[];
  extractedCount: number;
}

export type HpUpdate = {
  current_hp: number;
  temp_hp: number;
  updated_at?: string;
};

export interface ConditionAnchor {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export type DrawerData =
  | { kind: 'action'; item: ActionItem }
  | { kind: 'spell'; item: Spell }
  | { kind: 'inventory'; item: InventoryItem }
  | { kind: 'feature'; item: Feature }
  | { kind: 'condition'; item: ActiveCondition };

export type CompendiumKind = 'spells' | 'equipment' | 'magic-items' | 'conditions';
export type CompendiumCategory = 'spell' | 'weapon' | 'armor' | 'gear' | 'magic-item' | 'condition';

/** One normalized entry from the D&D 5e API (SRD 5.1 or SRD 5.2). */
export interface CompendiumEntry {
  /** Unique key: `${ruleset}:${kind}:${index}`. */
  key: string;
  index: string;
  name: string;
  ruleset: Ruleset;
  kind: CompendiumKind;
  category: CompendiumCategory;
  subtype: string;
  source: string;
  description: string;
  url?: string;
  // Spells
  level?: number;
  school?: string;
  castingTime?: string;
  range?: string;
  components?: string;
  duration?: string;
  concentration?: boolean;
  ritual?: boolean;
  classes?: string[];
  damage?: string;
  damageType?: string;
  roll?: 'attack' | 'save' | null;
  higherLevels?: string;
  // Equipment and magic items
  weight?: number;
  quantity?: number;
  cost?: string;
  properties?: string[];
  damageDice?: string;
  damageDiceTwoHanded?: string;
  rangeNormal?: number | null;
  rangeLong?: number | null;
  acBase?: number | null;
  acDexBonus?: boolean;
  acMaxBonus?: number | null;
  stealthDisadvantage?: boolean;
  strMinimum?: number | null;
  mastery?: Mastery | null;
  magicBonus?: number | null;
  rarity?: string;
  attunement?: boolean;
  // Conditions
  conditionId?: string;
  summary?: string;
  effects?: string[];
}
