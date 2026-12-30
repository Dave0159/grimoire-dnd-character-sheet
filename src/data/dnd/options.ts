/**
 * Shared option lists used by the Character Builder Wizard.
 * Kept free of UI and fetch code so the wizard, the API routes, and the tests share one source.
 */
import { SKILLS } from '../../lib/dnd';
import type { AbilityKey, ChoiceOption } from './types';

export const ALIGNMENTS = [
  'Lawful Good',
  'Neutral Good',
  'Chaotic Good',
  'Lawful Neutral',
  'True Neutral',
  'Chaotic Neutral',
  'Lawful Evil',
  'Neutral Evil',
  'Chaotic Evil',
  'Unaligned',
] as const;

export const LIFESTYLES = ['Wretched', 'Squalid', 'Poor', 'Modest', 'Comfortable', 'Wealthy', 'Aristocratic'] as const;

export const LANGUAGES = [
  'Common',
  'Dwarvish',
  'Elvish',
  'Giant',
  'Gnomish',
  'Goblin',
  'Halfling',
  'Orc',
  'Abyssal',
  'Celestial',
  'Draconic',
  'Deep Speech',
  'Infernal',
  'Primordial',
  'Sylvan',
  'Undercommon',
] as const;

export const LANGUAGE_OPTIONS: ChoiceOption[] = LANGUAGES.map((name) => ({ value: name, label: name }));

export const ABILITY_LABELS: Record<AbilityKey, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};

export const ABILITY_SHORT: Record<AbilityKey, string> = {
  str: 'STR',
  dex: 'DEX',
  con: 'CON',
  int: 'INT',
  wis: 'WIS',
  cha: 'CHA',
};

export const ABILITY_OPTIONS: ChoiceOption[] = (Object.keys(ABILITY_LABELS) as AbilityKey[]).map((key) => ({
  value: key,
  label: ABILITY_LABELS[key],
}));

/** Skill options use the skill id as value so the wizard can write them straight into Character.skills. */
export const SKILL_OPTIONS: ChoiceOption[] = SKILLS.map((skill) => ({
  value: skill.id,
  label: skill.name,
  description: `${skill.ability.toUpperCase()} · ${skill.name}`,
}));

export function skillName(id: string): string {
  return SKILLS.find((skill) => skill.id === id)?.name ?? id;
}

export function skillOption(id: string): ChoiceOption {
  return SKILL_OPTIONS.find((option) => option.value === id) ?? { value: id, label: id };
}

/* -------------------------------------------------------------------------- */
/* Ability generation                                                         */
/* -------------------------------------------------------------------------- */

export type AbilityMethod = 'standard-array' | 'manual' | 'point-buy';

export const ABILITY_METHODS: { value: AbilityMethod; label: string }[] = [
  { value: 'standard-array', label: 'Standard Array' },
  { value: 'manual', label: 'Manual / Rolled' },
  { value: 'point-buy', label: 'Point Buy' },
];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;
export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export const ABILITY_MIN = 1;
export const ABILITY_MAX = 30;

/* -------------------------------------------------------------------------- */
/* Tools and fighting styles                                                  */
/* -------------------------------------------------------------------------- */

export const TOOL_NAMES = [
  "Alchemist's Supplies",
  "Brewer's Supplies",
  "Calligrapher's Supplies",
  "Carpenter's Tools",
  "Cartographer's Tools",
  "Cobbler's Tools",
  "Cook's Utensils",
  "Glassblower's Tools",
  "Jeweler's Tools",
  "Leatherworker's Tools",
  "Mason's Tools",
  "Painter's Supplies",
  "Potter's Tools",
  "Smith's Tools",
  "Tinker's Tools",
  "Weaver's Tools",
  "Woodcarver's Tools",
  'Disguise Kit',
  'Forgery Kit',
  'Herbalism Kit',
  'Navigator\u2019s Tools',
  'Poisoner\u2019s Kit',
  "Thieves' Tools",
  'Dice Set',
  'Dragonchess Set',
  'Playing Card Set',
  'Three-Dragon Ante Set',
  'Bagpipes',
  'Drum',
  'Dulcimer',
  'Flute',
  'Lute',
  'Lyre',
  'Horn',
  'Pan Flute',
  'Shawm',
  'Viol',
] as const;

export const TOOL_OPTIONS: ChoiceOption[] = TOOL_NAMES.map((name) => ({ value: name, label: name }));

