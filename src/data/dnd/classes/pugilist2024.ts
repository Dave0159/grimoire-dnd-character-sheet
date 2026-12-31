/**
 * The Pugilist Class (2024), a third-party class from "The Pugilist Class" book.
 * Uses the 2024 ruleset and has no Spellcasting. Subclass features live in
 * pugilistSubclasses2024.ts. Starting equipment lives in equipment.ts.
 */
import { attachClassSkills, feature } from './helpers';
import { singleTrait } from './helpers';
import type { ClassOption, Trait } from '../types';

const MOXIE_POINTS: { level: number; points: number }[] = [
  { level: 2, points: 2 },
  { level: 4, points: 3 },
  { level: 6, points: 4 },
  { level: 8, points: 5 },
  { level: 10, points: 6 },
  { level: 12, points: 7 },
  { level: 14, points: 8 },
  { level: 16, points: 9 },
  { level: 18, points: 10 },
  { level: 19, points: 11 },
  { level: 20, points: 12 },
];

function moxieText(points: number): string {
  return `Your experiences of beating the odds have given you a moxie you can channel in the midst of battle. This swagger is represented by a number of Moxie Points. You have ${points} Moxie Points, as shown in the Moxie Points column of the Pugilist Features table. You can spend these points to enhance or fuel certain Pugilist features; you start knowing Brace Up, One-Two Punch, and Stick and Move. When you expend a Moxie Point, it is unavailable until you finish a Short or Long Rest, at the end of which you regain all your expended points.

Brace Up: use a Bonus Action and expend 1 Moxie Point to brace for attacks. Roll your Fisticuffs die and gain Temporary Hit Points equal to the number rolled + your Pugilist level + your Constitution modifier. These Temporary Hit Points vanish if any remain after 10 minutes.
One-Two Punch: expend 1 Moxie Point to make two Unarmed Strikes as a Bonus Action.
Stick and Move: use a Bonus Action and expend 1 Moxie Point to make an Unarmed Strike and take the Dash or Disengage action.`;
}

const SUBLASS_OPTIONS = [
  { value: 'Dog and Hound', label: 'Dog and Hound', description: 'Brawler’s Best Friend, Mutt With Moxie, Coordinated Attack, Hound’s Best Friend, Off The Chain.' },
  { value: 'Hand of Dread', label: 'Hand of Dread', description: 'Black Magic, Dread Hand, Deal with the Devil, Grotesque Growth, Fountain of Viscera.' },
  { value: 'Piss and Vinegar', label: 'Piss and Vinegar', description: 'Bad Attitude, Salty Salute, Dirty Tricks, Mean Old Cuss, Dirtier Tricks.' },
  { value: 'Street Saint', label: 'Street Saint', description: 'Channel Divinity, Lay On Hands, Ravaged But Resolute, Aura of Resilience, Hallowed Hands.' },
  { value: 'Squared Circle', label: 'Squared Circle', description: 'Groundwork, Muscle Mass, Meat Shield, Heavyweight, Clean Finish.' },
  { value: 'Sweet Science', label: 'Sweet Science', description: 'Bare Knuckle Boxer, Cross Counter, Combo Maker, Combo Breaker, Knock Out.' },
];

