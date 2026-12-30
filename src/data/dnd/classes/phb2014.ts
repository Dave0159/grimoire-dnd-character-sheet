/**
 * PHB 2014 (SRD 5.1) core classes. Starting equipment still comes from
 * equipment.ts (CLASS_EQUIPMENT['2014']). Automatic class features for levels 1-20
 * come from features2014.ts (source: phb_2014_classes_features.md). Additional subclass
 * features come from subclasses2014.ts (source: phb_2014_additional_subclasses.md).
 * Manual picks (skills, Fighting Style, Expertise, subclasses, Metamagic, Favored Enemy,
 * Natural Explorer) are TraitChoice items defined here.
 */
import { attachClassSkills, fightingStyleTrait, multiTrait, singleTrait } from './helpers';
import { FEATURES_2014 } from './features2014';
import type { AbilityKey, ClassOption, Trait } from '../types';
import { XGE_SUBCLASS_OPTIONS_2014 } from './xge2014';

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
  const features = [...(FEATURES_2014[slug] ?? []), ...choices]
    .map((trait, index) => ({ trait, index }))
    .sort((a, b) => (a.trait.level ?? 1) - (b.trait.level ?? 1) || a.index - b.index)
    .map((entry) => entry.trait);
  return {
    slug,
    name,
    ruleset: '2014',
    source: 'PHB 2014',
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

const ALL_SKILL_OPTIONS = [
  'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception', 'History', 'Insight', 'Intimidation',
  'Investigation', 'Medicine', 'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion', 'Sleight of Hand',
  'Stealth', 'Survival',
].map((name) => ({ value: name, label: name }));

const FAVORED_ENEMIES = [
  'Aberrations', 'Beasts', 'Celestials', 'Constructs', 'Dragons', 'Elementals', 'Fey', 'Fiends', 'Giants',
  'Monstrosities', 'Oozes', 'Plants', 'Undead', 'Two Humanoid Races',
].map((name) => ({ value: name, label: name }));

const FAVORED_TERRAINS = ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp', 'Underdark'].map((name) => ({
  value: name,
  label: name,
}));

const CLERIC_DOMAINS = [
  { value: 'Knowledge', label: 'Knowledge Domain', description: 'Skills: Arcana, History. Blessings of Knowledge, Channel Divinity: Knowledge of the Ages.' },
  { value: 'Life', label: 'Life Domain', description: 'Heavy armor proficiency. Disciple of Life, Channel Divinity: Preserve Life.' },
  { value: 'Light', label: 'Light Domain', description: 'Light and Sacred Flame cantrips. Warding Flare, Channel Divinity: Radiance of the Dawn.' },
  { value: 'Nature', label: 'Nature Domain', description: 'One Druid cantrip, heavy armor proficiency. Acolyte of Nature, Channel Divinity: Charm Animals and Plants.' },
  { value: 'Tempest', label: 'Tempest Domain', description: 'Martial weapons and heavy armor. Wrath of the Storm, Channel Divinity: Destructive Wrath.' },
  { value: 'Trickery', label: 'Trickery Domain', description: 'Blessing of the Trickster, Channel Divinity: Invoke Duplicity.' },
  { value: 'War', label: 'War Domain', description: 'Martial weapons and heavy armor. War Priest, Channel Divinity: Guided Strike.' },
];

const SORCEROUS_ORIGINS = [
  { value: 'Draconic Bloodline', label: 'Draconic Bloodline', description: '+1 HP per Sorcerer level and AC 13 + DEX when unarmored. Choose a dragon ancestor for Resistance and extra damage.' },
  { value: 'Wild Magic', label: 'Wild Magic', description: 'Wild Magic Surge and Tides of Chaos: chaotic magic can erupt after you cast a spell.' },
];

