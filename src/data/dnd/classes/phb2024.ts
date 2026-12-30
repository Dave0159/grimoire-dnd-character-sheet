/**
 * PHB 2024 (SRD 5.2) core classes. Level 1 features open by default; higher-level
 * features carry a `level` so the wizard can fold them into "Available at Higher Levels".
 * Manual picks (skills, Weapon Mastery, Fighting Style, subclasses) are TraitChoice items.
 */
import { WEAPON_OPTIONS, attachClassSkills, feature, fightingStyleTrait, masteryTrait, multiTrait, singleTrait } from './helpers';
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

const METAMAGIC = [
  { value: 'Careful Spell', label: 'Careful Spell', description: 'Spend 1 Sorcery Point to protect up to CHA modifier creatures from your spell\u2019s area effect; they automatically succeed on the save.' },
  { value: 'Distant Spell', label: 'Distant Spell', description: 'Spend 1 Sorcery Point to double a spell\u2019s range (or make touch range 30 feet).' },
  { value: 'Empowered Spell', label: 'Empowered Spell', description: 'Spend 1 Sorcery Point to reroll a number of damage dice up to your CHA modifier.' },
  { value: 'Extended Spell', label: 'Extended Spell', description: 'Spend 1 Sorcery Point to double a spell\u2019s duration (up to 24 hours) and gain Advantage on saves to keep Concentration.' },
  { value: 'Heightened Spell', label: 'Heightened Spell', description: 'Spend 2 Sorcery Points to give one target Disadvantage on its saving throw against the spell.' },
  { value: 'Quickened Spell', label: 'Quickened Spell', description: 'Spend 2 Sorcery Points to cast a spell that takes an action as a Bonus Action.' },
  { value: 'Seeking Spell', label: 'Seeking Spell', description: 'Spend 1 Sorcery Point to reroll a missed spell attack roll.' },
  { value: 'Subtle Spell', label: 'Subtle Spell', description: 'Spend 1 Sorcery Point to cast a spell without Verbal or Somatic components.' },
  { value: 'Transmuted Spell', label: 'Transmuted Spell', description: 'Spend 1 Sorcery Point to change a spell\u2019s damage type to Acid, Cold, Fire, Lightning, Poison, or Thunder.' },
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

const SUBCLASS_NOTE = (group: string): string => `You choose a ${group} subclass at level 3. Its features are added to your sheet as you gain levels.`;

export const CLASSES_2024: ClassOption[] = [
  k('barbarian', 'Barbarian', 'Rage-fueled warrior of primal fury.',
    'Barbarians are mighty warriors who channel their rage into devastating attacks and shrug off blows that would fell others.',
    ['str'], 12, ['str', 'con'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], null, [
    feature('rage', 'Rage', 'As a Bonus Action, enter a Rage for 1 minute (or until you fall Unconscious). You can enter it 2 times per Long Rest, regaining one use on a Short Rest. While raging: +2 melee damage with STR, Resistance to Bludgeoning, Piercing, and Slashing damage, and Advantage on STR checks and saves.', 1),
    feature('unarmored-defense', 'Unarmored Defense', 'While you wear no armor, your Armor Class equals 10 + your DEX modifier + your CON modifier.', 1),
    masteryTrait(2, 1),
    feature('danger-sense', 'Danger Sense', 'You have Advantage on DEX saving throws unless you have the Incapacitated condition.', 2),
    feature('reckless-attack', 'Reckless Attack', 'When you make your first attack roll on your turn, you can choose to have Advantage. If you do, attack rolls against you have Advantage until the start of your next turn.', 2),
    feature('primal-knowledge', 'Primal Knowledge', 'You gain proficiency in another skill from the Barbarian skill list and can use STR for certain skill checks while raging.', 3),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Barbarian'), 3),
  ]),
  k('bard', 'Bard', 'Spellcaster whose music inspires allies and confounds foes.',
    'Bards are inspiring spellcasters whose music weaves magic into the world and lifts the spirits of allies.',
    ['cha'], 8, ['dex', 'cha'], LIGHT_ONLY, SIMPLE, ['Three Musical Instruments of your choice'], { ability: 'cha', note: 'Bard spell list; Charisma is your spellcasting ability.' }, [
    feature('spellcasting', 'Spellcasting', 'You know 2 Bard cantrips and 4 level 1 Bard spells. You have 2 level 1 spell slots; you regain all expended slots on a Long Rest. Charisma is your spellcasting ability.', 1),
    feature('bardic-inspiration', 'Bardic Inspiration', 'As a Bonus Action, give another creature within 60 feet a Bardic Inspiration die (d6). It can add the die to one D20 Test, or roll it and subtract it from damage it takes. Uses equal to your CHA modifier per Long Rest (minimum 1); the die grows to d8 at 5th level.', 1),
    feature('jack-of-all-trades', 'Jack of All Trades', 'You can add half your Proficiency Bonus (rounded down) to any ability check that does not already use your Proficiency Bonus.', 2),
    feature('expertise', 'Expertise', 'Choose two of your skill proficiencies with which you are proficient. Your Proficiency Bonus is doubled for those skills.', 2),
    feature('font-of-inspiration', 'Font of Inspiration', 'You regain one expended Bardic Inspiration use when you finish a Short Rest, and all uses on a Long Rest.', 5),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Bard'), 3),
  ]),
  k('cleric', 'Cleric', 'Divine spellcaster and servant of a deity.',
    'Clerics are intermediaries between the mortal world and the gods, wielding divine magic to heal and to smite.',
    ['wis'], 8, ['wis', 'cha'], LIGHT_MEDIUM, SIMPLE, [], { ability: 'wis', note: 'Cleric spell list; Wisdom is your spellcasting ability.' }, [
    feature('spellcasting', 'Spellcasting', 'You know 3 Cleric cantrips and 4 level 1 Cleric spells. You have 2 level 1 spell slots and regain them on a Long Rest. Wisdom is your spellcasting ability.', 1),
    singleTrait('divine-order', 'Divine Order', 'Choose a role for your divine service. Protector: you gain proficiency with Martial Weapons and Heavy Armor. Thaumaturge: you know one extra Cleric cantrip and add your WIS modifier to Religion and Arcana checks.', [
      { value: 'Protector', label: 'Protector', description: 'Martial Weapons proficiency and Heavy Armor training.' },
      { value: 'Thaumaturge', label: 'Thaumaturge', description: 'One extra Cleric cantrip and +WIS modifier to Religion and Arcana checks.' },
    ], 1),
    feature('channel-divinity', 'Channel Divinity', 'You have 2 uses of Channel Divinity per Long Rest (regain one on a Short Rest). Divine Spark: as a Magic action, restore HP or deal Necrotic/Radiant damage in a 30-foot radius. Turn Undead: as a Magic action, each undead within 30 feet must make a WIS save or be Frightened and Incapacitated for 1 minute.', 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Cleric'), 3),
  ]),
  k('druid', 'Druid', 'Priest of the Old Faith and master of primal magic.',
    'Druids revere nature above all, wielding elemental magic and taking the shapes of beasts.',
    ['wis'], 8, ['int', 'wis'], LIGHT_MEDIUM, SIMPLE, ['Herbalism Kit'], { ability: 'wis', note: 'Druid spell list; Wisdom is your spellcasting ability.' }, [
    feature('spellcasting', 'Spellcasting', 'You know 2 Druid cantrips and 4 level 1 Druid spells. You have 2 level 1 spell slots and regain them on a Long Rest. Wisdom is your spellcasting ability.', 1),
    feature('druidic', 'Druidic', 'You know Druidic, the secret language of druids, and can speak it and use it to leave hidden messages.', 1),
    singleTrait('primal-order', 'Primal Order', 'Choose a primal role. Magician: you know one extra Druid cantrip and add your WIS modifier to Arcana and Nature checks. Warden: you gain proficiency with Martial Weapons and training with Medium Armor.', [
      { value: 'Magician', label: 'Magician', description: 'One extra Druid cantrip and +WIS modifier to Arcana and Nature checks.' },
      { value: 'Warden', label: 'Warden', description: 'Martial Weapons proficiency and Medium Armor training.' },
    ], 1),
    feature('wild-shape', 'Wild Shape', 'As a Bonus Action, transform into a known Beast form. You can use it twice per Long Rest and regain one use on a Short Rest. You stay in the form for a number of hours equal to half your Druid level.', 2),
    feature('wild-companion', 'Wild Companion', 'You can cast Find Familiar without a spell slot, using a spell slot to do so again.', 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Druid'), 3),
  ]),
  k('fighter', 'Fighter', 'Master of weapons, armor, and tactics.',
    'Fighters are masters of martial combat, skilled with weapons and armor and able to stand where others fall.',
    ['str', 'dex'], 10, ['str', 'con'], ALL_ARMOR, SIMPLE_MARTIAL, [], null, [
    fightingStyleTrait(1),
    feature('second-wind', 'Second Wind', 'As a Bonus Action, regain 1d10 + your Fighter level Hit Points. You have 2 uses per Long Rest and regain one on a Short Rest.', 1),
    masteryTrait(3, 1),
    feature('action-surge', 'Action Surge', 'On your turn, take one additional action (except the Magic action). Once per Long Rest at first; regain one use on a Short Rest at higher levels.', 2),
    feature('tactical-mind', 'Tactical Mind', 'When you fail an ability check, you can spend a Second Wind use to roll 1d10 and add it to the check. If the check still fails, the use is not expended.', 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Fighter'), 3),
  ]),
  k('monk', 'Monk', 'Martial artist who harnesses inner discipline.',
    'Monks are martial artists who channel their inner energy, called Focus, into extraordinary feats of speed and strength.',
    ['dex', 'wis'], 8, ['str', 'dex'], [], ['Simple Weapons', 'Martial Weapons with the Light property'], ['Artisan\u2019s Tools or Musical Instrument'], null, [
    feature('martial-arts', 'Martial Arts', 'While you wear no armor and wield no Shield, your Unarmed Strikes deal 1d6 damage and you can use DEX for their attack and damage rolls. When you take the Attack action with a Monk weapon or Unarmed Strike, you can make one Unarmed Strike as a Bonus Action.', 1),
    feature('unarmored-defense', 'Unarmored Defense', 'While you wear no armor and wield no Shield, your Armor Class equals 10 + your DEX modifier + your WIS modifier.', 1),
    feature('monks-focus', 'Monk\u2019s Focus', 'You have Focus Points equal to your Monk level (regain all on a Short or Long Rest). Flurry of Blows (1 point: two Unarmed Strikes as a Bonus Action), Patient Defense (1 point: take the Disengage action as a Bonus Action, or spend 2 points to take Dodge as a Bonus Action), Step of the Wind (1 point: take the Disengage and Dash actions as a Bonus Action).', 2),
    feature('unarmored-movement', 'Unarmored Movement', 'Your Speed increases by 10 feet while you wear no armor and wield no Shield. At 9th level you can move along vertical surfaces and liquids.', 2),
    feature('deflect-attacks', 'Deflect Attacks', 'When an attack roll hits you and deals Bludgeoning, Piercing, or Slashing damage, use your Reaction to reduce the damage by 1d10 + your DEX modifier + your Monk level. If the damage drops to 0, you can spend 1 Focus Point to redirect part of it.', 3),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Monk'), 3),
  ]),
  k('paladin', 'Paladin', 'Holy warrior bound by a sacred oath.',
    'Paladins are sworn warriors who combine martial might with divine magic to protect the innocent and punish the wicked.',
    ['str', 'cha'], 10, ['wis', 'cha'], ALL_ARMOR, SIMPLE_MARTIAL, [], { ability: 'cha', note: 'Paladin spell list; Charisma is your spellcasting ability.' }, [
    feature('lay-on-hands', 'Lay On Hands', 'You have a pool of healing power equal to 5 times your Paladin level. As a Bonus Action, touch a creature and draw from the pool to restore its Hit Points. You can also spend 5 points to end the Poisoned condition. Once per Long Rest (regain on a Long Rest).', 1),
    feature('spellcasting', 'Spellcasting', 'You always have Divine Smite prepared. You have 2 level 1 spell slots and regain them on a Long Rest. Charisma is your spellcasting ability.', 1),
    masteryTrait(2, 1),
    fightingStyleTrait(2),
    feature('paladins-smite', 'Paladin\u2019s Smite', 'You always have Divine Smite prepared. You can cast it once per Long Rest without expending a spell slot.', 2),
    feature('channel-divinity', 'Channel Divinity', 'You have 2 uses of Channel Divinity per Long Rest (regain one on a Short Rest). Divine Sense: as a Bonus Action, know the location of Celestials, Fiends, and Undead within 60 feet. Faithful Steed: cast Find Steed without a spell slot.', 3),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Paladin'), 3),
  ]),
  k('ranger', 'Ranger', 'Wilderness hunter and tracker.',
    'Rangers are hunters and trackers who protect the wild places of the world and those who travel through them.',
    ['dex', 'wis'], 10, ['str', 'dex'], LIGHT_MEDIUM, SIMPLE_MARTIAL, [], { ability: 'wis', note: 'Ranger spell list; Wisdom is your spellcasting ability.' }, [
    feature('spellcasting', 'Spellcasting', 'You know the Hunter\u2019s Mark spell and can cast it twice per Long Rest without a spell slot. You have 2 level 1 spell slots and regain them on a Long Rest. Wisdom is your spellcasting ability.', 1),
    feature('favored-enemy', 'Favored Enemy', 'You always have Hunter\u2019s Mark prepared and can cast it a number of times per Long Rest without a spell slot equal to 2 (more at higher levels).', 1),
    masteryTrait(2, 1),
    feature('deft-explorer', 'Deft Explorer', 'You gain Expertise in one skill of your choice that you already have proficiency in, and you learn two languages of your choice.', 2),
    fightingStyleTrait(2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Ranger'), 3),
  ]),
  k('rogue', 'Rogue', 'Stealthy expert who strikes where it hurts.',
    'Rogues rely on cunning, stealth, and precision to get the better of any foe and any obstacle.',
    ['dex'], 8, ['dex', 'int'], LIGHT_ONLY, ['Simple Weapons', 'Martial Weapons with the Finesse or Light property'], ['Thieves\u2019 Tools'], null, [
    feature('expertise', 'Expertise', 'Choose two of your skill proficiencies with which you are proficient. Your Proficiency Bonus is doubled for those skills.', 1),
    feature('sneak-attack', 'Sneak Attack', 'Once per turn, when you hit with an attack that uses a Finesse or Ranged weapon, you deal +1d6 damage if you have Advantage on the roll, or if another enemy of the target is within 5 feet and you don\u2019t have Disadvantage. The dice grow with level (2d6 at 3rd, 3d6 at 5th, and so on).', 1),
    feature('thieves-cant', 'Thieves\u2019 Cant', 'You know Thieves\u2019 Cant, a secret mix of dialect, jargon, and code that lets you hide messages in ordinary conversation.', 1),
    masteryTrait(2, 1),
    feature('cunning-action', 'Cunning Action', 'As a Bonus Action, take the Dash, Disengage, or Hide action.', 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Rogue'), 3),
  ]),
  k('sorcerer', 'Sorcerer', 'Innate spellcaster drawing on raw magic.',
    'Sorcerers wield magic born of a gift within them, shaping raw power through force of will.',
    ['cha'], 6, ['con', 'cha'], [], SIMPLE, [], { ability: 'cha', note: 'Sorcerer spell list; Charisma is your spellcasting ability.' }, [
    feature('spellcasting', 'Spellcasting', 'You know 4 Sorcerer cantrips and 2 level 1 Sorcerer spells. You have 2 level 1 spell slots and regain them on a Long Rest. Charisma is your spellcasting ability.', 1),
    feature('innate-sorcery', 'Innate Sorcery', 'As a Bonus Action, unleash your inner magic for 1 minute. While active, +1 to your spell save DC and Advantage on attack rolls with Sorcerer spells. You have 2 uses per Long Rest.', 1),
    feature('font-of-magic', 'Font of Magic', 'You have 2 Sorcery Points and gain more as you level up. You can spend a Bonus Action to convert a spell slot into Sorcery Points or Sorcery Points into a spell slot.', 2),
    multiTrait('metamagic', 'Metamagic', 'Choose two Metamagic options. You can use only one Metamagic option on a spell when you cast it unless noted otherwise.', 2, METAMAGIC, 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Sorcerer'), 3),
  ]),
  k('warlock', 'Warlock', 'Spellcaster who made a pact with a powerful patron.',
    'Warlocks gain their magic through a pact with a powerful being, exchanging service for eldritch knowledge.',
    ['cha'], 8, ['wis', 'cha'], LIGHT_ONLY, SIMPLE, [], { ability: 'cha', note: 'Warlock spell list; Charisma is your spellcasting ability. Pact Magic slots return on a Short Rest.' }, [
    feature('pact-magic', 'Pact Magic', 'You know 2 Warlock cantrips and 2 level 1 Warlock spells. You have 2 level 1 Pact Magic spell slots, which you regain on a Short or Long Rest. Charisma is your spellcasting ability.', 1),
    singleTrait('eldritch-invocations', 'Eldritch Invocations', 'You gain one Eldritch Invocation of your choice. You gain more invocations as you level up (two at 2nd level, three at 5th, and so on).', INVOCATIONS_LEVEL_1, 1),
    feature('magical-cunning', 'Magical Cunning', 'You can perform a 1-minute esoteric rite to regain expended Pact Magic slots. Once per Long Rest.', 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Warlock'), 3),
  ]),
  k('wizard', 'Wizard', 'Scholar of arcane secrets and spellbooks.',
    'Wizards are supreme spellcasters whose spellbooks hold the secrets of the multiverse.',
    ['int'], 6, ['int', 'wis'], [], SIMPLE, [], { ability: 'int', note: 'Wizard spell list; Intelligence is your spellcasting ability.' }, [
    feature('spellcasting', 'Spellcasting', 'You know 3 Wizard cantrips and have 6 level 1 Wizard spells in your spellbook. You have 2 level 1 spell slots and regain them on a Long Rest. Intelligence is your spellcasting ability.', 1),
    feature('ritual-adept', 'Ritual Adept', 'You can cast any spell in your spellbook as a Ritual without having it prepared. You can also use a spellbook or arcane focus as a Spellcasting Focus.', 1),
    feature('arcane-recovery', 'Arcane Recovery', 'Once per day, when you finish a Short Rest, choose expended spell slots to recover with a combined level equal to or less than half your Wizard level (rounded up). No slot can be level 6 or higher.', 1),
    multiTrait('scholar', 'Scholar', 'Choose two skills from Arcana, History, Investigation, Medicine, Nature, or Religion. You gain proficiency in them, or Expertise if you already had proficiency.', 2, WIZARD_SCHOLAR_SKILLS, 2),
    feature('subclass', 'Subclass Feature', SUBCLASS_NOTE('Wizard'), 3),
  ]),
];

// Skill Proficiencies is a required manual choice for every class; add it to each feature list.
attachClassSkills(CLASSES_2024);

export const CLASS_SLUGS_2024 = CLASSES_2024.map((entry) => entry.slug);
export { WEAPON_OPTIONS };
