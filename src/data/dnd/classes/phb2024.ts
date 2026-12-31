/**
 * PHB 2024 (SRD 5.2) core classes.
 * Class features for levels 1-20 come from features2024a.ts and features2024b.ts
 * (source: classes.md). Subclass features live in subclasses2024.ts (source: phb_2024_subclasses.md).
 * Manual picks (skills, Weapon Mastery, Fighting Style, Divine Order, Primal Order, Subclass,
 * Metamagic, Eldritch Invocations, Scholar) are TraitChoice items.
 */
import { attachClassSkills, fightingStyleTrait, masteryTrait, multiTrait, singleTrait } from './helpers';
import { FEATURES_2024_A } from './features2024a';
import { FEATURES_2024_B } from './features2024b';
import type { AbilityKey, ChoiceOption, ClassOption, Trait } from '../types';
import { XGE_SUBCLASS_OPTIONS_2024 } from './xge2024';
import { PUGILIST_CLASS_2024 } from './pugilist2024';

const FEATURES_2024: Record<string, Trait[]> = { ...FEATURES_2024_A, ...FEATURES_2024_B };

function k(
  slug: string,
  name: string,
  tagline: string,
  description: string,
  primaryAbility: AbilityKey[],
  hitDie: number,
  savingThrows: AbilityKey[],
  armorTraining: string[],
  weaponTraining: string[],
  toolTraining: string[],
  spellcasting: ClassOption['spellcasting'],
  choices: Trait[],
): ClassOption {
  // Merge the automatic features with the manual choice traits, ordered by level.
  // A choice trait replaces the automatic placeholder with the same id (e.g. `subclass`).
  const choiceIds = new Set(choices.map((trait) => trait.id));
  const features = [...(FEATURES_2024[slug] ?? []).filter((trait) => !choiceIds.has(trait.id)), ...choices]
    .map((trait) => (trait.id === 'subclass' ? { ...trait, subclassChoice: true } : trait))
    .map((trait, index) => ({ trait, index }))
    .sort((a, b) => (a.trait.level ?? 1) - (b.trait.level ?? 1) || a.index - b.index)
    .map((entry) => entry.trait);
  return {
    slug,
    name,
    ruleset: '2024',
    source: 'PHB 2024',
    tagline,
    description,
    primaryAbility,
    hitDie,
    savingThrows,
    armorTraining,
    weaponTraining,
    toolTraining,
    spellcasting: spellcasting ?? null,
    features,
  };
}

const LIGHT_MEDIUM = ['Light Armor', 'Medium Armor', 'Shields'];
const LIGHT_ONLY = ['Light Armor'];
const ALL_ARMOR = ['Light Armor', 'Medium Armor', 'Heavy Armor', 'Shields'];
const SIMPLE = ['Simple Weapons'];
const SIMPLE_MARTIAL = ['Simple Weapons', 'Martial Weapons'];
const INSTRUMENTS = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan Flute', 'Shawm', 'Viol'];

const ALL_SKILL_OPTIONS = [
  'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception', 'History', 'Insight', 'Intimidation',
  'Investigation', 'Medicine', 'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion', 'Sleight of Hand',
  'Stealth', 'Survival',
].map((name) => ({ value: name, label: name }));

const METAMAGIC = [
  { value: 'Careful Spell', label: 'Careful Spell', description: 'Spend 1 Sorcery Point to protect up to CHA modifier creatures from your spell’s area effect; they automatically succeed on the save.' },
  { value: 'Distant Spell', label: 'Distant Spell', description: 'Spend 1 Sorcery Point to double a spell’s range (or make touch range 30 feet).' },
  { value: 'Empowered Spell', label: 'Empowered Spell', description: 'Spend 1 Sorcery Point to reroll a number of damage dice up to your CHA modifier.' },
  { value: 'Extended Spell', label: 'Extended Spell', description: 'Spend 1 Sorcery Point to double a spell’s duration (up to 24 hours) and gain Advantage on saves to keep Concentration.' },
  { value: 'Heightened Spell', label: 'Heightened Spell', description: 'Spend 2 Sorcery Points to give one target Disadvantage on its saving throw against the spell.' },
  { value: 'Quickened Spell', label: 'Quickened Spell', description: 'Spend 2 Sorcery Points to cast a spell that takes an action as a Bonus Action.' },
  { value: 'Seeking Spell', label: 'Seeking Spell', description: 'Spend 1 Sorcery Point to reroll a missed spell attack roll.' },
  { value: 'Subtle Spell', label: 'Subtle Spell', description: 'Spend 1 Sorcery Point to cast a spell without Verbal or Somatic components.' },
  { value: 'Transmuted Spell', label: 'Transmuted Spell', description: 'Spend 1 Sorcery Point to change a spell’s damage type to Acid, Cold, Fire, Lightning, Poison, or Thunder.' },
  { value: 'Twinned Spell', label: 'Twinned Spell', description: 'Spend 1 Sorcery Point to target a second creature with a spell that can target only one creature.' },
];

