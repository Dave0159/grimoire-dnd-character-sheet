/**
 * Xanathar's Guide to Everything subclass features for PHB 2014
 * (source: `xanathar_s_guide_to_everything_subclasses_2014.md`, 31 subclasses).
 * Each trait carries `subclass` (the option value of the class's subclass choice).
 * The options are marked `expanded: true` so they only show when "5e Expanded Rules"
 * is enabled in the builder settings.
 */
import type { ChoiceOption, Trait } from '../types';

const MAP: Record<string, Trait[]> = {};

/** Extra subclass options per class, added to the class's subclass picker. */
export const XGE_SUBCLASS_OPTIONS_2014: Record<string, ChoiceOption[]> = {
  barbarian: [
    { value: 'Path of the Ancestral Guardian', label: 'Path of the Ancestral Guardian', description: 'Ancestral Protectors, Spirit Shield, Consult the Spirits, Vengeful Ancestors.', expanded: true },
    { value: 'Path of the Storm Herald', label: 'Path of the Storm Herald', description: 'Storm Aura (Desert, Sea, or Tundra), Storm Soul, Shielding Storm, Raging Storm.', expanded: true },
    { value: 'Path of the Zealot', label: 'Path of the Zealot', description: 'Divine Fury, Warrior of the Gods, Fanatical Focus, Zealous Presence.', expanded: true },
  ],
  bard: [
    { value: 'College of Glamour', label: 'College of Glamour', description: 'Mantle of Inspiration, Enthralling Performance, Mantle of Majesty.', expanded: true },
    { value: 'College of Swords', label: 'College of Swords', description: 'Bonus Proficiencies, Fighting Style, Blade Flourish, Extra Attack.', expanded: true },
    { value: 'College of Whispers', label: 'College of Whispers', description: 'Psychic Blades, Words of Terror, Mantle of Whispers, Shadow Lore.', expanded: true },
  ],
  cleric: [
    { value: 'Forge', label: 'Forge Domain', description: 'Forge Domain Spells, Blessing of the Forge, Artisan’s Blessing, Soul of the Forge.', expanded: true },
    { value: 'Grave', label: 'Grave Domain', description: 'Grave Domain Spells, Circle of Mortality, Eyes of the Grave, Path to the Grave.', expanded: true },
  ],
  druid: [
    { value: 'Circle of Dreams', label: 'Circle of Dreams', description: 'Balm of the Summer Court, Hearth of Moonlight and Shadow, Hidden Paths.', expanded: true },
    { value: 'Circle of the Shepherd', label: 'Circle of the Shepherd', description: 'Speech of the Woods, Spirit Totem, Mighty Summoner, Guardian Spirit.', expanded: true },
  ],
  fighter: [
    { value: 'Arcane Archer', label: 'Arcane Archer', description: 'Arcane Archer Lore, Arcane Shot, Magic Arrow, Curving Shot.', expanded: true },
    { value: 'Cavalier', label: 'Cavalier', description: 'Born to the Saddle, Unwavering Mark, Warding Maneuver, Hold the Line.', expanded: true },
    { value: 'Samurai', label: 'Samurai', description: 'Fighting Spirit, Elegant Courtier, Tireless Spirit, Rapid Strike.', expanded: true },
  ],
  monk: [
    { value: 'Way of the Drunken Master', label: 'Way of the Drunken Master', description: 'Drunken Technique, Tipsy Sway, Drunkard’s Luck, Intoxicated Frenzy.', expanded: true },
    { value: 'Way of the Kensei', label: 'Way of the Kensei', description: 'Path of the Kensei, One with the Blade, Sharpen the Blade, Unerring Accuracy.', expanded: true },
    { value: 'Way of the Sun Soul', label: 'Way of the Sun Soul', description: 'Radiant Sun Bolt, Searing Arc Strike, Searing Sunburst, Sun Shield.', expanded: true },
  ],
  paladin: [
    { value: 'Oath of Conquest', label: 'Oath of Conquest', description: 'Oath Spells, Conquering Presence, Aura of Conquest, Scornful Rebuke.', expanded: true },
    { value: 'Oath of Redemption', label: 'Oath of Redemption', description: 'Oath Spells, Emissary of Peace, Aura of the Guardian, Protective Spirit.', expanded: true },
  ],
  ranger: [
    { value: 'Gloom Stalker', label: 'Gloom Stalker', description: 'Gloom Stalker Magic, Dread Ambusher, Umbral Sight, Stalker’s Flurry.', expanded: true },
    { value: 'Horizon Walker', label: 'Horizon Walker', description: 'Horizon Walker Magic, Detect Portal, Planar Warrior, Ethereal Step.', expanded: true },
    { value: 'Monster Slayer', label: 'Monster Slayer', description: 'Monster Slayer Magic, Hunter’s Sense, Slayer’s Prey, Supernatural Defense.', expanded: true },
  ],
  rogue: [
    { value: 'Inquisitive', label: 'Inquisitive', description: 'Ear for Deceit, Eye for Detail, Insightful Fighting, Eye for Weakness.', expanded: true },
    { value: 'Mastermind', label: 'Mastermind', description: 'Master of Intrigue, Master of Tactics, Misdirection, Soul of Deceit.', expanded: true },
    { value: 'Scout', label: 'Scout', description: 'Skirmisher, Survivalist, Superior Mobility, Ambush Master.', expanded: true },
    { value: 'Swashbuckler', label: 'Swashbuckler', description: 'Fancy Footwork, Rakish Audacity, Panache, Master Duelist.', expanded: true },
  ],
  sorcerer: [
    { value: 'Divine Soul', label: 'Divine Soul', description: 'Divine Magic, Favored by the Gods, Empowered Healing, Unearthly Recovery.', expanded: true },
    { value: 'Shadow Magic', label: 'Shadow Magic', description: 'Eyes of the Dark, Strength of the Grave, Hound of Ill Omen, Shadow Walk.', expanded: true },
    { value: 'Storm Sorcery', label: 'Storm Sorcery', description: 'Wind Speaker, Tempestuous Magic, Heart of the Storm, Wind Soul.', expanded: true },
  ],
  warlock: [
    { value: 'The Celestial', label: 'The Celestial', description: 'Bonus Cantrips, Healing Light, Radiant Soul, Celestial Resilience.', expanded: true },
    { value: 'The Hexblade', label: 'The Hexblade', description: 'Hexblade’s Curse, Hex Warrior, Accursed Specter, Armor of Hexes.', expanded: true },
  ],
  wizard: [
    { value: 'War Magic', label: 'War Magic', description: 'Arcane Deflection, Tactical Wit, Power Surge, Durable Magic, Deflecting Shroud.', expanded: true },
  ],
};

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
  const base = `xge-${slug(subclass)}-${level}-${slug(name)}`;
  const id = list.some((trait) => trait.id === base) ? `${base}-${list.length}` : base;
  list.push({ id, name, description, level, subclass });
}

