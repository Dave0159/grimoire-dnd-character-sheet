/**
 * PHB 2024 backgrounds. Each grants an Origin feat, three ability options (+2/+1 or +1/+1/+1),
 * two skills, one tool, and starting gear (or 50 GP).
 */
import { SKILL_IDS } from '../../../lib/dnd';
import { TOOL_NAMES } from '../options';
import type { BackgroundOption, EquipmentItemGrant, Ruleset } from '../types';

const eq = (names: string[]): EquipmentItemGrant[] => names.map((name) => ({ name }));

const BACKGROUND_GOLD = 50;

function bg(
  slug: string,
  name: string,
  summary: string,
  abilityScores: BackgroundOption['abilityScores'],
  originFeat: [name: string, description: string],
  skills: [string, string],
  toolProficiency: string,
  equipment: string[],
  equipmentGold: number,
): BackgroundOption {
  return {
    slug,
    name,
    ruleset: '2024',
    source: 'PHB 2024',
    summary,
    abilityScores,
    originFeat: { name: originFeat[0], description: originFeat[1] },
    skills,
    toolProficiency,
    equipment: eq(equipment),
    equipmentText: `${equipment.join(', ')}, and ${equipmentGold} GP`,
    equipmentGold,
    goldAlternative: BACKGROUND_GOLD,
  };
}