const INVOCATIONS_LEVEL_1 = [
  { value: 'Armor of Shadows', label: 'Armor of Shadows', description: 'Cast Mage Armor on yourself without a spell slot.' },
  { value: 'Eldritch Mind', label: 'Eldritch Mind', description: 'You have Advantage on Constitution saving throws to maintain Concentration.' },
  { value: 'Fiendish Vigor', label: 'Fiendish Vigor', description: 'Cast False Life on yourself without a spell slot.' },
  { value: 'Pact of the Blade', label: 'Pact of the Blade', description: 'As a Bonus Action, conjure a pact weapon in your hand and bond with it. You can use CHA for its attack and damage rolls.' },
  { value: 'Pact of the Chain', label: 'Pact of the Chain', description: 'Cast Find Familiar without a spell slot, and your familiar can take special forms.' },
  { value: 'Pact of the Tome', label: 'Pact of the Tome', description: 'A Book of Shadows appears with three cantrips and two level 1 ritual spells.' },
];

const WIZARD_SCHOLAR_SKILLS = [
  'Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Nature', 'Religion',
].map((name) => ({ value: name, label: name }));

/** Subclass options per class, from `phb_2024_subclasses.md`. Values match the feature data. */
const SUBCLASS_OPTIONS_2024: Record<string, { value: string; description: string }[]> = {
  barbarian: [
    { value: 'Path of the Berserker', description: 'Frenzy, Mindless Rage, Retaliation, Intimidating Presence.' },
    { value: 'Path of the Wild Heart', description: 'Animal Speaker, Rage of the Wilds, Aspect of the Wilds.' },
    { value: 'Path of the World Tree', description: 'Vitality of the Tree, Branches of the Tree, Battering Roots.' },
    { value: 'Path of the Zealot', description: 'Divine Fury, Warrior of the Gods, Fanatical Focus.' },
  ],
  bard: [
    { value: 'College of Dance', description: 'Dazzling Footwork, Inspiring Movement, Tandem Footwork.' },
    { value: 'College of Glamour', description: 'Beguiling Magic, Mantle of Inspiration, Mantle of Majesty.' },
    { value: 'College of Lore', description: 'Bonus Proficiencies, Cutting Words, Magical Discoveries.' },
    { value: 'College of Valor', description: 'Combat Inspiration, Martial Training, Extra Attack.' },
  ],
  cleric: [
    { value: 'Life Domain', description: 'Disciple of Life, Preserve Life, Blessed Healer, Supreme Healing.' },
    { value: 'Light Domain', description: 'Radiance of the Dawn, Warding Flare, Corona of Light.' },
    { value: 'Trickery Domain', description: 'Blessing of the Trickster, Invoke Duplicity, Improved Duplicity.' },
    { value: 'War Domain', description: 'Guided Strike, War Priest, War God’s Blessing, Avatar of Battle.' },
  ],
  druid: [
    { value: 'Circle of the Land', description: 'Circle Spells, Land’s Aid, Natural Recovery, Nature’s Sanctuary.' },
    { value: 'Circle of the Moon', description: 'Circle Forms, Moon Spells, Moonlight Step, Lunar Form.' },
    { value: 'Circle of the Sea', description: 'Sea Spells, Wrath of the Sea, Stormborn, Oceanic Gift.' },
    { value: 'Circle of the Stars', description: 'Star Map, Starry Form, Cosmic Omen, Full of Stars.' },
  ],
  fighter: [
    { value: 'Battle Master', description: 'Combat Superiority maneuvers, Student of War, Know Your Enemy.' },
    { value: 'Champion', description: 'Improved Critical, Remarkable Athlete, Superior Critical, Survivor.' },
    { value: 'Eldritch Knight', description: 'Wizard spellcasting, War Bond, War Magic, Arcane Charge.' },
    { value: 'Psi Warrior', description: 'Psionic Power, Telekinetic Adept, Bulwark of Force.' },
  ],
  monk: [
    { value: 'Warrior of Mercy', description: 'Hand of Harm, Hand of Healing, Flurry of Healing and Harm.' },
    { value: 'Warrior of Shadow', description: 'Shadow Arts, Shadow Step, Cloak of Shadows.' },
    { value: 'Warrior of the Elements', description: 'Elemental Attunement, Elemental Burst, Stride of the Elements.' },
    { value: 'Warrior of the Open Hand', description: 'Open Hand Technique, Wholeness of Body, Quivering Palm.' },
  ],
  paladin: [
    { value: 'Oath of Devotion', description: 'Sacred Weapon, Aura of Devotion, Holy Nimbus.' },
    { value: 'Oath of Glory', description: 'Inspiring Smite, Peerless Athlete, Glorious Defense.' },
    { value: 'Oath of the Ancients', description: 'Nature’s Wrath, Aura of Warding, Elder Champion.' },
    { value: 'Oath of Vengeance', description: 'Vow of Enmity, Relentless Avenger, Avenging Angel.' },
  ],
  ranger: [
    { value: 'Beast Master', description: 'Primal Companion, Exceptional Training, Bestial Fury.' },
    { value: 'Fey Wanderer', description: 'Dreadful Strikes, Beguiling Twist, Misty Wanderer.' },
    { value: 'Gloom Stalker', description: 'Dread Ambusher, Umbral Sight, Stalker’s Flurry.' },
    { value: 'Hunter', description: 'Hunter’s Lore, Hunter’s Prey, Superior Hunter’s Defense.' },
  ],
  rogue: [
    { value: 'Arcane Trickster', description: 'Wizard spellcasting, Mage Hand Legerdemain, Spell Thief.' },
    { value: 'Assassin', description: 'Assassinate, Infiltration Expertise, Death Strike.' },
    { value: 'Soulknife', description: 'Psionic Power, Psychic Blades, Soul Blades, Rend Mind.' },
    { value: 'Thief', description: 'Fast Hands, Second-Story Work, Use Magic Device.' },
  ],
  sorcerer: [
    { value: 'Aberrant Sorcery', description: 'Psionic Spells, Telepathic Speech, Warping Implosion.' },
    { value: 'Clockwork Sorcery', description: 'Clockwork Spells, Restore Balance, Clockwork Cavalcade.' },
    { value: 'Draconic Sorcery', description: 'Draconic Resilience, Elemental Affinity, Dragon Wings.' },
    { value: 'Wild Magic Sorcery', description: 'Wild Magic Surge, Tides of Chaos, Controlled Chaos.' },
  ],
  warlock: [
    { value: 'Archfey Patron', description: 'Archfey Spells, Steps of the Fey, Misty Escape.' },
    { value: 'Celestial Patron', description: 'Celestial Spells, Healing Light, Searing Vengeance.' },
    { value: 'Fiend Patron', description: 'Fiend Spells, Dark One’s Blessing, Hurl Through Hell.' },
    { value: 'Great Old One Patron', description: 'Spells, Awakened Mind, Psychic Spells, Create Thrall.' },
  ],
  wizard: [
    { value: 'Abjurer', description: 'Abjuration Savant, Arcane Ward, Spell Breaker.' },
    { value: 'Diviner', description: 'Divination Savant, Portent, Expert Divination.' },
    { value: 'Evoker', description: 'Evocation Savant, Sculpt Spells, Overchannel.' },
    { value: 'Illusionist', description: 'Illusion Savant, Improved Illusions, Illusory Reality.' },
  ],
};

