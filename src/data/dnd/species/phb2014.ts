/**
 * PHB 2014 (SRD 5.1) species. Each entry carries its own ruleset so the catalog service
 * can merge, filter, and search both editions without extra mapping tables.
 */
import { SKILL_OPTIONS, TOOL_OPTIONS } from '../options';
import type { SpeciesOption, Trait } from '../types';
import { DRACONIC_ANCESTRIES, asiTrait, languageTrait } from './helpers';

const ARTISAN_TOOLS = TOOL_OPTIONS.filter((tool) => /Supplies|Tools/.test(tool.value) && !/Kit|Thieves/.test(tool.value)).slice(0, 12);

const subraceTrait = (options: NonNullable<Trait['choice']>['options'], help: string): Trait => ({
  id: 'subrace',
  name: 'Subrace',
  description: 'Choose a subrace. Its traits and ability increases apply to your character.',
  choice: { id: 'subrace', label: 'Subrace', kind: 'single', required: true, options, help },
});

export const SPECIES_2014: SpeciesOption[] = [
  {
    slug: 'dwarf',
    name: 'Dwarf',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 25,
    summary: 'Bold and hardy, dwarves are known as skilled warriors, miners, and workers of stone and metal.',
    fixedAbilityBonuses: { con: 2 },
    darkvision: 60,
    resistances: ['Poison'],
    traits: [
      asiTrait({ con: 2 }),
      { id: 'darkvision', name: 'Darkvision', description: 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.' },
      { id: 'dwarven-resilience', name: 'Dwarven Resilience', description: 'You have Advantage on saving throws against poison and Resistance to poison damage.' },
      { id: 'dwarven-combat-training', name: 'Dwarven Combat Training', description: 'You have proficiency with the Battleaxe, Handaxe, Light Hammer, and Warhammer.' },
      {
        id: 'tool-proficiency',
        name: 'Tool Proficiency',
        description: 'You gain proficiency with the artisan\u2019s tools of your choice: Smith\u2019s Tools, Brewer\u2019s Supplies, or Mason\u2019s Tools.',
        choice: { id: 'tool', label: 'Artisan\u2019s Tool', kind: 'single', required: true, options: ARTISAN_TOOLS.filter((tool) => /Smith|Brewer|Mason/.test(tool.value)) },
      },
      { id: 'stonecunning', name: 'Stonecunning', description: 'Double your Proficiency Bonus on History checks related to the origin of stonework.' },
      subraceTrait(
        [
          { value: 'Hill Dwarf', label: 'Hill Dwarf', abilityBonuses: { wis: 1 }, description: 'WIS +1. Dwarven Toughness: your Hit Point maximum increases by 1, and it increases by 1 again whenever you gain a level.' },
          { value: 'Mountain Dwarf', label: 'Mountain Dwarf', abilityBonuses: { str: 2 }, description: 'STR +2. Dwarven Armor Training: you have proficiency with Light and Medium armor.' },
        ],
        'Hill Dwarf raises WIS by 1; Mountain Dwarf raises STR by 2.',
      ),
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Dwarvish.' },
    ],
  },
  {
    slug: 'elf',
    name: 'Elf',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 30,
    summary: 'A magical people of otherworldly grace, living in the world but not entirely part of it.',
    fixedAbilityBonuses: { dex: 2 },
    darkvision: 60,
    traits: [
      asiTrait({ dex: 2 }),
      { id: 'darkvision', name: 'Darkvision', description: 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.' },
      { id: 'keen-senses', name: 'Keen Senses', description: 'You have proficiency in the Perception skill.' },
      { id: 'fey-ancestry', name: 'Fey Ancestry', description: 'You have Advantage on saving throws against being Charmed, and magic can\u2019t put you to sleep.' },
      { id: 'trance', name: 'Trance', description: 'Elves don\u2019t need to sleep. Instead they meditate deeply for 4 hours a day (a long rest).' },
      subraceTrait(
        [
          { value: 'High Elf', label: 'High Elf', abilityBonuses: { int: 1 }, description: 'INT +1. Elf Weapon Training (longsword, shortsword, shortbow, longbow). You know one Wizard cantrip (INT). Extra language of your choice.' },
          { value: 'Wood Elf', label: 'Wood Elf', abilityBonuses: { wis: 1 }, speed: 35, description: 'WIS +1, Speed 35 ft. Elf Weapon Training. Fleet of Foot. Mask of the Wild: you can hide when lightly obscured by natural phenomena.' },
          { value: 'Dark Elf (Drow)', label: 'Dark Elf (Drow)', abilityBonuses: { cha: 1 }, darkvision: 120, description: 'CHA +1. Superior Darkvision 120 ft. Sunlight Sensitivity. Drow Magic: Dancing Lights cantrip, Faerie Fire at 3rd level, Darkness at 5th level (CHA).' },
        ],
        'Each subrace adds +1 to one ability and grants its own traits.',
      ),
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Elvish.' },
    ],
  },
  {
    slug: 'halfling',
    name: 'Halfling',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Small',
    speed: 25,
    summary: 'The diminutive halflings survive in a world full of larger creatures by avoiding notice or, barring that, avoiding offense.',
    fixedAbilityBonuses: { dex: 2 },
    traits: [
      asiTrait({ dex: 2 }),
      { id: 'lucky', name: 'Lucky', description: 'When you roll a 1 on an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll.' },
      { id: 'brave', name: 'Brave', description: 'You have Advantage on saving throws against being Frightened.' },
      { id: 'halfling-nimbleness', name: 'Halfling Nimbleness', description: 'You can move through the space of any creature that is of a size larger than yours.' },
      subraceTrait(
        [
          { value: 'Lightfoot', label: 'Lightfoot', abilityBonuses: { cha: 1 }, description: 'CHA +1. Naturally Stealthy: you can hide even when obscured only by a creature at least one size larger.' },
          { value: 'Stout', label: 'Stout', abilityBonuses: { con: 1 }, resistance: 'Poison', description: 'CON +1. Stout Resilience: Advantage on saves against poison and Resistance to poison damage.' },
        ],
        'Lightfoot raises CHA by 1; Stout raises CON by 1.',
      ),
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Halfling.' },
    ],
  },
  {
    slug: 'human',
    name: 'Human',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 30,
    summary: 'The most adaptable and ambitious people among the common races, with a wide range of talents.',
    fixedAbilityBonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
    traits: [
      asiTrait({ str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }),
      languageTrait(1, 'You can speak, read, and write Common.'),
    ],
  },
  {
    slug: 'dragonborn',
    name: 'Dragonborn',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 30,
    summary: 'Born of dragons, Dragonborn walk proudly through a world that greets them with fearful incomprehension.',
    fixedAbilityBonuses: { str: 2, cha: 1 },
    resistances: [],
    traits: [
      asiTrait({ str: 2, cha: 1 }),
      {
        id: 'draconic-ancestry',
        name: 'Draconic Ancestry',
        description: 'Choose the dragon ancestor that determines your breath weapon and damage resistance.',
        choice: { id: 'ancestry', label: 'Draconic Ancestry', kind: 'single', required: true, options: DRACONIC_ANCESTRIES },
      },
      {
        id: 'breath-weapon',
        name: 'Breath Weapon',
        description: 'You can use your action to exhale destructive energy. Each creature in the area makes a save (DC 8 + your CON modifier + Proficiency Bonus), taking 2d6 damage on a failure. At 5th level 3d6, 11th 4d6, 17th 5d6. Once used, you can\u2019t use it again until a short or long rest.',
        level: 1,
      },
      { id: 'damage-resistance', name: 'Damage Resistance', description: 'You have Resistance to the damage type determined by your Draconic Ancestry.' },
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Draconic.' },
    ],
  },
  {
    slug: 'gnome',
    name: 'Gnome',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Small',
    speed: 25,
    summary: 'A constant hum of busy activity pervades the warrens and neighborhoods where gnomes form their close-knit communities.',
    fixedAbilityBonuses: { int: 2 },
    darkvision: 60,
    traits: [
      asiTrait({ int: 2 }),
      { id: 'darkvision', name: 'Darkvision', description: 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.' },
      { id: 'gnome-cunning', name: 'Gnome Cunning', description: 'You have Advantage on all INT, WIS, and CHA saving throws against magic.' },
      subraceTrait(
        [
          { value: 'Forest Gnome', label: 'Forest Gnome', abilityBonuses: { dex: 1 }, description: 'DEX +1. Natural Illusionist: Minor Illusion cantrip (INT). Speak with Small Beasts.' },
          { value: 'Rock Gnome', label: 'Rock Gnome', abilityBonuses: { con: 1 }, description: 'CON +1. Artificer\u2019s Lore: double Proficiency Bonus on History checks about magic items or technological devices. Tinker: build tiny clockwork devices.' },
        ],
        'Forest Gnome raises DEX by 1; Rock Gnome raises CON by 1.',
      ),
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Gnomish.' },
    ],
  },
  {
    slug: 'half-elf',
    name: 'Half-Elf',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 30,
    summary: 'Walking in two worlds but truly belonging to neither, half-elves combine what some say are the best qualities of their elf and human parents.',
    fixedAbilityBonuses: { cha: 2 },
    darkvision: 60,
    traits: [
      asiTrait({ cha: 2 }, [{ count: 2, amount: 1 }]),
      { id: 'darkvision', name: 'Darkvision', description: 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.' },
      { id: 'fey-ancestry', name: 'Fey Ancestry', description: 'You have Advantage on saving throws against being Charmed, and magic can\u2019t put you to sleep.' },
      {
        id: 'skill-versatility',
        name: 'Skill Versatility',
        description: 'You gain proficiency in two skills of your choice.',
        choice: { id: 'skills', label: 'Skill Versatility', kind: 'multi', required: true, count: 2, options: SKILL_OPTIONS, help: 'Pick two different skills.' },
      },
      languageTrait(1, 'You can speak, read, and write Common and Elvish.'),
    ],
  },
  {
    slug: 'half-orc',
    name: 'Half-Orc',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 30,
    summary: 'Whether united under the leadership of a mighty warlock or having fought to a standstill after years of conflict, half-orcs are often feared and mistrusted.',
    fixedAbilityBonuses: { str: 2, con: 1 },
    darkvision: 60,
    traits: [
      asiTrait({ str: 2, con: 1 }),
      { id: 'darkvision', name: 'Darkvision', description: 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.' },
      { id: 'menacing', name: 'Menacing', description: 'You gain proficiency in the Intimidation skill.' },
      { id: 'relentless-endurance', name: 'Relentless Endurance', description: 'When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead. Once per long rest.' },
      { id: 'savage-attacks', name: 'Savage Attacks', description: 'When you score a critical hit with a melee weapon attack, you can roll one of the weapon\u2019s damage dice one additional time.' },
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Orc.' },
    ],
  },
  {
    slug: 'tiefling',
    name: 'Tiefling',
    ruleset: '2014',
    source: 'PHB 2014',
    creatureType: 'Humanoid',
    size: 'Medium',
    speed: 30,
    summary: 'Tieflings are derived from human bloodlines touched by the power of Asmodeus or another infernal patron.',
    fixedAbilityBonuses: { int: 1, cha: 2 },
    darkvision: 60,
    resistances: ['Fire'],
    traits: [
      asiTrait({ int: 1, cha: 2 }),
      { id: 'darkvision', name: 'Darkvision', description: 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.' },
      { id: 'hellish-resistance', name: 'Hellish Resistance', description: 'You have Resistance to fire damage.' },
      { id: 'infernal-legacy', name: 'Infernal Legacy', description: 'You know the Thaumaturgy cantrip (CHA). At 3rd level you can cast Hellish Rebuke once per long rest; at 5th level, Darkness once per long rest.' },
      { id: 'languages', name: 'Languages', description: 'You can speak, read, and write Common and Infernal.' },
    ],
  },
];

/** 2014 species with fixed languages (the 2024-style "choose" trait is not used by them). */
const FIXED_LANGUAGES_2014: Record<string, string[]> = {
  dwarf: ['Common', 'Dwarvish'],
  elf: ['Common', 'Elvish'],
  halfling: ['Common', 'Halfling'],
  dragonborn: ['Common', 'Draconic'],
  gnome: ['Common', 'Gnomish'],
  'half-orc': ['Common', 'Orc'],
  tiefling: ['Common', 'Infernal'],
};
for (const species of SPECIES_2014) {
  const languages = FIXED_LANGUAGES_2014[species.slug];
  if (languages) species.languages = languages;
}
