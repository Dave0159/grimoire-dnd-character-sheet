/**
 * PHB 2014 (SRD 5.1) class features for levels 1-20, from `phb_2014_classes_features.md`.
 * Subclass features beyond the level-3 choice are placeholders: the document lists the
 * subclass feature levels only. Manual choices (skills, Fighting Style, Expertise, subclasses,
 * Metamagic, Favored Enemy, Natural Explorer) live in phb2014.ts.
 *
 * Features with `scaling` adjust their text and limited-use tracker to the current class
 * level (e.g. Rage, Channel Divinity, Indomitable, Sneak Attack, Ki, Sorcery Points).
 */
import { feature } from './helpers';
import type { Trait, TraitScaling } from '../types';

type Recharge = 'short' | 'long';

function scale(level: number, description: string, uses?: TraitScaling['uses']): TraitScaling {
  return { level, description, ...(uses !== undefined ? { uses } : {}) };
}

function per(max: number, recharge: Recharge): { max: number; recharge: Recharge } {
  return { max, recharge };
}

function asi(level: number): Trait {
  return feature(
    `ability-score-improvement-${level}`,
    'Ability Score Improvement',
    'Increase one ability score by 2, or two ability scores by 1 (maximum 20). Choose Ability Score Improvement or another feat you qualify for below; the increase is added automatically.',
    level,
  );
}

function subclassFeature(level: number, name: string, description: string): Trait {
  return feature(`subclass-feature-${level}`, `${name} Feature`, description, level);
}

/* -------------------------------------------------------------------------- */
/* Barbarian                                                                  */
/* -------------------------------------------------------------------------- */

const RAGE_OPEN =
  'In battle, you fight with primal ferocity. On your turn, you can enter a Rage as a Bonus Action. While raging (and not wearing Heavy armor), you gain Advantage on Strength checks and Strength saving throws, a bonus to melee weapon damage rolls that use Strength, and Resistance to Bludgeoning, Piercing, and Slashing damage. You can’t cast spells or concentrate on them while raging. Your Rage lasts for 1 minute. It ends early if you are knocked Unconscious or if your turn ends and you haven’t attacked a hostile creature or taken damage since your last turn.';

function rageText(uses: number | null, damage: number): string {
  const useLine =
    uses === null
      ? 'You can use Rage an unlimited number of times.'
      : `You have ${uses} uses of Rage per Long Rest; you regain all uses on a Long Rest.`;
  return `${RAGE_OPEN} ${useLine} Rage Damage bonus: +${damage}.`;
}

const RAGE_TIERS: { level: number; uses: number | null; damage: number }[] = [
  { level: 1, uses: 2, damage: 2 },
  { level: 3, uses: 3, damage: 2 },
  { level: 6, uses: 4, damage: 2 },
  { level: 9, uses: 4, damage: 3 },
  { level: 12, uses: 5, damage: 3 },
  { level: 16, uses: 5, damage: 4 },
  { level: 17, uses: 6, damage: 4 },
  { level: 20, uses: null, damage: 4 },
];

function brutalCriticalText(dice: number): string {
  const counts = ['', 'one', 'two', 'three'];
  const extra = dice === 1 ? 'one additional weapon damage die' : `${counts[dice]} additional weapon damage dice`;
  const next = dice === 1 ? ' This increases to two additional dice at 13th level and three at 17th level.' : dice === 2 ? ' This increases to three additional dice at 17th level.' : '';
  return `You can roll ${extra} when determining the extra damage for a critical hit with a melee attack.${next}`;
}

/* -------------------------------------------------------------------------- */
/* Bard                                                                       */
/* -------------------------------------------------------------------------- */

function bardicInspirationText(die: string): string {
  return `As a Bonus Action, choose one creature other than yourself within 60 feet of you who can hear you. That creature gains one Bardic Inspiration die, a ${die}. Once within the next 10 minutes, the creature can roll the die and add the number rolled to one ability check, attack roll, or saving throw it makes. It can wait until after it rolls the d20 before deciding to use the die. You can use this feature a number of times equal to your Charisma modifier (a minimum of once). You regain expended uses when you finish a Long Rest.`;
}

function songOfRestText(die: string): string {
  return `During a short rest, you and friendly creatures who hear your performance and spend Hit Dice regain an extra ${die} hit points.`;
}

function magicalSecretsText(extra: string): string {
  return `Choose two spells from any class list. They count as bard spells for you and are included in your Spells Known.${extra}`;
}

/* -------------------------------------------------------------------------- */
/* Cleric                                                                     */
/* -------------------------------------------------------------------------- */

function channelDivinityText(uses: number): string {
  return `You gain the ability to channel divine energy to fuel magical effects. You start with Turn Undead and an option granted by your domain. When you use your Channel Divinity, you choose which effect to create. You have ${uses} use${uses === 1 ? '' : 's'} of Channel Divinity per Short Rest. Turn Undead: as an action, each undead within 30 feet of you must make a Wisdom saving throw or be turned for 1 minute.`;
}