const CLASS_NAMES_2024: Record<string, string> = {
  barbarian: 'Barbarian', bard: 'Bard', cleric: 'Cleric', druid: 'Druid', fighter: 'Fighter', monk: 'Monk',
  paladin: 'Paladin', ranger: 'Ranger', rogue: 'Rogue', sorcerer: 'Sorcerer', warlock: 'Warlock', wizard: 'Wizard',
};

function subclassTrait(slug: string): Trait {
  // Expanded (Xanathar's Guide) options are marked `expanded`; the UI hides them until that source is on.
  const options: ChoiceOption[] = [
    ...(SUBCLASS_OPTIONS_2024[slug] ?? []).map((option) => ({ ...option, label: option.value })),
    ...(XGE_SUBCLASS_OPTIONS_2024[slug] ?? []),
  ];
  return singleTrait(
    'subclass',
    `${CLASS_NAMES_2024[slug] ?? 'Class'} Subclass`,
    'Choose your subclass. Its features are added automatically as your class level reaches them.',
    options,
    3,
  );
}

/** Manual choice traits per class; the level 1-20 feature text lives in features2024a/b.ts. */
const CHOICES_2024: Record<string, Trait[]> = {
  barbarian: [masteryTrait(2, 1)],
  bard: [],
  cleric: [
    singleTrait('divine-order', 'Divine Order', 'Choose a role for your divine service. Protector: you gain proficiency with Martial Weapons and Heavy Armor. Thaumaturge: you know one extra Cleric cantrip and add your WIS modifier to Religion and Arcana checks.', [
      { value: 'Protector', label: 'Protector', description: 'Martial Weapons proficiency and Heavy Armor training.' },
      { value: 'Thaumaturge', label: 'Thaumaturge', description: 'One extra Cleric cantrip and +WIS modifier to Religion and Arcana checks.' },
    ], 1),
  ],
  druid: [
    singleTrait('primal-order', 'Primal Order', 'Choose a primal role. Magician: you know one extra Druid cantrip and add your WIS modifier to Arcana and Nature checks. Warden: you gain proficiency with Martial Weapons and training with Medium Armor.', [
      { value: 'Magician', label: 'Magician', description: 'One extra Druid cantrip and +WIS modifier to Arcana and Nature checks.' },
      { value: 'Warden', label: 'Warden', description: 'Martial Weapons proficiency and Medium Armor training.' },
    ], 1),
  ],
  fighter: [fightingStyleTrait(1), masteryTrait(3, 1)],
  monk: [],
  paladin: [masteryTrait(2, 1), fightingStyleTrait(2)],
  ranger: [masteryTrait(2, 1), fightingStyleTrait(2)],
  rogue: [
    multiTrait('expertise', 'Expertise', 'Choose two of your skill proficiencies with which you are proficient. Your Proficiency Bonus is doubled for those skills.', 2, ALL_SKILL_OPTIONS, 1),
    masteryTrait(2, 1),
  ],
  sorcerer: [
    multiTrait('metamagic', 'Metamagic', 'Choose two Metamagic options. You can use only one Metamagic option on a spell when you cast it unless noted otherwise. You gain two more options at Sorcerer levels 10 and 17.', 2, METAMAGIC, 2),
  ],
  warlock: [
    singleTrait('eldritch-invocations', 'Eldritch Invocations', 'You gain one Eldritch Invocation of your choice. You gain more invocations as you level up: 3 at level 2, 5 at level 5, 6 at level 7, 7 at level 9, 8 at level 12, 9 at level 15, and 10 at level 18.', INVOCATIONS_LEVEL_1, 1),
  ],
  wizard: [
    multiTrait('scholar', 'Scholar', 'Choose one skill from Arcana, History, Investigation, Medicine, Nature, or Religion in which you have proficiency. You have Expertise in the chosen skill.', 1, WIZARD_SCHOLAR_SKILLS, 2),
  ],
};