/* Barbarian ----------------------------------------------------------------- */

add('barbarian', 'Path of the Ancestral Guardian', 3, 'Ancestral Protectors', 'Starting when you choose this path at 3rd level, spectral warriors appear when you enter your Rage. While raging, the first creature you hit with an attack on your turn becomes the target of the warriors. Until the start of your next turn, that target has disadvantage on attack rolls that aren’t against you, and when it hits a creature other than you with an attack, that creature has resistance to the damage dealt. The effect ends early if your Rage ends.');
add('barbarian', 'Path of the Ancestral Guardian', 6, 'Spirit Shield', 'While raging, if another creature you can see within 30 feet of you takes damage, you can use your Reaction to reduce that damage by 2d6. The reduction increases to 3d6 at 10th level and 4d6 at 14th level.');
add('barbarian', 'Path of the Ancestral Guardian', 10, 'Consult the Spirits', 'You can cast Augury or Clairvoyance without a spell slot or material components. Rather than creating a sensor, Clairvoyance invisibly summons one of your ancestral spirits to the chosen location. Wisdom is your spellcasting ability for these spells. After you cast either spell this way, you can’t use this feature again until you finish a short or long rest.');
add('barbarian', 'Path of the Ancestral Guardian', 14, 'Vengeful Ancestors', 'When you use your Spirit Shield to reduce the damage of an attack, the attacker takes Force damage equal to the damage prevented.');

add('barbarian', 'Path of the Storm Herald', 3, 'Storm Aura', 'While raging, you emanate a stormy, magical aura in a 10-foot radius (not through total cover). The effect activates when you enter your Rage and can be activated again on each of your turns as a Bonus Action. Choose Desert, Sea, or Tundra; you can change it whenever you gain a level in this class. Save DC = 8 + your Proficiency Bonus + your Constitution modifier. Desert: all other creatures in your aura take 2 Fire damage each (3 at 5th level, 4 at 10th, 5 at 15th, 6 at 20th). Sea: choose one other creature you can see in your aura; it makes a Dexterity save, taking 1d6 Lightning damage on a failure or half on a success (2d6 at 10th level, 3d6 at 15th, 4d6 at 20th). Tundra: each creature of your choice in your aura gains 2 Temporary Hit Points (3 at 5th level, 4 at 10th, 5 at 15th, 6 at 20th).');
add('barbarian', 'Path of the Storm Herald', 6, 'Storm Soul', 'Desert: resistance to Fire damage, you ignore extreme heat, and as an action you can touch a flammable object not worn or carried to set it on fire. Sea: resistance to Lightning damage, you can breathe underwater, and you gain a swimming speed of 30 feet. Tundra: resistance to Cold damage, you ignore extreme cold, and as an action you can touch water to freeze a 5-foot cube for 1 minute (fails if a creature is in the cube).');
add('barbarian', 'Path of the Storm Herald', 10, 'Shielding Storm', 'Each creature of your choice has the damage resistance you gained from Storm Soul while it is in your Storm Aura.');
add('barbarian', 'Path of the Storm Herald', 14, 'Raging Storm', 'Desert: immediately after a creature in your aura hits you with an attack, you can use your Reaction to force it to make a Dexterity save; on a failure it takes Fire damage equal to half your barbarian level. Sea: when you hit a creature in your aura with an attack, you can use your Reaction to force it to make a Strength save; on a failure it is knocked Prone. Tundra: whenever your Storm Aura effect is activated, choose one creature you can see in the aura; it makes a Strength save or its speed is reduced to 0 until the start of your next turn.');

add('barbarian', 'Path of the Zealot', 3, 'Divine Fury', 'While raging, the first creature you hit on each of your turns with a weapon attack takes extra damage equal to 1d6 + half your barbarian level. The extra damage is Necrotic or Radiant; choose the type when you gain this feature.');
add('barbarian', 'Path of the Zealot', 3, 'Warrior of the Gods', 'If a spell with the sole effect of restoring you to life (but not undeath) targets you, the caster doesn’t need material components to cast it.');
add('barbarian', 'Path of the Zealot', 6, 'Fanatical Focus', 'If you fail a saving throw while raging, you can reroll it and must use the new roll. You can use this ability only once per Rage.');
add('barbarian', 'Path of the Zealot', 10, 'Zealous Presence', 'As a Bonus Action, up to ten other creatures of your choice within 60 feet that can hear you gain advantage on attack rolls and saving throws until the start of your next turn. Once per long rest.');
add('barbarian', 'Path of the Zealot', 14, 'Rage Beyond Death', 'While raging, having 0 hit points doesn’t knock you unconscious. You still make death saving throws and suffer the normal effects of taking damage at 0 hit points. If you would die from failing death saving throws, you don’t die until your Rage ends, and only if you still have 0 hit points.');

/* Bard ---------------------------------------------------------------------- */

add('bard', 'College of Glamour', 3, 'Mantle of Inspiration', 'As a Bonus Action, expend one use of Bardic Inspiration and choose up to your Charisma modifier (minimum 1) creatures you can see within 60 feet that can see you. Each gains 5 Temporary Hit Points, increasing to 8 at 5th level, 11 at 10th level, and 14 at 15th level. When a creature gains these Temporary Hit Points, it can immediately use its Reaction to move up to its speed without provoking opportunity attacks.');
add('bard', 'College of Glamour', 3, 'Enthralling Performance', 'Perform for at least 1 minute, then choose up to your Charisma modifier (minimum 1) humanoids within 60 feet that watched and listened to all of it. Each makes a Wisdom save against your spell save DC or is charmed by you for 1 hour; the effect ends on damage, an attack, or seeing allies attacked or damaged. On a success, the target has no hint you tried to charm it. Once per short or long rest.');
add('bard', 'College of Glamour', 6, 'Mantle of Majesty', 'As a Bonus Action, cast Command without a spell slot and take an appearance of unearthly beauty for 1 minute or until your concentration ends. During that time, you can cast Command as a Bonus Action on each of your turns without a spell slot, and creatures charmed by you automatically fail the save against it. Once per long rest.');
add('bard', 'College of Glamour', 14, 'Unbreakable Majesty', 'As a Bonus Action, assume a majestic presence for 1 minute or until incapacitated. The first time each turn a creature tries to attack you, it makes a Charisma save against your spell save DC; on a failure, it can’t attack you this turn and must choose a new target or waste the attack. On a success, it can attack you but has disadvantage on saving throws against your spells on its next turn. Once per short or long rest.');