function destroyUndeadText(cr: string): string {
  return `When an undead fails its saving throw against your Turn Undead feature, it is instantly destroyed if its challenge rating is at or below ${cr}.`;
}

/* -------------------------------------------------------------------------- */
/* Druid                                                                      */
/* -------------------------------------------------------------------------- */

function wildShapeText(uses: number | null, form: string): string {
  const useLine =
    uses === null
      ? 'You can use Wild Shape an unlimited number of times.'
      : `You can use Wild Shape ${uses} times per Short Rest (or Long Rest); you regain all uses on a Short Rest.`;
  return `As an action, magically assume the shape of a beast you have seen before. ${useLine} ${form} You stay transformed for a number of hours equal to half your Druid level. You assume the beast’s hit points and revert when they drop to 0 or you die.`;
}

/* -------------------------------------------------------------------------- */
/* Fighter                                                                    */
/* -------------------------------------------------------------------------- */

function actionSurgeText(uses: number): string {
  return `On your turn, you can take one additional action on top of your regular action and a possible Bonus Action. ${uses === 1 ? 'Once per Short Rest (or Long Rest).' : 'Twice per Short Rest (or Long Rest).'}${uses > 1 ? ' You can use it only once on a turn.' : ''}`;
}

function extraAttackText(attacks: number): string {
  const words = ['', 'twice', 'three times', 'four times'];
  return `You can attack ${words[attacks - 1]} instead of once whenever you take the Attack action on your turn.${attacks < 4 ? ` This increases to ${words[attacks]} at ${attacks === 2 ? '11th' : '20th'} level.` : ''}`;
}

function indomitableText(uses: number): string {
  return `You can reroll a saving throw that you fail. If you do so, you must use the new roll. You can use this feature ${uses === 1 ? 'once per Long Rest' : `${uses} times per Long Rest`}.`;
}

/* -------------------------------------------------------------------------- */
/* Monk                                                                       */
/* -------------------------------------------------------------------------- */

function martialArtsText(die: string): string {
  return `While you are unarmed or wielding only monk weapons (shortswords and simple melee weapons without the Two-Handed or Heavy property) and you aren’t wearing armor or wielding a Shield: you can use Dexterity instead of Strength for the attack and damage rolls of your Unarmed Strikes and monk weapons; you can roll ${die} in place of the normal damage of your Unarmed Strike or monk weapon; and when you take the Attack action, you can make one Unarmed Strike as a Bonus Action.`;
}

function kiText(points: number): string {
  return `You have ${points} ki point${points === 1 ? '' : 's'} (equal to your Monk level), regained on a Short Rest. Flurry of Blows (1 ki: two Unarmed Strikes as a Bonus Action), Patient Defense (1 ki: Dodge as a Bonus Action), Step of the Wind (1 ki: Disengage or Dash as a Bonus Action; jump distance doubled). The save DC for ki features equals 8 + your Proficiency Bonus + your Wisdom modifier.`;
}

function unarmoredMovementText(bonus: number, improvement: boolean): string {
  return `Your Speed increases by ${bonus} feet while you aren’t wearing armor or wielding a Shield.${improvement ? ' At 9th level, you can move along vertical surfaces and across liquids on your turn without falling during the move.' : ''}`;
}

/* -------------------------------------------------------------------------- */
/* Rogue                                                                      */
/* -------------------------------------------------------------------------- */

function sneakAttackText(dice: string): string {
  return `Once per turn, you can deal an extra ${dice} damage to one creature you hit with an attack that uses a Finesse or Ranged weapon if you have Advantage on the roll, or if another enemy of the target is within 5 feet of it and you don’t have Disadvantage.`;
}

/* -------------------------------------------------------------------------- */
/* Sorcerer                                                                   */
/* -------------------------------------------------------------------------- */

function fontOfMagicText(points: number): string {
  return `You have ${points} Sorcery Point${points === 1 ? '' : 's'}, regained on a Long Rest. You can spend a Bonus Action to convert a spell slot into Sorcery Points or Sorcery Points into a spell slot. Creating a spell slot costs 1st: 2 points, 2nd: 3, 3rd: 5, 4th: 6, 5th: 7.`;
}

/* -------------------------------------------------------------------------- */
/* Warlock                                                                    */
/* -------------------------------------------------------------------------- */

const ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th'];

function pactMagicText(slots: number, slotLevel: number): string {
  return `You know 2 Warlock cantrips and 2 Warlock spells of 1st level. You have ${slots} pact magic spell slot${slots === 1 ? '' : 's'} of ${ORDINALS[slotLevel]} level; all your warlock slots are the same level and you regain them on a Short Rest. Charisma is your spellcasting ability. More spells and higher slot levels come as shown in the Warlock Features table.`;
}