const METAMAGIC = [
  { value: 'Careful Spell', label: 'Careful Spell', description: 'Spend 1 Sorcery Point to let up to CHA modifier creatures automatically succeed on your spell’s saving throw.' },
  { value: 'Distant Spell', label: 'Distant Spell', description: 'Spend 1 Sorcery Point to double a spell’s range (or make touch range 30 feet).' },
  { value: 'Empowered Spell', label: 'Empowered Spell', description: 'Spend 1 Sorcery Point to reroll a number of damage dice up to your CHA modifier.' },
  { value: 'Extended Spell', label: 'Extended Spell', description: 'Spend 1 Sorcery Point to double a spell’s duration (up to 24 hours).' },
  { value: 'Heightened Spell', label: 'Heightened Spell', description: 'Spend 3 Sorcery Points to give one target Disadvantage on its first saving throw against the spell.' },
  { value: 'Quickened Spell', label: 'Quickened Spell', description: 'Spend 2 Sorcery Points to cast a spell that takes an action as a Bonus Action.' },
  { value: 'Subtle Spell', label: 'Subtle Spell', description: 'Spend 1 Sorcery Point to cast a spell without Verbal or Somatic components.' },
  { value: 'Twinned Spell', label: 'Twinned Spell', description: 'Spend Sorcery Points equal to the spell’s level to target a second creature with a single-target spell.' },
];