const PUGILIST_FEATURES: Trait[] = [
  {
    id: 'fisticuffs',
    name: 'Fisticuffs',
    level: 1,
    description:
      'Your years of fighting in back alleys and taverns have given you mastery over combat styles that use Unarmed Strikes and Pugilist weapons (Simple Melee weapons and Improvised weapons). You gain these benefits while you are unarmed or wielding only Pugilist weapons, wearing Light or no armor, and not wielding a Shield. Bonus Unarmed Strike: you can make an Unarmed Strike as a Bonus Action. Fisticuffs Die: you can roll 1d8 in place of the normal damage of your Unarmed Strike or Pugilist weapons (1d10 at Pugilist level 5, 1d12 at level 11, 2d6 at level 17). Improved Improvisation: you can use the mastery properties of Improvised weapons, and all Improvised weapons count as having the Sap mastery property for you.',
  },
  feature('iron-chin', 'Iron Chin', 'While you are wearing Light or no armor and not wielding a Shield, your base Armor Class equals 12 + your Constitution modifier.', 1),
  {
    id: 'moxie',
    name: 'Moxie',
    level: 2,
    description: moxieText(2),
    scaling: MOXIE_POINTS.map(({ level, points }) => ({
      level,
      description: moxieText(points),
      uses: { max: points, recharge: 'short' as const },
    })),
  },
  feature('bloodied-but-unbowed', 'Bloodied But Unbowed', 'When you take damage, you can take a Reaction to regain all your expended Moxie Points. If you are Bloodied when you take this Reaction, you also gain Temporary Hit Points equal to four times your Pugilist level. These Temporary Hit Points vanish if any remain when you finish a Short Rest. Once you use this feature, you can’t use it again until you finish a Short or Long Rest.', 2),
  feature('swagger-streak', 'Swagger Streak', 'When you fail a Strength, Dexterity, Constitution, or Charisma check, you can expend a Moxie Point to attempt to swagger your way to success. Roll your Fisticuffs die and add the number rolled to the ability check, potentially turning it into a success. If the ability check still fails, you regain the expended Moxie Point and can’t use this feature again until you finish a Short or Long Rest.', 2),
  feature('heavy-hitter', 'Heavy Hitter', 'When you hit a creature with an Unarmed Strike, you can use both the Damage and your choice of the Grapple or Shove option.', 3),
  feature('ability-score-improvement-4', 'Ability Score Improvement', 'You gain the Ability Score Improvement feat or another feat of your choice for which you qualify. You gain this feature again at Pugilist levels 8, 12, and 16.', 4),
  feature('dig-deep', 'Dig Deep', 'You can use a Bonus Action to dig deep. For 10 minutes, you have Resistance to Bludgeoning, Piercing, and Slashing damage and you ignore the effects of Exhaustion levels less than 6. Once you use this feature, you can’t use it again until you finish a Long Rest unless you gain 1 Exhaustion level (no action required by you) to restore your use of it.', 4),
  feature('extra-attack', 'Extra Attack', 'You can attack twice instead of once whenever you take the Attack action on your turn.', 5),
  feature('haymaker', 'Haymaker', 'When you make an attack with an Unarmed Strike or Pugilist weapon, you can expend 1 Moxie Point to swing with wild abandon. On a hit, regain the expended Moxie Point and you deal maximum damage with that attack.', 5),
  feature('moxie-fueled-fists', 'Moxie-Fueled Fists', 'Whenever you deal damage with your Unarmed Strike or an attack with an Improvised weapon, it can deal your choice of Force damage or its normal damage type.', 6),
  feature('subclass-feature-6', 'Subclass Feature', 'You gain a feature from your Pugilist subclass.', 6),
  feature('down-but-not-out', 'Down But Not Out', 'When you use your Bloodied But Unbowed while you are Bloodied, you can add a bonus to the damage of your Unarmed Strikes and attacks with Pugilist weapons for the next minute. This bonus equals your Constitution modifier plus the number of levels of Exhaustion you have. Once you use this feature, you can’t use it again until you finish a Long Rest.', 7),
  feature('ability-score-improvement-8', 'Ability Score Improvement', 'You gain the Ability Score Improvement feat or another feat of your choice for which you qualify. You gain this feature again at Pugilist levels 12 and 16.', 8),
  feature('school-of-hard-knocks', 'School of Hard Knocks', 'Once per turn, you can deal an extra 1d12 damage when you hit with an Unarmed Strike or attack with a Pugilist weapon. This damage is the same type dealt by the weapon or Unarmed Strike. You can forgo this extra damage to apply one of these effects. Endanger: the next time the creature is hit by an attack, the attack deals the maximum result of the attack’s damage dice rather than rolling. Provoke: the creature has Disadvantage on attack rolls against creatures other than you until the end of your next turn.', 9),
  feature('herculean', 'Herculean', 'You gain the following benefits. Heavy Lifter: your Strength score is doubled when determining your carrying capacity. Pillar Breaker: when you hit an object with an Unarmed Strike, the hit is a Critical Hit. Unmatched Athlete: your jump distance is doubled.', 10),
  feature('shake-it-off', 'Shake It Off', 'At the start of each of your turns (no action required), you can remove one Exhaustion level on yourself or end one of these conditions on yourself: Blinded, Charmed, Deafened, Frightened, Paralyzed, Poisoned, Restrained, or Stunned. Once you use this feature, you can’t use it again until you finish a Long Rest unless you take a level of Exhaustion (no action required by you) to restore your use of it.', 10),
  feature('subclass-feature-11', 'Subclass Feature', 'You gain a feature from your Pugilist subclass.', 11),
  feature('ability-score-improvement-12', 'Ability Score Improvement', 'You gain the Ability Score Improvement feat or another feat of your choice for which you qualify. You gain this feature again at Pugilist level 16.', 12),
  feature('dig-deeper', 'Dig Deeper', 'You can use a Bonus Action to dig deeper. For 1 minute, you have all the benefits of your Dig Deep and can use your School of Hard Knocks twice per turn instead of once. Once you use this feature, you can’t use it again until you finish a Long Rest. Starting at level 20, you can use it twice before a Long Rest.', 13),
  feature('unbreakable', 'Unbreakable', 'You have Advantage on Strength, Dexterity, and Constitution saving throws. Additionally, whenever you make a saving throw and fail, you can expend 1 Moxie Point to reroll it, and you must use the new roll.', 14),
  feature('pugnacious', 'Pugnacious', 'When you roll Initiative, you can remove one level of Exhaustion on yourself and regain your uses of Down But Not Out, Dig Deep, and Shake It Off. Once you use this feature, you can’t use it again until you finish a Long Rest.', 15),
  feature('ability-score-improvement-16', 'Ability Score Improvement', 'You gain the Ability Score Improvement feat or another feat of your choice for which you qualify.', 16),
  feature('subclass-feature-17', 'Subclass Feature', 'You gain a feature from your Pugilist subclass.', 17),
  feature('fighting-spirit', 'Fighting Spirit', 'When you are reduced to 0 Hit Points but not killed outright, you can drop to 1 Hit Point instead. When you do, you gain Temporary Hit Points equal to half of your maximum Hit Points, regain all your expended Moxie Points, and have Resistance to all damage except Force for the next minute. Once you use this feature, you can’t use it again until you finish a Long Rest.', 18),
  feature('epic-boon', 'Epic Boon', 'You gain an Epic Boon feat or another feat of your choice for which you qualify. Boon of Combat Prowess is recommended.', 19),
  feature('peak-physical-condition', 'Peak Physical Condition', 'Your strength and resilience are the stuff of legends. Hale and Hearty: your Strength and Constitution scores increase by 2, to a maximum of 23. Sleep It Off: when you finish a Long Rest and you have the Exhaustion condition, you lose all levels of Exhaustion. Vim and Vigor: when you finish a Short Rest, you regain Hit Points equal to twice your Pugilist level.', 20),
];