function invocationsText(count: number): string {
  return `You know ${count} Eldritch Invocation${count === 1 ? '' : 's'} of your choice, such as Agonizing Blast, Armor of Shadows, Devil’s Sight, or Mask of Many Faces. You gain more invocations as you level up.`;
}

function mysticArcanumText(spellLevel: string): string {
  return `Choose one ${spellLevel}-level warlock spell that you can cast once per Long Rest without expending a spell slot.`;
}

/* -------------------------------------------------------------------------- */
/* Class feature tables                                                       */
/* -------------------------------------------------------------------------- */

export const FEATURES_2014: Record<string, Trait[]> = {
  barbarian: [
    {
      ...feature('rage', 'Rage', rageText(2, 2), 1),
      scaling: RAGE_TIERS.map((tier) => scale(tier.level, rageText(tier.uses, tier.damage), tier.uses === null ? null : per(tier.uses, 'long'))),
    },
    feature('unarmored-defense', 'Unarmored Defense', 'While you aren’t wearing any armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a Shield and still gain this benefit.', 1),
    feature('reckless-attack', 'Reckless Attack', 'When you make your first attack roll on your turn, you can decide to attack recklessly. Doing so gives you Advantage on melee weapon attack rolls using Strength during this turn, but attack rolls against you have Advantage until your next turn.', 2),
    feature('danger-sense', 'Danger Sense', 'You have Advantage on Dexterity saving throws against effects that you can see, such as traps and spells. You don’t gain this benefit if you are Blinded, Deafened, or Incapacitated.', 2),
    asi(4),
    feature('extra-attack', 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.', 5),
    feature('fast-movement', 'Fast Movement', 'Your Speed increases by 10 feet while you aren’t wearing Heavy armor.', 5),
    subclassFeature(6, 'Primal Path', 'You gain a feature from your Primal Path subclass.'),
    feature('feral-instinct', 'Feral Instinct', 'You have Advantage on Initiative rolls. In addition, if you are surprised at the beginning of combat and aren’t Incapacitated, you can act normally on your first turn if you enter your Rage before doing anything else on that turn.', 7),
    asi(8),
    {
      ...feature('brutal-critical', 'Brutal Critical', brutalCriticalText(1), 9),
      scaling: [
        scale(9, brutalCriticalText(1)),
        scale(13, brutalCriticalText(2)),
        scale(17, brutalCriticalText(3)),
      ],
    },
    subclassFeature(10, 'Primal Path', 'You gain a feature from your Primal Path subclass.'),
    feature('relentless-rage', 'Relentless Rage', 'If you drop to 0 Hit Points while raging and don’t die outright, you can make a DC 10 Constitution saving throw. If you succeed, you drop to 1 Hit Point instead. Each time you use this feature after the first, the DC increases by 5. When you finish a Short or Long Rest, the DC resets to 10.', 11),
    asi(12),
    subclassFeature(14, 'Primal Path', 'You gain a feature from your Primal Path subclass.'),
    feature('persistent-rage', 'Persistent Rage', 'Your Rage ends early only if you fall Unconscious or if you choose to end it.', 15),
    asi(16),
    feature('indomitable-might', 'Indomitable Might', 'If your total for a Strength check is less than your Strength score, you can use that score in place of the total.', 18),
    asi(19),
    feature('primal-champion', 'Primal Champion', 'Your Strength and Constitution scores increase by 4. Your maximum for those scores is now 24.', 20),
  ],

  bard: [
    feature('spellcasting', 'Spellcasting', 'Charisma is your spellcasting ability. You know 2 Bard cantrips and 4 1st-level Bard spells. You have 2 level 1 spell slots and regain them on a Long Rest. You can cast ritual spells you know and can use a musical instrument as a spellcasting focus. More cantrips and spells known come as shown in the Bard Features table.', 1),
    {
      ...feature('bardic-inspiration', 'Bardic Inspiration', bardicInspirationText('d6'), 1),
      scaling: [
        scale(1, bardicInspirationText('d6')),
        scale(5, bardicInspirationText('d8')),
        scale(10, bardicInspirationText('d10')),
        scale(15, bardicInspirationText('d12')),
      ],
    },
    feature('jack-of-all-trades', 'Jack of All Trades', 'You can add half your Proficiency Bonus, rounded down, to any ability check you make that doesn’t already include your Proficiency Bonus.', 2),
    {
      ...feature('song-of-rest', 'Song of Rest', songOfRestText('d6'), 2),
      scaling: [
        scale(2, songOfRestText('d6')),
        scale(9, songOfRestText('d8')),
        scale(13, songOfRestText('d10')),
        scale(17, songOfRestText('d12')),
      ],
    },
    asi(4),
    feature('font-of-inspiration', 'Font of Inspiration', 'You now regain all expended uses of Bardic Inspiration when you finish a Short or Long Rest.', 5),
    subclassFeature(6, 'Bard College', 'You gain a feature from your Bard College subclass.'),
    feature('countercharm', 'Countercharm', 'As an action, you start a performance that lasts until the end of your next turn. During that time, you and any friendly creatures within 30 feet of you have Advantage on saving throws against being Frightened or Charmed.', 6),
    asi(8),
    feature('magical-secrets', 'Magical Secrets', magicalSecretsText(' You learn two more at 14th and 18th level.'), 10),
    asi(12),
    feature('magical-secrets-14', 'Magical Secrets', magicalSecretsText(' You learn two more at 18th level.'), 14),
    subclassFeature(14, 'Bard College', 'You gain a feature from your Bard College subclass.'),
    asi(16),
    feature('magical-secrets-18', 'Magical Secrets', magicalSecretsText(''), 18),
    asi(19),
    feature('superior-inspiration', 'Superior Inspiration', 'When you roll Initiative and have no uses of Bardic Inspiration left, you regain 1 use.', 20),
  ],

  cleric: [
    feature('spellcasting', 'Spellcasting', 'Wisdom is your spellcasting ability. You prepare a number of Cleric spells equal to your Wisdom modifier + your Cleric level (minimum 1) from the entire Cleric list. You know 3 Cleric cantrips, have 2 level 1 spell slots, and regain them on a Long Rest. You have Ritual Casting and can use a Holy Symbol as a spellcasting focus.', 1),
    asi(4),
    {
      ...feature('channel-divinity', 'Channel Divinity', channelDivinityText(1), 2),
      scaling: [
        scale(2, channelDivinityText(1), per(1, 'short')),
        scale(6, channelDivinityText(2), per(2, 'short')),
        scale(18, channelDivinityText(3), per(3, 'short')),
      ],
    },
    {
      ...feature('destroy-undead', 'Destroy Undead', destroyUndeadText('CR 1/2'), 5),
      scaling: [
        scale(5, destroyUndeadText('CR 1/2')),
        scale(8, destroyUndeadText('CR 1')),
        scale(11, destroyUndeadText('CR 2')),
        scale(14, destroyUndeadText('CR 3')),
        scale(17, destroyUndeadText('CR 4')),
      ],
    },
    subclassFeature(6, 'Divine Domain', 'You gain a feature from your Divine Domain subclass.'),
    subclassFeature(8, 'Divine Domain', 'You gain a feature from your Divine Domain subclass.'),
    feature('divine-intervention', 'Divine Intervention', 'As an action, implore your deity’s aid and roll percentile dice. If you roll a number equal to or lower than your Cleric level, your deity intervenes. At 20th level, your call for intervention succeeds automatically.', 10),
    asi(12),
    asi(16),
    subclassFeature(17, 'Divine Domain', 'You gain a feature from your Divine Domain subclass.'),
    asi(19),
    feature('divine-intervention-improvement', 'Divine Intervention Improvement', 'When you use Divine Intervention, your call for intervention succeeds automatically; you don’t need to roll percentile dice.', 20),
  ],

  druid: [
    feature('druidic', 'Druidic', 'You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages that other Druidic speakers spot automatically.', 1),
    feature('spellcasting', 'Spellcasting', 'Wisdom is your spellcasting ability. You prepare a number of Druid spells equal to your Wisdom modifier + your Druid level (minimum 1) from the entire Druid list. You know 2 Druid cantrips, have 2 level 1 spell slots, and regain them on a Long Rest. You have Ritual Casting and can use a druidic focus as a spellcasting focus.', 1),
    {
      ...feature('wild-shape', 'Wild Shape', wildShapeText(2, 'At 2nd level, the maximum CR is 1/4, and the beast can’t have a flying or swimming speed.'), 2),
      scaling: [
        scale(2, wildShapeText(2, 'At 2nd level, the maximum CR is 1/4, and the beast can’t have a flying or swimming speed.'), per(2, 'short')),
        scale(4, wildShapeText(2, 'At 4th level, the maximum CR is 1/2, and the beast can’t have a flying speed.'), per(2, 'short')),
        scale(8, wildShapeText(2, 'At 8th level, the maximum CR is 1, and the beast can have a flying speed.'), per(2, 'short')),
        scale(20, wildShapeText(null, 'At 20th level, the maximum CR is 1, and the beast can have a flying speed.'), null),
      ],
    },
    subclassFeature(6, 'Druid Circle', 'You gain a feature from your Druid Circle subclass.'),
    asi(4),
    asi(8),
    subclassFeature(10, 'Druid Circle', 'You gain a feature from your Druid Circle subclass.'),
    asi(12),
    subclassFeature(14, 'Druid Circle', 'You gain a feature from your Druid Circle subclass.'),
    asi(16),
    feature('timeless-body', 'Timeless Body', 'For every 10 years that pass, your body ages only 1 year.', 18),
    feature('beast-spells', 'Beast Spells', 'You can cast many of your Druid spells in any shape you assume using Wild Shape. You can perform the somatic and verbal components of a Druid spell while in a beast shape, but you aren’t able to provide material components.', 18),
    asi(19),
    feature('archdruid', 'Archdruid', 'You can use your Wild Shape an unlimited number of times. In addition, you ignore the verbal and somatic components of your Druid spells, as well as any material components that lack a cost and aren’t consumed by a spell.', 20),
  ],

  fighter: [
    feature('second-wind', 'Second Wind', 'As a Bonus Action, regain hit points equal to 1d10 + your Fighter level. Once per Short Rest (or Long Rest).', 1),
    {
      ...feature('action-surge', 'Action Surge', actionSurgeText(1), 2),
      scaling: [
        scale(2, actionSurgeText(1), per(1, 'short')),
        scale(17, actionSurgeText(2), per(2, 'short')),
      ],
    },
    asi(4),
    {
      ...feature('extra-attack', 'Extra Attack', extraAttackText(2), 5),
      scaling: [
        scale(5, extraAttackText(2)),
        scale(11, extraAttackText(3)),
        scale(20, extraAttackText(4)),
      ],
    },
    asi(6),
    subclassFeature(7, 'Martial Archetype', 'You gain a feature from your Martial Archetype subclass.'),
    asi(8),
    {
      ...feature('indomitable', 'Indomitable', indomitableText(1), 9),
      scaling: [
        scale(9, indomitableText(1), per(1, 'long')),
        scale(13, indomitableText(2), per(2, 'long')),
        scale(17, indomitableText(3), per(3, 'long')),
      ],
    },
    subclassFeature(10, 'Martial Archetype', 'You gain a feature from your Martial Archetype subclass.'),
    feature('extra-attack-11', 'Extra Attack (2)', extraAttackText(3), 11),
    asi(12),
    feature('indomitable-13', 'Indomitable (Two Uses)', indomitableText(2), 13),
    asi(14),
    subclassFeature(15, 'Martial Archetype', 'You gain a feature from your Martial Archetype subclass.'),
    asi(16),
    feature('action-surge-17', 'Action Surge (Two Uses)', actionSurgeText(2), 17),
    feature('indomitable-17', 'Indomitable (Three Uses)', indomitableText(3), 17),
    subclassFeature(18, 'Martial Archetype', 'You gain a feature from your Martial Archetype subclass.'),
    asi(19),
    feature('extra-attack-20', 'Extra Attack (3)', extraAttackText(4), 20),
  ],

  monk: [
    feature('unarmored-defense', 'Unarmored Defense', 'While you wear no armor and wield no Shield, your Armor Class equals 10 + your Dexterity modifier + your Wisdom modifier.', 1),
    {
      ...feature('martial-arts', 'Martial Arts', martialArtsText('1d4'), 1),
      scaling: [
        scale(1, martialArtsText('1d4')),
        scale(5, martialArtsText('1d6')),
        scale(11, martialArtsText('1d8')),
        scale(17, martialArtsText('1d10')),
      ],
    },
    {
      ...feature('ki', 'Ki', kiText(2), 2),
      scaling: Array.from({ length: 19 }, (_, index) => {
        const points = index + 2;
        return scale(points, kiText(points), per(points, 'short'));
      }),
    },
    {
      ...feature('unarmored-movement', 'Unarmored Movement', unarmoredMovementText(10, false), 2),
      scaling: [
        scale(2, unarmoredMovementText(10, false)),
        scale(6, unarmoredMovementText(15, false)),
        scale(9, unarmoredMovementText(15, true)),
        scale(10, unarmoredMovementText(20, true)),
        scale(14, unarmoredMovementText(25, true)),
        scale(18, unarmoredMovementText(30, true)),
      ],
    },
    feature('deflect-missiles', 'Deflect Missiles', 'When hit by a ranged weapon attack, you can use your Reaction to deflect the missile. When you do so, the damage you take is reduced by 1d10 + your Dexterity modifier + your Monk level. If you reduce the damage to 0, you can catch the missile or throw it back (range 20/60 feet) by spending 1 ki as part of the same Reaction.', 3),
    asi(4),
    feature('slow-fall', 'Slow Fall', 'When you fall, you can use your Reaction to reduce any falling damage you take by an amount equal to five times your Monk level.', 4),
    feature('extra-attack', 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.', 5),
    feature('stunning-strike', 'Stunning Strike', 'When you hit another creature with a melee weapon attack, you can spend 1 ki to attempt a stunning strike. The target must succeed on a Constitution saving throw or be Stunned until the end of your next turn.', 5),
    subclassFeature(6, 'Monastic Tradition', 'You gain a feature from your Monastic Tradition subclass.'),
    feature('ki-empowered-strikes', 'Ki-Empowered Strikes', 'Whenever you hit a creature with one of the attacks granted by your Flurry of Blows, you can impose one of the following effects on that target: it must succeed on a Dexterity saving throw or be knocked Prone; it must make a Strength saving throw or you push it up to 15 feet away; or it must succeed on a Wisdom saving throw or it can’t take reactions until the end of your next turn.', 6),
    feature('evasion', 'Evasion', 'When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage if you succeed and only half damage if you fail.', 7),
    feature('stillness-of-mind', 'Stillness of Mind', 'If you are Charmed or Frightened, you can use your action to end one effect on yourself that is causing that condition.', 7),
    asi(8),
    subclassFeature(11, 'Monastic Tradition', 'You gain a feature from your Monastic Tradition subclass.'),
    asi(12),
    feature('purity-of-body', 'Purity of Body', 'You are immune to disease and poison.', 10),
    feature('tongue-of-the-sun-and-moon', 'Tongue of the Sun and Moon', 'You understand all spoken languages. In addition, any creature that can understand a language can understand what you say.', 13),
    feature('diamond-soul', 'Diamond Soul', 'You gain proficiency in all saving throws. In addition, whenever you fail a saving throw, you can spend 1 ki to reroll it and take the second result.', 14),
    feature('timeless-body', 'Timeless Body', 'Your ki sustains you so that you suffer none of the frailty of old age, and you can’t be aged magically. You can still die of old age, however. In addition, you no longer need food or water.', 15),
    asi(16),
    subclassFeature(17, 'Monastic Tradition', 'You gain a feature from your Monastic Tradition subclass.'),
    feature('empty-body', 'Empty Body', 'You can spend 4 ki to cast Astral Projection on yourself. In addition, you can spend 8 ki to use the Astral Projection spell on yourself without needing material components.', 18),
    asi(19),
    feature('perfect-self', 'Perfect Self', 'When you roll Initiative and have no ki points remaining, you regain 4 ki points.', 20),
  ],

  paladin: [
    feature('divine-sense', 'Divine Sense', 'As an action, you can detect the location of any celestial, fiend, or undead within 60 feet of you that is not behind total cover. You can use this feature a number of times equal to 1 + your Charisma modifier per Long Rest.', 1),
    feature('lay-on-hands', 'Lay On Hands', 'You have a pool of healing power equal to 5 × your Paladin level, replenished on a Long Rest. As an action, you can touch a creature and draw from the pool to restore its Hit Points, or spend 5 points from the pool to cure one disease or neutralize one poison.', 1),
    feature('spellcasting', 'Spellcasting', 'Charisma is your spellcasting ability. You have 2 level 1 Paladin spell slots and regain them on a Long Rest. You prepare a number of Paladin spells equal to your Charisma modifier + half your Paladin level (rounded down).', 2),
    feature('divine-smite', 'Divine Smite', 'When you hit a creature with a melee weapon attack, you can expend one spell slot to deal extra radiant damage to the target: 2d8 for a 1st-level slot, plus 1d8 for each slot level above 1st (maximum 5d8). Add 1d8 more if the target is an undead or a fiend.', 2),
    feature('divine-health', 'Divine Health', 'The divine magic flowing through you makes you immune to disease.', 3),
    asi(4),
    feature('extra-attack', 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.', 5),
    feature('aura-of-protection', 'Aura of Protection', 'While you are conscious, you and friendly creatures within 10 feet of you gain a bonus to saving throws equal to your Charisma modifier (minimum +1). At 18th level, the aura’s range increases to 30 feet.', 6),
    subclassFeature(7, 'Sacred Oath', 'You gain a feature from your Sacred Oath subclass.'),
    asi(8),
    feature('aura-of-courage', 'Aura of Courage', 'While you are conscious, you and friendly creatures within 10 feet of you can’t be Frightened. At 18th level, the aura’s range increases to 30 feet.', 10),
    feature('improved-divine-smite', 'Improved Divine Smite', 'All your melee weapon strikes deal an extra 1d8 radiant damage on a hit.', 11),
    asi(12),
    feature('cleansing-touch', 'Cleansing Touch', 'As an action, you can end one spell on yourself or on one willing creature that you touch.', 14),
    subclassFeature(15, 'Sacred Oath', 'You gain a feature from your Sacred Oath subclass.'),
    asi(16),
    feature('aura-improvements', 'Aura Improvements', 'Your Aura of Protection and Aura of Courage now extend to 30 feet.', 18),
    asi(19),
    subclassFeature(20, 'Sacred Oath', 'You gain a feature from your Sacred Oath subclass.'),
  ],

  ranger: [
    feature('spellcasting', 'Spellcasting', 'Wisdom is your spellcasting ability. You have 2 level 1 Ranger spell slots and regain them on a Long Rest. You know 2 Ranger spells at 2nd level and learn more as shown in the Ranger Features table.', 2),
    feature('primeval-awareness', 'Primeval Awareness', 'As an action, you can expend one spell slot to sense whether any aberrations, celestials, dragons, elementals, fey, fiends, or undead are present within 1 mile of you (6 miles in favored terrain).', 3),
    asi(4),
    feature('extra-attack', 'Extra Attack', 'You can attack twice, instead of once, whenever you take the Attack action on your turn.', 5),
    feature('favored-enemy-natural-explorer-improvements', 'Favored Enemy and Natural Explorer Improvements', 'You gain another Favored Enemy and another favored terrain of your choice.', 6),
    subclassFeature(7, 'Ranger Archetype', 'You gain a feature from your Ranger Archetype subclass.'),
    feature('land-stride', 'Land’s Stride', 'Moving through nonmagical difficult terrain costs you no extra movement. You can also pass through nonmagical plants without being slowed by them and without taking damage from them if they have thorns, spines, or a similar hazard.', 8),
    asi(8),
    feature('natural-explorer-improvement-10', 'Natural Explorer Improvement', 'You gain a third favored terrain of your choice.', 10),
    feature('hide-in-plain-sight', 'Hide in Plain Sight', 'You can spend 1 minute creating camouflage for yourself. Once you are camouflaged, you gain a +10 bonus to Dexterity (Stealth) checks as long as you remain there without moving or taking actions.', 10),
    subclassFeature(11, 'Ranger Archetype', 'You gain a feature from your Ranger Archetype subclass.'),
    asi(12),
    feature('favored-enemy-improvement-14', 'Favored Enemy Improvement', 'You gain a third Favored Enemy of your choice.', 14),
    feature('vanish', 'Vanish', 'You can use the Hide action as a Bonus Action on your turn. Also, you can’t be tracked by nonmagical means unless you choose to leave a trail.', 14),
    subclassFeature(15, 'Ranger Archetype', 'You gain a feature from your Ranger Archetype subclass.'),
    asi(16),
    feature('feral-senses', 'Feral Senses', 'You gain preternatural senses. When you attack a creature you can’t see, your inability to see it doesn’t impose Disadvantage on your attack rolls against it. You are also aware of the location of any invisible creature within 30 feet of you, provided you aren’t Blinded or Deafened.', 18),
    asi(19),
    feature('foe-slayer', 'Foe Slayer', 'Once on each of your turns, you can add your Wisdom modifier to the attack roll or the damage roll of an attack you make against one of your Favored Enemies.', 20),
  ],

  rogue: [
    feature('thieves-cant', 'Thieves’ Cant', 'You know Thieves’ Cant, a secret mix of dialect, jargon, and code that lets you hide messages in ordinary conversation and recognize fellow speakers.', 1),
    {
      ...feature('sneak-attack', 'Sneak Attack', sneakAttackText('1d6'), 1),
      scaling: [
        [1, '1d6'], [3, '2d6'], [5, '3d6'], [7, '4d6'], [9, '5d6'],
        [11, '6d6'], [13, '7d6'], [15, '8d6'], [17, '9d6'], [19, '10d6'],
      ].map(([level, dice]) => scale(level as number, sneakAttackText(dice as string))),
    },
    feature('cunning-action', 'Cunning Action', 'As a Bonus Action, you can take the Dash, Disengage, or Hide action.', 2),
    asi(4),
    feature('uncanny-dodge', 'Uncanny Dodge', 'When an attacker that you can see hits you with an attack, you can use your Reaction to halve the attack’s damage against you.', 5),
    feature('evasion', 'Evasion', 'When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage if you succeed and only half damage if you fail.', 7),
    asi(8),
    subclassFeature(9, 'Roguish Archetype', 'You gain a feature from your Roguish Archetype subclass.'),
    asi(10),
    feature('reliable-talent', 'Reliable Talent', 'Whenever you make an ability check that lets you add your Proficiency Bonus, you can treat a d20 roll of 9 or lower as a 10.', 11),
    asi(12),
    subclassFeature(13, 'Roguish Archetype', 'You gain a feature from your Roguish Archetype subclass.'),
    feature('blindsense', 'Blindsense', 'If you are able to hear, you are aware of the location of any hidden or invisible creature within 10 feet of you.', 14),
    feature('slippery-mind', 'Slippery Mind', 'You gain proficiency in Wisdom saving throws.', 15),
    asi(16),
    subclassFeature(17, 'Roguish Archetype', 'You gain a feature from your Roguish Archetype subclass.'),
    feature('elusive', 'Elusive', 'No attack roll has Advantage against you while you aren’t Incapacitated.', 18),
    asi(19),
    feature('stroke-of-luck', 'Stroke of Luck', 'If you fail an ability check, you can turn the roll into a 20. If you roll a miss with an attack, you can turn the miss into a hit. If you fail a saving throw, you can treat the d20 roll as a 20. Once per Short Rest (or Long Rest).', 20),
  ],

  sorcerer: [
    feature('spellcasting', 'Spellcasting', 'Charisma is your spellcasting ability. You know 4 Sorcerer cantrips and 2 1st-level Sorcerer spells. You have 2 level 1 spell slots and regain them on a Long Rest. You can use an arcane focus as a spellcasting focus. More cantrips and spells known come as shown in the Sorcerer Features table.', 1),
    {
      ...feature('font-of-magic', 'Font of Magic', fontOfMagicText(2), 2),
      scaling: Array.from({ length: 19 }, (_, index) => {
        const points = index + 2;
        return scale(points, fontOfMagicText(points), per(points, 'long'));
      }),
    },
    asi(4),
    subclassFeature(6, 'Sorcerous Origin', 'You gain a feature from your Sorcerous Origin subclass.'),
    asi(8),
    asi(12),
    subclassFeature(14, 'Sorcerous Origin', 'You gain a feature from your Sorcerous Origin subclass.'),
    asi(16),
    subclassFeature(18, 'Sorcerous Origin', 'You gain a feature from your Sorcerous Origin subclass.'),
    asi(19),
    feature('sorcerous-restoration', 'Sorcerous Restoration', 'You regain 4 expended Sorcery Points whenever you finish a Short Rest.', 20),
  ],

  warlock: [
    {
      ...feature('pact-magic', 'Pact Magic', pactMagicText(1, 1), 1),
      scaling: [
        scale(1, pactMagicText(1, 1), per(1, 'short')),
        scale(2, pactMagicText(2, 1), per(2, 'short')),
        scale(3, pactMagicText(2, 2), per(2, 'short')),
        scale(5, pactMagicText(2, 3), per(2, 'short')),
        scale(7, pactMagicText(2, 4), per(2, 'short')),
        scale(9, pactMagicText(2, 5), per(2, 'short')),
        scale(11, pactMagicText(3, 5), per(3, 'short')),
        scale(17, pactMagicText(4, 5), per(4, 'short')),
      ],
    },
    {
      ...feature('eldritch-invocations', 'Eldritch Invocations', invocationsText(2), 2),
      scaling: [
        scale(2, invocationsText(2)),
        scale(5, invocationsText(3)),
        scale(7, invocationsText(4)),
        scale(9, invocationsText(5)),
        scale(12, invocationsText(6)),
        scale(15, invocationsText(7)),
        scale(18, invocationsText(8)),
      ],
    },
    asi(4),
    subclassFeature(6, 'Otherworldly Patron', 'You gain a feature from your Otherworldly Patron subclass.'),
    asi(8),
    subclassFeature(10, 'Otherworldly Patron', 'You gain a feature from your Otherworldly Patron subclass.'),
    {
      ...feature('mystic-arcanum', 'Mystic Arcanum', mysticArcanumText('6th'), 11),
      scaling: [
        scale(11, mysticArcanumText('6th')),
        scale(13, mysticArcanumText('7th')),
        scale(15, mysticArcanumText('8th')),
        scale(17, mysticArcanumText('9th')),
      ],
    },
    asi(12),
    subclassFeature(14, 'Otherworldly Patron', 'You gain a feature from your Otherworldly Patron subclass.'),
    asi(16),
    asi(19),
    feature('eldritch-master', 'Eldritch Master', 'You can spend 1 minute entreating your patron for aid to regain all your expended pact magic spell slots. Once per Long Rest.', 20),
  ],

  wizard: [
    feature('spellcasting', 'Spellcasting', 'Intelligence is your spellcasting ability. You start with a spellbook containing 6 1st-level Wizard spells and add 2 more Wizard spells to it every time you gain a Wizard level. You know 3 Wizard cantrips, have 2 level 1 spell slots, and regain them on a Long Rest. You prepare a number of Wizard spells equal to your Intelligence modifier + your Wizard level (minimum 1) and can cast ritual spells directly from your spellbook without preparing them.', 1),
    feature('arcane-recovery', 'Arcane Recovery', 'Once per day, when you finish a Short Rest, you can choose expended spell slots to recover with a combined level equal to or less than half your Wizard level (rounded up). No recovered slot can be level 6 or higher.', 1),
    asi(4),
    subclassFeature(6, 'Arcane Tradition', 'You gain a feature from your Arcane Tradition subclass.'),
    asi(8),
    subclassFeature(10, 'Arcane Tradition', 'You gain a feature from your Arcane Tradition subclass.'),
    asi(12),
    subclassFeature(14, 'Arcane Tradition', 'You gain a feature from your Arcane Tradition subclass.'),
    asi(16),
    feature('spell-mastery', 'Spell Mastery', 'When you reach 18th level, you can choose one 1st-level and one 2nd-level spell in your spellbook and cast them at their lowest level without expending a spell slot when you have them prepared.', 18),
    asi(19),
    feature('signature-spells', 'Signature Spells', 'When you reach 20th level, you gain mastery over two powerful spells. Choose two 3rd-level spells in your spellbook as signature spells. They are always prepared and don’t count against your prepared limit. You can cast each of them once at 3rd level without expending a spell slot, and regain the ability to do so on a Short or Long Rest.', 20),
  ],
};