/** Manual choice traits per class; the level 1-20 feature text lives in features2014.ts. */
const CHOICES_2014: Record<string, Trait[]> = {
  barbarian: [
    singleTrait('primal-path', 'Primal Path', 'At 3rd level, choose a Primal Path subclass (Berserker or Totem Warrior). Its features are added as you gain levels.', [
      { value: 'Path of the Berserker', label: 'Path of the Berserker', description: 'Frenzy: make one extra melee weapon attack as a Bonus Action while raging.' },
      { value: 'Path of the Totem Warrior', label: 'Path of the Totem Warrior', description: 'Spirit Seeker and Totem Spirit: gain a totem animal’s benefits.' },
    ], 3),
  ],
  bard: [
    multiTrait('expertise-3', 'Expertise', 'Choose two of your skill proficiencies. Your Proficiency Bonus is doubled for any ability check that uses either of the chosen proficiencies. Choose two more at 10th level.', 2, ALL_SKILL_OPTIONS, 3),
    singleTrait('bard-college', 'Bard College', 'At 3rd level, choose a Bard College subclass (Lore, Valor, or another from your DM). Its features are added as you gain levels.', [
      { value: 'College of Lore', label: 'College of Lore', description: 'Bonus skill proficiencies, Cutting Words, and Additional Magical Secrets.' },
      { value: 'College of Valor', label: 'College of Valor', description: 'Bonus weapon and armor proficiencies, Combat Inspiration, and Extra Attack.' },
    ], 3),
    multiTrait('expertise-10', 'Expertise', 'Choose two more of your skill proficiencies. Your Proficiency Bonus is doubled for those skills too.', 2, ALL_SKILL_OPTIONS, 10),
  ],
  cleric: [
    singleTrait('divine-domain', 'Divine Domain', 'Choose a Divine Domain. It grants domain spells and features at levels 1, 2, 6, 8, and 17.', CLERIC_DOMAINS, 1),
  ],
  druid: [
    singleTrait('druid-circle', 'Druid Circle', 'At 2nd level, choose a Druid Circle subclass (Land or Moon). Its features are added as you gain levels.', [
      { value: 'Circle of the Land', label: 'Circle of the Land', description: 'Bonus cantrip, Natural Recovery, and Circle Spells tied to your chosen land.' },
      { value: 'Circle of the Moon', label: 'Circle of the Moon', description: 'Combat Wild Shape and Circle Forms: stronger beast shapes.' },
    ], 2),
  ],
  fighter: [
    fightingStyleTrait(1),
    singleTrait('martial-archetype', 'Martial Archetype', 'At 3rd level, choose a Martial Archetype subclass (Champion, Battle Master, Eldritch Knight, or another from your DM).', [
      { value: 'Champion', label: 'Champion', description: 'Improved Critical, Remarkable Athlete, and extra Fighting Style.' },
      { value: 'Battle Master', label: 'Battle Master', description: 'Combat Superiority: maneuver dice to perform special combat maneuvers.' },
      { value: 'Eldritch Knight', label: 'Eldritch Knight', description: 'Combine martial skill with Wizard spellcasting.' },
    ], 3),
  ],
  monk: [
    singleTrait('monastic-tradition', 'Monastic Tradition', 'At 3rd level, choose a Monastic Tradition subclass (Open Hand, Shadow, Four Elements, or another from your DM).', [
      { value: 'Way of the Open Hand', label: 'Way of the Open Hand', description: 'Manipulate your enemy’s ki: knock Prone, push, or prevent reactions with Flurry of Blows.' },
      { value: 'Way of Shadow', label: 'Way of Shadow', description: 'Shadow Arts: use ki to cast darkness, darkvision, pass without trace, and silence.' },
      { value: 'Way of the Four Elements', label: 'Way of the Four Elements', description: 'Cast elemental disciplines by spending ki.' },
    ], 3),
  ],
  paladin: [
    fightingStyleTrait(2),
    singleTrait('sacred-oath', 'Sacred Oath', 'At 3rd level, swear a Sacred Oath subclass (Devotion, Ancients, Vengeance, or another from your DM).', [
      { value: 'Oath of Devotion', label: 'Oath of Devotion', description: 'Sacred Weapon, Turn the Unholy, and always-prepared protection spells.' },
      { value: 'Oath of the Ancients', label: 'Oath of the Ancients', description: 'Nature’s Wrath, Turn the Faithless, and fey-themed spells.' },
      { value: 'Oath of Vengeance', label: 'Oath of Vengeance', description: 'Abjure Enemy, Vow of Enmity, and pursuit spells.' },
    ], 3),
  ],
  ranger: [
    singleTrait('favored-enemy', 'Favored Enemy', 'Choose a type of favored enemy. You have Advantage on Survival checks to track them and on INT checks to recall information about them, and you learn one language they speak.', FAVORED_ENEMIES, 1),
    singleTrait('natural-explorer', 'Natural Explorer', 'Choose a favored terrain. You ignore difficult terrain there, can’t become lost by nonmagical means, remain alert while traveling, and move stealthily at a normal pace.', FAVORED_TERRAINS, 1),
    fightingStyleTrait(2),
    singleTrait('ranger-archetype', 'Ranger Archetype', 'At 3rd level, choose a Ranger Archetype subclass (Hunter or Beast Master, or another from your DM).', [
      { value: 'Hunter', label: 'Hunter', description: 'Hunter’s Prey: Colossus Slayer, Giant Killer, or Horde Breaker.' },
      { value: 'Beast Master', label: 'Beast Master', description: 'Ranger’s Companion: a loyal beast fights alongside you.' },
    ], 3),
  ],
  rogue: [
    multiTrait('expertise', 'Expertise', 'Choose two of your skill proficiencies (or one skill proficiency and Thieves’ Tools). Your Proficiency Bonus is doubled for those choices. Choose two more at 6th level.', 2, ALL_SKILL_OPTIONS, 1),
    multiTrait('expertise-6', 'Expertise', 'Choose two more of your skill proficiencies. Your Proficiency Bonus is doubled for those skills too.', 2, ALL_SKILL_OPTIONS, 6),
    singleTrait('roguish-archetype', 'Roguish Archetype', 'At 3rd level, choose a Roguish Archetype subclass (Thief, Assassin, Arcane Trickster, or another from your DM).', [
      { value: 'Thief', label: 'Thief', description: 'Fast Hands, Second-Story Work: quick fingers and a natural climber.' },
      { value: 'Assassin', label: 'Assassin', description: 'Assassinate: deadly against surprised foes; disguise and poison kit proficiencies.' },
      { value: 'Arcane Trickster', label: 'Arcane Trickster', description: 'Combine stealth with Wizard spellcasting and a Mage Hand Legerdemain.' },
    ], 3),
  ],
  sorcerer: [
    singleTrait('sorcerous-origin', 'Sorcerous Origin', 'Choose the origin of your innate magic. It grants features at 1st, 6th, 14th, and 18th level.', SORCEROUS_ORIGINS, 1),
    multiTrait('metamagic', 'Metamagic', 'At 3rd level, choose two Metamagic options. You can use only one Metamagic option on a spell when you cast it unless noted otherwise.', 2, METAMAGIC, 3),
    multiTrait('metamagic-10', 'Metamagic', 'Choose one more Metamagic option.', 1, METAMAGIC, 10),
    multiTrait('metamagic-17', 'Metamagic', 'Choose one more Metamagic option.', 1, METAMAGIC, 17),
  ],
  warlock: [
    singleTrait('otherworldly-patron', 'Otherworldly Patron', 'Choose the patron who granted your power. It grants features at 1st, 6th, 10th, and 14th level.', [
      { value: 'The Archfey', label: 'The Archfey', description: 'Fey Presence: charm or frighten creatures in a 10-foot cube once per Short or Long Rest.' },
      { value: 'The Fiend', label: 'The Fiend', description: 'Dark One’s Blessing: gain Temporary Hit Points when you reduce a hostile creature to 0 HP.' },
      { value: 'The Great Old One', label: 'The Great Old One', description: 'Awakened Mind: telepathically speak to any creature you can see within 30 feet.' },
    ], 1),
    singleTrait('pact-boon', 'Pact Boon', 'At 3rd level, your patron grants you a gift: Pact of the Blade, Pact of the Chain, or Pact of the Tome.', [
      { value: 'Pact of the Blade', label: 'Pact of the Blade', description: 'Create a pact weapon in your hand as an action; you are proficient with it.' },
      { value: 'Pact of the Chain', label: 'Pact of the Chain', description: 'Cast Find Familiar and gain a special familiar.' },
      { value: 'Pact of the Tome', label: 'Pact of the Tome', description: 'Gain a Book of Shadows with three cantrips from any class.' },
    ], 3),
  ],
  wizard: [
    singleTrait('arcane-tradition', 'Arcane Tradition', 'At 2nd level, choose an Arcane Tradition (school of magic) subclass. Its features are added as you gain levels.', [
      { value: 'School of Abjuration', label: 'School of Abjuration', description: 'Arcane Ward and improved abjuration spells.' },
      { value: 'School of Conjuration', label: 'School of Conjuration', description: 'Minor Conjuration and Benign Transposition.' },
      { value: 'School of Divination', label: 'School of Divination', description: 'Portent: glimpse the future and replace rolls.' },
      { value: 'School of Enchantment', label: 'School of Enchantment', description: 'Hypnotic Gaze and beguiling charm magic.' },
      { value: 'School of Evocation', label: 'School of Evocation', description: 'Evocation Savant and Sculpt Spells.' },
      { value: 'School of Illusion', label: 'School of Illusion', description: 'Improved Minor Illusion and malleable illusions.' },
      { value: 'School of Necromancy', label: 'School of Necromancy', description: 'Grim Harvest and animate undead.' },
      { value: 'School of Transmutation', label: 'School of Transmutation', description: 'Minor Alchemy and transmuter’s stone.' },
    ], 2),
  ],
};