const SUBCLASS_TRAIT = singleTrait(
  'subclass',
  'Pugilist Subclass',
  'You gain a Pugilist subclass of your choice. A subclass grants features at certain Pugilist levels; you gain each of your subclass’s features that are of your Pugilist level or lower.',
  SUBLASS_OPTIONS,
  3,
);
SUBCLASS_TRAIT.subclassChoice = true;

/** The Pugilist class (2024 rules). */
export const PUGILIST_CLASS_2024: ClassOption = {
  slug: 'pugilist',
  name: 'Pugilist',
  ruleset: '2024',
  source: 'Pugilist 2024',
  tagline: 'Streetfighter with swagger to spare.',
  description:
    'Pugilists live a rough and tumble life that leaves them full of determination and recklessness. In a fight, they channel this strength of character to dig deep and snatch victory from the jaws of defeat, even when outarmed and outnumbered. Pugilists tap into their inner strength in the form of moxie: the result of self-confidence and determination forged over a lifetime of hardship with a never-say-die attitude.',
  primaryAbility: ['str'],
  hitDie: 10,
  savingThrows: ['str', 'con'],
  armorTraining: ['Light Armor'],
  weaponTraining: ['Simple Weapons', 'Improvised Weapons'],
  toolTraining: ['Gaming Set (one type of your choice)'],
  spellcasting: null,
  features: [...PUGILIST_FEATURES, SUBCLASS_TRAIT].sort(
    (a, b) => (a.level ?? 1) - (b.level ?? 1) || PUGILIST_FEATURES.indexOf(a) - PUGILIST_FEATURES.indexOf(b),
  ),
};

attachClassSkills([PUGILIST_CLASS_2024]);