export const BACKGROUNDS_2024: BackgroundOption[] = [
  bg('acolyte', 'Acolyte', 'You have spent your life in service to a temple, learning sacred rites and providing sacrifices to the gods.', ['int', 'wis', 'cha'], ['Magic Initiate (Cleric)', 'You learn two Cleric cantrips and one level 1 Cleric spell. Cast the spell once per Long Rest without a spell slot.'], ['Insight', 'Religion'], 'Calligrapher\u2019s Supplies', ['Calligrapher\u2019s Supplies', 'Book (prayers)', 'Holy Symbol', 'Parchment (5 sheets)', 'Robe'], 8),
  bg('artisan', 'Artisan', 'You began your craft as a humble apprentice and honed it into a skilled trade.', ['str', 'dex', 'int'], ['Crafter', 'You gain proficiency with three Artisan\u2019s Tools and a 20% discount on nonmagical items.'], ['Investigation', 'Persuasion'], 'Artisan\u2019s Tools', ['Artisan\u2019s Tools', 'Pouch', 'Traveler\u2019s Clothes'], 32),
  bg('charlatan', 'Charlatan', 'You learned to weave lies and disguises, always one step ahead of the people you fooled.', ['dex', 'con', 'cha'], ['Skilled', 'You gain proficiency in one skill or tool of your choice and in one more from any category.'], ['Deception', 'Sleight of Hand'], 'Forgery Kit', ['Forgery Kit', 'Costume', 'Fine Clothes'], 15),
  bg('criminal', 'Criminal', 'You have a history of breaking the law and survived by wit, stealth, and a network of contacts.', ['dex', 'con', 'int'], ['Alert', 'Add your Proficiency Bonus to Initiative rolls, and you can use the Swap initiative rule.'], ['Sleight of Hand', 'Stealth'], 'Thieves\u2019 Tools', ['Dagger', 'Dagger', 'Thieves\u2019 Tools', 'Crowbar', 'Pouch', 'Pouch', 'Traveler\u2019s Clothes'], 16),
  bg('entertainer', 'Entertainer', 'You spent years performing before audiences, learning how to hold a crowd and move on when it turns.', ['str', 'dex', 'cha'], ['Musician', 'You gain proficiency with three Musical Instruments and can give allies Heroic Inspiration after a rest.'], ['Acrobatics', 'Performance'], 'Musical Instrument', ['Musical Instrument', 'Costume', 'Costume', 'Mirror', 'Perfume', 'Traveler\u2019s Clothes'], 11),
  bg('farmer', 'Farmer', 'You grew up close to the land, rising with the sun and learning the value of hard work.', ['str', 'con', 'wis'], ['Tough', 'Your Hit Point maximum increases by 2, and by 2 again whenever you gain a level.'], ['Animal Handling', 'Nature'], 'Carpenter\u2019s Tools', ['Sickle', 'Carpenter\u2019s Tools', 'Healer\u2019s Kit', 'Iron Pot', 'Shovel', 'Traveler\u2019s Clothes'], 30),
  bg('guard', 'Guard', 'You have spent long watches keeping watch over a gate, a vault, or a noble household.', ['str', 'int', 'wis'], ['Alert', 'Add your Proficiency Bonus to Initiative rolls, and you can use the Swap initiative rule.'], ['Athletics', 'Perception'], 'Gaming Set', ['Spear', 'Light Crossbow', 'Bolts (20)', 'Gaming Set', 'Hooded Lantern', 'Manacles', 'Quiver', 'Traveler\u2019s Clothes'], 12),
  bg('guide', 'Guide', 'You grew up in the wild or learned its paths as a scout, guiding travelers through dangerous country.', ['dex', 'con', 'wis'], ['Magic Initiate (Druid)', 'You learn two Druid cantrips and one level 1 Druid spell. Cast the spell once per Long Rest without a spell slot.'], ['Stealth', 'Survival'], 'Cartographer\u2019s Tools', ['Shortbow', 'Arrows (20)', 'Cartographer\u2019s Tools', 'Bedroll', 'Quiver', 'Tent', 'Traveler\u2019s Clothes'], 3),
  bg('hermit', 'Hermit', 'You lived in seclusion, seeking enlightenment and the quiet truths of the world.', ['con', 'wis', 'cha'], ['Healer', 'You gain proficiency with the Herbalism Kit and can use it as a Magic action to draw on a creature\u2019s Hit Dice.'], ['Medicine', 'Religion'], 'Herbalism Kit', ['Quarterstaff', 'Herbalism Kit', 'Bedroll', 'Book (philosophy)', 'Lamp', 'Oil (flask)', 'Oil (flask)', 'Oil (flask)', 'Traveler\u2019s Clothes'], 16),
  bg('merchant', 'Merchant', 'You learned the value of goods, the paths of trade, and the art of a fair bargain.', ['con', 'int', 'cha'], ['Lucky', 'You have Luck Points equal to your Proficiency Bonus to gain Advantage on D20 Tests or impose Disadvantage.'], ['Animal Handling', 'Persuasion'], 'Navigator\u2019s Tools', ['Navigator\u2019s Tools', 'Pouch', 'Pouch', 'Traveler\u2019s Clothes'], 22),
  bg('noble', 'Noble', 'You were raised in a family of wealth, power, and privilege, trained in etiquette as much as politics.', ['str', 'int', 'cha'], ['Skilled', 'You gain proficiency in one skill or tool of your choice and in one more from any category.'], ['History', 'Persuasion'], 'Gaming Set', ['Gaming Set', 'Fine Clothes', 'Perfume'], 29),
  bg('sage', 'Sage', 'You spent years reading old tomes and studying the lore of the multiverse.', ['con', 'int', 'wis'], ['Magic Initiate (Wizard)', 'You learn two Wizard cantrips and one level 1 Wizard spell. Cast the spell once per Long Rest without a spell slot.'], ['Arcana', 'History'], 'Calligrapher\u2019s Supplies', ['Quarterstaff', 'Calligrapher\u2019s Supplies', 'Book (history)', 'Parchment (5 sheets)', 'Robe'], 8),
  bg('sailor', 'Sailor', 'You learned to work on the water, where the weather, the crew, and the ship must all be respected.', ['str', 'dex', 'wis'], ['Tavern Brawler', 'Your Unarmed Strike deals 1d4 and you can push or grapple with it as a Bonus Action.'], ['Acrobatics', 'Perception'], 'Navigator\u2019s Tools', ['Dagger', 'Navigator\u2019s Tools', 'Hempen Rope (50 feet)', 'Traveler\u2019s Clothes'], 20),
  bg('scribe', 'Scribe', 'You copied texts, kept records, and learned to find the one detail that matters in a pile of paper.', ['dex', 'int', 'wis'], ['Skilled', 'You gain proficiency in one skill or tool of your choice and in one more from any category.'], ['Investigation', 'Perception'], 'Calligrapher\u2019s Supplies', ['Calligrapher\u2019s Supplies', 'Fine Clothes', 'Lamp', 'Oil (flask)', 'Oil (flask)', 'Oil (flask)', 'Parchment (5 sheets)'], 23),
  bg('soldier', 'Soldier', 'You trained with an army and learned discipline, teamwork, and how to keep fighting when the line breaks.', ['str', 'dex', 'con'], ['Savage Attacker', 'Once per turn when you hit with a weapon, roll the damage dice twice and use either roll.'], ['Athletics', 'Intimidation'], 'Gaming Set', ['Spear', 'Shortbow', 'Arrows (20)', 'Gaming Set', 'Healer\u2019s Kit', 'Quiver', 'Traveler\u2019s Clothes'], 14),
  bg('wayfarer', 'Wayfarer', 'You grew up on the streets or on the road, moving from place to place with nothing to hold you down.', ['dex', 'wis', 'cha'], ['Lucky', 'You have Luck Points equal to your Proficiency Bonus to gain Advantage on D20 Tests or impose Disadvantage.'], ['Insight', 'Stealth'], 'Thieves\u2019 Tools', ['Dagger', 'Dagger', 'Thieves\u2019 Tools', 'Gaming Set', 'Bedroll', 'Pouch', 'Pouch', 'Traveler\u2019s Clothes'], 16),
];

/** Free-form background. All fields are filled by the player in Step 2. */
export function customBackground(ruleset: Ruleset): BackgroundOption {
  return {
    slug: 'custom',
    name: 'Custom Background',
    ruleset,
    source: ruleset === '2024' ? 'PHB 2024' : 'PHB 2014',
    custom: true,
    summary: 'Build your own background: choose any skills, tool, feature, and starting equipment with your DM.',
    abilityScores: ['str', 'dex', 'con', 'int', 'wis', 'cha'],
    skillChoices: { count: 2, from: SKILL_IDS },
    toolChoices: { count: 1, from: [...TOOL_NAMES] },
    ...(ruleset === '2024' ? { goldAlternative: BACKGROUND_GOLD, equipmentGold: 0 } : {}),
  };
}