// Mark the subclass pickers; concrete subclass features live in subclasses2014.ts.
const SUBCLASS_TRAIT_IDS = new Set([
  'primal-path', 'bard-college', 'divine-domain', 'druid-circle', 'martial-archetype', 'monastic-tradition',
  'sacred-oath', 'ranger-archetype', 'roguish-archetype', 'sorcerous-origin', 'otherworldly-patron', 'arcane-tradition',
]);
for (const [slug, choices] of Object.entries(CHOICES_2014)) {
  for (const trait of choices) {
    if (!SUBCLASS_TRAIT_IDS.has(trait.id)) continue;
    trait.subclassChoice = true;
    // Expanded (Xanathar's Guide) options are marked `expanded`; the UI hides them until that source is on.
    if (trait.choice) trait.choice.options = [...(trait.choice.options ?? []), ...(XGE_SUBCLASS_OPTIONS_2014[slug] ?? [])];
  }
}

export const CLASSES_2014: ClassOption[] = [
  k('barbarian', 'Barbarian', 'Rage-fueled warrior of primal fury.',
    'Barbarians are mighty warriors who channel their rage into devastating attacks and shrug off blows that would fell others.',
    ['str'], 12, ['str', 'con'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], null, CHOICES_2014.barbarian),
  k('bard', 'Bard', 'Spellcaster whose music inspires allies and confounds foes.',
    'Bards are inspiring spellcasters whose music weaves magic into the world and lifts the spirits of allies.',
    ['cha'], 8, ['dex', 'cha'], LIGHT_ONLY, SIMPLE, ['Three Musical Instruments of your choice'], { ability: 'cha', note: 'Bard spell list; Charisma is your spellcasting ability.' }, CHOICES_2014.bard),
  k('cleric', 'Cleric', 'Divine spellcaster and servant of a deity.',
    'Clerics are intermediaries between the mortal world and the gods, wielding divine magic to heal and to smite.',
    ['wis'], 8, ['wis', 'cha'], LIGHT_MEDIUM, SIMPLE, [], { ability: 'wis', note: 'Cleric spell list; Wisdom is your spellcasting ability.' }, CHOICES_2014.cleric),
  k('druid', 'Druid', 'Priest of the Old Faith and master of primal magic.',
    'Druids revere nature above all, wielding elemental magic and taking the shapes of beasts.',
    ['wis'], 8, ['int', 'wis'], LIGHT_MEDIUM, SIMPLE, ['Herbalism Kit'], { ability: 'wis', note: 'Druid spell list; Wisdom is your spellcasting ability.' }, CHOICES_2014.druid),
  k('fighter', 'Fighter', 'Master of weapons, armor, and tactics.',
    'Fighters are masters of martial combat, skilled with weapons and armor and able to stand where others fall.',
    ['str', 'dex'], 10, ['str', 'con'], ALL_ARMOR, SIMPLE_MARTIAL, [], null, CHOICES_2014.fighter),
  k('monk', 'Monk', 'Martial artist who harnesses inner discipline.',
    'Monks are martial artists who channel their inner energy, called ki, into extraordinary feats of speed and strength.',
    ['dex', 'wis'], 8, ['str', 'dex'], [], ['Simple Weapons', 'Shortswords'], ['Artisan’s Tools or Musical Instrument'], null, CHOICES_2014.monk),
  k('paladin', 'Paladin', 'Holy warrior bound by a sacred oath.',
    'Paladins are sworn warriors who combine martial might with divine magic to protect the innocent and punish the wicked.',
    ['str', 'cha'], 10, ['wis', 'cha'], ALL_ARMOR, SIMPLE_MARTIAL, [], { ability: 'cha', note: 'Paladin spell list; Charisma is your spellcasting ability. Spellcasting starts at 2nd level.' }, CHOICES_2014.paladin),
  k('ranger', 'Ranger', 'Wilderness hunter and tracker.',
    'Rangers are hunters and trackers who protect the wild places of the world and those who travel through them.',
    ['dex', 'wis'], 10, ['str', 'dex'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], { ability: 'wis', note: 'Ranger spell list; Wisdom is your spellcasting ability. Spellcasting starts at 2nd level.' }, CHOICES_2014.ranger),
  k('rogue', 'Rogue', 'Stealthy expert who strikes where it hurts.',
    'Rogues rely on cunning, stealth, and precision to get the better of any foe and any obstacle.',
    ['dex'], 8, ['dex', 'int'], LIGHT_ONLY, ['Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords'], ['Thieves’ Tools'], null, CHOICES_2014.rogue),
  k('sorcerer', 'Sorcerer', 'Innate spellcaster drawing on raw magic.',
    'Sorcerers wield magic born of a gift within them, shaping raw power through force of will.',
    ['cha'], 6, ['con', 'cha'], [], SIMPLE, [], { ability: 'cha', note: 'Sorcerer spell list; Charisma is your spellcasting ability.' }, CHOICES_2014.sorcerer),
  k('warlock', 'Warlock', 'Spellcaster who made a pact with a powerful patron.',
    'Warlocks gain their magic through a pact with a powerful being, exchanging service for eldritch knowledge.',
    ['cha'], 8, ['wis', 'cha'], LIGHT_ONLY, SIMPLE, [], { ability: 'cha', note: 'Warlock spell list; Charisma is your spellcasting ability. Pact Magic slots return on a Short Rest.' }, CHOICES_2014.warlock),
  k('wizard', 'Wizard', 'Scholar of arcane secrets and spellbooks.',
    'Wizards are supreme spellcasters whose spellbooks hold the secrets of the multiverse.',
    ['int'], 6, ['int', 'wis'], [], SIMPLE, [], { ability: 'int', note: 'Wizard spell list; Intelligence is your spellcasting ability.' }, CHOICES_2014.wizard),
];

// Skill Proficiencies is a required manual choice for every class; add it to each feature list.
attachClassSkills(CLASSES_2014);
