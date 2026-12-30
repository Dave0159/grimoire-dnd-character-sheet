/**
 * Xanathar's Guide to Everything subclass features, adapted to PHB 2024 rules
 * (source: `xanathar_s_guide_to_everything_subclasses_2024.md`).
 * 27 subclasses beyond the 48 PHB 2024 subclasses: Path of the Zealot, College of
 * Glamour, Gloom Stalker, and Celestial Patron already exist in PHB 2024 and are not
 * repeated here. Each trait carries `subclass` (the option value of the class's
 * subclass choice). The options are marked `expanded: true` so they only show when
 * "5.5e Expanded Rules" is enabled in the builder settings.
 */
import type { ChoiceOption, Trait } from '../types';

const MAP: Record<string, Trait[]> = {};

/** Extra subclass options per class, added to the class's subclass picker. */
export const XGE_SUBCLASS_OPTIONS_2024: Record<string, ChoiceOption[]> = {
  barbarian: [
    { value: 'Path of the Ancestral Guardian', label: 'Path of the Ancestral Guardian', description: 'Ancestral Protectors, Spirit Shield, Consult the Spirits, Vengeful Ancestors.', expanded: true },
    { value: 'Path of the Storm Herald', label: 'Path of the Storm Herald', description: 'Storm Aura (Desert, Sea, or Tundra), Storm Soul, Shielding Storm, Raging Storm.', expanded: true },
  ],
  bard: [
    { value: 'College of Swords', label: 'College of Swords', description: 'Bonus Proficiencies, Fighting Style, Blade Flourish, Extra Attack.', expanded: true },
    { value: 'College of Whispers', label: 'College of Whispers', description: 'Psychic Blades, Words of Terror, Mantle of Whispers, Shadow Lore.', expanded: true },
  ],
  cleric: [
    { value: 'Forge Domain', label: 'Forge Domain', description: 'Forge Domain Spells, Blessing of the Forge, Artisan’s Blessing, Soul of the Forge.', expanded: true },
    { value: 'Grave Domain', label: 'Grave Domain', description: 'Grave Domain Spells, Circle of Mortality, Eyes of the Grave, Path to the Grave.', expanded: true },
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
    { value: 'Warrior of the Drunken Master', label: 'Warrior of the Drunken Master (Way of the Drunken Master)', description: 'Drunken Technique, Tipsy Sway, Drunkard’s Luck, Intoxicated Frenzy.', expanded: true },
    { value: 'Warrior of the Kensei', label: 'Warrior of the Kensei (Way of the Kensei)', description: 'Path of the Kensei, One with the Blade, Sharpen the Blade, Unerring Accuracy.', expanded: true },
    { value: 'Warrior of the Sun Soul', label: 'Warrior of the Sun Soul (Way of the Sun Soul)', description: 'Radiant Sun Bolt, Searing Arc Strike, Searing Sunburst, Sun Shield.', expanded: true },
  ],
  paladin: [
    { value: 'Oath of Conquest', label: 'Oath of Conquest', description: 'Oath Spells, Conquering Presence, Aura of Conquest, Scornful Rebuke.', expanded: true },
    { value: 'Oath of Redemption', label: 'Oath of Redemption', description: 'Oath Spells, Emissary of Peace, Aura of the Guardian, Protective Spirit.', expanded: true },
  ],
  ranger: [
    { value: 'Horizon Walker', label: 'Horizon Walker', description: 'Horizon Walker Spells, Detect Portal, Planar Warrior, Ethereal Step.', expanded: true },
    { value: 'Monster Slayer', label: 'Monster Slayer', description: 'Monster Slayer Spells, Hunter’s Sense, Slayer’s Prey, Supernatural Defense.', expanded: true },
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
    { value: 'Hexblade Patron', label: 'Hexblade Patron (The Hexblade)', description: 'Hexblade Spells, Hexblade’s Curse, Hex Warrior, Accursed Specter.', expanded: true },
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

add('barbarian', 'Path of the Ancestral Guardian', 3, 'Ancestral Protectors', 'When you activate your Rage, the first creature you hit with an attack on your turn becomes the target of spectral warriors until the start of your next turn. That target has Disadvantage on attack rolls that aren’t against you, and when it hits a creature other than you with an attack, that creature has Resistance to the damage dealt. The effect ends early if your Rage ends.');
add('barbarian', 'Path of the Ancestral Guardian', 6, 'Spirit Shield', 'While your Rage is active, if another creature you can see within 30 feet of you takes damage, you can take a Reaction to reduce that damage by 2d6. The reduction increases to 3d6 at Barbarian level 10 and 4d6 at Barbarian level 14.');
add('barbarian', 'Path of the Ancestral Guardian', 10, 'Consult the Spirits', 'You can cast Augury or Clairvoyance without expending a spell slot or Material components (Wisdom is your spellcasting ability). For Clairvoyance, you invisibly summon one of your ancestral spirits to the chosen location. Once used, you can’t use this feature again until you finish a Short or Long Rest.');
add('barbarian', 'Path of the Ancestral Guardian', 14, 'Vengeful Ancestors', 'When you use your Spirit Shield to reduce the damage of an attack, the attacker takes Force damage equal to the damage prevented.');

add('barbarian', 'Path of the Storm Herald', 3, 'Storm Aura', 'While your Rage is active, you emanate a 10-foot Emanation (blocked by Total Cover). Choose Desert, Sea, or Tundra; the effect activates when you activate your Rage and can be activated again as a Bonus Action on each of your turns. You can change your environment choice whenever you gain a Barbarian level. Save DC = 8 + your Constitution modifier + Proficiency Bonus. Desert: all other creatures of your choice in the Emanation take 2 Fire damage (3 at level 5, 4 at level 10, 5 at level 15, 6 at level 20). Sea: choose one other creature you can see in the Emanation (Dexterity save); it takes 1d6 Lightning damage on a failed save, or half on a success (2d6 at level 10, 3d6 at level 15, 4d6 at level 20). Tundra: each creature of your choice in the Emanation gains 2 Temporary Hit Points (3 at level 5, 4 at level 10, 5 at level 15, 6 at level 20).');
add('barbarian', 'Path of the Storm Herald', 6, 'Storm Soul', 'Desert: Resistance to Fire damage; immune to extreme heat; as an action, touch a flammable object not worn or carried to set it on fire. Sea: Resistance to Lightning damage; breathe underwater; Swim Speed equal to your Speed (minimum 30 feet). Tundra: Resistance to Cold damage; immune to extreme cold; as a Magic action, touch water to freeze a 5-foot Cube for 1 minute (fails if a creature is in the Cube).');
add('barbarian', 'Path of the Storm Herald', 10, 'Shielding Storm', 'Each creature of your choice in your Storm Aura Emanation gains the damage Resistance from your Storm Soul feature.');
add('barbarian', 'Path of the Storm Herald', 14, 'Raging Storm', 'Desert: Reaction immediately after a creature in your Emanation hits you with an attack; it makes a Dexterity save or takes Fire damage equal to half your Barbarian level. Sea: Reaction when you hit a creature in your Emanation with an attack; it makes a Strength save or has the Prone condition. Tundra: when activating your Storm Aura, choose one creature you can see in the Emanation; it makes a Strength save or its Speed is reduced to 0 until the start of your next turn.');

/* Bard ---------------------------------------------------------------------- */

add('bard', 'College of Swords', 3, 'Bonus Proficiencies', 'You gain training with Medium armor and proficiency with the Scimitar. You can use a Simple or Martial Melee weapon with which you have proficiency as a Spellcasting Focus for your Bard spells.');
add('bard', 'College of Swords', 3, 'Fighting Style', 'You gain a Fighting Style feat of your choice: Dueling or Two-Weapon Fighting.');
add('bard', 'College of Swords', 3, 'Blade Flourish', 'Whenever you take the Attack action on your turn, your Speed increases by 10 feet until the end of the turn. Once per turn when you hit a creature with a weapon attack as part of that action, you can use one Flourish. Defensive Flourish: expend 1 Bardic Inspiration die; deal extra damage equal to the roll and add the roll to your AC until the start of your next turn. Slashing Flourish: expend 1 Bardic Inspiration die; deal extra damage equal to the roll to the target and any other creature of your choice you can see within 5 feet of you. Mobile Flourish: expend 1 Bardic Inspiration die; deal extra damage equal to the roll and push the target up to 5 + the roll feet away; you can immediately take a Reaction to move up to your Speed to an unoccupied space within 5 feet of the target.');
add('bard', 'College of Swords', 6, 'Extra Attack', 'You can attack twice instead of once whenever you take the Attack action on your turn.');
add('bard', 'College of Swords', 14, 'Master’s Flourish', 'Whenever you use a Blade Flourish option, you can roll a 1d6 and use it instead of expending a Bardic Inspiration die.');

add('bard', 'College of Whispers', 3, 'Psychic Blades', 'Once per turn on your turn when you hit a creature with a weapon attack, you can expend 1 Bardic Inspiration die to deal an extra 2d6 Psychic damage. The damage increases to 3d6 at level 5, 5d6 at level 10, and 8d6 at level 15.');
add('bard', 'College of Whispers', 3, 'Words of Terror', 'Speak to a Humanoid alone for 1 minute; it makes a Wisdom save against your spell save DC or has the Frightened condition (of you or a chosen creature) for 1 hour. The effect ends on an attack or damage, or when it sees allies attacked or damaged. On a success, it doesn’t know you tried. Once per Short or Long Rest.');
add('bard', 'College of Whispers', 6, 'Mantle of Whispers', 'Reaction when a Humanoid dies within 30 feet: capture its shadow (retained until used or a Long Rest). As a Magic action, transform into a living disguise of that person for 1 hour (end early as a Bonus Action), gaining general casual knowledge. The disguise is contested by Wisdom (Insight) against your Charisma (Deception) with a +5 bonus. Once per Short or Long Rest.');
add('bard', 'College of Whispers', 14, 'Shadow Lore', 'As a Magic action, whisper to one creature within 30 feet (Wisdom save; it automatically succeeds if you share no language or it can’t hear you). On a failure, it has the Charmed condition for 8 hours (ends on an attack, damage, or a forced save). It obeys your commands out of fear that you will reveal its secret, but won’t risk its life or fight unless inclined to do so. Once per Long Rest.');

/* Cleric -------------------------------------------------------------------- */

add('cleric', 'Forge Domain', 3, 'Forge Domain Spells', 'You always have these spells prepared. Cleric level 3: Identify, Searing Smite, Heat Metal, Magic Weapon. Level 5: Elemental Weapon, Protection from Energy. Level 7: Fabricate, Wall of Fire. Level 9: Animate Objects, Creation.');
add('cleric', 'Forge Domain', 3, 'Blessing of the Forge', 'You gain proficiency with Smith’s Tools. At the end of a Long Rest, touch one nonmagical suit of armor or a Simple or Martial weapon; until your next Long Rest or death, it becomes a magic item granting +1 to AC (armor) or +1 to attack and damage rolls (weapon). Once per Long Rest.');
add('cleric', 'Forge Domain', 3, 'Channel Divinity: Artisan’s Blessing', 'Conduct a 1-hour ritual (expend 1 use of Channel Divinity) to craft a nonmagical metal item worth up to 100 gp, laying out metal or coins of equal value. You can duplicate a nonmagical metal item if you possess the original.');
add('cleric', 'Forge Domain', 6, 'Soul of the Forge', 'You have Resistance to Fire damage. While wearing Heavy armor, you have a +1 bonus to AC.');
add('cleric', 'Forge Domain', 7, 'Divine Strike', 'Once on each of your turns when you hit with a weapon attack, you deal an extra 1d8 Fire damage. The damage increases to 2d8 at Cleric level 14.');
add('cleric', 'Forge Domain', 17, 'Saint of Forge and Fire', 'You have Immunity to Fire damage. While wearing Heavy armor, you have Resistance to Bludgeoning, Piercing, and Slashing damage.');

add('cleric', 'Grave Domain', 3, 'Grave Domain Spells', 'You always have these spells prepared. Cleric level 3: Bane, False Life, Gentle Repose, Ray of Enfeeblement. Level 5: Revivify, Vampiric Touch. Level 7: Blight, Death Ward. Level 9: Antilife Shell, Raise Dead.');
add('cleric', 'Grave Domain', 3, 'Circle of Mortality', 'When you roll dice to restore Hit Points with a spell to a creature at 0 Hit Points, use the highest number possible for each die. You learn Spare the Dying; it doesn’t count against your prepared cantrips, has a range of 30 feet, and can be cast as a Bonus Action.');
add('cleric', 'Grave Domain', 3, 'Eyes of the Grave', 'As a Magic action, detect the location of any Undead within 60 feet (not behind Total Cover or protected from Divination) until the end of your next turn. Usable a number of times equal to your Wisdom modifier (minimum 1) per Long Rest.');
add('cleric', 'Grave Domain', 3, 'Channel Divinity: Path to the Grave', 'As a Magic action, expend 1 use of Channel Divinity to curse one creature within 30 feet until the end of your next turn. The next time you or an ally hits it with an attack, it has Vulnerability to all of that attack’s damage, ending the curse.');
add('cleric', 'Grave Domain', 6, 'Sentinel at Death’s Door', 'As a Reaction when you or a creature you can see within 30 feet suffers a Critical Hit, you turn it into a normal hit. Usable a number of times equal to your Wisdom modifier (minimum 1) per Long Rest.');
add('cleric', 'Grave Domain', 7, 'Potent Spellcasting', 'You add your Wisdom modifier to the damage you deal with any Cleric cantrip.');
add('cleric', 'Grave Domain', 17, 'Keeper of Souls', 'When an enemy you can see dies within 60 feet, you or one creature within 60 feet regains Hit Points equal to the enemy’s number of Hit Dice. Usable once per round while you aren’t Incapacitated.');

/* Druid --------------------------------------------------------------------- */

add('druid', 'Circle of Dreams', 3, 'Balm of the Summer Court', 'You have a pool of d6s equal to your Druid level. As a Bonus Action, choose one creature within 120 feet and spend up to half your Druid level in dice. The target regains Hit Points equal to the total rolled, plus 1 Temporary Hit Point per die spent. You regain all dice on a Long Rest.');
add('druid', 'Circle of Dreams', 6, 'Hearth of Moonlight and Shadow', 'At the start of a Short or Long Rest, create an invisible 30-foot-radius Sphere of magic (blocked by Total Cover). Allies inside gain +5 to Dexterity (Stealth) and Wisdom (Perception) checks, and open flame light isn’t visible outside. It ends at the end of the rest or when you leave.');
add('druid', 'Circle of Dreams', 10, 'Hidden Paths', 'As a Bonus Action, teleport yourself up to 60 feet. As a Magic action, teleport one willing creature you touch up to 30 feet. Usable a number of times equal to your Wisdom modifier (minimum 1) per Long Rest.');
add('druid', 'Circle of Dreams', 14, 'Walker in Dreams', 'When you finish a Short Rest, you can cast Dream (you as messenger), Scrying, or Teleportation Circle (to your last Long Rest location on the current plane) without a spell slot or Material components. Once per Long Rest.');

add('druid', 'Circle of the Shepherd', 3, 'Speech of the Woods', 'You know Sylvan. Beasts can understand your speech, and you can decipher their noises and motions.');
add('druid', 'Circle of the Shepherd', 3, 'Spirit Totem', 'As a Bonus Action, summon an incorporeal spirit to a point you can see within 60 feet. It creates a 30-foot Emanation, can move up to 60 feet as a Bonus Action, and lasts 1 minute or until you have the Incapacitated condition. Once per Short or Long Rest, or expend a use of Wild Shape. Bear Spirit: allies in the area when summoned gain 5 + your Druid level Temporary Hit Points, and have Advantage on Strength checks and saving throws there. Hawk Spirit: Reaction to grant Advantage on an attack roll against a target in the area; Advantage on Wisdom (Perception) checks there. Unicorn Spirit: Advantage on checks to detect creatures in the area; when you cast a spell with a slot that restores Hit Points, each chosen creature in the area regains Hit Points equal to your Druid level.');
add('druid', 'Circle of the Shepherd', 6, 'Mighty Summoner', 'Beasts and Fey you conjure or summon with spells gain +2 Hit Points per Hit Die, and their attacks can deal Force damage or their normal damage type.');
add('druid', 'Circle of the Shepherd', 10, 'Guardian Spirit', 'When a Beast or Fey you summoned with a spell ends its turn in your Spirit Totem aura, it regains Hit Points equal to half your Druid level.');
add('druid', 'Circle of the Shepherd', 14, 'Faithful Summons', 'If you are reduced to 0 Hit Points or Incapacitated against your will, you immediately gain the benefits of Conjure Animals cast as a level 9 spell (no Concentration required, lasts 1 hour). Once per Long Rest.');

/* Fighter ------------------------------------------------------------------- */

add('fighter', 'Arcane Archer', 3, 'Arcane Archer Lore', 'You gain proficiency in Arcana or Nature, and you learn Druidcraft or Prestidigitation (Intelligence is your spellcasting ability for it).');
add('fighter', 'Arcane Archer', 3, 'Arcane Shot', 'You learn two Arcane Shots of your choice, and you gain another at Fighter levels 7, 10, 15, and 18. Save DC = 8 + your Intelligence modifier + Proficiency Bonus. You can apply a shot once per turn when you fire a Shortbow or Longbow arrow as part of the Attack action; you have 2 uses per Short or Long Rest. Banishing Arrow: Charisma save or banished to the Feywild (Speed 0, Incapacitated) until the end of its next turn; at level 18 it deals 2d6 Force damage on hit. Beguiling Arrow: extra 2d6 Psychic damage (4d6 at level 18); Wisdom save or Charmed by an ally within 30 feet until the start of your next turn. Bursting Arrow: the target and creatures within 10 feet take 2d6 Force damage (4d6 at level 18). Enfeebling Arrow: extra 2d6 Necrotic damage (4d6 at level 18); Constitution save or weapon attack damage is halved until the start of your next turn. Grasping Arrow: extra 2d6 Poison damage (4d6 at level 18), Speed reduced by 10 feet, and 2d6 Slashing damage (4d6 at level 18) the first time each turn it moves 1+ feet without teleporting; a Strength (Athletics) check against the DC removes the brambles (1 minute). Piercing Arrow: a 1-foot-wide, 30-foot-long Line (ignores Cover); Dexterity save, arrow damage plus 1d6 Piercing (2d6 at level 18), half on a success. Seeking Arrow: choose a creature you saw in the past minute (ignores Half and Three-Quarters Cover); Dexterity save, arrow damage plus 1d6 Force (2d6 at level 18) and you learn its location, half on a success. Shadow Arrow: extra 2d6 Psychic damage (4d6 at level 18); Wisdom save or it can’t see beyond 5 feet until the start of your next turn.');
add('fighter', 'Arcane Archer', 7, 'Magic Arrow & Curving Shot', 'Magic Arrow: nonmagical arrows fired from a Shortbow or Longbow can deal Force damage or their normal damage type. Curving Shot: when you miss with an arrow, take a Bonus Action to reroll the attack against a different target within 60 feet of the original target.');
add('fighter', 'Arcane Archer', 15, 'Ever-Ready Shot', 'If you roll Initiative with no Arcane Shot uses remaining, you regain one use.');

add('fighter', 'Cavalier', 3, 'Bonus Proficiency', 'You gain proficiency in one of these skills: Animal Handling, History, Insight, Performance, or Persuasion (or you learn one language).');
add('fighter', 'Cavalier', 3, 'Born to the Saddle', 'You have Advantage on saving throws to avoid falling off your mount. You land on your feet from falls of 10 feet or less. Mounting or dismounting costs 5 feet of movement.');
add('fighter', 'Cavalier', 3, 'Unwavering Mark', 'When you hit with a melee weapon attack, you can mark the target until the end of your next turn. Within 5 feet of you, it has Disadvantage on attacks that don’t target you. If it damages someone else, you can make a special melee attack against it as a Bonus Action on your next turn with Advantage and extra damage equal to half your Fighter level. You can do this a number of times equal to your Strength modifier (minimum 1) per Long Rest.');
add('fighter', 'Cavalier', 7, 'Warding Maneuver', 'As a Reaction when you or a creature within 5 feet is hit while you wield a Melee weapon or Shield: roll 1d8 and add it to the target’s AC. If the attack still hits, the target has Resistance to that attack’s damage. Usable a number of times equal to your Constitution modifier (minimum 1) per Long Rest.');
add('fighter', 'Cavalier', 10, 'Hold the Line', 'Creatures provoke an Opportunity Attack when they move 5 feet or more within your reach. When you hit with such an attack, their Speed becomes 0 until the end of the turn.');
add('fighter', 'Cavalier', 15, 'Ferocious Charger', 'If you move 10 feet straight toward a target before attacking it, on a hit the target makes a Strength save (DC 8 + your Strength modifier + Proficiency Bonus) or has the Prone condition. Once per turn.');
add('fighter', 'Cavalier', 18, 'Vigilant Defender', 'You get a special Reaction once on every other creature’s turn that you can use only for Opportunity Attacks. You can’t use it on the same turn as your normal Reaction.');

add('fighter', 'Samurai', 3, 'Bonus Proficiency', 'You gain proficiency in one of these skills: History, Insight, Performance, or Persuasion (or you learn one language).');
add('fighter', 'Samurai', 3, 'Fighting Spirit', 'As a Bonus Action, you gain Advantage on weapon attack rolls until the end of the turn and 5 Temporary Hit Points (10 at level 10, 15 at level 15). You have 3 uses per Long Rest.');
add('fighter', 'Samurai', 7, 'Elegant Courtier', 'You add your Wisdom modifier to Charisma (Persuasion) checks. You gain proficiency in Wisdom saving throws (or Intelligence or Charisma if you are already proficient in Wisdom).');
add('fighter', 'Samurai', 10, 'Tireless Spirit', 'When you roll Initiative with no Fighting Spirit uses remaining, you regain one use.');
add('fighter', 'Samurai', 15, 'Rapid Strike', 'Once per turn during the Attack action, if you have Advantage on an attack roll, you can forgo the Advantage to make an additional weapon attack against that target.');
add('fighter', 'Samurai', 18, 'Strength before Death', 'When you are reduced to 0 Hit Points (but not killed outright), you can take a Reaction to delay having the Unconscious condition and immediately take an extra turn. Once per Long Rest.');

/* Monk ---------------------------------------------------------------------- */

add('monk', 'Warrior of the Drunken Master', 3, 'Bonus Proficiencies', 'You gain proficiency in Performance and with Brewer’s Supplies.');
add('monk', 'Warrior of the Drunken Master', 3, 'Drunken Technique', 'Whenever you use Flurry of Blows, you gain the benefit of the Disengage action and your Speed increases by 10 feet until the end of the turn.');
add('monk', 'Warrior of the Drunken Master', 6, 'Tipsy Sway', 'Leap to Your Feet: you can stand up from the Prone condition using 5 feet of movement. Redirect Attack: as a Reaction when you are missed by a melee attack, spend 1 Focus Point to make the attack hit another creature you can see within 5 feet.');
add('monk', 'Warrior of the Drunken Master', 11, 'Drunkard’s Luck', 'You can spend 2 Focus Points to cancel the Disadvantage on a D20 Test.');
add('monk', 'Warrior of the Drunken Master', 17, 'Intoxicated Frenzy', 'You can make up to 3 additional attacks with Flurry of Blows (up to 5 total, or 6 with Heightened Focus), provided each attack targets a different creature this turn.');

add('monk', 'Warrior of the Kensei', 3, 'Path of the Kensei', 'Kensei Weapons: choose 1 Melee and 1 Ranged weapon (no Heavy or Special property; Longbow is allowed) as Monk weapons; choose another at levels 6, 11, and 17. Agile Parry: if you make an Unarmed Strike during the Attack action while holding a Melee Kensei weapon, you gain +2 AC until the start of your next turn. Kensei’s Shot: as a Bonus Action, ranged Kensei weapon hits deal an extra 1d4 damage of the weapon’s type until the end of the turn. Way of the Brush: proficiency with Calligrapher’s Supplies or Painter’s Supplies.');
add('monk', 'Warrior of the Kensei', 6, 'One with the Blade', 'Forceful Kensei Weapons: Kensei weapon attacks can deal Force damage or their normal damage type. Deft Strike: once per turn when you hit with a Kensei weapon, spend 1 Focus Point to deal extra damage equal to your Martial Arts die.');
add('monk', 'Warrior of the Kensei', 11, 'Sharpen the Blade', 'As a Bonus Action, spend up to 3 Focus Points to grant one Kensei weapon a bonus to attack and damage rolls equal to the Focus Points spent for 1 minute (no effect on magic weapons that already have a bonus).');
add('monk', 'Warrior of the Kensei', 17, 'Unerring Accuracy', 'Once per turn, you can reroll a missed attack roll with a Monk weapon.');

add('monk', 'Warrior of the Sun Soul', 3, 'Radiant Sun Bolt', 'You can make a ranged spell attack with a 30-foot range (Dexterity, Radiant damage, Martial Arts die). You can spend 1 Focus Point to make it twice as a Bonus Action after using it in the Attack action.');
add('monk', 'Warrior of the Sun Soul', 6, 'Searing Arc Strike', 'Immediately after the Attack action, you can spend 2 Focus Points to cast Burning Hands as a Bonus Action. You can spend extra Focus Points to upcast it, up to a total equal to half your Monk level.');
add('monk', 'Warrior of the Sun Soul', 11, 'Searing Sunburst', 'As a Magic action, create a 20-foot-radius Sphere within 150 feet (Constitution save) dealing 2d6 Radiant damage. You can spend up to 3 Focus Points to add 2d6 Radiant damage per point.');
add('monk', 'Warrior of the Sun Soul', 17, 'Sun Shield', 'You shed Bright Light in a 30-foot radius and Dim Light for an additional 30 feet. As a Reaction when you are hit by a melee attack while the light shines, you deal 5 + your Wisdom modifier Radiant damage to the attacker.');

/* Paladin ------------------------------------------------------------------- */

add('paladin', 'Oath of Conquest', 3, 'Oath Spells', 'You always have these spells prepared. Paladin level 3: Armor of Agathys, Command. Level 5: Hold Person, Spiritual Weapon. Level 9: Bestow Curse, Fear. Level 13: Dominate Beast, Stoneskin. Level 17: Cloudkill, Dominate Person.');
add('paladin', 'Oath of Conquest', 3, 'Channel Divinity', 'Conquering Presence: as a Magic action, each chosen creature within 30 feet makes a Wisdom save or has the Frightened condition for 1 minute (it repeats the save at the end of its turns). Guided Strike: you gain a +10 bonus to an attack roll after seeing the roll, before the DM declares whether it hits.');
add('paladin', 'Oath of Conquest', 7, 'Aura of Conquest', 'While you are in your Aura of Protection, creatures Frightened of you have Speed 0 and take Psychic damage equal to half your Paladin level if they start their turn there.');
add('paladin', 'Oath of Conquest', 15, 'Scornful Rebuke', 'When you are hit by an attack while you aren’t Incapacitated, the attacker takes Psychic damage equal to your Charisma modifier (minimum 1).');
add('paladin', 'Oath of Conquest', 20, 'Invincible Conqueror', 'As a Bonus Action, you gain Resistance to all damage, can make one additional attack in the Attack action, and your Melee weapon attacks score a Critical Hit on a 19–20 on the d20, for 1 minute. Once per Long Rest, or expend a level 5 spell slot to restore this use.');

add('paladin', 'Oath of Redemption', 3, 'Oath Spells', 'You always have these spells prepared. Paladin level 3: Sanctuary, Sleep. Level 5: Calm Emotions, Hold Person. Level 9: Counterspell, Hypnotic Pattern. Level 13: Otiluke’s Resilient Sphere, Stoneskin. Level 17: Hold Monster, Wall of Force.');
add('paladin', 'Oath of Redemption', 3, 'Channel Divinity', 'Emissary of Peace: as a Bonus Action, you gain a +5 bonus to Charisma (Persuasion) checks for 10 minutes. Rebuke the Violent: as a Reaction when an attacker within 30 feet damages another creature, the attacker makes a Wisdom save and takes Radiant damage equal to the damage dealt (half on a success).');
add('paladin', 'Oath of Redemption', 7, 'Aura of the Guardian', 'When a creature in your Aura of Protection takes damage, you can take a Reaction to take that damage instead. The damage can’t be reduced in any way.');
add('paladin', 'Oath of Redemption', 15, 'Protective Spirit', 'At the end of each of your turns in combat, if you are Bloodied and not Incapacitated, you regain 1d6 + half your Paladin level Hit Points.');
add('paladin', 'Oath of Redemption', 20, 'Emissary of Redemption', 'As a Bonus Action, you gain Resistance to all damage dealt by other creatures and attackers take Radiant damage equal to half the damage you take, for 1 minute. The retaliation is disabled against a creature you attack, damage, or cast a spell on until you finish a Long Rest. Once per Long Rest, or expend a level 5 spell slot to restore this use.');

/* Ranger -------------------------------------------------------------------- */

add('ranger', 'Horizon Walker', 3, 'Horizon Walker Spells', 'You always have these spells prepared. Ranger level 3: Protection from Evil and Good. Level 5: Misty Step. Level 9: Haste. Level 13: Banishment. Level 17: Teleportation Circle.');
add('ranger', 'Horizon Walker', 3, 'Detect Portal', 'As a Magic action, detect the distance and direction to the closest planar portal within 1 mile. Once per Short or Long Rest.');
add('ranger', 'Horizon Walker', 3, 'Planar Warrior', 'As a Bonus Action, choose one creature within 30 feet. The next time you hit it with a weapon attack this turn, the attack deals Force damage instead of its normal type and deals an extra 1d8 Force damage (2d8 at level 11).');
add('ranger', 'Horizon Walker', 7, 'Ethereal Step', 'As a Bonus Action, cast Etherealness without a spell slot, ending at the end of the turn. Once per Short or Long Rest.');
add('ranger', 'Horizon Walker', 11, 'Distant Strike', 'During the Attack action, you can teleport up to 10 feet before each attack. If you attack at least two different creatures, you can make 1 additional attack against a third creature.');
add('ranger', 'Horizon Walker', 15, 'Spectral Defense', 'As a Reaction when you take damage from an attack, you gain Resistance to all of that attack’s damage this turn.');

add('ranger', 'Monster Slayer', 3, 'Monster Slayer Spells', 'You always have these spells prepared. Ranger level 3: Protection from Evil and Good. Level 5: Zone of Truth. Level 9: Magic Circle. Level 13: Banishment. Level 17: Hold Monster.');
add('ranger', 'Monster Slayer', 3, 'Hunter’s Sense', 'As a Magic action, learn the Immunities, Resistances, and Vulnerabilities of one creature within 60 feet. Usable a number of times equal to your Wisdom modifier (minimum 1) per Long Rest.');
add('ranger', 'Monster Slayer', 3, 'Slayer’s Prey', 'As a Bonus Action, designate one creature within 60 feet. The first weapon hit each turn against it deals an extra 1d6 damage. Lasts until a Short or Long Rest or until you designate a new target.');
add('ranger', 'Monster Slayer', 7, 'Supernatural Defense', 'You add 1d6 to saving throws forced by your Slayer’s Prey target and to checks to escape its Grapple.');
add('ranger', 'Monster Slayer', 11, 'Magic-User’s Nemesis', 'As a Reaction when a creature within 60 feet casts a spell or teleports, it makes a Wisdom save or the spell or teleport fails and is wasted. Once per Short or Long Rest.');
add('ranger', 'Monster Slayer', 15, 'Slayer’s Counter', 'As a Reaction when your Slayer’s Prey target forces you to make a save, make one weapon attack against it immediately before rolling. On a hit, your save automatically succeeds.');

/* Rogue --------------------------------------------------------------------- */

add('rogue', 'Inquisitive', 3, 'Ear for Deceit', 'On Wisdom (Insight) checks to detect lies, treat a roll of 7 or lower on the d20 as an 8.');
add('rogue', 'Inquisitive', 3, 'Eye for Detail', 'As a Bonus Action, make a Wisdom (Perception) check to spot a hidden creature or object, or an Intelligence (Investigation) check to uncover clues.');
add('rogue', 'Inquisitive', 3, 'Insightful Fighting', 'As a Bonus Action, make a Wisdom (Insight) check against the target’s Charisma (Deception). On a success, you can use Sneak Attack against that target without Advantage (unless you have Disadvantage) for 1 minute.');
add('rogue', 'Inquisitive', 9, 'Steady Eye', 'You have Advantage on Perception and Investigation checks if you move no more than half your Speed on the same turn.');
add('rogue', 'Inquisitive', 13, 'Unerring Eye', 'As a Magic action, sense Illusions, shapechangers not in their original form, and other deceptive magic within 30 feet. Usable a number of times equal to your Wisdom modifier (minimum 1) per Long Rest.');
add('rogue', 'Inquisitive', 17, 'Eye for Weakness', 'While Insightful Fighting applies to a creature, your Sneak Attack damage against it increases by 3d6.');

add('rogue', 'Mastermind', 3, 'Master of Intrigue', 'You gain proficiency with the Disguise Kit, Forgery Kit, one Gaming Set, and two languages. You can mimic speech patterns and accents after listening for 1 minute.');
add('rogue', 'Mastermind', 3, 'Master of Tactics', 'You can use the Help action as a Bonus Action. When you aid an ally’s attack, the target can be within 30 feet if it can see or hear you.');
add('rogue', 'Mastermind', 9, 'Insightful Manipulator', 'After observing or interacting with a creature for 1 minute outside combat, you learn if it is equal, superior, or inferior to you in two of: Intelligence, Wisdom, Charisma, or class levels.');
add('rogue', 'Mastermind', 13, 'Misdirection', 'As a Reaction when you are targeted by an attack while a creature within 5 feet of you grants you Cover, redirect the attack to that creature.');
add('rogue', 'Mastermind', 17, 'Soul of Deceit', 'Your thoughts can’t be read unless you allow it; you can present false thoughts with a Deception check contested by Insight. Magic that determines truth always indicates you are truthful if you choose, and you are immune to magic that compels truth.');

add('rogue', 'Scout', 3, 'Skirmisher', 'As a Reaction when an enemy ends its turn within 5 feet of you, move up to half your Speed without provoking Opportunity Attacks.');
add('rogue', 'Scout', 3, 'Survivalist', 'You gain proficiency and Expertise in Nature and Survival.');
add('rogue', 'Scout', 9, 'Superior Mobility', 'Your Speed increases by 10 feet.');
add('rogue', 'Scout', 13, 'Ambush Master', 'You have Advantage on Initiative rolls. The first creature you hit in round 1 of combat has attacks against it made with Advantage until the start of your next turn.');
add('rogue', 'Scout', 17, 'Sudden Strike', 'As a Bonus Action after the Attack action, make one additional attack. You can benefit from Sneak Attack even if you already used it this turn, but not against the same target twice.');

add('rogue', 'Swashbuckler', 3, 'Fancy Footwork', 'If you make a melee attack against a creature on your turn, it can’t make Opportunity Attacks against you for the rest of the turn.');
add('rogue', 'Swashbuckler', 3, 'Rakish Audacity', 'You add your Charisma modifier to Initiative rolls. You can use Sneak Attack without Advantage if you are within 5 feet of the target, no other creatures are within 5 feet of you, and you don’t have Disadvantage.');
add('rogue', 'Swashbuckler', 9, 'Panache', 'As an Action, make a Charisma (Persuasion) check against the target’s Wisdom (Insight). Hostile target: on a success, it has Disadvantage on attacks and can’t make Opportunity Attacks against others for 1 minute. Non-hostile target: on a success, it has the Charmed condition for 1 minute.');
add('rogue', 'Swashbuckler', 13, 'Elegant Maneuver', 'As a Bonus Action, you have Advantage on the next Dexterity (Acrobatics) or Strength (Athletics) check you make this turn.');
add('rogue', 'Swashbuckler', 17, 'Master Duelist', 'You can reroll a missed attack roll with Advantage. Once per Short or Long Rest.');

/* Sorcerer ------------------------------------------------------------------ */

add('sorcerer', 'Divine Soul', 3, 'Divine Magic', 'You choose your Sorcerer spells from the Cleric spell list. You gain one always-prepared bonus spell based on your affinity: Cure Wounds (Good), Inflict Wounds (Evil), Bless (Law), Bane (Chaos), or Protection from Evil and Good (Neutrality).');
add('sorcerer', 'Divine Soul', 3, 'Favored by the Gods', 'When you fail a saving throw or miss with an attack roll, you can add 2d4 to the total. Once per Short or Long Rest.');
add('sorcerer', 'Divine Soul', 6, 'Empowered Healing', 'When you or an ally within 5 feet rolls healing dice for a spell, you can spend 1 Sorcery Point to reroll any number of those dice once. Once per turn.');
add('sorcerer', 'Divine Soul', 14, 'Otherworldly Wings', 'As a Bonus Action, manifest spectral wings, giving you a Fly Speed of 30 feet.');
add('sorcerer', 'Divine Soul', 18, 'Unearthly Recovery', 'As a Bonus Action when you are Bloodied, regain Hit Points equal to half your Hit Point maximum. Once per Long Rest.');

add('sorcerer', 'Shadow Magic', 3, 'Eyes of the Dark', 'You have Darkvision with a range of 120 feet. You always have Darkness prepared; you can cast it with 2 Sorcery Points to see through it.');
add('sorcerer', 'Shadow Magic', 3, 'Strength of the Grave', 'When you are reduced to 0 Hit Points (unless the damage is Radiant or from a Critical Hit), you can make a Charisma save (DC 5 + the damage taken) to drop to 1 Hit Point instead. Once per Long Rest on a success.');
add('sorcerer', 'Shadow Magic', 6, 'Hound of Ill Omen', 'As a Bonus Action, spend 3 Sorcery Points to summon a Dire Wolf (Medium Monstrosity, Temporary Hit Points equal to half your Sorcerer level). It can move through objects and creatures, and a target within 5 feet of it has Disadvantage on saving throws against your spells. It lasts 5 minutes.');
add('sorcerer', 'Shadow Magic', 14, 'Shadow Walk', 'In Dim Light or Darkness, as a Bonus Action, teleport up to 120 feet to an unoccupied space in Dim Light or Darkness.');
add('sorcerer', 'Shadow Magic', 18, 'Umbral Form', 'As a Bonus Action, spend 6 Sorcery Points to gain Resistance to all damage except Force and Radiant, and you can move through creatures and objects as Difficult Terrain, for 1 minute.');

add('sorcerer', 'Storm Sorcery', 3, 'Wind Speaker & Tempestuous Magic', 'You can speak, read, and write Primordial. As a Bonus Action immediately before or after you cast a spell of level 1 or higher, you can fly up to 10 feet without provoking Opportunity Attacks.');
add('sorcerer', 'Storm Sorcery', 6, 'Heart of the Storm & Storm Guide', 'Heart of the Storm: you have Resistance to Lightning and Thunder damage; when you cast a spell of level 1 or higher that deals Lightning or Thunder damage, chosen creatures within 10 feet take Lightning or Thunder damage equal to half your Sorcerer level. Storm Guide: as a Magic action, stop the rain in a 20-foot-radius Sphere; as a Bonus Action each round, choose the wind direction in a 100-foot-radius Sphere.');
add('sorcerer', 'Storm Sorcery', 14, 'Storm’s Fury', 'As a Reaction when you are hit by a melee attack, the attacker takes Lightning damage equal to your Sorcerer level, and makes a Strength save or is pushed up to 20 feet away from you.');
add('sorcerer', 'Storm Sorcery', 18, 'Wind Soul', 'You have Immunity to Lightning and Thunder damage and a Fly Speed of 60 feet. As a Magic action (once per Short or Long Rest), you can halve your Fly Speed to 30 feet for 1 hour and grant 3 + your Charisma modifier creatures a Fly Speed of 30 feet.');

/* Warlock ------------------------------------------------------------------- */

add('warlock', 'Hexblade Patron', 3, 'Hexblade Spells', 'You always have these spells prepared. Spell level 1: Shield, Wrathful Smite. Level 2: Blur, Branding Smite. Level 3: Blink, Elemental Weapon. Level 4: Phantasmal Killer, Staggering Smite. Level 5: Banishing Smite, Cone of Cold.');
add('warlock', 'Hexblade Patron', 3, 'Hexblade’s Curse', 'As a Bonus Action, curse one creature within 30 feet for 1 minute. You add your Proficiency Bonus to damage rolls against it, your attacks against it score a Critical Hit on a 19–20 on the d20, and if it dies you regain Hit Points equal to your Warlock level + your Charisma modifier (minimum 1). Once per Short or Long Rest.');
add('warlock', 'Hexblade Patron', 3, 'Hex Warrior', 'You gain training with Medium armor, Shields, and Martial weapons. When you finish a Long Rest, you can touch one weapon you are proficient with that lacks the Two-Handed property; you can use Charisma for its attack and damage rolls. This benefit extends to every Pact of the Blade weapon.');
add('warlock', 'Hexblade Patron', 6, 'Accursed Specter', 'When you slay a Humanoid, you can raise it as a Specter (once per Long Rest). It has Temporary Hit Points equal to half your Warlock level and adds your Charisma modifier to its attack rolls, and it serves you until the end of your next Long Rest.');
add('warlock', 'Hexblade Patron', 10, 'Armor of Hexes', 'As a Reaction when you are hit by an attack from your cursed target, roll 1d6. On a 4 or higher, the attack misses you instead.');
add('warlock', 'Hexblade Patron', 14, 'Master of Hexes', 'When your cursed target dies, you can transfer the curse to another creature within 30 feet (you don’t regain Hit Points from the transfer).');

/* Wizard -------------------------------------------------------------------- */

add('wizard', 'War Magic', 3, 'Arcane Deflection & Tactical Wit', 'Arcane Deflection: as a Reaction when you are hit by an attack or fail a save, you gain a +2 bonus to AC against that attack or a +4 bonus to that save; you can cast only cantrips until the end of your next turn. Tactical Wit: you add your Intelligence modifier to Initiative rolls.');
add('wizard', 'War Magic', 6, 'Power Surge', 'You can store a number of Power Surges up to your Intelligence modifier (minimum 1). You start with 1 surge after a Long Rest, regain 1 after a Short Rest if you have none, and gain 1 when you end a spell with Dispel Magic or Counterspell. Once per turn when you deal damage with a spell, you can spend 1 surge to deal extra Force damage equal to half your Wizard level.');
add('wizard', 'War Magic', 10, 'Durable Magic', 'While you maintain Concentration on a spell, you have a +2 bonus to AC and all saving throws.');
add('wizard', 'War Magic', 14, 'Deflecting Shroud', 'When you use Arcane Deflection, up to three chosen creatures within 60 feet each take Force damage equal to half your Wizard level.');

export const XGE_SUBCLASS_FEATURES_2024 = MAP;