add('bard', 'College of Swords', 3, 'Bonus Proficiencies', 'You gain proficiency with Medium armor and the scimitar. If you are proficient with a simple or martial melee weapon, you can use it as a spellcasting focus for your Bard spells.');
add('bard', 'College of Swords', 3, 'Fighting Style', 'You adopt a fighting style of your choice: Dueling or Two-Weapon Fighting. You can’t take a Fighting Style option more than once.');
add('bard', 'College of Swords', 3, 'Blade Flourish', 'Whenever you take the Attack action on your turn, your walking speed increases by 10 feet until the end of the turn. If a weapon attack that you make as part of this action hits, you can use one Blade Flourish option (only one per turn). Defensive Flourish: expend one use of Bardic Inspiration to deal extra damage equal to the die roll and add the number rolled to your AC until the start of your next turn. Slashing Flourish: expend one use of Bardic Inspiration to deal extra damage equal to the die roll to the target and any other creature of your choice within 5 feet of you. Mobile Flourish: expend one use of Bardic Inspiration to deal extra damage equal to the die roll and push the target up to 5 + the die roll feet away; you can then use your Reaction to move up to your walking speed to a space within 5 feet of the target.');
add('bard', 'College of Swords', 6, 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.');
add('bard', 'College of Swords', 14, 'Master’s Flourish', 'Whenever you use a Blade Flourish option, you can roll a d6 and use it instead of expending a Bardic Inspiration die.');

add('bard', 'College of Whispers', 3, 'Psychic Blades', 'Once per round on your turn when you hit a creature with a weapon attack, you can expend one use of Bardic Inspiration to deal an extra 2d6 Psychic damage. The damage increases to 3d6 at 5th level, 5d6 at 10th level, and 8d6 at 15th level.');
add('bard', 'College of Whispers', 3, 'Words of Terror', 'If you speak to a humanoid alone for at least 1 minute, at the end of the conversation it makes a Wisdom save against your spell save DC or is frightened of you or a creature of your choice for 1 hour (until attacked, damaged, or seeing allies attacked or damaged). On a success, it has no hint you tried. Once per short or long rest.');
add('bard', 'College of Whispers', 6, 'Mantle of Whispers', 'When a humanoid dies within 30 feet of you, you can capture its shadow as a Reaction (retained until used or a long rest). As an action, transform into a disguise resembling the dead person for 1 hour (or until ended as a Bonus Action), and gain access to general information it would share with a casual acquaintance. Creatures can see through it with a Wisdom (Insight) check against your Charisma (Deception) check with a +5 bonus. Once per short or long rest.');
add('bard', 'College of Whispers', 14, 'Shadow Lore', 'As an action, whisper a phrase to one creature within 30 feet (Wisdom save; it automatically succeeds if you share no language or it can’t hear you). On a failure, it is charmed for 8 hours (or until attacked, damaged, or forced to save). It obeys your commands out of fear that you will reveal its secret, won’t risk its life or fight unless inclined, and grants favors like a close friend. Once per long rest.');

/* Cleric -------------------------------------------------------------------- */

add('cleric', 'Forge', 1, 'Forge Domain Spells', 'You always have these spells prepared. Cleric level 1: Identify, Searing Smite. Level 3: Heat Metal, Magic Weapon. Level 5: Elemental Weapon, Protection from Energy. Level 7: Fabricate, Wall of Fire. Level 9: Animate Objects, Creation.');
add('cleric', 'Forge', 1, 'Bonus Proficiency', 'You gain proficiency with heavy armor and smith’s tools.');
add('cleric', 'Forge', 1, 'Blessing of the Forge', 'At the end of a long rest, touch one nonmagical suit of armor or simple or martial weapon. Until the end of your next long rest or until you die, it becomes a magic item granting +1 to AC (armor) or +1 to attack and damage rolls (weapon). Once per long rest.');
add('cleric', 'Forge', 2, 'Channel Divinity: Artisan’s Blessing', 'Conduct an hour-long ritual (expend one use of Channel Divinity) to craft a nonmagical item containing metal worth up to 100 gp, laying out metal or coins of equal value. You can duplicate a nonmagical metal item such as a key if you possess the original.');
add('cleric', 'Forge', 6, 'Soul of the Forge', 'You have resistance to Fire damage. While wearing heavy armor, you have a +1 bonus to AC.');
add('cleric', 'Forge', 8, 'Divine Strike', 'Once on each of your turns when you hit a creature with a weapon attack, you deal an extra 1d8 Fire damage. The damage increases to 2d8 at 14th level.');
add('cleric', 'Forge', 17, 'Saint of Forge and Fire', 'You have immunity to Fire damage. While wearing heavy armor, you have resistance to Bludgeoning, Piercing, and Slashing damage from nonmagical attacks.');

add('cleric', 'Grave', 1, 'Grave Domain Spells', 'You always have these spells prepared. Cleric level 1: Bane, False Life. Level 3: Gentle Repose, Ray of Enfeeblement. Level 5: Revivify, Vampiric Touch. Level 7: Blight, Death Ward. Level 9: Antilife Shell, Raise Dead.');
add('cleric', 'Grave', 1, 'Circle of Mortality', 'When you roll dice to restore hit points with a spell to a creature at 0 hit points, use the highest number possible for each die. You learn the Spare the Dying cantrip (a bonus cantrip; 30-foot range, cast as a Bonus Action).');
add('cleric', 'Grave', 1, 'Eyes of the Grave', 'As an action, detect the location of any undead within 60 feet (not behind total cover or protected from divination) until the end of your next turn. Usable a number of times equal to your Wisdom modifier (minimum 1) per long rest.');
add('cleric', 'Grave', 2, 'Channel Divinity: Path to the Grave', 'As an action, curse one creature within 30 feet until the end of your next turn. The next time you or an ally hits it with an attack, it has vulnerability to all of that attack’s damage, ending the curse.');
add('cleric', 'Grave', 6, 'Sentinel at Death’s Door', 'As a Reaction when you or a creature you can see within 30 feet suffers a critical hit, turn it into a normal hit. Usable a number of times equal to your Wisdom modifier (minimum 1) per long rest.');
add('cleric', 'Grave', 8, 'Potent Spellcasting', 'You add your Wisdom modifier to the damage you deal with any Cleric cantrip.');
add('cleric', 'Grave', 17, 'Keeper of Souls', 'When an enemy you can see dies within 60 feet, you or one creature within 60 feet regains hit points equal to the enemy’s number of Hit Dice. Usable once per round while you aren’t incapacitated.');

/* Druid --------------------------------------------------------------------- */

add('druid', 'Circle of Dreams', 2, 'Balm of the Summer Court', 'You have a pool of d6s equal to your druid level. As a Bonus Action, choose one creature within 120 feet and spend up to half your druid level in dice. The target regains hit points equal to the total rolled, plus 1 Temporary Hit Point per die spent. You regain all dice on a long rest.');
add('druid', 'Circle of Dreams', 6, 'Hearth of Moonlight and Shadow', 'At the start of a short or long rest, create an invisible 30-foot-radius sphere of magic (blocked by total cover). Allies inside gain +5 to Dexterity (Stealth) and Wisdom (Perception) checks, and open flame light isn’t visible outside. It ends at the end of the rest or when you leave.');
add('druid', 'Circle of Dreams', 10, 'Hidden Paths', 'As a Bonus Action, teleport yourself up to 60 feet. As an action, teleport one willing creature you touch up to 30 feet. Usable a number of times equal to your Wisdom modifier (minimum 1) per long rest.');
add('druid', 'Circle of Dreams', 14, 'Walker in Dreams', 'When you finish a short rest, you can cast Dream (you as messenger), Scrying, or Teleportation Circle (to your last long rest location on the current plane) without a spell slot or material components. Once per long rest.');

add('druid', 'Circle of the Shepherd', 2, 'Speech of the Woods', 'You learn Sylvan. Beasts can understand your speech, and you can decipher their noises and motions.');
add('druid', 'Circle of the Shepherd', 2, 'Spirit Totem', 'As a Bonus Action, summon an incorporeal spirit to a point within 60 feet. It creates a 30-foot radius aura, can move up to 60 feet as a Bonus Action, and lasts 1 minute or until you are incapacitated. Once per short or long rest, or by expending a use of Wild Shape. Bear Spirit: allies in the aura when it appears gain 5 + your druid level Temporary Hit Points and have advantage on Strength checks and saves there. Hawk Spirit: Reaction to grant advantage on an attack roll against a target in the aura; advantage on Wisdom (Perception) checks there. Unicorn Spirit: advantage on checks to detect creatures in the aura; when you cast a spell with a slot that restores hit points, each chosen creature in the aura regains hit points equal to your druid level.');
add('druid', 'Circle of the Shepherd', 6, 'Mighty Summoner', 'Beasts and fey you conjure or create with spells gain +2 hit points per Hit Die, and their natural weapon damage counts as magical.');
add('druid', 'Circle of the Shepherd', 10, 'Guardian Spirit', 'When a beast or fey you summoned or created with a spell ends its turn in your Spirit Totem aura, it regains hit points equal to half your druid level.');
add('druid', 'Circle of the Shepherd', 14, 'Faithful Summons', 'If you are reduced to 0 hit points or incapacitated against your will, you immediately cast Conjure Animals as a 9th-level spell (four beasts of CR 2 or lower, no concentration, 1 hour). Once per long rest.');

/* Fighter ------------------------------------------------------------------- */

add('fighter', 'Arcane Archer', 3, 'Arcane Archer Lore', 'You gain proficiency in Arcana or Nature, and you learn Druidcraft or Prestidigitation.');
add('fighter', 'Arcane Archer', 3, 'Arcane Shot', 'You learn two Arcane Shots of your choice, and another at 7th, 10th, 15th, and 18th level. Save DC = 8 + your Proficiency Bonus + your Intelligence modifier. You can apply a shot once per turn when firing a shortbow or longbow arrow; you have 2 uses per short or long rest. Banishing Arrow: Charisma save or banished to the Feywild (speed 0, incapacitated) until the end of its next turn; at 18th level it deals 2d6 Force damage on hit. Beguiling Arrow: extra 2d6 Psychic damage (4d6 at 18th); Wisdom save or charmed by an ally within 30 feet until the start of your next turn. Bursting Arrow: the target and creatures within 10 feet take 2d6 Force damage (4d6 at 18th). Enfeebling Arrow: extra 2d6 Necrotic damage (4d6 at 18th); Constitution save or weapon attack damage is halved until the start of your next turn. Grasping Arrow: extra 2d6 Poison damage (4d6 at 18th), speed reduced by 10 feet, and 2d6 Slashing damage (4d6 at 18th) the first time each turn it moves 1+ foot without teleporting; a Strength (Athletics) check against the DC removes the brambles (lasts 1 minute). Piercing Arrow: a 1-foot-wide, 30-foot-long line (ignores cover); Dexterity save, full arrow damage plus 1d6 Piercing (2d6 at 18th), half on a success. Seeking Arrow: choose a creature you saw in the past minute (ignores half and three-quarters cover); Dexterity save, full arrow damage plus 1d6 Force (2d6 at 18th) and you learn its location, half on a success. Shadow Arrow: extra 2d6 Psychic damage (4d6 at 18th); Wisdom save or blinded beyond 5 feet until the start of your next turn.');
add('fighter', 'Arcane Archer', 7, 'Magic Arrow', 'Nonmagical arrows fired from a shortbow or longbow count as magical for overcoming resistance and immunity.');
add('fighter', 'Arcane Archer', 7, 'Curving Shot', 'When you miss with a magic arrow, you can use a Bonus Action to reroll the attack against a different target within 60 feet of the original target.');
add('fighter', 'Arcane Archer', 15, 'Ever-Ready Shot', 'If you roll initiative with no Arcane Shot uses left, you regain one use.');

add('fighter', 'Cavalier', 3, 'Bonus Proficiency', 'You gain proficiency in one of these skills: Animal Handling, History, Insight, Performance, or Persuasion (or you learn one language).');
add('fighter', 'Cavalier', 3, 'Born to the Saddle', 'You have advantage on saves to avoid falling off your mount. You land on your feet from falls of 10 feet or less. Mounting or dismounting costs 5 feet of movement.');
add('fighter', 'Cavalier', 3, 'Unwavering Mark', 'When you hit with a melee weapon attack, you can mark the target until the end of your next turn. Within 5 feet of you, it has disadvantage on attacks that don’t target you. If it damages someone else, you can make a special melee attack against it as a Bonus Action on your next turn with advantage and extra damage equal to half your fighter level. You can do this a number of times equal to your Strength modifier (minimum 1) per long rest.');
add('fighter', 'Cavalier', 7, 'Warding Maneuver', 'As a Reaction when you or a creature within 5 feet is hit while you wield a melee weapon or shield: roll 1d8 and add it to the target’s AC. If the attack still hits, the target has resistance to that attack’s damage. Usable a number of times equal to your Constitution modifier (minimum 1) per long rest.');
add('fighter', 'Cavalier', 10, 'Hold the Line', 'Creatures provoke opportunity attacks when they move 5 feet or more within your reach. When you hit with such an attack, their speed becomes 0 until the end of the turn.');
add('fighter', 'Cavalier', 15, 'Ferocious Charger', 'If you move at least 10 feet straight toward a target before attacking it, on a hit the target makes a Strength save (DC 8 + your Proficiency Bonus + your Strength modifier) or is knocked Prone. Once per turn.');
add('fighter', 'Cavalier', 18, 'Vigilant Defender', 'You get a special Reaction once on every other creature’s turn that you can use only for opportunity attacks. You can’t use it on the same turn as your normal Reaction.');

add('fighter', 'Samurai', 3, 'Bonus Proficiency', 'You gain proficiency in one of these skills: History, Insight, Performance, or Persuasion (or you learn one language).');
add('fighter', 'Samurai', 3, 'Fighting Spirit', 'As a Bonus Action, you gain advantage on weapon attack rolls until the end of the turn and 5 Temporary Hit Points (10 at 10th level, 15 at 15th level). You have 3 uses per long rest.');
add('fighter', 'Samurai', 7, 'Elegant Courtier', 'You add your Wisdom modifier to Charisma (Persuasion) checks. You gain proficiency in Wisdom saving throws (or Intelligence or Charisma if you are already proficient in Wisdom).');
add('fighter', 'Samurai', 10, 'Tireless Spirit', 'When you roll initiative with no Fighting Spirit uses left, you regain one use.');
add('fighter', 'Samurai', 15, 'Rapid Strike', 'Once per turn during the Attack action, if you have advantage on an attack roll, you can forgo the advantage to make an additional weapon attack against that target.');
add('fighter', 'Samurai', 18, 'Strength before Death', 'When you are reduced to 0 hit points (but not killed outright), you can use your Reaction to delay unconsciousness and immediately take an extra turn. Once per long rest.');

/* Monk ---------------------------------------------------------------------- */

add('monk', 'Way of the Drunken Master', 3, 'Bonus Proficiencies', 'You gain proficiency in Performance and with brewer’s supplies.');
add('monk', 'Way of the Drunken Master', 3, 'Drunken Technique', 'Whenever you use Flurry of Blows, you gain the benefit of Disengage and your walking speed increases by 10 feet until the end of the turn.');
add('monk', 'Way of the Drunken Master', 6, 'Tipsy Sway', 'Leap to Your Feet: you can stand up from Prone using 5 feet of movement. Redirect Attack: as a Reaction when you are missed by a melee attack, spend 1 ki point to make the attack hit another creature you can see within 5 feet.');
add('monk', 'Way of the Drunken Master', 11, 'Drunkard’s Luck', 'You can spend 2 ki points to cancel disadvantage on an ability check, attack roll, or saving throw.');
add('monk', 'Way of the Drunken Master', 17, 'Intoxicated Frenzy', 'You can make up to 3 additional attacks with Flurry of Blows (5 total), provided each targets a different creature this turn.');

add('monk', 'Way of the Kensei', 3, 'Path of the Kensei', 'Kensei Weapons: choose 1 melee and 1 ranged weapon (no heavy or special property; longbow is allowed) as monk weapons; choose another at 6th, 11th, and 17th level. Agile Parry: if you make an unarmed strike during the Attack action while holding a melee kensei weapon, you gain +2 AC until the start of your next turn. Kensei’s Shot: as a Bonus Action, ranged kensei weapon hits deal an extra 1d4 damage of the weapon’s type until the end of the turn. Way of the Brush: proficiency with calligrapher’s supplies or painter’s supplies.');
add('monk', 'Way of the Kensei', 6, 'One with the Blade', 'Magic Kensei Weapons: kensei weapon attacks count as magical. Deft Strike: once per turn when you hit with a kensei weapon, spend 1 ki point to deal extra damage equal to your Martial Arts die.');
add('monk', 'Way of the Kensei', 11, 'Sharpen the Blade', 'As a Bonus Action, spend up to 3 ki points to grant one kensei weapon a bonus to attack and damage rolls equal to the ki spent for 1 minute (no effect on magic weapons that already have a bonus).');
add('monk', 'Way of the Kensei', 17, 'Unerring Accuracy', 'Once per turn, you can reroll a missed attack roll with a monk weapon.');

add('monk', 'Way of the Sun Soul', 3, 'Radiant Sun Bolt', 'You can make a ranged spell attack with a 30-foot range (Dexterity, radiant damage, Martial Arts die). You can spend 1 ki point to make it twice as a Bonus Action after using it in the Attack action.');
add('monk', 'Way of the Sun Soul', 6, 'Searing Arc Strike', 'Immediately after the Attack action, you can spend 2 ki points to cast Burning Hands as a Bonus Action. You can spend extra ki to upcast it, up to a total equal to half your monk level.');
add('monk', 'Way of the Sun Soul', 11, 'Searing Sunburst', 'As an action, create a 20-foot-radius sphere within 150 feet (Constitution save) dealing 2d6 radiant damage. You can spend up to 3 ki points to add 2d6 radiant damage per point.');
add('monk', 'Way of the Sun Soul', 17, 'Sun Shield', 'You shed bright light in a 30-foot radius and dim light for an additional 30 feet. As a Reaction when you are hit by a melee attack while the light shines, you deal 5 + your Wisdom modifier radiant damage to the attacker.');

/* Paladin ------------------------------------------------------------------- */

add('paladin', 'Oath of Conquest', 3, 'Oath Spells', 'You always have these spells prepared. Paladin level 3: Armor of Agathys, Command. Level 5: Hold Person, Spiritual Weapon. Level 9: Bestow Curse, Fear. Level 13: Dominate Beast, Stoneskin. Level 17: Cloudkill, Dominate Person.');
add('paladin', 'Oath of Conquest', 3, 'Channel Divinity', 'Conquering Presence: as an action, each chosen creature within 30 feet makes a Wisdom save or is frightened for 1 minute (it repeats the save at the end of its turns). Guided Strike: you gain a +10 bonus to an attack roll after seeing the roll, before the DM declares whether it hits.');
add('paladin', 'Oath of Conquest', 7, 'Aura of Conquest', 'You emanate an aura in a 10-foot radius (30 feet at 18th level). Creatures frightened of you within the aura have speed 0 and take Psychic damage equal to half your paladin level if they start their turn there.');
add('paladin', 'Oath of Conquest', 15, 'Scornful Rebuke', 'When you are hit by an attack while you aren’t incapacitated, the attacker takes Psychic damage equal to your Charisma modifier (minimum 1).');
add('paladin', 'Oath of Conquest', 20, 'Invincible Conqueror', 'As an action, you gain resistance to all damage, can make one additional attack in the Attack action, and your melee weapon attacks score a critical hit on a 19–20 on the d20, for 1 minute. Once per long rest.');

add('paladin', 'Oath of Redemption', 3, 'Oath Spells', 'You always have these spells prepared. Paladin level 3: Sanctuary, Sleep. Level 5: Calm Emotions, Hold Person. Level 9: Counterspell, Hypnotic Pattern. Level 13: Stoneskin, Otiluke’s Resilient Sphere. Level 17: Hold Monster, Wall of Force.');
add('paladin', 'Oath of Redemption', 3, 'Channel Divinity', 'Emissary of Peace: as a Bonus Action, you gain a +5 bonus to Charisma (Persuasion) checks for 10 minutes. Rebuke the Violent: as a Reaction when an attacker within 30 feet damages another creature, the attacker makes a Wisdom save and takes radiant damage equal to the damage dealt (half on a success).');
add('paladin', 'Oath of Redemption', 7, 'Aura of the Guardian', 'You emanate an aura in a 10-foot radius (30 feet at 18th level). As a Reaction when a creature in the aura takes damage, you can take that damage instead. The damage can’t be reduced in any way.');
add('paladin', 'Oath of Redemption', 15, 'Protective Spirit', 'At the end of each of your turns in combat, if you are below half your hit point maximum and not incapacitated, you regain 1d6 + half your paladin level hit points.');
add('paladin', 'Oath of Redemption', 20, 'Emissary of Redemption', 'You gain resistance to all damage dealt by other creatures, and attackers take radiant damage equal to half the damage you take. The retaliation is disabled against a creature you attack, damage, or cast a spell on until you finish a long rest. Once you use this feature, you can’t use it again until you finish a long rest.');

/* Ranger -------------------------------------------------------------------- */

add('ranger', 'Gloom Stalker', 3, 'Gloom Stalker Magic', 'You always have these spells prepared. Ranger level 3: Disguise Self. Level 5: Rope Trick. Level 9: Fear. Level 13: Greater Invisibility. Level 17: Seeming.');
add('ranger', 'Gloom Stalker', 3, 'Dread Ambusher', 'You add your Wisdom modifier to Initiative rolls. On the first turn of combat, your speed increases by 10 feet, and when you take the Attack action you can make one additional weapon attack that deals an extra 1d8 weapon damage on a hit.');
add('ranger', 'Gloom Stalker', 3, 'Umbral Sight', 'You gain darkvision out to 60 feet (or +30 feet if you already have it). While in darkness, you are invisible to creatures that rely on darkvision to see you.');
add('ranger', 'Gloom Stalker', 7, 'Iron Mind', 'You gain proficiency in Wisdom saving throws (or Intelligence or Charisma if you are already proficient in Wisdom).');
add('ranger', 'Gloom Stalker', 11, 'Stalker’s Flurry', 'Once per turn when you miss a weapon attack, you can make another weapon attack as part of the same action.');
add('ranger', 'Gloom Stalker', 15, 'Shadowy Dodge', 'As a Reaction when attacked (without advantage), you can impose disadvantage on the attack before knowing its outcome.');

add('ranger', 'Horizon Walker', 3, 'Horizon Walker Magic', 'You always have these spells prepared. Ranger level 3: Protection from Evil and Good. Level 5: Misty Step. Level 9: Haste. Level 13: Banishment. Level 17: Teleportation Circle.');
add('ranger', 'Horizon Walker', 3, 'Detect Portal', 'As an action, detect the distance and direction to the closest planar portal within 1 mile. Once per short or long rest.');
add('ranger', 'Horizon Walker', 3, 'Planar Warrior', 'As a Bonus Action, choose one creature within 30 feet. The next time you hit it with a weapon attack this turn, the attack deals Force damage instead of its normal type and deals an extra 1d8 Force damage (2d8 at 11th level).');
add('ranger', 'Horizon Walker', 7, 'Ethereal Step', 'As a Bonus Action, cast Etherealness without a spell slot, ending at the end of the turn. Once per short or long rest.');
add('ranger', 'Horizon Walker', 11, 'Distant Strike', 'During the Attack action, you can teleport up to 10 feet before each attack. If you attack at least two different creatures, you can make 1 additional attack against a third creature.');
add('ranger', 'Horizon Walker', 15, 'Spectral Defense', 'As a Reaction when you take damage from an attack, you gain resistance to all of that attack’s damage this turn.');

add('ranger', 'Monster Slayer', 3, 'Monster Slayer Magic', 'You always have these spells prepared. Ranger level 3: Protection from Evil and Good. Level 5: Zone of Truth. Level 9: Magic Circle. Level 13: Banishment. Level 17: Hold Monster.');
add('ranger', 'Monster Slayer', 3, 'Hunter’s Sense', 'As an action, learn the immunities, resistances, and vulnerabilities of one creature within 60 feet. Usable a number of times equal to your Wisdom modifier (minimum 1) per long rest.');
add('ranger', 'Monster Slayer', 3, 'Slayer’s Prey', 'As a Bonus Action, designate one creature within 60 feet. The first weapon hit each turn against it deals an extra 1d6 damage. Lasts until a short or long rest or until you designate a new target.');
add('ranger', 'Monster Slayer', 7, 'Supernatural Defense', 'You add 1d6 to saving throws forced by your Slayer’s Prey target and to checks to escape its grapple.');
add('ranger', 'Monster Slayer', 11, 'Magic-User’s Nemesis', 'As a Reaction when a creature within 60 feet casts a spell or teleports, it makes a Wisdom save or the spell or teleport fails and is wasted. Once per short or long rest.');
add('ranger', 'Monster Slayer', 15, 'Slayer’s Counter', 'As a Reaction when your Slayer’s Prey target forces you to make a save, make one weapon attack against it immediately before rolling. On a hit, your save automatically succeeds.');

/* Rogue --------------------------------------------------------------------- */

add('rogue', 'Inquisitive', 3, 'Ear for Deceit', 'On Wisdom (Insight) checks to detect lies, treat a roll of 7 or lower on the d20 as an 8.');
add('rogue', 'Inquisitive', 3, 'Eye for Detail', 'As a Bonus Action, make a Wisdom (Perception) check to spot a hidden creature or object, or an Intelligence (Investigation) check to uncover clues.');
add('rogue', 'Inquisitive', 3, 'Insightful Fighting', 'As a Bonus Action, make a Wisdom (Insight) check against the target’s Charisma (Deception). On a success, you can use Sneak Attack against that target without advantage (unless you have disadvantage) for 1 minute.');
add('rogue', 'Inquisitive', 9, 'Steady Eye', 'You have advantage on Perception and Investigation checks if you move no more than half your speed on the same turn.');
add('rogue', 'Inquisitive', 13, 'Unerring Eye', 'As an action, sense illusions, shapechangers not in their original form, and other deceptive magic within 30 feet. Usable a number of times equal to your Wisdom modifier (minimum 1) per long rest.');
add('rogue', 'Inquisitive', 17, 'Eye for Weakness', 'While Insightful Fighting applies to a creature, your Sneak Attack damage against it increases by 3d6.');

add('rogue', 'Mastermind', 3, 'Master of Intrigue', 'You gain proficiency with the disguise kit, forgery kit, one gaming set, and two languages. You can mimic speech patterns and accents after listening for 1 minute.');
add('rogue', 'Mastermind', 3, 'Master of Tactics', 'You can use Help as a Bonus Action. When you aid an ally’s attack, the target can be within 30 feet if it can see or hear you.');
add('rogue', 'Mastermind', 9, 'Insightful Manipulator', 'After observing or interacting with a creature for 1 minute outside combat, you learn if it is equal, superior, or inferior to you in two of: Intelligence, Wisdom, Charisma, or class levels.');
add('rogue', 'Mastermind', 13, 'Misdirection', 'As a Reaction when you are targeted by an attack while a creature within 5 feet of you grants you cover, redirect the attack to that creature.');
add('rogue', 'Mastermind', 17, 'Soul of Deceit', 'Your thoughts can’t be read unless you allow it; you can present false thoughts with a Deception check contested by Insight. Magic that determines truth always indicates you are truthful if you choose, and you are immune to magic that compels truth.');

add('rogue', 'Scout', 3, 'Skirmisher', 'As a Reaction when an enemy ends its turn within 5 feet of you, move up to half your speed without provoking opportunity attacks.');
add('rogue', 'Scout', 3, 'Survivalist', 'You gain proficiency and expertise (double proficiency bonus) in Nature and Survival.');
add('rogue', 'Scout', 9, 'Superior Mobility', 'Your walking speed (and climbing and swimming speed) increases by 10 feet.');
add('rogue', 'Scout', 13, 'Ambush Master', 'You have advantage on Initiative rolls. The first creature you hit in round 1 of combat has attacks against it made with advantage until the start of your next turn.');
add('rogue', 'Scout', 17, 'Sudden Strike', 'As a Bonus Action after the Attack action, make one additional attack. You can benefit from Sneak Attack even if you already used it this turn, but not against the same target twice.');

add('rogue', 'Swashbuckler', 3, 'Fancy Footwork', 'If you make a melee attack against a creature on your turn, it can’t make opportunity attacks against you for the rest of the turn.');
add('rogue', 'Swashbuckler', 3, 'Rakish Audacity', 'You add your Charisma modifier to Initiative rolls. You can use Sneak Attack without advantage if you are within 5 feet of the target, no other creatures are within 5 feet of you, and you don’t have disadvantage.');
add('rogue', 'Swashbuckler', 9, 'Panache', 'As an action, make a Charisma (Persuasion) check against the target’s Wisdom (Insight). Hostile target: on a success, it has disadvantage on attacks and can’t make opportunity attacks against others for 1 minute. Non-hostile target: on a success, it is charmed for 1 minute.');
add('rogue', 'Swashbuckler', 13, 'Elegant Maneuver', 'As a Bonus Action, you have advantage on the next Dexterity (Acrobatics) or Strength (Athletics) check you make this turn.');
add('rogue', 'Swashbuckler', 17, 'Master Duelist', 'You can reroll a missed attack roll with advantage. Once per short or long rest.');

/* Sorcerer ------------------------------------------------------------------ */

add('sorcerer', 'Divine Soul', 1, 'Divine Magic', 'You can choose Sorcerer spells from the Cleric spell list. You gain one bonus spell based on your affinity, always prepared: Cure Wounds (good), Inflict Wounds (evil), Bless (law), Bane (chaos), or Protection from Evil and Good (neutrality).');
add('sorcerer', 'Divine Soul', 1, 'Favored by the Gods', 'When you fail a saving throw or miss with an attack roll, you can add 2d4 to the total. Once per short or long rest.');
add('sorcerer', 'Divine Soul', 6, 'Empowered Healing', 'When you or an ally within 5 feet rolls healing dice for a spell, you can spend 1 Sorcery Point to reroll any number of those dice once. Once per turn.');
add('sorcerer', 'Divine Soul', 14, 'Otherworldly Wings', 'As a Bonus Action, manifest spectral wings, giving you a flying speed of 30 feet.');
add('sorcerer', 'Divine Soul', 18, 'Unearthly Recovery', 'As a Bonus Action when you are below half your hit point maximum, regain hit points equal to half your hit point maximum. Once per long rest.');

add('sorcerer', 'Shadow Magic', 1, 'Eyes of the Dark', 'You gain darkvision out to 120 feet. At 3rd level you learn Darkness, which you can cast with 2 Sorcery Points to see through it.');
add('sorcerer', 'Shadow Magic', 1, 'Strength of the Grave', 'When you are reduced to 0 hit points (unless the damage is radiant or from a critical hit), you can make a Charisma save (DC 5 + the damage taken) to drop to 1 hit point instead. Once per long rest on a success.');
add('sorcerer', 'Shadow Magic', 6, 'Hound of Ill Omen', 'As a Bonus Action, spend 3 Sorcery Points to summon a dire wolf (Medium monstrosity, Temporary Hit Points equal to half your sorcerer level). It can move through objects and creatures, and a target within 5 feet of it has disadvantage on saving throws against your spells. It lasts 5 minutes.');
add('sorcerer', 'Shadow Magic', 14, 'Shadow Walk', 'In dim light or darkness, as a Bonus Action, teleport up to 120 feet to an unoccupied space in dim light or darkness.');
add('sorcerer', 'Shadow Magic', 18, 'Umbral Form', 'As a Bonus Action, spend 6 Sorcery Points to gain resistance to all damage except Force and Radiant, and you can move through creatures and objects as difficult terrain, for 1 minute.');

add('sorcerer', 'Storm Sorcery', 1, 'Wind Speaker', 'You can speak, read, and write Primordial.');
add('sorcerer', 'Storm Sorcery', 1, 'Tempestuous Magic', 'As a Bonus Action immediately before or after you cast a spell of 1st level or higher, you can fly up to 10 feet without provoking opportunity attacks.');
add('sorcerer', 'Storm Sorcery', 6, 'Heart of the Storm', 'You have resistance to Lightning and Thunder damage. When you cast a spell of 1st level or higher that deals Lightning or Thunder damage, chosen creatures within 10 feet take Lightning or Thunder damage equal to half your sorcerer level.');
add('sorcerer', 'Storm Sorcery', 6, 'Storm Guide', 'As an action, stop the rain in a 20-foot-radius sphere. As a Bonus Action each round, choose the wind direction in a 100-foot-radius sphere.');
add('sorcerer', 'Storm Sorcery', 14, 'Storm’s Fury', 'As a Reaction when you are hit by a melee attack, the attacker takes Lightning damage equal to your sorcerer level and makes a Strength save or is pushed up to 20 feet away from you.');
add('sorcerer', 'Storm Sorcery', 18, 'Wind Soul', 'You have immunity to Lightning and Thunder damage and a magical flying speed of 60 feet. As an action (once per short or long rest), you can halve your flying speed to 30 feet for 1 hour to grant 3 + your Charisma modifier creatures a flying speed of 30 feet.');

/* Warlock ------------------------------------------------------------------- */

add('warlock', 'The Celestial', 1, 'Expanded Spell List', 'You can choose Warlock spells from this expanded list. Spell level 1: Cure Wounds, Guiding Bolt. Level 2: Flaming Sphere, Lesser Restoration. Level 3: Daylight, Revivify. Level 4: Guardian of Faith, Wall of Fire. Level 5: Flame Strike, Greater Restoration.');
add('warlock', 'The Celestial', 1, 'Bonus Cantrips', 'You learn the Sacred Flame and Light cantrips.');
add('warlock', 'The Celestial', 1, 'Healing Light', 'You have a pool of d6s equal to 1 + your warlock level. As a Bonus Action, heal a creature within 60 feet, expending up to your Charisma modifier dice at once and restoring hit points equal to the total rolled. You regain all dice on a long rest.');
add('warlock', 'The Celestial', 6, 'Radiant Soul', 'You have resistance to Radiant damage. Once per turn, when you cast a spell that deals Radiant or Fire damage, you can add your Charisma modifier to one damage roll against one target.');
add('warlock', 'The Celestial', 10, 'Celestial Resilience', 'After a short or long rest, you gain Temporary Hit Points equal to your warlock level + your Charisma modifier; up to 5 allies within 30 feet gain Temporary Hit Points equal to half your warlock level + your Charisma modifier.');
add('warlock', 'The Celestial', 14, 'Searing Vengeance', 'Once per long rest when you or an ally within 60 feet is about to make a death save, the target regains hit points equal to half its hit point maximum and ends the Prone condition. Chosen creatures within 30 feet take 2d8 + your Charisma modifier Radiant damage and are blinded until the end of your next turn.');

add('warlock', 'The Hexblade', 1, 'Expanded Spell List', 'You can choose Warlock spells from this expanded list. Spell level 1: Shield, Wrathful Smite. Level 2: Blur, Branding Smite. Level 3: Blink, Elemental Weapon. Level 4: Phantasmal Killer, Staggering Smite. Level 5: Banishing Smite, Cone of Cold.');
add('warlock', 'The Hexblade', 1, 'Hexblade’s Curse', 'As a Bonus Action, curse one creature within 30 feet for 1 minute. You add your proficiency bonus to damage rolls against it, your attacks against it score a critical hit on a 19–20 on the d20, and if it dies you regain hit points equal to your warlock level + your Charisma modifier (minimum 1). Once per short or long rest.');
add('warlock', 'The Hexblade', 1, 'Hex Warrior', 'You gain proficiency with medium armor, shields, and martial weapons. At the end of a long rest, touch one weapon you are proficient with that lacks the Two-Handed property; you can use Charisma for its attack and damage rolls until your next long rest (this extends to all Pact of the Blade weapons).');
add('warlock', 'The Hexblade', 6, 'Accursed Specter', 'When you slay a humanoid, you can raise it as a specter (once per long rest). It has Temporary Hit Points equal to half your warlock level and adds your Charisma modifier to its attack rolls, and it serves you until the end of your next long rest.');
add('warlock', 'The Hexblade', 10, 'Armor of Hexes', 'As a Reaction when you are hit by an attack from your cursed target, roll 1d6. On a 4 or higher, the attack misses you instead.');
add('warlock', 'The Hexblade', 14, 'Master of Hexes', 'When your cursed target dies, you can transfer the curse to another creature within 30 feet (you don’t regain hit points from the transfer).');

/* Wizard -------------------------------------------------------------------- */

add('wizard', 'War Magic', 2, 'Arcane Deflection', 'As a Reaction when you are hit by an attack or fail a saving throw, you gain a +2 bonus to AC against that attack or a +4 bonus to that saving throw. You can cast only cantrips until the end of your next turn.');
add('wizard', 'War Magic', 2, 'Tactical Wit', 'You add your Intelligence modifier to Initiative rolls.');
add('wizard', 'War Magic', 6, 'Power Surge', 'You can store a number of Power Surges up to your Intelligence modifier (minimum 1). You start with 1 surge after a long rest, regain 1 after a short rest if you have none, and gain 1 when you end a spell with Dispel Magic or Counterspell. Once per turn when you deal damage with a spell, you can spend 1 surge to deal extra Force damage equal to half your wizard level.');
add('wizard', 'War Magic', 10, 'Durable Magic', 'While you maintain concentration on a spell, you have a +2 bonus to AC and all saving throws.');
add('wizard', 'War Magic', 14, 'Deflecting Shroud', 'When you use Arcane Deflection, up to three chosen creatures within 60 feet each take Force damage equal to half your wizard level.');

export const XGE_SUBCLASS_FEATURES_2014 = MAP;
