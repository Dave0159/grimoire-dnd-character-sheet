/**
 * Player's Handbook feats for the Character Builder.
 * Text is taken from `phb_2024_feats.md` (Origin, General, Fighting Style, Epic Boon)
 * and `phb_2014_feats.md` (alphabetical).
 *
 * `abilityOptions` lists the abilities a feat can increase by 1 per pick, `abilityPicks`
 * the number of picks (Ability Score Improvement gets 2 picks: +2 one ability or +1/+1).
 */
import type { AbilityKey, FeatOption } from '../types';

const ALL: AbilityKey[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const PHB_FEATS_2024: FeatOption[] = [
  /* ------------------------------ Origin feats ----------------------------- */
  {
    id: 'alert',
    name: 'Alert',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Initiative Proficiency: when you roll Initiative, you can add your Proficiency Bonus to the roll. Initiative Swap: immediately after you roll Initiative, you can swap your Initiative with the Initiative of one willing ally in the same combat. You can’t make this swap if you or the ally has the Incapacitated condition.',
  },
  {
    id: 'crafter',
    name: 'Crafter',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Tool Proficiency: you gain proficiency with three different Artisan’s Tools of your choice. Discount: whenever you buy a nonmagical item, you receive a 20 percent discount on it. Fast Crafting: when you finish a Long Rest, you can craft one piece of gear from the Fast Crafting table, provided you have the Artisan’s Tools for it and proficiency with those tools. The item lasts until you finish another Long Rest.',
  },
  {
    id: 'healer',
    name: 'Healer',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Battle Medic: if you have a Healer’s Kit, you can expend one use of it and tend to a creature within 5 feet of yourself as a Utilize action. That creature can expend one of its Hit Point Dice, and you then roll that die. The creature regains a number of Hit Points equal to the roll plus your Proficiency Bonus. Healing Rerolls: whenever you roll a die to determine the number of Hit Points you restore with a spell or with this feat’s Battle Medic benefit, you can reroll the die if it rolls a 1, and you must use the new roll.',
  },
  {
    id: 'lucky',
    name: 'Lucky',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Luck Points: you have a number of Luck Points equal to your Proficiency Bonus and can spend the points on the benefits below. You regain expended Luck Points when you finish a Long Rest. Advantage: when you roll a d20 for a D20 Test, you can spend 1 Luck Point to give yourself Advantage on the roll. Disadvantage: when a creature rolls a d20 for an attack roll against you, you can spend 1 Luck Point to impose Disadvantage on that roll.',
  },
  {
    id: 'magic-initiate',
    name: 'Magic Initiate',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Two Cantrips: you learn two cantrips of your choice from the Cleric, Druid, or Wizard spell list. Intelligence, Wisdom, or Charisma is your spellcasting ability for this feat’s spells (choose when you select this feat). Level 1 Spell: choose a level 1 spell from the same list. You always have that spell prepared. You can cast it once without a spell slot, and regain that ability on a Long Rest. You can also cast it using any spell slots you have. Spell Change: whenever you gain a new level, you can replace one of the spells with another of the same level from the chosen list. Repeatable: you can take this feat more than once, but you must choose a different spell list each time.',
  },
  {
    id: 'musician',
    name: 'Musician',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Instrument Training: you gain proficiency with three Musical Instruments of your choice. Encouraging Song: as you finish a Short or Long Rest, you can play a song on a Musical Instrument with which you have proficiency and give Heroic Inspiration to allies who hear the song. The number of allies you can affect equals your Proficiency Bonus.',
  },
  {
    id: 'savage-attacker',
    name: 'Savage Attacker',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'You’ve trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon’s damage dice twice and use either roll against the target.',
  },
  {
    id: 'skilled',
    name: 'Skilled',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description: 'You gain proficiency in any combination of three skills or tools of your choice. Repeatable: you can take this feat more than once.',
  },
  {
    id: 'tavern-brawler',
    name: 'Tavern Brawler',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Enhanced Unarmed Strike: when you hit with your Unarmed Strike and deal damage, you can deal Bludgeoning damage equal to 1d4 plus your Strength modifier instead of the normal damage. Damage Rerolls: whenever you roll a damage die for your Unarmed Strike, you can reroll the die if it rolls a 1, and you must use the new roll. Improvised Weaponry: you have proficiency with improvised weapons. Push: when you hit a creature with an Unarmed Strike as part of the Attack action, you can deal damage and push it 5 feet away. Once per turn.',
  },
  {
    id: 'tough',
    name: 'Tough',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Origin',
    prerequisite: 'None',
    description:
      'Your Hit Point maximum increases by an amount equal to twice your character level when you gain this feat. Whenever you gain a character level thereafter, your Hit Point maximum increases by an additional 2 Hit Points.',
  },

  /* ------------------------------ General feats ---------------------------- */
  {
    id: 'ability-score-improvement',
    name: 'Ability Score Improvement',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ALL,
    abilityPicks: 2,
    abilityRepeat: true,
    description:
      'Increase one ability score of your choice by 2, or increase two ability scores of your choice by 1. This feat can’t increase an ability score above 20. Repeatable: you can take this feat more than once. Pick the same ability twice for +2, or two different abilities for +1/+1.',
  },
  {
    id: 'actor',
    name: 'Actor',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Charisma 13+',
    abilityOptions: ['cha'],
    description:
      'Ability Score Increase: increase your Charisma score by 1, to a maximum of 20. Impersonation: while disguised as a real or fictional person, you have Advantage on Charisma (Deception or Performance) checks to convince others that you are that person. Mimicry: you can mimic the sounds of other creatures, including speech (DC 8 plus your Charisma modifier and Proficiency Bonus to detect).',
  },
  {
    id: 'athlete',
    name: 'Athlete',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength or Dexterity 13+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Climb Speed: you gain a Climb Speed equal to your Speed. Hop Up: when you have the Prone condition, you can right yourself with only 5 feet of movement. Jumping: you can make a running Long or High Jump after moving only 5 feet.',
  },
  {
    id: 'charger',
    name: 'Charger',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength or Dexterity 13+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Improved Dash: when you take the Dash action, your Speed increases by 10 feet for that action. Charge Attack: if you move at least 10 feet in a straight line toward a target before hitting it with a melee attack as part of the Attack action, you gain a 1d8 bonus to the attack’s damage roll or push the target up to 10 feet away. Once per turn.',
  },
  {
    id: 'chef',
    name: 'Chef',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['con', 'wis'],
    description:
      'Ability Score Increase: increase your Constitution or Wisdom score by 1, to a maximum of 20. Cook’s Utensils: you gain proficiency with Cook’s Utensils if you don’t already have it. Replenishing Meal: as part of a Short Rest, you can cook special food for a number of creatures equal to 4 plus your Proficiency Bonus. Any creature who eats the food and spends Hit Dice regains an extra 1d8 Hit Points. Bolstering Treats: with 1 hour of work or on a Long Rest, you can cook treats equal to your Proficiency Bonus. A creature that eats one as a Bonus Action gains Temporary Hit Points equal to your Proficiency Bonus.',
  },
  {
    id: 'crossbow-expert',
    name: 'Crossbow Expert',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Dexterity 13+',
    abilityOptions: ['dex'],
    description:
      'Ability Score Increase: increase your Dexterity score by 1, to a maximum of 20. Ignore Loading: you ignore the Loading property of Hand, Heavy, and Light Crossbows. Firing in Melee: being within 5 feet of an enemy doesn’t impose Disadvantage on your attack rolls with crossbows. Dual Wielding: when you make the extra attack of the Light property with a crossbow that has the Light property, you can add your ability modifier to its damage.',
  },
  {
    id: 'crusher',
    name: 'Crusher',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'con'],
    description:
      'Ability Score Increase: increase your Strength or Constitution score by 1, to a maximum of 20. Push: once per turn, when you hit a creature with an attack that deals Bludgeoning damage, you can move it 5 feet to an unoccupied space if it is no more than one size larger than you. Enhanced Critical: when you score a Critical Hit that deals Bludgeoning damage, attack rolls against that creature have Advantage until the start of your next turn.',
  },
  {
    id: 'defensive-duelist',
    name: 'Defensive Duelist',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Dexterity 13+',
    abilityOptions: ['dex'],
    description:
      'Ability Score Increase: increase your Dexterity score by 1, to a maximum of 20. Parry: if you’re holding a Finesse weapon and another creature hits you with a melee attack, you can take a Reaction to add your Proficiency Bonus to your Armor Class, potentially causing the attack to miss. The bonus lasts until the start of your next turn.',
  },
  {
    id: 'dual-wielder',
    name: 'Dual Wielder',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength or Dexterity 13+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Enhanced Dual Wielding: when you take the Attack action and attack with a Light weapon, you can make one extra attack as a Bonus Action later on the same turn with a different Melee weapon that lacks Two-Handed. You don’t add your ability modifier to the extra attack’s damage unless it is negative. Quick Draw: you can draw or stow two weapons that lack Two-Handed when you would normally draw or stow only one.',
  },
  {
    id: 'durable',
    name: 'Durable',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['con'],
    description:
      'Ability Score Increase: increase your Constitution score by 1, to a maximum of 20. Defy Death: you have Advantage on Death Saving Throws. Speedy Recovery: as a Bonus Action, you can expend one Hit Point Die, roll it, and regain Hit Points equal to the roll.',
  },
  {
    id: 'elemental-adept',
    name: 'Elemental Adept',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Spellcasting or Pact Magic Feature',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Energy Mastery: choose Acid, Cold, Fire, Lightning, or Thunder. Spells you cast ignore Resistance to that type, and you can treat any 1 on a damage die of that type as a 2. Repeatable: you can take this feat more than once, choosing a different damage type each time.',
  },
  {
    id: 'fey-touched',
    name: 'Fey-Touched',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Fey Magic: choose one level 1 spell from Divination or Enchantment. You always have that spell and Misty Step prepared. You can cast each once without a spell slot, regaining the use on a Long Rest. You can also cast them with spell slots. The spellcasting ability is the ability increased by this feat.',
  },
  {
    id: 'grappler',
    name: 'Grappler',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength or Dexterity 13+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Punch and Grab: when you hit a creature with an Unarmed Strike as part of the Attack action, you can use both the Damage and Grapple options. Once per turn. Attack Advantage: you have Advantage on attack rolls against a creature Grappled by you. Fast Wrestler: you don’t spend extra movement to move a creature Grappled by you if it is your size or smaller.',
  },
  {
    id: 'great-weapon-master',
    name: 'Great Weapon Master',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength 13+',
    abilityOptions: ['str'],
    description:
      'Ability Score Increase: increase your Strength score by 1, to a maximum of 20. Heavy Weapon Mastery: when you hit a creature with a Heavy weapon as part of the Attack action, you can cause it to deal extra damage equal to your Proficiency Bonus. Hew: immediately after you score a Critical Hit with a Melee weapon or reduce a creature to 0 Hit Points with one, you can make one attack with the same weapon as a Bonus Action.',
  },
  {
    id: 'heavily-armored',
    name: 'Heavily Armored',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Medium Armor Training',
    abilityOptions: ['con', 'str'],
    description:
      'Ability Score Increase: increase your Constitution or Strength score by 1, to a maximum of 20. Armor Training: you gain training with Heavy armor.',
  },
  {
    id: 'heavy-armor-master',
    name: 'Heavy Armor Master',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Heavy Armor Training',
    abilityOptions: ['con', 'str'],
    description:
      'Ability Score Increase: increase your Constitution or Strength score by 1, to a maximum of 20. Damage Reduction: when you’re hit by an attack while wearing Heavy armor, any Bludgeoning, Piercing, and Slashing damage dealt by that attack is reduced by your Proficiency Bonus.',
  },
  {
    id: 'inspiring-leader',
    name: 'Inspiring Leader',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Wisdom or Charisma 13+',
    abilityOptions: ['wis', 'cha'],
    description:
      'Ability Score Increase: increase your Wisdom or Charisma score by 1, to a maximum of 20. Bolstering Performance: when you finish a Short or Long Rest, you can give an inspiring performance and choose up to six allies (including yourself) within 30 feet who witness it. Each gains Temporary Hit Points equal to your character level plus the modifier of the ability increased by this feat.',
  },
  {
    id: 'keen-mind',
    name: 'Keen Mind',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Intelligence 13+',
    abilityOptions: ['int'],
    description:
      'Ability Score Increase: increase your Intelligence score by 1, to a maximum of 20. Lore Knowledge: choose Arcana, History, Investigation, Nature, or Religion. If you lack proficiency in it, you gain proficiency; if you already have proficiency, you gain Expertise. Quick Study: you can take the Study action as a Bonus Action.',
  },
  {
    id: 'lightly-armored',
    name: 'Lightly Armored',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Armor Training: you gain training with Light armor and Shields.',
  },
  {
    id: 'mage-slayer',
    name: 'Mage Slayer',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Concentration Breaker: when you damage a creature that is concentrating, it has Disadvantage on the save to maintain Concentration. Guarded Mind: if you fail an Intelligence, Wisdom, or Charisma saving throw, you can cause yourself to succeed instead. Once per Short or Long Rest.',
  },
  {
    id: 'martial-weapon-training',
    name: 'Martial Weapon Training',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Weapon Proficiency: you gain proficiency with Martial weapons.',
  },
  {
    id: 'medium-armor-master',
    name: 'Medium Armor Master',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Medium Armor Training',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Dexterous Wearer: while wearing Medium armor, you can add 3, rather than 2, to your AC if you have a Dexterity score of 16 or higher.',
  },
  {
    id: 'mounted-combatant',
    name: 'Mounted Combatant',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex', 'wis'],
    description:
      'Ability Score Increase: increase your Strength, Dexterity, or Wisdom score by 1, to a maximum of 20. Mounted Strike: while mounted, you have Advantage on attack rolls against unmounted creatures within 5 feet of your mount that are at least one size smaller. Leap Aside: when your mount makes a Dexterity save for half damage, it takes none on a success and half on a failure. Veer: while mounted, you can force an attack that hits your mount to hit you instead.',
  },
  {
    id: 'moderately-armored',
    name: 'Moderately Armored',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Light Armor Training',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Armor Training: you gain training with Medium armor.',
  },
  {
    id: 'observant',
    name: 'Observant',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Intelligence or Wisdom 13+',
    abilityOptions: ['int', 'wis'],
    description:
      'Ability Score Increase: increase your Intelligence or Wisdom score by 1, to a maximum of 20. Keen Observer: choose Insight, Investigation, or Perception. If you lack proficiency, you gain proficiency; if you already have proficiency, you gain Expertise. Quick Search: you can take the Search action as a Bonus Action.',
  },
  {
    id: 'piercer',
    name: 'Piercer',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Puncture: once per turn, when you hit a creature with an attack that deals Piercing damage, you can reroll one of the attack’s damage dice, and you must use the new roll. Enhanced Critical: when you score a Critical Hit that deals Piercing damage, you can roll one additional damage die.',
  },
  {
    id: 'poisoner',
    name: 'Poisoner',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['dex', 'int'],
    description:
      'Ability Score Increase: increase your Dexterity or Intelligence score by 1, to a maximum of 20. Potent Poison: when you make a damage roll that deals Poison damage, it ignores Resistance to Poison damage. Brew Poison: you gain proficiency with the Poisoner’s Kit. With 1 hour of work and 50 GP of materials, you can create a number of poison doses equal to your Proficiency Bonus. As a Bonus Action, apply a dose to a weapon or ammunition; it lasts 1 minute or until you deal damage. A creature hit must succeed on a Constitution save (DC 8 plus the increased ability modifier plus Proficiency Bonus) or take 2d8 Poison damage and have the Poisoned condition until the end of your next turn.',
  },
  {
    id: 'polearm-master',
    name: 'Polearm Master',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength or Dexterity 13+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Pole Strike: immediately after you take the Attack action and attack with a Quarterstaff, a Spear, or a weapon with the Heavy and Reach properties, you can use a Bonus Action to make a melee attack with the opposite end (1d4 Bludgeoning). Reactive Strike: while holding such a weapon, you can take a Reaction to make one melee attack against a creature that enters your reach.',
  },
  {
    id: 'resilient',
    name: 'Resilient',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ALL,
    description:
      'Choose one ability in which you lack saving throw proficiency. The chosen ability score increases by 1, to a maximum of 20, and you gain proficiency in saving throws with that ability.',
  },
  {
    id: 'ritual-caster',
    name: 'Ritual Caster',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+; Intelligence, Wisdom, or Charisma 13+',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Ritual Spells: choose a number of level 1 spells equal to your Proficiency Bonus that have the Ritual tag. You always have them prepared and can cast them with any spell slots. The spellcasting ability is the ability increased by this feat. Quick Ritual: you can cast a prepared Ritual spell using its regular casting time without a slot. Once per Long Rest.',
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Strength or Dexterity 13+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Guardian: immediately after a creature within 5 feet of you takes the Disengage action or hits a target other than you with an attack, you can make an Opportunity Attack against it. Halt: when you hit a creature with an Opportunity Attack, its Speed becomes 0 for the rest of the turn.',
  },
  {
    id: 'shadow-touched',
    name: 'Shadow-Touched',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Shadow Magic: choose one level 1 spell from Illusion or Necromancy. You always have that spell and Invisibility prepared. You can cast each once without a spell slot, regaining the use on a Long Rest. You can also cast them with spell slots. The spellcasting ability is the ability increased by this feat.',
  },
  {
    id: 'sharpshooter',
    name: 'Sharpshooter',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Dexterity 13+',
    abilityOptions: ['dex'],
    description:
      'Ability Score Increase: increase your Dexterity score by 1, to a maximum of 20. Bypass Cover: your ranged attacks with weapons ignore Half and Three-Quarters Cover. Firing in Melee: being within 5 feet of an enemy doesn’t impose Disadvantage on your ranged weapon attack rolls. Long Shots: attacking at long range doesn’t impose Disadvantage on your ranged weapon attack rolls.',
  },
  {
    id: 'shield-master',
    name: 'Shield Master',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Shield Training',
    abilityOptions: ['str'],
    description:
      'Ability Score Increase: increase your Strength score by 1, to a maximum of 20. Shield Bash: if you hit a creature within 5 feet with a Melee weapon as part of the Attack action, you can bash it with your Shield. It makes a Strength save (DC 8 + Strength modifier + Proficiency Bonus) or is pushed 5 feet or has the Prone condition. Once per turn. Interpose Shield: if an effect allows a Dexterity save for half damage, you can take a Reaction to take no damage on a success while holding a Shield.',
  },
  {
    id: 'skill-expert',
    name: 'Skill Expert',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ALL,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 20. Skill Proficiency: you gain proficiency in one skill of your choice. Expertise: choose one skill in which you have proficiency but lack Expertise. You gain Expertise with that skill.',
  },
  {
    id: 'skulker',
    name: 'Skulker',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Dexterity 13+',
    abilityOptions: ['dex'],
    description:
      'Ability Score Increase: increase your Dexterity score by 1, to a maximum of 20. Blindsight: you have Blindsight with a range of 10 feet. Fog of War: you gain Advantage on Dexterity (Stealth) checks made as part of the Hide action during combat. Sniper: if you make an attack roll while hidden and miss, the attack does not reveal your location.',
  },
  {
    id: 'slasher',
    name: 'Slasher',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Hamstring: once per turn when you hit a creature with an attack that deals Slashing damage, you can reduce its Speed by 10 feet until the start of your next turn. Enhanced Critical: when you score a Critical Hit that deals Slashing damage, the target has Disadvantage on attack rolls until the start of your next turn.',
  },
  {
    id: 'speedy',
    name: 'Speedy',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Dexterity or Constitution 13+',
    abilityOptions: ['dex', 'con'],
    description:
      'Ability Score Increase: increase your Dexterity or Constitution score by 1, to a maximum of 20. Speed Increase: your Speed increases by 10 feet. Dash over Difficult Terrain: when you take the Dash action, Difficult Terrain doesn’t cost extra movement for the rest of that turn. Agile Movement: Opportunity Attacks have Disadvantage against you.',
  },
  {
    id: 'spell-sniper',
    name: 'Spell Sniper',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Spellcasting or Pact Magic Feature',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Bypass Cover: your spell attack rolls ignore Half and Three-Quarters Cover. Casting in Melee: being within 5 feet of an enemy doesn’t impose Disadvantage on your spell attack rolls. Increased Range: when you cast a spell with a range of at least 10 feet that requires an attack roll, you can increase its range by 60 feet.',
  },
  {
    id: 'telekinetic',
    name: 'Telekinetic',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Minor Telekinesis: you learn Mage Hand. You can cast it without Verbal or Somatic components, the hand can be Invisible, and its range and distance increase by 30 feet. Telekinetic Shove: as a Bonus Action, you can shove one creature within 30 feet. It must succeed on a Strength save (DC 8 plus the increased ability modifier plus Proficiency Bonus) or be moved 5 feet toward or away from you.',
  },
  {
    id: 'telepathic',
    name: 'Telepathic',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Telepathic Utterance: you can speak telepathically to any creature you can see within 60 feet that knows a language you know. Detect Thoughts: you always have Detect Thoughts prepared. You can cast it once without a slot or components, regaining the use on a Long Rest. You can also cast it with spell slots. The spellcasting ability is the ability increased by this feat.',
  },
  {
    id: 'war-caster',
    name: 'War Caster',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+, Spellcasting or Pact Magic Feature',
    abilityOptions: ['int', 'wis', 'cha'],
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20. Concentration: you have Advantage on Constitution saves to maintain Concentration. Reactive Spell: when a creature provokes an Opportunity Attack from you by leaving your reach, you can take a Reaction to cast a spell at it instead. The spell must have a casting time of one action and target only that creature. Somatic Components: you can perform Somatic components even with weapons or a Shield in one or both hands.',
  },
  {
    id: 'weapon-master',
    name: 'Weapon Master',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'General',
    prerequisite: 'Level 4+',
    abilityOptions: ['str', 'dex'],
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 20. Mastery Property: your training with weapons allows you to use the mastery property of one kind of Simple or Martial weapon of your choice, provided you have proficiency with it. Whenever you finish a Long Rest, you can change the kind of weapon.',
  },

  /* -------------------------- Fighting Style feats ------------------------- */
  {
    id: 'archery',
    name: 'Archery',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description: 'You gain a +2 bonus to attack rolls you make with Ranged weapons.',
  },
  {
    id: 'blind-fighting',
    name: 'Blind Fighting',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description: 'You have Blindsight with a range of 10 feet.',
  },
  {
    id: 'defense',
    name: 'Defense',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description: 'While you’re wearing Light, Medium, or Heavy armor, you gain a +1 bonus to Armor Class.',
  },
  {
    id: 'dueling',
    name: 'Dueling',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description: 'When you’re holding a Melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.',
  },
  {
    id: 'great-weapon-fighting',
    name: 'Great Weapon Fighting',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description:
      'When you roll damage for an attack with a Melee weapon you are holding with two hands, you can treat any 1 or 2 on a damage die as a 3. The weapon must have the Two-Handed or Versatile property.',
  },
  {
    id: 'interception',
    name: 'Interception',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description:
      'When a creature you can see hits another creature within 5 feet of you, you can take a Reaction to reduce the damage dealt by 1d10 plus your Proficiency Bonus. You must be holding a Shield or a Simple or Martial weapon.',
  },
  {
    id: 'protection',
    name: 'Protection',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description:
      'When a creature you can see attacks a target other than you within 5 feet of you, you can take a Reaction to interpose your Shield if you hold one. You impose Disadvantage on the triggering attack roll and all other attack rolls against the target until the start of your next turn if you remain within 5 feet.',
  },
  {
    id: 'thrown-weapon-fighting',
    name: 'Thrown Weapon Fighting',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description: 'When you hit with a ranged attack roll using a weapon with the Thrown property, you gain a +2 bonus to the damage roll.',
  },
  {
    id: 'two-weapon-fighting',
    name: 'Two-Weapon Fighting',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description:
      'When you make an extra attack as a result of using a weapon that has the Light property, you can add your ability modifier to the damage of that attack if you aren’t already adding it.',
  },
  {
    id: 'unarmed-fighting',
    name: 'Unarmed Fighting',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Fighting Style',
    prerequisite: 'Fighting Style Feature',
    description:
      'When you hit with your Unarmed Strike and deal damage, it deals Bludgeoning damage equal to 1d6 plus your Strength modifier instead of the normal damage. If you aren’t holding any weapons or a Shield, the d6 becomes a d8. At the start of each of your turns, you can deal 1d4 Bludgeoning damage to one creature Grappled by you.',
  },

  /* ----------------------------- Epic Boon feats --------------------------- */
  {
    id: 'boon-of-combat-prowess',
    name: 'Boon of Combat Prowess',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Peerless Aim: when you miss with an attack roll, you can hit instead. Once you use this benefit, you can’t use it again until the start of your next turn.',
  },
  {
    id: 'boon-of-dimensional-travel',
    name: 'Boon of Dimensional Travel',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Blink Steps: immediately after you take the Attack action or the Magic action, you can teleport up to 30 feet to an unoccupied space you can see.',
  },
  {
    id: 'boon-of-energy-resistance',
    name: 'Boon of Energy Resistance',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Energy Resistances: you gain Resistance to two of the following damage types of your choice: Acid, Cold, Fire, Lightning, Necrotic, Poison, Psychic, Radiant, or Thunder. Whenever you finish a Long Rest, you can change your choices. Energy Redirection: when you take damage of one of the chosen types, you can take a Reaction to direct damage of the same type toward another creature you can see within 60 feet. It must succeed on a Dexterity save (DC 8 plus Constitution modifier plus Proficiency Bonus) or take 2d12 plus your Constitution modifier damage.',
  },
  {
    id: 'boon-of-fate',
    name: 'Boon of Fate',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Improve Fate: when you or another creature within 60 feet succeeds on or fails a D20 Test, you can roll 2d4 and apply the total as a bonus or penalty to the d20 roll. Once you use this benefit, you can’t use it again until you roll Initiative or finish a Short or Long Rest.',
  },
  {
    id: 'boon-of-fortitude',
    name: 'Boon of Fortitude',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Fortified Health: your Hit Point maximum increases by 40. In addition, whenever you regain Hit Points, you can regain additional Hit Points equal to your Constitution modifier. Once you do so, you can’t again until the start of your next turn.',
  },
  {
    id: 'boon-of-irresistible-offense',
    name: 'Boon of Irresistible Offense',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ['str', 'dex'],
    abilityCap: 30,
    description:
      'Ability Score Increase: increase your Strength or Dexterity score by 1, to a maximum of 30. Overcome Defenses: Bludgeoning, Piercing, and Slashing damage you deal always ignores Resistance. Overwhelming Strike: when you roll a 20 on the d20 for an attack roll, you can deal extra damage equal to the ability score increased by this feat. The damage type is the same as the attack’s type.',
  },
  {
    id: 'boon-of-recovery',
    name: 'Boon of Recovery',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Last Stand: when you would be reduced to 0 Hit Points, you can drop to 1 Hit Point instead and regain a number of Hit Points equal to half your Hit Point maximum. Once per Long Rest. Recover Vitality: you have a pool of ten d10s. As a Bonus Action, you can expend dice from the pool and regain Hit Points equal to the total rolled. You regain all expended dice on a Long Rest.',
  },
  {
    id: 'boon-of-skill',
    name: 'Boon of Skill',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. All-Around Adept: you gain proficiency in all skills. Expertise: choose one skill in which you lack Expertise. You gain Expertise in that skill.',
  },
  {
    id: 'boon-of-speed',
    name: 'Boon of Speed',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Escape Artist: as a Bonus Action, you can take the Disengage action, which also ends the Grappled condition on you. Quickness: your Speed increases by 30 feet.',
  },
  {
    id: 'boon-of-spell-recall',
    name: 'Boon of Spell Recall',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+, Spellcasting Feature',
    abilityOptions: ['int', 'wis', 'cha'],
    abilityCap: 30,
    description:
      'Ability Score Increase: increase your Intelligence, Wisdom, or Charisma score by 1, to a maximum of 30. Free Casting: whenever you cast a spell with a level 1–4 spell slot, roll 1d4. If the number is the same as the slot’s level, the slot isn’t expended.',
  },
  {
    id: 'boon-of-the-night-spirit',
    name: 'Boon of the Night Spirit',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Merge with Shadows: while within Dim Light or Darkness, you can give yourself the Invisible condition as a Bonus Action. It ends immediately after you take an action, a Bonus Action, or a Reaction. Shadowy Form: while within Dim Light or Darkness, you have Resistance to all damage except Psychic and Radiant.',
  },
  {
    id: 'boon-of-truesight',
    name: 'Boon of Truesight',
    ruleset: '2024',
    source: 'PHB 2024',
    category: 'Epic Boon',
    prerequisite: 'Level 19+',
    abilityOptions: ALL,
    abilityCap: 30,
    description:
      'Ability Score Increase: increase one ability score of your choice by 1, to a maximum of 30. Truesight: you have Truesight with a range of 60 feet.',
  },
];