// Every class gains its subclass picker at level 3; concrete features live in subclasses2024.ts.
for (const [slug, choices] of Object.entries(CHOICES_2024)) choices.push(subclassTrait(slug));

export const CLASSES_2024: ClassOption[] = [
  k('barbarian', 'Barbarian', 'Rage-fueled warrior of primal fury.',
    'Barbarians are mighty warriors who channel their rage into devastating attacks and shrug off blows that would fell others.',
    ['str'], 12, ['str', 'con'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], null, CHOICES_2024.barbarian),
  k('bard', 'Bard', 'Spellcaster whose music inspires allies and confounds foes.',
    'Bards are inspiring spellcasters whose music weaves magic into the world and lifts the spirits of allies.',
    ['cha'], 8, ['dex', 'cha'], LIGHT_ONLY, SIMPLE, ['Three Musical Instruments of your choice'], { ability: 'cha', note: 'Bard spell list; Charisma is your spellcasting ability.' }, CHOICES_2024.bard),
  k('cleric', 'Cleric', 'Divine spellcaster and servant of a deity.',
    'Clerics are intermediaries between the mortal world and the gods, wielding divine magic to heal and to smite.',
    ['wis'], 8, ['wis', 'cha'], LIGHT_MEDIUM, SIMPLE, [], { ability: 'wis', note: 'Cleric spell list; Wisdom is your spellcasting ability.' }, CHOICES_2024.cleric),
  k('druid', 'Druid', 'Priest of the Old Faith and master of primal magic.',
    'Druids revere nature above all, wielding elemental magic and taking the shapes of beasts.',
    ['wis'], 8, ['int', 'wis'], LIGHT_MEDIUM, SIMPLE, ['Herbalism Kit'], { ability: 'wis', note: 'Druid spell list; Wisdom is your spellcasting ability.' }, CHOICES_2024.druid),
  k('fighter', 'Fighter', 'Master of weapons, armor, and tactics.',
    'Fighters are masters of martial combat, skilled with weapons and armor and able to stand where others fall.',
    ['str', 'dex'], 10, ['str', 'con'], ALL_ARMOR, SIMPLE_MARTIAL, [], null, CHOICES_2024.fighter),
  k('monk', 'Monk', 'Martial artist who harnesses inner discipline.',
    'Monks are martial artists who channel their inner energy, called Focus, into extraordinary feats of speed and strength.',
    ['dex', 'wis'], 8, ['str', 'dex'], [], ['Simple Weapons', 'Martial Weapons with the Light property'], ['Artisan’s Tools or Musical Instrument'], null, CHOICES_2024.monk),
  k('paladin', 'Paladin', 'Holy warrior bound by a sacred oath.',
    'Paladins are sworn warriors who combine martial might with divine magic to protect the innocent and punish the wicked.',
    ['str', 'cha'], 10, ['wis', 'cha'], ALL_ARMOR, SIMPLE_MARTIAL, [], { ability: 'cha', note: 'Paladin spell list; Charisma is your spellcasting ability.' }, CHOICES_2024.paladin),
  k('ranger', 'Ranger', 'Wilderness hunter and tracker.',
    'Rangers are hunters and trackers who protect the wild places of the world and those who travel through them.',
    ['dex', 'wis'], 10, ['str', 'dex'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], { ability: 'wis', note: 'Ranger spell list; Wisdom is your spellcasting ability.' }, CHOICES_2024.ranger),
  k('rogue', 'Rogue', 'Stealthy expert who strikes where it hurts.',
    'Rogues rely on cunning, stealth, and precision to get the better of any foe and any obstacle.',
    ['dex'], 8, ['dex', 'int'], LIGHT_ONLY, ['Simple Weapons', 'Martial Weapons with the Finesse or Light property'], ['Thieves’ Tools'], null, CHOICES_2024.rogue),
  k('sorcerer', 'Sorcerer', 'Innate spellcaster drawing on raw magic.',
    'Sorcerers wield magic born of a gift within them, shaping raw power through force of will.',
    ['cha'], 6, ['con', 'cha'], [], SIMPLE, [], { ability: 'cha', note: 'Sorcerer spell list; Charisma is your spellcasting ability.' }, CHOICES_2024.sorcerer),
  k('warlock', 'Warlock', 'Spellcaster who made a pact with a powerful patron.',
    'Warlocks gain their magic through a pact with a powerful being, exchanging service for eldritch knowledge.',
    ['cha'], 8, ['wis', 'cha'], LIGHT_ONLY, SIMPLE, [], { ability: 'cha', note: 'Warlock spell list; Charisma is your spellcasting ability. Pact Magic slots return on a Short Rest.' }, CHOICES_2024.warlock),
  k('wizard', 'Wizard', 'Scholar of arcane secrets and spellbooks.',
    'Wizards are supreme spellcasters whose spellbooks hold the secrets of the multiverse.',
    ['int'], 6, ['int', 'wis'], [], SIMPLE, [], { ability: 'int', note: 'Wizard spell list; Intelligence is your spellcasting ability.' }, CHOICES_2024.wizard),
  // Third-party class from "The Pugilist Class" book (2024 rules).
  PUGILIST_CLASS_2024,
];

// Skill Proficiencies is a required manual choice for every class; add it to each feature list.
attachClassSkills(CLASSES_2024);

export const CLASS_SLUGS_2024 = CLASSES_2024.map((entry) => entry.slug);
export { INSTRUMENTS };