export const FIGHTING_STYLES: ChoiceOption[] = [
  { value: 'Archery', label: 'Archery', description: '+2 bonus to attack rolls you make with Ranged weapons.' },
  { value: 'Defense', label: 'Defense', description: '+1 bonus to Armor Class while you wear armor.' },
  { value: 'Dueling', label: 'Dueling', description: '+2 bonus to damage rolls with a Melee weapon held in one hand and no other weapons.' },
  { value: 'Great Weapon Fighting', label: 'Great Weapon Fighting', description: 'Treat 1s and 2s on damage dice of a two-handed Melee weapon as 3s.' },
  { value: 'Protection', label: 'Protection', description: 'Use a Reaction to impose Disadvantage on an attack against a creature within 5 feet.' },
  { value: 'Two-Weapon Fighting', label: 'Two-Weapon Fighting', description: 'Add your ability modifier to the damage of the extra attack from Light weapons.' },
  { value: 'Unarmed Fighting', label: 'Unarmed Fighting', description: 'Your Unarmed Strikes deal 1d6 (1d8 with two free hands) damage and can grapple as a Bonus Action.' },
];

/** Origin feats (PHB 2024). Used by Human (Versatile) and the 2024 backgrounds. */
export const ORIGIN_FEAT_OPTIONS: ChoiceOption[] = [
  { value: 'Alert', label: 'Alert', description: 'Add your Proficiency Bonus to Initiative rolls, and you can use the Swap initiative rule.' },
  { value: 'Crafter', label: 'Crafter', description: 'Proficiency with three Artisan’s Tools. Discount on nonmagical items, and you can craft one item per Long Rest.' },
  { value: 'Healer', label: 'Healer', description: 'Battle Medic: as a Magic action, use a Healer’s Kit to let a creature spend a Hit Die and regain HP + your Proficiency Bonus.' },
  { value: 'Lucky', label: 'Lucky', description: 'Luck Points equal to your Proficiency Bonus. Spend one to give yourself Advantage on a D20 Test or impose Disadvantage on an attack against you.' },
  { value: 'Magic Initiate', label: 'Magic Initiate', description: 'Learn two cantrips and one level 1 spell from the Cleric, Druid, or Wizard spell list. Cast the spell once per Long Rest.' },
  { value: 'Musician', label: 'Musician', description: 'Proficiency with three Musical Instruments. Inspire allies after a Short or Long Rest with Heroic Inspiration.' },
  { value: 'Savage Attacker', label: 'Savage Attacker', description: 'Once per turn, when you hit a target with a weapon, roll the weapon’s damage dice twice and use either roll.' },
  { value: 'Skilled', label: 'Skilled', description: 'Gain proficiency in one skill or tool of your choice and in one more from any category.' },
  { value: 'Tavern Brawler', label: 'Tavern Brawler', description: 'Enhanced Unarmed Strike (1d4), reroll 1s on Unarmed Strike damage, and use an improvised weapon as a Bonus Action.' },
  { value: 'Tough', label: 'Tough', description: 'Your Hit Point maximum increases by 2, and it increases by 2 again whenever you gain a level.' },
];

/* -------------------------------------------------------------------------- */
/* Weapon Mastery (PHB 2024)                                                  */
/* -------------------------------------------------------------------------- */

export interface WeaponMastery {
  name: string;
  description: string;
}

export const WEAPON_MASTERIES: Record<string, WeaponMastery> = {
  Cleave: {
    name: 'Cleave',
    description: 'If you hit a creature with a melee attack using this weapon, you can make one attack with it against a second creature within 5 feet of the first. Add your ability modifier only to the second attack\'s damage if it is negative.',
  },
  Graze: {
    name: 'Graze',
    description: 'If your attack roll with this weapon misses, you can deal damage equal to the ability modifier you used, of the weapon\'s damage type.',
  },
  Nick: {
    name: 'Nick',
    description: 'When you make the extra attack of the Light property, you can make it as part of the Attack action instead of a Bonus Action.',
  },
  Push: {
    name: 'Push',
    description: 'If you hit a creature with this weapon, you can push it up to 10 feet straight away from yourself.',
  },
  Sap: {
    name: 'Sap',
    description: 'If you hit a creature with this weapon, it has Disadvantage on its next attack roll before the start of your next turn.',
  },
  Slow: {
    name: 'Slow',
    description: 'If you hit a creature with this weapon and deal damage, reduce its Speed by 10 feet until the start of your next turn.',
  },
  Topple: {
    name: 'Topple',
    description: 'If you hit a creature with this weapon, you can force a Constitution saving throw (DC 8 + your ability modifier + Proficiency Bonus). On a failure, it has the Prone condition.',
  },
  Vex: {
    name: 'Vex',
    description: 'If you hit a creature with this weapon and deal damage, you have Advantage on your next attack roll against that creature before the end of your next turn.',
  },
};

export const MASTERY_OPTIONS: ChoiceOption[] = Object.values(WEAPON_MASTERIES).map((mastery) => ({
  value: mastery.name,
  label: mastery.name,
  description: mastery.description,
}));

/** Source labels used by the ruleset / source dropdowns. */
export const SOURCE_LABELS: Record<'2014' | '2024', string> = {
  '2024': 'PHB 2024 (5.5e Core Rules)',
  '2014': 'PHB 2014 (5e Core Rules)',
};

export const RULESET_SOURCE: Record<'2014' | '2024', string> = {
  '2024': 'PHB 2024',
  '2014': 'PHB 2014',
};