export const PHB_FEATS_2014: FeatOption[] = [
  {
    id: 'actor',
    name: 'Actor',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['cha'],
    description:
      'Increase your Charisma score by 1, to a maximum of 20. You have advantage on Charisma (Deception) and Charisma (Performance) checks when trying to pass yourself off as a different person. You can mimic the speech of another person or the sounds made by other creatures after hearing them for at least 1 minute; a successful Wisdom (Insight) check contested by your Charisma (Deception) check reveals the effect is faked.',
  },
  {
    id: 'alert',
    name: 'Alert',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'You gain a +5 bonus to initiative. You can’t be surprised while you are conscious. Other creatures don’t gain advantage on attack rolls against you as a result of being unseen by you.',
  },
  {
    id: 'athlete',
    name: 'Athlete',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['str', 'dex'],
    description:
      'Increase your Strength or Dexterity score by 1, to a maximum of 20. When you are prone, standing up uses only 5 feet of movement. Climbing doesn’t cost you extra movement. You can make a running long jump or high jump after moving only 5 feet on foot rather than 10 feet.',
  },
  {
    id: 'charger',
    name: 'Charger',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'When you use your action to Dash, you can use a bonus action to make one melee weapon attack or to shove a creature. If you move at least 10 feet in a straight line before taking this bonus action, you either gain a +5 bonus to the attack’s damage roll or push the target up to 10 feet away.',
  },
  {
    id: 'crossbow-expert',
    name: 'Crossbow Expert',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'You ignore the loading quality of crossbows with which you are proficient. Being within 5 feet of a hostile creature doesn’t impose disadvantage on your ranged attack rolls. When you use the Attack action and attack with a one-handed weapon, you can use a bonus action to attack with a hand crossbow you are holding.',
  },
  {
    id: 'defensive-duelist',
    name: 'Defensive Duelist',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Dexterity 13 or higher',
    description:
      'When you are wielding a finesse weapon with which you are proficient and another creature hits you with a melee attack, you can use your reaction to add your proficiency bonus to your AC for that attack, potentially causing the attack to miss.',
  },
  {
    id: 'dual-wielder',
    name: 'Dual Wielder',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'You gain a +1 bonus to AC while you are wielding a separate melee weapon in each hand. You can use two-weapon fighting even when the one-handed melee weapons you are wielding aren’t light. You can draw or stow two one-handed weapons when you would normally be able to draw or stow only one.',
  },
  {
    id: 'dungeon-delver',
    name: 'Dungeon Delver',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'You have advantage on Wisdom (Perception) and Intelligence (Investigation) checks made to detect the presence of secret doors. You have advantage on saving throws made to avoid or resist traps. You have resistance to the damage dealt by traps. Traveling at a fast pace doesn’t impose the normal -5 penalty on your passive Wisdom (Perception) score.',
  },
  {
    id: 'durable',
    name: 'Durable',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['con'],
    description:
      'Increase your Constitution score by 1, to a maximum of 20. When you roll a Hit Die to regain hit points, the minimum number of hit points you regain from the roll equals twice your Constitution modifier (minimum of 2).',
  },
  {
    id: 'elemental-adept',
    name: 'Elemental Adept',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'The ability to cast at least one spell',
    description:
      'Choose one of the following damage types: acid, cold, fire, lightning, or thunder. Spells you cast ignore resistance to damage of the chosen type. In addition, when you roll damage for a spell you cast that deals damage of that type, you can treat any 1 on a damage die as a 2. You can select this feat multiple times, choosing a different damage type each time.',
  },
  {
    id: 'grappler',
    name: 'Grappler',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Strength 13 or higher',
    description:
      'You have advantage on attack rolls against a creature you are grappling. You can use your action to try to pin a creature grappled by you. To do so, make another grapple check. If you succeed, you and the creature are both restrained until the grapple ends.',
  },
  {
    id: 'great-weapon-master',
    name: 'Great Weapon Master',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'On your turn, when you score a critical hit with a melee weapon or reduce a creature to 0 hit points with one, you can make one melee weapon attack as a bonus action. Before you make a melee attack with a heavy weapon with which you are proficient, you can choose to take a -5 penalty to the attack roll. If the attack hits, you add +10 to the attack’s damage.',
  },
  {
    id: 'healer',
    name: 'Healer',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'When you use a healer’s kit to stabilize a dying creature, that creature also regains 1 hit point. As an action, you can spend one use of a healer’s kit to tend to a creature and restore 1d6 + 4 hit points to it, plus additional hit points equal to the creature’s maximum number of Hit Dice. The creature can’t regain hit points from this feat again until it finishes a short or long rest.',
  },
  {
    id: 'heavily-armored',
    name: 'Heavily Armored',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Proficiency with medium armor',
    abilityOptions: ['str'],
    description:
      'Increase your Strength score by 1, to a maximum of 20. You gain proficiency with heavy armor.',
  },
  {
    id: 'heavy-armor-master',
    name: 'Heavy Armor Master',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Proficiency with heavy armor',
    abilityOptions: ['str'],
    description:
      'Increase your Strength score by 1, to a maximum of 20. While you are wearing heavy armor, bludgeoning, piercing, and slashing damage that you take from nonmagical weapons is reduced by 3.',
  },
  {
    id: 'inspiring-leader',
    name: 'Inspiring Leader',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Charisma 13 or higher',
    description:
      'You can spend 10 minutes inspiring your companions, shoring up their resolve to fight. When you do so, choose up to six friendly creatures (which can include yourself) within 30 feet who can see or hear you and understand you. Each creature can gain temporary hit points equal to your level + your Charisma modifier. A creature can’t gain temporary hit points from this feat again until it finishes a short or long rest.',
  },
  {
    id: 'keen-mind',
    name: 'Keen Mind',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['int'],
    description:
      'Increase your Intelligence score by 1, to a maximum of 20. You always know which way is north and the number of hours left before the next sunrise or sunset. You can accurately recall anything you have seen or heard within the past month.',
  },
  {
    id: 'lightly-armored',
    name: 'Lightly Armored',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['str', 'dex'],
    description:
      'Increase your Strength or Dexterity score by 1, to a maximum of 20. You gain proficiency with light armor.',
  },
  {
    id: 'linguist',
    name: 'Linguist',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['int'],
    description:
      'Increase your Intelligence score by 1, to a maximum of 20. You learn three languages of your choice. You can ably create written ciphers. Others can’t decipher a code you create unless you teach them, they succeed on an Intelligence check (DC equal to your Intelligence score + your proficiency bonus), or they use magic to decipher it.',
  },
  {
    id: 'lucky',
    name: 'Lucky',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'You have 3 luck points. Whenever you make an attack roll, an ability check, or a saving throw, you can spend one luck point to roll an additional d20. You can choose to spend it after you roll the die, but before the outcome is determined. You choose which of the d20s is used. You can also spend one luck point when an attack roll is made against you: roll a d20 and choose whether the attack uses the attacker’s roll or yours. You regain expended luck points when you finish a long rest.',
  },
  {
    id: 'mage-slayer',
    name: 'Mage Slayer',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'When a creature within 5 feet of you casts a spell, you can use your reaction to make a melee weapon attack against that creature. When you damage a creature that is concentrating on a spell, it has disadvantage on the saving throw it makes to maintain its concentration. You have advantage on saving throws against spells cast by creatures within 5 feet of you.',
  },
  {
    id: 'magic-initiate',
    name: 'Magic Initiate',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'Choose a class: bard, cleric, druid, sorcerer, warlock, or wizard. You learn two cantrips of your choice from that class’s spell list. In addition, choose one 1st-level spell to learn from that same list. Using this feat, you can cast the spell once at its lowest level, and you must finish a long rest before you can cast it in this way again. Your spellcasting ability depends on the class you chose: Charisma for bard, sorcerer, or warlock; Wisdom for cleric or druid; or Intelligence for wizard.',
  },
  {
    id: 'martial-adept',
    name: 'Martial Adept',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'You learn two maneuvers of your choice from among those available to the Battle Master archetype in the fighter class. If a maneuver requires a saving throw, the DC equals 8 + your proficiency bonus + your Strength or Dexterity modifier (your choice). You gain one superiority die, which is a d6. You regain your expended superiority dice when you finish a short or long rest.',
  },
  {
    id: 'medium-armor-master',
    name: 'Medium Armor Master',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Proficiency with medium armor',
    description:
      'Wearing medium armor doesn’t impose disadvantage on your Dexterity (Stealth) checks. When you wear medium armor, you can add 3, rather than 2, to your AC if you have a Dexterity of 16 or higher.',
  },
  {
    id: 'mobile',
    name: 'Mobile',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'Your speed increases by 10 feet. When you use the Dash action, difficult terrain doesn’t cost you extra movement on that turn. When you make a melee attack against a creature, you don’t provoke opportunity attacks from that creature for the rest of the turn, whether you hit or not.',
  },
  {
    id: 'moderately-armored',
    name: 'Moderately Armored',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Proficiency with light armor',
    abilityOptions: ['str', 'dex'],
    description:
      'Increase your Strength or Dexterity score by 1, to a maximum of 20. You gain proficiency with medium armor and shields.',
  },
  {
    id: 'mounted-combatant',
    name: 'Mounted Combatant',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'While you are mounted and aren’t incapacitated, you gain the following benefits. You have advantage on melee attack rolls against any unmounted creature smaller than your mount. You can force an attack targeted at your mount to target you instead. If your mount is subjected to an effect that allows it to make a Dexterity saving throw to take only half damage, it instead takes no damage on a success and only half damage on a failure.',
  },
  {
    id: 'observant',
    name: 'Observant',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['int', 'wis'],
    description:
      'Increase your Intelligence or Wisdom score by 1, to a maximum of 20. If you can see a creature’s mouth while it is speaking a language you understand, you can interpret what it’s saying by reading its lips. You have a +5 bonus to your passive Wisdom (Perception) and passive Intelligence (Investigation) scores.',
  },
  {
    id: 'polearm-master',
    name: 'Polearm Master',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'When you take the Attack action and attack with only a glaive, halberd, quarterstaff, or spear, you can use a bonus action to make a melee attack with the opposite end of the weapon (1d4 bludgeoning). While you are wielding a glaive, halberd, pike, quarterstaff, or spear, other creatures provoke an opportunity attack from you when they enter your reach.',
  },
  {
    id: 'resilient',
    name: 'Resilient',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ALL,
    description:
      'Choose one ability score. You gain the following benefits: increase the chosen ability score by 1, to a maximum of 20, and you gain proficiency in saving throws using the chosen ability.',
  },
  {
    id: 'ritual-caster',
    name: 'Ritual Caster',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Intelligence or Wisdom 13 or higher',
    description:
      'You have learned a number of spells that you can cast as rituals. You acquire a ritual book holding two 1st-level spells of your choice with the ritual tag. Choose a class: bard, cleric, druid, sorcerer, warlock, or wizard. You must choose your spells from that class’s spell list, and the class also determines your spellcasting ability for these spells. You can add further ritual spells from that list to the book as described in the feat.',
  },
  {
    id: 'savage-attacker',
    name: 'Savage Attacker',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description: 'Once per turn when you roll damage for a melee weapon attack, you can reroll the weapon’s damage dice and use either total.',
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'When you hit a creature with an opportunity attack, the creature’s speed becomes 0 for the rest of the turn. Creatures provoke opportunity attacks from you even if they take the Disengage action before leaving your reach. When a creature within 5 feet of you makes an attack against a target other than you (and that target doesn’t have this feat), you can use your reaction to make a melee weapon attack against the attacking creature.',
  },
  {
    id: 'sharpshooter',
    name: 'Sharpshooter',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'Attacking at long range doesn’t impose disadvantage on your ranged weapon attack rolls. Your ranged weapon attacks ignore half cover and three-quarters cover. Before you make an attack with a ranged weapon you are proficient with, you can choose to take a -5 penalty to the attack roll. If the attack hits, you add +10 to the attack’s damage.',
  },
  {
    id: 'shield-master',
    name: 'Shield Master',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'While you are wielding a shield: if you take the Attack action, you can use a bonus action to try to shove a creature within 5 feet of you with your shield. If you aren’t incapacitated, you can add your shield’s AC bonus to any Dexterity saving throw you make against a spell or harmful effect that targets only you. If an effect allows a Dexterity saving throw for half damage, you can use your reaction to take no damage on a success, interposing your shield.',
  },
  {
    id: 'skilled',
    name: 'Skilled',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description: 'You gain proficiency in any combination of three skills or tools of your choice.',
  },
  {
    id: 'skulker',
    name: 'Skulker',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'Dexterity 13 or higher',
    description:
      'You can try to hide when you are lightly obscured from the creature you are hiding from. When you are hidden from a creature and miss it with a ranged weapon attack, making the attack doesn’t reveal your position. Dim light doesn’t impose disadvantage on your Wisdom (Perception) checks relying on sight.',
  },
  {
    id: 'spell-sniper',
    name: 'Spell Sniper',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'The ability to cast at least one spell',
    description:
      'When you cast a spell that requires you to make an attack roll, the spell’s range is doubled. Your ranged spell attacks ignore half cover and three-quarters cover. You learn one cantrip that requires an attack roll from the bard, cleric, druid, sorcerer, warlock, or wizard spell list. The spellcasting ability depends on the list: Charisma for bard, sorcerer, or warlock; Wisdom for cleric or druid; or Intelligence for wizard.',
  },
  {
    id: 'tavern-brawler',
    name: 'Tavern Brawler',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['str', 'con'],
    description:
      'Increase your Strength or Constitution score by 1, to a maximum of 20. You are proficient with improvised weapons. Your unarmed strike uses a d4 for damage. When you hit a creature with an unarmed strike or an improvised weapon on your turn, you can use a bonus action to attempt to grapple the target.',
  },
  {
    id: 'tough',
    name: 'Tough',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    description:
      'Your hit point maximum increases by an amount equal to twice your level when you gain this feat. Whenever you gain a level thereafter, your hit point maximum increases by an additional 2 hit points.',
  },
  {
    id: 'war-caster',
    name: 'War Caster',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'The ability to cast at least one spell',
    description:
      'You have advantage on Constitution saving throws that you make to maintain concentration on a spell when you take damage. You can perform the somatic components of spells even when you have weapons or a shield in one or both hands. When a hostile creature’s movement provokes an opportunity attack from you, you can use your reaction to cast a spell at the creature rather than making an opportunity attack. The spell must have a casting time of 1 action and target only that creature.',
  },
  {
    id: 'weapon-master',
    name: 'Weapon Master',
    ruleset: '2014',
    source: 'PHB 2014',
    category: 'General',
    prerequisite: 'None',
    abilityOptions: ['str', 'dex'],
    description:
      'Increase your Strength or Dexterity score by 1, to a maximum of 20. You gain proficiency with four weapons of your choice. Each one must be a simple or a martial weapon.',
  },
];

/** The 2014 Ability Score Improvement class feature: +2 one ability, or +1 to two abilities. */
export const ASI_2014_FEAT: FeatOption = {
  id: 'ability-score-improvement',
  name: 'Ability Score Improvement',
  ruleset: '2014',
  source: 'PHB 2014',
  category: 'Class Feature',
  prerequisite: 'Level 4+',
  abilityOptions: ALL,
  abilityPicks: 2,
  abilityRepeat: true,
  description:
    'Increase one ability score of your choice by 2, or increase two ability scores of your choice by 1, to a maximum of 20. Pick the same ability twice for +2, or two different abilities for +1/+1.',
};

/** All core PHB feats by edition. */
export const PHB_FEATS: Record<'2014' | '2024', FeatOption[]> = {
  '2014': PHB_FEATS_2014,
  '2024': PHB_FEATS_2024,
};
