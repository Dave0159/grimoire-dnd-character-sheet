/**
 * Additional PHB 2014 subclass features, from `phb_2014_additional_subclasses.md`
 * (28 subclasses beyond the 12 core SRD subclasses). Each trait carries `subclass`
 * (the option value of the class's subclass choice) and appears only for that subclass.
 * The 12 core SRD subclasses keep the generic placeholder features in features2014.ts.
 */
import type { Trait } from '../types';

const MAP: Record<string, Trait[]> = {};

function slug(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function add(klass: string, subclass: string, level: number, name: string, description: string): void {
  const list = (MAP[klass] ??= []);
  const base = `sub-${slug(subclass)}-${level}-${slug(name)}`;
  const id = list.some((trait) => trait.id === base) ? `${base}-${list.length}` : base;
  list.push({ id, name, description, level, subclass });
}

/* Barbarian — Path of the Totem Warrior ------------------------------------- */

add('barbarian', 'Path of the Totem Warrior', 3, 'Spirit Seeker', 'You can cast Beast Sense and Speak with Animals as Rituals.');
add('barbarian', 'Path of the Totem Warrior', 3, 'Totem Spirit', 'Choose a totem spirit. Bear: while raging, Resistance to all damage except Psychic. Eagle: while raging and not wearing Heavy armor, Opportunity Attacks against you have Disadvantage, and you can Dash as a Bonus Action. Elk: while raging and not wearing Heavy armor, your walking Speed increases by 15 feet. Tiger: while raging, add 10 feet to your long jump and 3 feet to your high jump. Wolf: while raging, friends have Advantage on melee attacks against hostile creatures within 5 feet of you.');
add('barbarian', 'Path of the Totem Warrior', 6, 'Aspect of the Beast', 'Choose a totem animal (it can differ from your 3rd-level choice). Bear: carrying capacity is doubled, and you have Advantage on Strength checks to push, pull, lift, or break objects. Eagle: you can see up to 1 mile away with no difficulty, and Dim Light doesn’t impose Disadvantage on Perception checks. Elk: travel pace is doubled for you and up to 10 companions within 60 feet. Tiger: proficiency in two of Athletics, Acrobatics, Stealth, or Survival. Wolf: you can track at a fast pace and move stealthily at a normal pace.');
add('barbarian', 'Path of the Totem Warrior', 10, 'Spirit Walker', 'You can cast Commune with Nature as a Ritual.');
add('barbarian', 'Path of the Totem Warrior', 14, 'Totemic Attunement', 'Choose a totem animal. Bear: while raging, hostile creatures within 5 feet of you have Disadvantage on attacks against targets other than you. Eagle: while raging, you have a flying Speed equal to your walking Speed (you fall if you end your turn in the air and nothing else is keeping you aloft). Elk: while raging, as a Bonus Action you can pass through a Large or smaller creature’s space; it makes a Strength save (DC 8 + your Strength modifier + Proficiency Bonus) or is knocked Prone and takes 1d12 + your Strength modifier Bludgeoning damage. Tiger: while raging, if you move 20 feet straight toward a Large or smaller target and then hit it with a melee weapon attack, you can use a Bonus Action to make one extra melee attack against it. Wolf: while raging, when you hit a Large or smaller creature with a melee weapon attack, you can use a Bonus Action to knock it Prone.');

/* Bard — College of Valor --------------------------------------------------- */

add('bard', 'College of Valor', 3, 'Bonus Proficiencies', 'You gain proficiency with Medium armor, Shields, and Martial weapons.');
add('bard', 'College of Valor', 3, 'Combat Inspiration', 'A creature that has a Bardic Inspiration die from you can roll that die and add it to a weapon damage roll it just made. Alternatively, when an attack roll is made against it, it can use its Reaction to roll the die and add it to its AC against that attack (after seeing the roll, before knowing if it hits or misses).');
add('bard', 'College of Valor', 6, 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.');
add('bard', 'College of Valor', 14, 'Battle Magic', 'When you use your action to cast a Bard spell, you can make one weapon attack as a Bonus Action.');

/* Cleric — Knowledge Domain ------------------------------------------------- */

add('cleric', 'Knowledge', 1, 'Knowledge Domain Spells', 'You always have these spells prepared. Cleric level 1: Command, Identify. Level 3: Augury, Suggestion. Level 5: Nondetection, Speak with Dead. Level 7: Arcane Eye, Confusion. Level 9: Legend Lore, Scrying.');
add('cleric', 'Knowledge', 1, 'Blessings of Knowledge', 'You learn two languages of your choice. You gain proficiency in two of: Arcana, History, Nature, or Religion. Your Proficiency Bonus is doubled for ability checks using either of those skills.');
add('cleric', 'Knowledge', 2, 'Channel Divinity: Knowledge of the Ages', 'As an action, choose one skill or tool. For 10 minutes, you have proficiency with it.');
add('cleric', 'Knowledge', 6, 'Channel Divinity: Read Thoughts', 'As an action, choose one creature within 60 feet; it makes a Wisdom save. On a failure, you read its surface thoughts for 1 minute while within 60 feet. During that time, you can use your action to end this effect and cast Suggestion without a spell slot (the target automatically fails the save).');
add('cleric', 'Knowledge', 8, 'Potent Spellcasting', 'Add your Wisdom modifier to the damage you deal with any Cleric cantrip.');
add('cleric', 'Knowledge', 17, 'Visions of the Past', 'Meditate for at least 1 minute (up to minutes equal to your Wisdom score, maintaining Concentration; once per Short or Long Rest) to receive visions through Object Reading (previous owners’ acquisition, loss, and recent significant events) or Area Reading (a 50-foot cube, one significant event per minute).');

/* Cleric — Light Domain ----------------------------------------------------- */

add('cleric', 'Light', 1, 'Light Domain Spells', 'You always have these spells prepared. Cleric level 1: Burning Hands, Faerie Fire. Level 3: Flaming Sphere, Scorching Ray. Level 5: Daylight, Fireball. Level 7: Guardian of Faith, Wall of Fire. Level 9: Flame Strike, Scrying.');
add('cleric', 'Light', 1, 'Bonus Cantrip', 'You gain the Light cantrip if you don’t already know it.');
add('cleric', 'Light', 1, 'Warding Flare', 'When you are attacked by a creature within 30 feet that you can see, you can use your Reaction to impose Disadvantage on the attack roll. You can’t use this feature if you are Blinded. Usable Wisdom modifier times (minimum 1) per Long Rest.');
add('cleric', 'Light', 2, 'Channel Divinity: Radiance of the Dawn', 'As an action, dispel any magical Darkness within 30 feet. Each hostile creature within 30 feet that isn’t behind Total Cover makes a Constitution save, taking 2d10 + your Cleric level Radiant damage on a failure (half on a success).');
add('cleric', 'Light', 6, 'Improved Flare', 'You can also use Warding Flare when a creature you can see within 30 feet attacks a creature other than you.');
add('cleric', 'Light', 8, 'Potent Spellcasting', 'Add your Wisdom modifier to the damage you deal with any Cleric cantrip.');
add('cleric', 'Light', 17, 'Corona of Light', 'As an action, activate a 1-minute aura emitting Bright Light in a 60-foot radius and Dim Light 30 feet beyond. Enemies in the Bright Light have Disadvantage on saving throws against spells that deal Fire or Radiant damage.');

/* Cleric — Nature Domain ---------------------------------------------------- */

add('cleric', 'Nature', 1, 'Nature Domain Spells', 'You always have these spells prepared. Cleric level 1: Animal Friendship, Speak with Animals. Level 3: Barkskin, Spike Growth. Level 5: Plant Growth, Wind Wall. Level 7: Dominate Beast, Grasping Vine. Level 9: Insect Plague, Tree Stride.');
add('cleric', 'Nature', 1, 'Acolyte of Nature', 'You learn one Druid cantrip of your choice and gain proficiency in one of: Animal Handling, Nature, or Survival.');
add('cleric', 'Nature', 1, 'Bonus Proficiency', 'You gain proficiency with Heavy armor.');
add('cleric', 'Nature', 2, 'Channel Divinity: Charm Animals and Plants', 'As an action, each Beast or plant creature within 30 feet that can see you makes a Wisdom save or is Charmed by you for 1 minute (or until it takes damage).');
add('cleric', 'Nature', 6, 'Dampen Elements', 'When you or a creature within 30 feet takes Acid, Cold, Fire, Lightning, or Thunder damage, you can use your Reaction to grant Resistance to that instance of damage.');
add('cleric', 'Nature', 8, 'Divine Strike', 'Once per turn when you hit a creature with a weapon attack, you can deal an extra 1d8 Cold, Fire, or Lightning damage (your choice). The damage increases to 2d8 at Cleric level 14.');
add('cleric', 'Nature', 17, 'Master of Nature', 'While creatures are Charmed by your Charm Animals and Plants feature, you can use a Bonus Action to verbally command what each of them will do on its next turn.');

/* Cleric — Tempest Domain ---------------------------------------------------- */

add('cleric', 'Tempest', 1, 'Tempest Domain Spells', 'You always have these spells prepared. Cleric level 1: Fog Cloud, Thunderwave. Level 3: Gust of Wind, Shatter. Level 5: Call Lightning, Sleet Storm. Level 7: Control Water, Ice Storm. Level 9: Destructive Wave, Insect Plague.');
add('cleric', 'Tempest', 1, 'Bonus Proficiencies', 'You gain proficiency with Martial weapons and Heavy armor.');
add('cleric', 'Tempest', 1, 'Wrath of the Storm', 'When you are hit by a creature within 5 feet that you can see, you can use your Reaction to deal 2d8 Lightning or Thunder damage to it (your choice); it makes a Dexterity save, taking half on a success. Usable Wisdom modifier times (minimum 1) per Long Rest.');
add('cleric', 'Tempest', 2, 'Channel Divinity: Destructive Wrath', 'When you roll Lightning or Thunder damage, you can use Channel Divinity to deal maximum damage instead of rolling.');
add('cleric', 'Tempest', 6, 'Thunderbolt Strike', 'When you deal Lightning damage to a Large or smaller creature, you can also push it up to 10 feet away from you.');
add('cleric', 'Tempest', 8, 'Divine Strike', 'Once per turn when you hit a creature with a weapon attack, you can deal an extra 1d8 Thunder damage. The damage increases to 2d8 at Cleric level 14.');
add('cleric', 'Tempest', 17, 'Stormborn', 'You have a flying Speed equal to your current walking Speed whenever you are not underground or indoors.');

/* Cleric — Trickery Domain -------------------------------------------------- */

add('cleric', 'Trickery', 1, 'Trickery Domain Spells', 'You always have these spells prepared. Cleric level 1: Charm Person, Disguise Self. Level 3: Mirror Image, Pass without Trace. Level 5: Blink, Dispel Magic. Level 7: Dimension Door, Polymorph. Level 9: Dominate Person, Modify Memory.');
add('cleric', 'Trickery', 1, 'Blessing of the Trickster', 'As an action, touch a willing creature other than yourself to give it Advantage on Dexterity (Stealth) checks for 1 hour (or until you use this feature again).');
add('cleric', 'Trickery', 2, 'Channel Divinity: Invoke Duplicity', 'As an action, create an illusory duplicate of yourself within 30 feet for 1 minute (Concentration). As a Bonus Action, move the illusion up to 30 feet (it can be at most 120 feet away). You can cast spells as though from the illusion’s space, and you have Advantage on attacks when both you and the illusion are within 5 feet of the target.');
add('cleric', 'Trickery', 6, 'Channel Divinity: Cloak of Shadows', 'As an action, become Invisible until the end of your next turn. The effect ends early if you attack or cast a spell.');
add('cleric', 'Trickery', 8, 'Divine Strike', 'Once per turn when you hit a creature with a weapon attack, you can deal an extra 1d8 Poison damage. The damage increases to 2d8 at Cleric level 14.');
add('cleric', 'Trickery', 17, 'Improved Duplicity', 'When you use Invoke Duplicity, you can create up to four duplicates instead of one, and as a Bonus Action you can move any number of them up to 30 feet.');

/* Cleric — War Domain ------------------------------------------------------- */

add('cleric', 'War', 1, 'War Domain Spells', 'You always have these spells prepared. Cleric level 1: Divine Favor, Shield of Faith. Level 3: Magic Weapon, Spiritual Weapon. Level 5: Crusader’s Mantle, Spirit Guardians. Level 7: Freedom of Movement, Stoneskin. Level 9: Flame Strike, Hold Monster.');
add('cleric', 'War', 1, 'Bonus Proficiencies', 'You gain proficiency with Martial weapons and Heavy armor.');
add('cleric', 'War', 1, 'War Priest', 'When you take the Attack action, you can make one weapon attack as a Bonus Action. Usable Wisdom modifier times (minimum 1) per Long Rest.');
add('cleric', 'War', 2, 'Channel Divinity: Guided Strike', 'When you make an attack roll, you can use Channel Divinity to gain a +10 bonus to the roll (after seeing the roll, before the DM declares whether it hits or misses).');
add('cleric', 'War', 6, 'Channel Divinity: War God’s Blessing', 'When a creature within 30 feet makes an attack roll, you can use your Reaction and Channel Divinity to grant it a +10 bonus to the roll.');
add('cleric', 'War', 8, 'Divine Strike', 'Once per turn when you hit a creature with a weapon attack, you can deal an extra 1d8 damage of the weapon’s type. The damage increases to 2d8 at Cleric level 14.');
add('cleric', 'War', 17, 'Avatar of Battle', 'You gain Resistance to Bludgeoning, Piercing, and Slashing damage from nonmagical weapons.');

/* Paladin — Oath of the Ancients -------------------------------------------- */

add('paladin', 'Oath of the Ancients', 3, 'Oath of the Ancients Spells', 'You always have these spells prepared. Paladin level 3: Ensnaring Strike, Speak with Animals. Level 5: Moonbeam, Misty Step. Level 9: Plant Growth, Protection from Energy. Level 13: Ice Storm, Stoneskin. Level 17: Commune with Nature, Tree Stride.');
add('paladin', 'Oath of the Ancients', 3, 'Channel Divinity: Nature’s Wrath', 'As an action, a creature within 10 feet of you makes a Strength or Dexterity save or is Restrained by spectral vines. It repeats the save at the end of its turns.');
add('paladin', 'Oath of the Ancients', 3, 'Channel Divinity: Turn the Faithless', 'As an action, each Fey or Fiend within 30 feet that can hear you makes a Wisdom save or is Turned for 1 minute. While Turned, its true form is revealed.');
add('paladin', 'Oath of the Ancients', 7, 'Aura of Warding', 'You and friendly creatures within 10 feet of you (30 feet at Paladin level 18) have Resistance to damage from spells.');
add('paladin', 'Oath of the Ancients', 15, 'Undying Sentinel', 'Once per Long Rest, when you are reduced to 0 Hit Points and not killed outright, you drop to 1 Hit Point instead. You suffer no drawbacks of old age and can’t be aged magically.');
add('paladin', 'Oath of the Ancients', 20, 'Elder Champion', 'As an action (once per Long Rest), transform for 1 minute: you regain 10 Hit Points at the start of each of your turns; you can cast 1-action Paladin spells as a Bonus Action; enemies within 10 feet of you have Disadvantage on saves against your Paladin spells and Channel Divinity.');

/* Paladin — Oath of Vengeance ----------------------------------------------- */

add('paladin', 'Oath of Vengeance', 3, 'Oath of Vengeance Spells', 'You always have these spells prepared. Paladin level 3: Bane, Hunter’s Mark. Level 5: Hold Person, Misty Step. Level 9: Haste, Protection from Energy. Level 13: Banishment, Dimension Door. Level 17: Hold Monster, Scrying.');
add('paladin', 'Oath of Vengeance', 3, 'Channel Divinity: Abjure Enemy', 'As an action, choose one creature within 60 feet; it makes a Wisdom save (Fiends and Undead have Disadvantage). On a failure, it is Frightened for 1 minute (or until it takes damage) and its Speed is 0. On a success, its Speed is halved for 1 minute (or until it takes damage).');
add('paladin', 'Oath of Vengeance', 3, 'Channel Divinity: Vow of Enmity', 'As a Bonus Action, choose a creature within 10 feet of you. You gain Advantage on attack rolls against it for 1 minute (or until it drops to 0 Hit Points or falls Unconscious).');
add('paladin', 'Oath of Vengeance', 7, 'Relentless Avenger', 'When you hit a creature with an Opportunity Attack, you can move up to half your Speed immediately after as part of the same Reaction without provoking Opportunity Attacks.');
add('paladin', 'Oath of Vengeance', 15, 'Soul of Vengeance', 'When a creature under your Vow of Enmity makes an attack, you can use your Reaction to make a melee weapon attack against it if it is within reach.');
add('paladin', 'Oath of Vengeance', 20, 'Avenging Angel', 'As an action (once per Long Rest), transform for 1 hour: you gain a flying Speed of 60 feet and a 30-foot aura of menace. Enemies that enter the aura or start their turn there make a Wisdom save or become Frightened for 1 minute; attacks against Frightened creatures have Advantage.');

/* Druid — Circle of the Moon ------------------------------------------------ */

add('druid', 'Circle of the Moon', 2, 'Combat Wild Shape', 'You can use Wild Shape on your turn as a Bonus Action rather than as an action. While transformed, you can use a Bonus Action to expend one spell slot and regain 1d8 Hit Points per level of the spell slot expended.');
add('druid', 'Circle of the Moon', 2, 'Circle Forms', 'Starting at 2nd level, you can transform into a Beast with a CR as high as 1 (ignoring the Max CR column of Beast Shapes, keeping the other limitations). Starting at 6th level, the maximum CR equals your Druid level divided by 3 (rounded down).');
add('druid', 'Circle of the Moon', 6, 'Primal Strike', 'Your attacks in Beast form count as magical for the purpose of overcoming Resistance and Immunity to nonmagical attacks and damage.');
add('druid', 'Circle of the Moon', 10, 'Elemental Wild Shape', 'You can expend two uses of Wild Shape at the same time to transform into an Air Elemental, Earth Elemental, Fire Elemental, or Water Elemental.');
add('druid', 'Circle of the Moon', 14, 'Thousand Forms', 'You can cast Alter Self at will.');

/* Fighter — Battle Master --------------------------------------------------- */

add('fighter', 'Battle Master', 3, 'Student of War', 'You gain proficiency with one type of Artisan’s Tools of your choice.');
add('fighter', 'Battle Master', 3, 'Combat Superiority', 'Maneuvers: you learn three maneuvers of your choice. You can use only one maneuver per attack. You learn two additional maneuvers at Fighter levels 7, 10, and 15, and you can replace one maneuver you know each time. Superiority Dice: you have four d8s; a die is expended when you use it, and you regain all expended dice when you finish a Short or Long Rest. You gain another die at Fighter level 7 and one more at level 15. Maneuver Save DC = 8 + your Proficiency Bonus + your Strength or Dexterity modifier (your choice).');
add('fighter', 'Battle Master', 3, 'Maneuvers', 'Ambush (add a die to a Stealth check or Initiative roll). Bait and Switch (switch places with a willing creature within 5 feet; roll a die and add it to your or its AC until the start of your next turn). Brace (Reaction when a creature enters your reach: make one melee attack, adding the die to damage on a hit). Commander’s Strike (forgo one attack and use a Bonus Action so an ally can use its Reaction to make one weapon attack, adding the die to damage). Commanding Presence (add a die to a Charisma check). Disarming Attack (on a weapon hit, add the die to damage; Strength save or drop a held item). Distracting Strike (on a hit, add the die to damage; the next attack by another attacker has Advantage). Evasive Footwork (when you move, add the die to AC until you stop moving). Feinting Attack (Bonus Action feint against a creature within 5 feet: Advantage on your next attack against it this turn, adding the die to damage on a hit). Goading Attack (on a hit, add the die to damage; Wisdom save or Disadvantage on attacks against targets other than you until the end of your next turn). Grappling Strike (immediately after a melee hit, expend a die to grapple as a Bonus Action, adding the die to your Athletics check). Lunging Attack (on a melee attack, add the die to damage and increase your reach by 5 feet). Maneuvering Attack (on a hit, add the die to damage; an ally can use its Reaction to move half its Speed without provoking Opportunity Attacks from the target). Menacing Attack (on a hit, add the die to damage; Wisdom save or Frightened until the end of your next turn). Parry (Reaction when damaged by a melee attack: reduce damage by the die roll + Dexterity modifier). Precision Attack (when you make a weapon attack roll, add the die to the roll before or after rolling). Pushing Attack (on a hit, add the die to damage; a Large or smaller target makes a Strength save or is pushed up to 15 feet). Rally (Bonus Action: an ally gains Temporary Hit Points equal to the die + your Charisma modifier). Riposte (Reaction when missed by a melee attack: make a melee attack, adding the die to damage on a hit). Sweeping Attack (on a melee hit, another creature within 5 feet of the target and in reach takes the die roll if the original attack roll would hit it). Tactical Assessment (add a die to an Intelligence or Wisdom check). Trip Attack (on a hit, add the die to damage; a Large or smaller target makes a Strength save or is knocked Prone).');
add('fighter', 'Battle Master', 7, 'Know Your Enemy', 'If you spend at least 1 minute observing or interacting with another creature outside combat, the DM tells you if the creature is your equal, superior, or inferior in regard to two of these characteristics of your choice: Strength score, Dexterity score, Constitution score, Armor Class, current Hit Points, total class levels, or Fighter class levels.');
add('fighter', 'Battle Master', 10, 'Improved Combat Superiority (d10)', 'Your Superiority Dice turn into d10s.');
add('fighter', 'Battle Master', 15, 'Relentless', 'When you roll Initiative and have no Superiority Dice remaining, you regain 1 Superiority Die.');
add('fighter', 'Battle Master', 18, 'Improved Combat Superiority (d12)', 'Your Superiority Dice turn into d12s.');

/* Fighter — Eldritch Knight ------------------------------------------------ */

add('fighter', 'Eldritch Knight', 3, 'Spellcasting', 'Cantrips: you learn two Wizard cantrips of your choice (one more at Fighter level 10). Spell Slots: you regain all expended spell slots on a Long Rest. Spells Known: you know three level 1 Wizard spells, two of which must be Abjuration or Evocation. New spells must be Abjuration or Evocation, except at Fighter levels 8, 14, and 20, which can be from any school. Intelligence is your spellcasting ability. Spell save DC = 8 + your Proficiency Bonus + your Intelligence modifier. Spell attack modifier = your Proficiency Bonus + your Intelligence modifier.');
add('fighter', 'Eldritch Knight', 3, 'Weapon Bond', 'You perform a 1-hour ritual (which can be during a Short Rest) to bond with a weapon, up to two bonded weapons. You can’t be disarmed of them unless you have the Incapacitated condition. You can summon one bonded weapon to your hand as a Bonus Action if it is on the same plane of existence.');
add('fighter', 'Eldritch Knight', 7, 'War Magic', 'When you use your action to cast a cantrip, you can make one weapon attack as a Bonus Action.');
add('fighter', 'Eldritch Knight', 10, 'Eldritch Strike', 'When you hit a creature with a weapon attack, it has Disadvantage on the next saving throw it makes against a spell you cast before the end of your next turn.');
add('fighter', 'Eldritch Knight', 15, 'Arcane Charge', 'When you use your Action Surge, you can teleport up to 30 feet to an unoccupied space you can see, before or after the additional action.');
add('fighter', 'Eldritch Knight', 18, 'Improved War Magic', 'When you use your action to cast a spell, you can make one weapon attack as a Bonus Action.');

/* Ranger — Beast Master ----------------------------------------------------- */

add('ranger', 'Beast Master', 3, 'Ranger’s Companion', 'You gain a Beast companion no larger than Medium with a CR of 1/4 or lower. Add your Proficiency Bonus to the beast’s AC, attack rolls, damage rolls, and any saving throws and skills it is proficient in. Its Hit Point maximum equals its normal maximum or four times your Ranger level, whichever is higher. It takes its turn on your initiative. You can verbally command it where to move (no action required) and use your action to command it to take the Attack, Dash, Disengage, or Help action (otherwise it Dodges). Once you have Extra Attack, you can make one weapon attack yourself when you command it to Attack. If it dies, you can bond with a new beast over 8 hours.');
add('ranger', 'Beast Master', 7, 'Exceptional Training', 'On any turn when your beast companion doesn’t attack, you can use a Bonus Action to command it to take the Dash, Disengage, or Help action. Its attacks now count as magical for the purpose of overcoming Resistance and Immunity to nonmagical attacks and damage.');
add('ranger', 'Beast Master', 11, 'Bestial Fury', 'When you command your beast companion to take the Attack action, the beast can make two attacks, or take the Multiattack action if it has one.');
add('ranger', 'Beast Master', 15, 'Share Spells', 'When you cast a spell targeting yourself, you can also affect your beast companion with the spell if the beast is within 30 feet of you.');

/* Rogue — Arcane Trickster -------------------------------------------------- */

add('rogue', 'Arcane Trickster', 3, 'Spellcasting', 'Cantrips: you learn three cantrips: Mage Hand and two other cantrips of your choice from the Wizard spell list. You learn another Wizard cantrip at Rogue level 10. Spell Slots: regain all expended spell slots on a Long Rest. Spells Known: you know three level 1 Wizard spells, two of which must be Enchantment or Illusion. New spells must be Enchantment or Illusion, except at Rogue levels 8, 14, and 20, which can be from any school. Whenever you gain a Rogue level, you can replace one spell you know with another Wizard spell. Intelligence is your spellcasting ability. Spell save DC = 8 + your Proficiency Bonus + your Intelligence modifier. Spell attack modifier = your Proficiency Bonus + your Intelligence modifier.');
add('rogue', 'Arcane Trickster', 3, 'Mage Hand Legerdemain', 'When you cast Mage Hand, you can make the spectral hand Invisible, and you can perform these additional tasks with it: stow one object the hand is holding in a container worn or carried by another creature; retrieve an object in a container worn or carried by another creature; use Thieves’ Tools to pick locks and disarm traps at range. You can perform one of these tasks without being noticed if you succeed on a Dexterity (Sleight of Hand) check contested by the creature’s Wisdom (Perception) check. In addition, you can use the Bonus Action granted by your Cunning Action to control the hand.');
add('rogue', 'Arcane Trickster', 9, 'Magical Ambush', 'If you are hidden from a creature when you cast a spell on it, the creature has Disadvantage on any saving throw it makes against the spell this turn.');
add('rogue', 'Arcane Trickster', 13, 'Versatile Trickster', 'As a Bonus Action on your turn, you can designate a creature within 5 feet of the spectral hand created by Mage Hand. Doing so gives you Advantage on attack rolls against that creature until the end of the turn.');
add('rogue', 'Arcane Trickster', 17, 'Spell Thief', 'Immediately after a creature casts a spell that targets you or includes you in its area of effect, you can use your Reaction to force the caster to make a saving throw with its spellcasting ability modifier (DC equals your spell save DC). On a failure, you negate the spell’s effect against you, and you steal the spell’s knowledge if it is at least level 1 and a level you can cast (it needn’t be a Wizard spell). For the next 8 hours, you know the spell and can cast it using your spell slots, and the caster can’t cast it. Once per Long Rest.');

/* Rogue — Assassin ---------------------------------------------------------- */

add('rogue', 'Assassin', 3, 'Bonus Proficiencies', 'You gain proficiency with the Disguise Kit and the Poisoner’s Kit.');
add('rogue', 'Assassin', 3, 'Assassinate', 'You have Advantage on attack rolls against any creature that hasn’t taken a turn in the combat yet. In addition, any hit you score against a creature that is surprised is a critical hit.');
add('rogue', 'Assassin', 9, 'Infiltration Expertise', 'You can unfailingly create false identities for yourself. You must spend seven days and 25 gp to establish the history, profession, and affiliations for an identity. You can’t establish an identity that belongs to someone else. Thereafter, if you adopt the identity as a disguise, other creatures believe you to be that person until given an obvious reason not to.');
add('rogue', 'Assassin', 13, 'Impostor', 'You gain the ability to unerringly mimic another person’s speech, writing, and behavior. You must spend at least three hours studying these components. Your ruse is indiscernible to the casual observer. If a wary creature suspects something is amiss, you have Advantage on any Charisma (Deception) check you make to avoid detection.');
add('rogue', 'Assassin', 17, 'Death Strike', 'When you attack and hit a creature that is surprised, it must make a Constitution save (DC 8 + your Dexterity modifier + your Proficiency Bonus). On a failure, double the damage of your attack against the creature.');

/* Monk — Way of Shadow ------------------------------------------------------ */

add('monk', 'Way of Shadow', 3, 'Shadow Arts', 'You can spend 2 ki points as an action to cast Darkness, Darkvision, Pass without Trace, or Silence without Material components. You also learn the Minor Illusion cantrip.');
add('monk', 'Way of Shadow', 6, 'Shadow Step', 'While in Dim Light or Darkness, you can use a Bonus Action to teleport up to 60 feet to an unoccupied space you can see that is also in Dim Light or Darkness. You then have Advantage on your first melee attack before the end of the turn.');
add('monk', 'Way of Shadow', 11, 'Cloak of Shadows', 'While in Dim Light or Darkness, you can use your action to become Invisible. You remain Invisible until you make an attack, cast a spell, or enter Bright Light.');
add('monk', 'Way of Shadow', 17, 'Opportunist', 'Whenever a creature within 5 feet of you is hit by an attack made by a creature other than you, you can use your Reaction to make a melee attack against that creature.');

/* Monk — Way of the Four Elements ------------------------------------------- */

add('monk', 'Way of the Four Elements', 3, 'Disciple of the Elements', 'You learn the Elemental Attunement discipline and one other elemental discipline of your choice. You learn one additional discipline at Monk levels 6, 11, and 17 (you can replace one each time). Casting Elemental Spells: you need no Material components. Starting at 5th level, you can spend extra ki points to cast a discipline’s spell at a higher level (+1 spell level per extra ki point); the maximum ki points you can spend on a spell is 3 at Monk levels 5–8, 4 at 9–12, 5 at 13–16, and 6 at 17–20.');

/* Sorcerer — Wild Magic ----------------------------------------------------- */

add('sorcerer', 'Wild Magic', 1, 'Wild Magic Surge', 'Immediately after you cast a level 1+ Sorcerer spell, the DM can have you roll a d20. On a 1, roll on the Wild Magic Surge table. Once per turn; Wild Magic spells ignore Metamagic and Concentration.');
add('sorcerer', 'Wild Magic', 1, 'Tides of Chaos', 'You gain Advantage on one attack roll, ability check, or saving throw (once per Long Rest). Before you regain it, the DM can have you roll on the Wild Magic Surge table after you cast a level 1+ Sorcerer spell, immediately restoring Tides of Chaos.');
add('sorcerer', 'Wild Magic', 6, 'Bend Luck', 'When another creature you can see makes an attack roll, ability check, or saving throw, you can use your Reaction and spend 2 Sorcery Points to roll 1d4 and apply it as a bonus or penalty to the roll (after the roll, before its effects).');
add('sorcerer', 'Wild Magic', 14, 'Controlled Chaos', 'Whenever you roll on the Wild Magic Surge table, you can roll twice and use either number.');
add('sorcerer', 'Wild Magic', 18, 'Spell Bombardment', 'Once per turn when you roll damage for a spell and any die rolls its maximum number, you can choose one of those dice, roll it again, and add the roll to the damage.');

/* Warlock — The Archfey ----------------------------------------------------- */

add('warlock', 'The Archfey', 1, 'Expanded Spell List', 'The Archfey lets you choose from an expanded list of spells when you learn a Warlock spell. Spell level 1: Faerie Fire, Sleep. Level 2: Calm Emotions, Phantasmal Force. Level 3: Blink, Plant Growth. Level 4: Dominate Beast, Greater Invisibility. Level 5: Dominate Person, Seeming.');
add('warlock', 'The Archfey', 1, 'Fey Presence', 'As an action (once per Short or Long Rest), each creature in a 10-foot cube originating from you makes a Wisdom save or is Charmed or Frightened by you (your choice) until the end of your next turn.');
add('warlock', 'The Archfey', 6, 'Misty Escape', 'When you take damage (once per Short or Long Rest), you can use your Reaction to turn Invisible and teleport up to 60 feet to an unoccupied space you can see. You remain Invisible until the start of your next turn or until you attack or cast a spell.');
add('warlock', 'The Archfey', 10, 'Beguiling Defenses', 'You are immune to being Charmed. When a creature tries to charm you, you can use your Reaction to turn the charm back on it for 1 minute (or until it takes damage).');
add('warlock', 'The Archfey', 14, 'Dark Delirium', 'As an action (once per Short or Long Rest), choose one creature within 60 feet; it makes a Wisdom save or is Charmed or Frightened by you (your choice) for 1 minute while you maintain Concentration (the effect ends early if the creature takes damage).');

/* Warlock — The Great Old One ----------------------------------------------- */

add('warlock', 'The Great Old One', 1, 'Expanded Spell List', 'The Great Old One lets you choose from an expanded list of spells when you learn a Warlock spell. Spell level 1: Dissonant Whispers, Tasha’s Hideous Laughter. Level 2: Detect Thoughts, Phantasmal Force. Level 3: Clairvoyance, Sending. Level 4: Dominate Beast, Evard’s Black Tentacles. Level 5: Dominate Person, Telekinesis.');
add('warlock', 'The Great Old One', 1, 'Awakened Mind', 'You can communicate telepathically with any creature you can see within 30 feet of you. The creature must understand at least one language for you to communicate with it.');
add('warlock', 'The Great Old One', 6, 'Entropic Ward', 'When you are attacked (once per Short or Long Rest), you can use your Reaction to impose Disadvantage on the attack roll. If the attack misses, your next attack roll against that creature before the end of your next turn has Advantage.');
add('warlock', 'The Great Old One', 10, 'Thought Shield', 'Your thoughts can’t be read by any means unless you allow it. You have Resistance to Psychic damage, and when a creature deals Psychic damage to you, it takes the same amount of Psychic damage.');
add('warlock', 'The Great Old One', 14, 'Create Thrall', 'As an action, touch an Incapacitated humanoid to charm it until Remove Curse is cast on it, the Charmed condition is removed, or you use this feature again. You can communicate telepathically with the charmed creature as long as you are on the same plane of existence.');

/* Wizard — 8 Arcane Traditions ---------------------------------------------- */

add('wizard', 'School of Abjuration', 2, 'Abjuration Savant', 'The gold and time you must spend to copy an Abjuration spell into your spellbook is halved.');
add('wizard', 'School of Abjuration', 2, 'Arcane Ward', 'When you cast a level 1+ Abjuration spell, you create a magical ward that lasts until you finish a Long Rest, with Hit Points equal to 2 × your Wizard level + your Intelligence modifier. The ward takes damage before you. When it has 0 Hit Points, casting a level 1+ Abjuration spell restores Hit Points to it equal to 2 × the spell’s level.');
add('wizard', 'School of Abjuration', 6, 'Projected Ward', 'When a creature within 30 feet of you takes damage, you can use your Reaction to have your Arcane Ward absorb that damage instead.');
add('wizard', 'School of Abjuration', 10, 'Improved Abjuration', 'When you make an ability check as part of casting an Abjuration spell (such as Counterspell or Dispel Magic), you add your Proficiency Bonus to the check.');
add('wizard', 'School of Abjuration', 14, 'Spell Resistance', 'You have Advantage on saving throws against spells, and Resistance to the damage of spells.');

add('wizard', 'School of Conjuration', 2, 'Conjuration Savant', 'The gold and time you must spend to copy a Conjuration spell into your spellbook is halved.');
add('wizard', 'School of Conjuration', 2, 'Minor Conjuration', 'As an action, conjure an inanimate, nonmagical object you have seen (at most 3 feet on a side and 10 pounds) within 10 feet. It radiates Dim Light 5 feet and vanishes after 1 hour, when you use this feature again, or if it takes or deals damage.');
add('wizard', 'School of Conjuration', 6, 'Benign Transposition', 'As an action, teleport up to 30 feet to an unoccupied space you can see, or choose a willing Small or Medium creature within 30 feet and swap places with it. You regain use of this feature on a Long Rest or by casting a level 1+ Conjuration spell.');
add('wizard', 'School of Conjuration', 10, 'Focused Conjuration', 'While you concentrate on a Conjuration spell, your Concentration can’t be broken by taking damage.');
add('wizard', 'School of Conjuration', 14, 'Durable Summons', 'Any creature you summon or create with a Conjuration spell has 30 Temporary Hit Points.');

add('wizard', 'School of Divination', 2, 'Divination Savant', 'The gold and time you must spend to copy a Divination spell into your spellbook is halved.');
add('wizard', 'School of Divination', 2, 'Portent', 'After a Long Rest, roll two d20s and record the numbers. Before you or a creature you can see makes an attack roll, saving throw, or ability check, you can replace that roll with one of these rolls (once per turn; each die can be used only once).');
add('wizard', 'School of Divination', 6, 'Expert Divination', 'When you cast a level 2+ Divination spell using a spell slot, you regain one expended spell slot of a lower level (maximum level 5).');
add('wizard', 'School of Divination', 10, 'The Third Eye', 'As an action (once per Short or Long Rest), gain one benefit until you have the Incapacitated condition or finish a rest: Darkvision 60 feet, Ethereal Sight 60 feet, Greater Comprehension (read any language), or See Invisibility 10 feet.');
add('wizard', 'School of Divination', 14, 'Greater Portent', 'You roll three d20s for Portent instead of two.');

add('wizard', 'School of Enchantment', 2, 'Enchantment Savant', 'The gold and time you must spend to copy an Enchantment spell into your spellbook is halved.');
add('wizard', 'School of Enchantment', 2, 'Hypnotic Gaze', 'As an action, choose a creature within 5 feet; it makes a Wisdom save or is Charmed by you, its Speed is 0, and it has the Incapacitated condition until the end of your next turn. You can use your action on later turns to maintain the effect.');
add('wizard', 'School of Enchantment', 6, 'Instinctive Charm', 'When a creature within 30 feet makes an attack roll against you, you can use your Reaction to divert the attack to the closest other creature within range (Wisdom save to resist).');
add('wizard', 'School of Enchantment', 10, 'Split Enchantment', 'When you cast a level 1+ Enchantment spell that targets only one creature, you can have it target a second creature.');
add('wizard', 'School of Enchantment', 14, 'Alter Memories', 'When you charm a creature with an Enchantment spell, you can make one creature unaware of being charmed. Once before the charm ends, you can use your action to make it forget 1 + your Charisma modifier hours (minimum 1) of the charm (Intelligence save to resist).');

add('wizard', 'School of Illusion', 2, 'Illusion Savant', 'The gold and time you must spend to copy an Illusion spell into your spellbook is halved.');
add('wizard', 'School of Illusion', 2, 'Improved Minor Illusion', 'You learn Minor Illusion (or another Wizard cantrip if you already know it). You can create both a sound and an image with a single casting of Minor Illusion.');
add('wizard', 'School of Illusion', 6, 'Malleable Illusions', 'When you cast an Illusion spell with a duration of 1 minute or longer, you can use your action to change the nature of that illusion (within its normal parameters) while you can see it.');
add('wizard', 'School of Illusion', 10, 'Illusory Self', 'When a creature makes an attack roll against you, you can use your Reaction to interpose an illusory duplicate, causing the attack to automatically miss. Once per Short or Long Rest.');
add('wizard', 'School of Illusion', 14, 'Illusory Reality', 'When you cast a level 1+ Illusion spell, you can use a Bonus Action to make one inanimate, nonmagical object that is part of the illusion real for 1 minute. The object can’t deal damage or directly harm anyone.');

add('wizard', 'School of Necromancy', 2, 'Necromancy Savant', 'The gold and time you must spend to copy a Necromancy spell into your spellbook is halved.');
add('wizard', 'School of Necromancy', 2, 'Grim Harvest', 'Once per turn when you kill one or more creatures with a level 1+ spell (not Constructs or Undead), you regain Hit Points equal to 2 × the spell’s level, or 3 × the spell’s level if it is a Necromancy spell.');
add('wizard', 'School of Necromancy', 6, 'Undead Thralls', 'You add Animate Dead to your spellbook if it isn’t there. When you cast it, you can target one additional corpse or pile of bones. Undead you create with Necromancy spells gain +your Wizard level to their Hit Point maximum and add your Proficiency Bonus to their weapon damage rolls.');
add('wizard', 'School of Necromancy', 10, 'Inured to Undeath', 'You have Resistance to Necrotic damage, and your Hit Point maximum can’t be reduced.');
add('wizard', 'School of Necromancy', 14, 'Command Undead', 'As an action, choose one Undead within 60 feet; it makes a Charisma save (it has Advantage if it has Intelligence 8 or higher). On a failure, it becomes friendly to you and obeys your commands (if it has Intelligence 12 or higher, it repeats the save every hour).');

add('wizard', 'School of Transmutation', 2, 'Transmutation Savant', 'The gold and time you must spend to copy a Transmutation spell into your spellbook is halved.');
add('wizard', 'School of Transmutation', 2, 'Minor Alchemy', 'You can temporarily alter 1 cubic foot of nonmagical wood, stone (no gems), iron, copper, or silver into another of those materials per 10 minutes spent. The effect lasts 1 hour or until your Concentration ends.');
add('wizard', 'School of Transmutation', 6, 'Transmuter’s Stone', 'You spend 8 hours creating a stone that grants its bearer one benefit: Darkvision 60 feet, +10 feet Speed (while not encumbered), proficiency in Constitution saving throws, or Resistance to Acid, Cold, Fire, Lightning, or Thunder damage. You can change the effect whenever you cast a level 1+ Transmutation spell while holding it.');
add('wizard', 'School of Transmutation', 10, 'Shapechanger', 'You add Polymorph to your spellbook if it isn’t there. Once per Short or Long Rest, you can cast Polymorph without a spell slot targeting only yourself (Beast of CR 1 or lower).');
add('wizard', 'School of Transmutation', 14, 'Master Transmuter', 'As an action, destroy your Transmuter’s Stone (you can’t remake it until a Long Rest) for one effect: Major Transformation (a 5-foot cube of nonmagical wood, stone, iron, copper, or silver into another of those materials), Panacea (cure curses, diseases, and poisons and restore all Hit Points), Restore Life (cast Raise Dead without a spell slot), or Restore Youth (reduce apparent age by 3d10 years, minimum 13).');

export const SUBCLASS_FEATURES_2014: Record<string, Trait[]> = MAP;

