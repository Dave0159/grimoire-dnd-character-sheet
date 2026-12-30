/**
 * PHB 2014 (SRD 5.1) core classes. Starting equipment still comes from
 * equipment.ts (CLASS_EQUIPMENT['2014']). Feature text is a compact summary for the builder.
 */
import { attachClassSkills, feature, fightingStyleTrait, multiTrait, singleTrait } from './helpers';
import type { AbilityKey, ClassOption, Trait } from '../types';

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
  features: Trait[],
): ClassOption {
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

const BARBARIAN_2014 = k('barbarian', 'Barbarian', 'Rage-fueled warrior of primal fury.',
  'Barbarians are mighty warriors who channel their rage into devastating attacks and shrug off blows that would fell others.',
  ['str'], 12, ['str', 'con'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], null, [
  feature('rage', 'Rage', 'As a Bonus Action, enter a Rage for 1 minute. You have 2 uses per Long Rest at 1st level. While raging: +2 melee damage with STR, Resistance to Bludgeoning, Piercing, and Slashing damage, and Advantage on STR checks and saves.', 1),
  feature('unarmored-defense', 'Unarmored Defense', 'While you wear no armor, your Armor Class equals 10 + your DEX modifier + your CON modifier.', 1),
  feature('reckless-attack', 'Reckless Attack', 'When you make your first attack roll on your turn, you can choose to have Advantage. If you do, attack rolls against you have Advantage until the start of your next turn.', 2),
  feature('danger-sense', 'Danger Sense', 'You have Advantage on DEX saving throws against effects you can see, such as traps and spells.', 2),
  singleTrait('primal-path', 'Primal Path', 'At 3rd level, choose a Primal Path subclass (Berserker or Totem Warrior). Its features are added as you gain levels.', [
    { value: 'Path of the Berserker', label: 'Path of the Berserker', description: 'Frenzy: make one extra melee weapon attack as a Bonus Action while raging.' },
    { value: 'Path of the Totem Warrior', label: 'Path of the Totem Warrior', description: 'Spirit Seeker and Totem Spirit: gain a totem animal\u2019s benefits.' },
  ], 3),
]);

const BARD_2014 = k('bard', 'Bard', 'Spellcaster whose music inspires allies and confounds foes.',
  'Bards are inspiring spellcasters whose music weaves magic into the world and lifts the spirits of allies.',
  ['cha'], 8, ['dex', 'cha'], LIGHT_ONLY, SIMPLE, ['Three Musical Instruments of your choice'], { ability: 'cha', note: 'Bard spell list; Charisma is your spellcasting ability.' }, [
  feature('spellcasting', 'Spellcasting', 'You know 2 Bard cantrips and 4 level 1 Bard spells. You have 2 level 1 spell slots and regain them on a Long Rest. Charisma is your spellcasting ability.', 1),
  feature('bardic-inspiration', 'Bardic Inspiration', 'As a Bonus Action, give another creature within 60 feet a d6 Bardic Inspiration die. It can add the die to one attack roll, ability check, or saving throw. Uses equal to your CHA modifier per Long Rest (minimum 1).', 1),
  feature('jack-of-all-trades', 'Jack of All Trades', 'Add half your Proficiency Bonus (rounded down) to any ability check that does not already use it.', 2),
  feature('song-of-rest', 'Song of Rest', 'Allies who hear your performance during a Short Rest regain an extra 1d6 Hit Points.', 2),
  feature('expertise', 'Expertise', 'Choose two of your skill proficiencies. Your Proficiency Bonus is doubled for those skills. Choose two more at 10th level.', 3),
  singleTrait('bard-college', 'Bard College', 'At 3rd level, choose a Bard College subclass (Lore, Valor, or another from your DM). Its features are added as you gain levels.', [
    { value: 'College of Lore', label: 'College of Lore', description: 'Bonus skill proficiencies, Cutting Words, and Additional Magical Secrets.' },
    { value: 'College of Valor', label: 'College of Valor', description: 'Bonus weapon and armor proficiencies, Combat Inspiration, and Extra Attack.' },
  ], 3),
]);

const CLERIC_2014 = k('cleric', 'Cleric', 'Divine spellcaster and servant of a deity.',
  'Clerics are intermediaries between the mortal world and the gods, wielding divine magic to heal and to smite.',
  ['wis'], 8, ['wis', 'cha'], LIGHT_MEDIUM, SIMPLE, [], { ability: 'wis', note: 'Cleric spell list; Wisdom is your spellcasting ability.' }, [
  feature('spellcasting', 'Spellcasting', 'You know 3 Cleric cantrips and 4 level 1 Cleric spells. You have 2 level 1 spell slots and regain them on a Long Rest. Wisdom is your spellcasting ability.', 1),
  singleTrait('divine-domain', 'Divine Domain', 'Choose a Divine Domain. It grants domain spells and features at levels 1, 2, 6, 8, and 17.', CLERIC_DOMAINS, 1),
  feature('channel-divinity', 'Channel Divinity', 'You have 2 uses of Channel Divinity per Long Rest (regain one on a Short Rest). Turn Undead: as an action, each undead within 30 feet must make a WIS save or be turned for 1 minute. Your domain also grants a Channel Divinity option.', 2),
  feature('destroy-undead', 'Destroy Undead', 'When an undead of CR 1/2 or lower fails its save against Turn Undead, it is destroyed.', 5),
]);

const DRUID_2014 = k('druid', 'Druid', 'Priest of the Old Faith and master of primal magic.',
  'Druids revere nature above all, wielding elemental magic and taking the shapes of beasts.',
  ['wis'], 8, ['int', 'wis'], LIGHT_MEDIUM, SIMPLE, ['Herbalism Kit'], { ability: 'wis', note: 'Druid spell list; Wisdom is your spellcasting ability.' }, [
  feature('druidic', 'Druidic', 'You know Druidic, the secret language of druids, and can speak it and use it to leave hidden messages.', 1),
  feature('spellcasting', 'Spellcasting', 'You know 2 Druid cantrips and 4 level 1 Druid spells. You have 2 level 1 spell slots and regain them on a Long Rest. Wisdom is your spellcasting ability.', 1),
  feature('wild-shape', 'Wild Shape', 'As an action, magically transform into a Beast you have seen. You can use it twice per Short or Long Rest. At 1st level, max CR 1/4, no swimming or flying speeds. You stay transformed for a number of hours equal to half your Druid level.', 2),
  feature('druid-circle', 'Druid Circle', 'At 2nd level, choose a Druid Circle subclass (Land or Moon). Its features are added as you gain levels.', 2),
]);

const FIGHTER_2014 = k('fighter', 'Fighter', 'Master of weapons, armor, and tactics.',
  'Fighters are masters of martial combat, skilled with weapons and armor and able to stand where others fall.',
  ['str', 'dex'], 10, ['str', 'con'], ALL_ARMOR, SIMPLE_MARTIAL, [], null, [
  fightingStyleTrait(1),
  feature('second-wind', 'Second Wind', 'As a Bonus Action, regain 1d10 + your Fighter level Hit Points. Once per Short or Long Rest.', 1),
  feature('action-surge', 'Action Surge', 'On your turn, take one additional action (except the Magic action). Once per Short or Long Rest.', 2),
  singleTrait('martial-archetype', 'Martial Archetype', 'At 3rd level, choose a Martial Archetype subclass (Champion, Battle Master, Eldritch Knight, or another from your DM).', [
    { value: 'Champion', label: 'Champion', description: 'Improved Critical, Remarkable Athlete, and extra Fighting Style.' },
    { value: 'Battle Master', label: 'Battle Master', description: 'Combat Superiority: maneuver dice to perform special combat maneuvers.' },
    { value: 'Eldritch Knight', label: 'Eldritch Knight', description: 'Combine martial skill with Wizard spellcasting.' },
  ], 3),
  feature('extra-attack', 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.', 5),
]);

const MONK_2014 = k('monk', 'Monk', 'Martial artist who harnesses inner discipline.',
  'Monks are martial artists who channel their inner energy, called ki, into extraordinary feats of speed and strength.',
  ['dex', 'wis'], 8, ['str', 'dex'], [], ['Simple Weapons', 'Shortswords'], ['Artisan\u2019s Tools or Musical Instrument'], null, [
  feature('unarmored-defense', 'Unarmored Defense', 'While you wear no armor and wield no Shield, your Armor Class equals 10 + your DEX modifier + your WIS modifier.', 1),
  feature('martial-arts', 'Martial Arts', 'While you wear no armor and wield no Monk weapon or Shield, your Unarmed Strikes and Monk weapons deal 1d4 damage; you can use DEX for their attack and damage rolls; and when you take the Attack action you can make one Unarmed Strike as a Bonus Action.', 1),
  feature('ki', 'Ki', 'You have 2 ki points at 2nd level (more as you level up), regained on a Short or Long Rest. Flurry of Blows (1 ki: two Unarmed Strikes as a Bonus Action), Patient Defense (1 ki: Dodge as a Bonus Action), Step of the Wind (1 ki: Disengage or Dash as a Bonus Action; jump distance doubled).', 2),
  feature('unarmored-movement', 'Unarmored Movement', 'Your Speed increases by 10 feet while you wear no armor and wield no Shield.', 2),
  singleTrait('monastic-tradition', 'Monastic Tradition', 'At 3rd level, choose a Monastic Tradition subclass (Open Hand, Shadow, Four Elements, or another from your DM).', [
    { value: 'Way of the Open Hand', label: 'Way of the Open Hand', description: 'Manipulate your enemy\u2019s ki: knock Prone, push, or prevent reactions with Flurry of Blows.' },
    { value: 'Way of Shadow', label: 'Way of Shadow', description: 'Shadow Arts: use ki to cast darkness, darkvision, pass without trace, and silence.' },
    { value: 'Way of the Four Elements', label: 'Way of the Four Elements', description: 'Cast elemental disciplines by spending ki.' },
  ], 3),
  feature('deflect-missiles', 'Deflect Missiles', 'When hit by a ranged weapon attack, use your Reaction to reduce the damage by 1d10 + your DEX modifier + your Monk level. If it drops to 0, you can catch the missile or throw it back for 1 ki.', 3),
]);

const PALADIN_2014 = k('paladin', 'Paladin', 'Holy warrior bound by a sacred oath.',
  'Paladins are sworn warriors who combine martial might with divine magic to protect the innocent and punish the wicked.',
  ['str', 'cha'], 10, ['wis', 'cha'], ALL_ARMOR, SIMPLE_MARTIAL, [], { ability: 'cha', note: 'Paladin spell list; Charisma is your spellcasting ability. Spellcasting starts at 2nd level.' }, [
  feature('divine-sense', 'Divine Sense', 'As an action, sense Celestials, Fiends, and Undead within 60 feet that are not behind total cover. Uses equal to 1 + your CHA modifier per Long Rest.', 1),
  feature('lay-on-hands', 'Lay On Hands', 'You have a pool of healing power equal to 5 times your Paladin level. As an action, touch a creature and draw from the pool to restore its Hit Points, or spend 5 points to cure a disease or neutralize a poison. Regains on a Long Rest.', 1),
  fightingStyleTrait(2),
  feature('spellcasting', 'Spellcasting', 'You have 2 level 1 Paladin spell slots and regain them on a Long Rest. Charisma is your spellcasting ability. You prepare CHA modifier + half Paladin level (rounded down) spells.', 2),
  feature('divine-smite', 'Divine Smite', 'When you hit with a melee weapon attack, you can expend one spell slot to deal +2d8 Radiant damage (+1d8 per slot above 1st, +1d8 more against Fiends or Undead).', 2),
  feature('channel-divinity', 'Channel Divinity', 'You have 2 uses of Channel Divinity per Long Rest (regain one on a Short Rest). Sacred Oath options include Sacred Weapon and Turn the Unholy (Devotion) or Nature\u2019s Wrath and Turn the Faithless (Ancients).', 3),
  singleTrait('sacred-oath', 'Sacred Oath', 'At 3rd level, swear a Sacred Oath subclass (Devotion, Ancients, Vengeance, or another from your DM).', [
    { value: 'Oath of Devotion', label: 'Oath of Devotion', description: 'Sacred Weapon, Turn the Unholy, and always-prepared protection spells.' },
    { value: 'Oath of the Ancients', label: 'Oath of the Ancients', description: 'Nature\u2019s Wrath, Turn the Faithless, and fey-themed spells.' },
    { value: 'Oath of Vengeance', label: 'Oath of Vengeance', description: 'Abjure Enemy, Vow of Enmity, and pursuit spells.' },
  ], 3),
]);

const RANGER_2014 = k('ranger', 'Ranger', 'Wilderness hunter and tracker.',
  'Rangers are hunters and trackers who protect the wild places of the world and those who travel through them.',
  ['dex', 'wis'], 10, ['str', 'dex'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], { ability: 'wis', note: 'Ranger spell list; Wisdom is your spellcasting ability. Spellcasting starts at 2nd level.' }, [
  singleTrait('favored-enemy', 'Favored Enemy', 'Choose a type of favored enemy. You have Advantage on Survival checks to track them and on INT checks to recall information about them, and you learn one language they speak.', FAVORED_ENEMIES, 1),
  singleTrait('natural-explorer', 'Natural Explorer', 'Choose a favored terrain. You ignore difficult terrain there, can\u2019t become lost by nonmagical means, remain alert while traveling, and move stealthily at a normal pace.', FAVORED_TERRAINS, 1),
  fightingStyleTrait(2),
  feature('spellcasting', 'Spellcasting', 'You have 2 level 1 Ranger spell slots and regain them on a Long Rest. Wisdom is your spellcasting ability.', 2),
  singleTrait('ranger-archetype', 'Ranger Archetype', 'At 3rd level, choose a Ranger Archetype subclass (Hunter or Beast Master, or another from your DM).', [
    { value: 'Hunter', label: 'Hunter', description: 'Hunter\u2019s Prey: Colossus Slayer, Giant Killer, or Horde Breaker.' },
    { value: 'Beast Master', label: 'Beast Master', description: 'Ranger\u2019s Companion: a loyal beast fights alongside you.' },
  ], 3),
  feature('extra-attack', 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.', 5),
]);

const ROGUE_2014 = k('rogue', 'Rogue', 'Stealthy expert who strikes where it hurts.',
  'Rogues rely on cunning, stealth, and precision to get the better of any foe and any obstacle.',
  ['dex'], 8, ['dex', 'int'], LIGHT_ONLY, ['Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords'], ['Thieves\u2019 Tools'], null, [
  multiTrait('expertise', 'Expertise', 'Choose two of your skill proficiencies (or one skill proficiency and Thieves\u2019 Tools). Your Proficiency Bonus is doubled for those choices. Choose two more at 6th level.', 2, ALL_SKILL_OPTIONS, 1),
  feature('sneak-attack', 'Sneak Attack', 'Once per turn, when you hit with an attack that uses a Finesse or Ranged weapon, you deal +1d6 damage if you have Advantage on the roll, or if another enemy of the target is within 5 feet and you don\u2019t have Disadvantage. The dice grow with level (2d6 at 3rd, 3d6 at 5th, and so on).', 1),
  feature('thieves-cant', 'Thieves\u2019 Cant', 'You know Thieves\u2019 Cant, a secret mix of dialect, jargon, and code that lets you hide messages in ordinary conversation.', 1),
  feature('cunning-action', 'Cunning Action', 'As a Bonus Action, take the Dash, Disengage, or Hide action.', 2),
  singleTrait('roguish-archetype', 'Roguish Archetype', 'At 3rd level, choose a Roguish Archetype subclass (Thief, Assassin, Arcane Trickster, or another from your DM).', [
    { value: 'Thief', label: 'Thief', description: 'Fast Hands, Second-Story Work: quick fingers and a natural climber.' },
    { value: 'Assassin', label: 'Assassin', description: 'Assassinate: deadly against surprised foes; disguise and poison kit proficiencies.' },
    { value: 'Arcane Trickster', label: 'Arcane Trickster', description: 'Combine stealth with Wizard spellcasting and a Mage Hand Legerdemain.' },
  ], 3),
  feature('uncanny-dodge', 'Uncanny Dodge', 'When an attacker you can see hits you, use your Reaction to halve the attack\u2019s damage against you.', 5),
]);

const SORCERER_2014 = k('sorcerer', 'Sorcerer', 'Innate spellcaster drawing on raw magic.',
  'Sorcerers wield magic born of a gift within them, shaping raw power through force of will.',
  ['cha'], 6, ['con', 'cha'], [], SIMPLE, [], { ability: 'cha', note: 'Sorcerer spell list; Charisma is your spellcasting ability.' }, [
  feature('spellcasting', 'Spellcasting', 'You know 4 Sorcerer cantrips and 2 level 1 Sorcerer spells. You have 2 level 1 spell slots and regain them on a Long Rest. Charisma is your spellcasting ability.', 1),
  singleTrait('sorcerous-origin', 'Sorcerous Origin', 'Choose the origin of your innate magic. It grants features at 1st, 6th, 14th, and 18th level.', SORCEROUS_ORIGINS, 1),
  feature('font-of-magic', 'Font of Magic', 'You have 2 Sorcery Points at 2nd level (more as you level up), regained on a Long Rest. You can spend a Bonus Action to convert a spell slot into Sorcery Points or Sorcery Points into a spell slot.', 2),
  multiTrait('metamagic', 'Metamagic', 'At 3rd level, choose two Metamagic options. You can use only one Metamagic option on a spell when you cast it unless noted otherwise.', 2, [
    { value: 'Careful Spell', label: 'Careful Spell', description: 'Spend 1 Sorcery Point to let up to CHA modifier creatures automatically succeed on your spell\u2019s saving throw.' },
    { value: 'Distant Spell', label: 'Distant Spell', description: 'Spend 1 Sorcery Point to double a spell\u2019s range (or make touch range 30 feet).' },
    { value: 'Empowered Spell', label: 'Empowered Spell', description: 'Spend 1 Sorcery Point to reroll a number of damage dice up to your CHA modifier.' },
    { value: 'Extended Spell', label: 'Extended Spell', description: 'Spend 1 Sorcery Point to double a spell\u2019s duration (up to 24 hours).' },
    { value: 'Heightened Spell', label: 'Heightened Spell', description: 'Spend 3 Sorcery Points to give one target Disadvantage on its first saving throw against the spell.' },
    { value: 'Quickened Spell', label: 'Quickened Spell', description: 'Spend 2 Sorcery Points to cast a spell that takes an action as a Bonus Action.' },
    { value: 'Subtle Spell', label: 'Subtle Spell', description: 'Spend 1 Sorcery Point to cast a spell without Verbal or Somatic components.' },
    { value: 'Twinned Spell', label: 'Twinned Spell', description: 'Spend Sorcery Points equal to the spell\u2019s level to target a second creature with a single-target spell.' },
  ], 3),
]);

const WARLOCK_2014 = k('warlock', 'Warlock', 'Spellcaster who made a pact with a powerful patron.',
  'Warlocks gain their magic through a pact with a powerful being, exchanging service for eldritch knowledge.',
  ['cha'], 8, ['wis', 'cha'], LIGHT_ONLY, SIMPLE, [], { ability: 'cha', note: 'Warlock spell list; Charisma is your spellcasting ability. Pact Magic slots return on a Short Rest.' }, [
  singleTrait('otherworldly-patron', 'Otherworldly Patron', 'Choose the patron who granted your power. It grants features at 1st, 6th, 10th, and 14th level.', [
    { value: 'The Archfey', label: 'The Archfey', description: 'Fey Presence: charm or frighten creatures in a 10-foot cube once per Short or Long Rest.' },
    { value: 'The Fiend', label: 'The Fiend', description: 'Dark One\u2019s Blessing: gain Temporary Hit Points when you reduce a hostile creature to 0 HP.' },
    { value: 'The Great Old One', label: 'The Great Old One', description: 'Awakened Mind: telepathically speak to any creature you can see within 30 feet.' },
  ], 1),
  feature('pact-magic', 'Pact Magic', 'You know 2 Warlock cantrips and 2 level 1 Warlock spells. You have 1 level 1 Pact Magic spell slot at 1st level (2 at 2nd level); you regain slots on a Short or Long Rest. Charisma is your spellcasting ability.', 1),
  feature('eldritch-invocations', 'Eldritch Invocations', 'At 2nd level you learn two Eldritch Invocations of your choice, such as Agonizing Blast, Armor of Shadows, Devil\u2019s Sight, or Mask of Many Faces. You gain more as you level up.', 2),
  singleTrait('pact-boon', 'Pact Boon', 'At 3rd level, your patron grants you a gift: Pact of the Blade, Pact of the Chain, or Pact of the Tome.', [
    { value: 'Pact of the Blade', label: 'Pact of the Blade', description: 'Create a pact weapon in your hand as an action; you are proficient with it.' },
    { value: 'Pact of the Chain', label: 'Pact of the Chain', description: 'Cast Find Familiar and gain a special familiar.' },
    { value: 'Pact of the Tome', label: 'Pact of the Tome', description: 'Gain a Book of Shadows with three cantrips from any class.' },
  ], 3),
]);

const WIZARD_2014 = k('wizard', 'Wizard', 'Scholar of arcane secrets and spellbooks.',
  'Wizards are supreme spellcasters whose spellbooks hold the secrets of the multiverse.',
  ['int'], 6, ['int', 'wis'], [], SIMPLE, [], { ability: 'int', note: 'Wizard spell list; Intelligence is your spellcasting ability.' }, [
  feature('spellcasting', 'Spellcasting', 'You know 3 Wizard cantrips and have 6 level 1 Wizard spells in your spellbook. You have 2 level 1 spell slots and regain them on a Long Rest. Intelligence is your spellcasting ability.', 1),
  feature('arcane-recovery', 'Arcane Recovery', 'Once per day, when you finish a Short Rest, choose expended spell slots to recover with a combined level equal to or less than half your Wizard level (rounded up). No slot can be level 6 or higher.', 1),
  singleTrait('arcane-tradition', 'Arcane Tradition', 'At 2nd level, choose an Arcane Tradition (school of magic) subclass. Its features are added as you gain levels.', [
    { value: 'School of Abjuration', label: 'School of Abjuration', description: 'Arcane Ward and improved abjuration spells.' },
    { value: 'School of Conjuration', label: 'School of Conjuration', description: 'Minor Conjuration and Benign Transposition.' },
    { value: 'School of Divination', label: 'School of Divination', description: 'Portent: glimpse the future and replace rolls.' },
    { value: 'School of Enchantment', label: 'School of Enchantment', description: 'Hypnotic Gaze and beguiling charm magic.' },
    { value: 'School of Evocation', label: 'School of Evocation', description: 'Evocation Savant and Sculpt Spells.' },
    { value: 'School of Illusion', label: 'School of Illusion', description: 'Improved Minor Illusion and malleable illusions.' },
    { value: 'School of Necromancy', label: 'School of Necromancy', description: 'Grim Harvest and animate undead.' },
    { value: 'School of Transmutation', label: 'School of Transmutation', description: 'Minor Alchemy and transmuter\u2019s stone.' },
  ], 2),
]);

export const CLASSES_2014: ClassOption[] = [
  BARBARIAN_2014,
  BARD_2014,
  CLERIC_2014,
  DRUID_2014,
  FIGHTER_2014,
  MONK_2014,
  PALADIN_2014,
  RANGER_2014,
  ROGUE_2014,
  SORCERER_2014,
  WARLOCK_2014,
  WIZARD_2014,
];

// Skill Proficiencies is a required manual choice for every class; add it to each feature list.
attachClassSkills(CLASSES_2014);
