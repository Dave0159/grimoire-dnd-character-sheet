/**
 * PHB 2014 (SRD 5.1) backgrounds. Each grants two skill proficiencies (from a short list),
 * tool/language choices, a background feature, and starting equipment.
 */
import { TOOL_NAMES } from '../options';
import type { BackgroundOption, EquipmentItemGrant, SkillKey } from '../types';

const eq = (names: string[]): EquipmentItemGrant[] => names.map((name) => ({ name }));

const ARTISAN_TOOLS = TOOL_NAMES.filter((tool) => /Supplies|Tools/.test(tool) && !/Kit|Thieves/.test(tool)).slice(0, 12);
const GAMING_SETS = ['Dice Set', 'Dragonchess Set', 'Playing Card Set', 'Three-Dragon Ante Set'];
const MUSICAL_INSTRUMENTS = ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan Flute', 'Shawm', 'Viol'];

function bg(
  slug: string,
  name: string,
  summary: string,
  skills: [SkillKey, SkillKey],
  feature: [name: string, description: string],
  equipment: string[],
  equipmentGold: number,
  extra?: Partial<BackgroundOption>,
): BackgroundOption {
  return {
    slug,
    name,
    ruleset: '2014',
    source: 'PHB 2014',
    summary,
    skillChoices: { count: 2, from: skills },
    feature: { name: feature[0], description: feature[1] },
    equipment: eq(equipment),
    equipmentText: `${equipment.join(', ')}, and ${equipmentGold} GP`,
    equipmentGold,
    ...extra,
  };
}

export const BACKGROUNDS_2014: BackgroundOption[] = [
  bg('acolyte', 'Acolyte', 'You have spent your life in service to a temple, acting as an intermediary between the mortal world and the gods.', ['insight', 'religion'], ['Shelter of the Faithful', 'You and your companions can receive free healing and care at temples of your faith, and you are respected by those who share your faith.'], ['Holy Symbol', 'Book', 'Robe', 'Common Clothes'], 15, { languageChoices: 2 }),
  bg('charlatan', 'Charlatan', 'You have always known how to read people, and you learned to get what you want by manipulating them.', ['deception', 'sleight-of-hand'], ['False Identity', 'You can create a second identity with documentation, disguise, and a profession to match.'], ['Fine Clothes', 'Disguise Kit'], 15, { toolChoices: { count: 1, from: ['Disguise Kit', 'Forgery Kit'], label: 'Tool Proficiency' } }),
  bg('criminal', 'Criminal', 'You are an experienced criminal with a history of breaking the law and a network of contacts in the underworld.', ['deception', 'stealth'], ['Criminal Contact', 'You have a reliable contact who can connect you to the criminal underworld.'], ['Crowbar', 'Common Clothes'], 15, { toolChoices: { count: 1, from: ['Gaming Set', "Thieves' Tools"], label: 'Tool Proficiency' } }),
  bg('entertainer', 'Entertainer', 'You thrive in front of an audience, using music, dance, acting, or storytelling to make a living.', ['acrobatics', 'performance'], ['By Popular Demand', 'You can always find a place to perform and receive free lodging and food while you do.'], ['Musical Instrument', 'Costume'], 15, { toolChoices: { count: 1, from: ['Disguise Kit', 'Musical Instrument'], label: 'Tool Proficiency' } }),
  bg('folk-hero', 'Folk Hero', 'You come from humble origins but are destined for greatness, standing up for the common folk.', ['animal-handling', 'survival'], ['Rustic Hospitality', 'Common folk will shelter and hide you from the law or those searching for you.'], ['Artisan\u2019s Tools', 'Shovel', 'Iron Pot', 'Common Clothes'], 10, { toolChoices: { count: 1, from: ARTISAN_TOOLS, label: 'Artisan\u2019s Tools' } }),
  bg('guild-artisan', 'Guild Artisan', 'You are a member of an artisan guild, skilled in a particular trade and tied to a powerful organization.', ['insight', 'persuasion'], ['Guild Membership', 'Your guild provides lodging and food, and fellow members will help you in need.'], ['Artisan\u2019s Tools', 'Traveler\u2019s Clothes'], 15, { languageChoices: 1, toolChoices: { count: 1, from: ARTISAN_TOOLS, label: 'Artisan\u2019s Tools' } }),
  bg('hermit', 'Hermit', 'You lived in seclusion away from society, seeking enlightenment and the quiet truths of the world.', ['medicine', 'religion'], ['Discovery', 'Your seclusion gave you a unique and powerful discovery, the nature of which you and your DM decide.'], ['Herbalism Kit', 'Common Clothes'], 5, { languageChoices: 1, toolChoices: { count: 1, from: ['Herbalism Kit'], label: 'Tool Proficiency' } }),
  bg('noble', 'Noble', 'You understand wealth, power, and privilege, and you carry a title and a family name that open doors.', ['history', 'persuasion'], ['Position of Privilege', 'People are inclined to think the best of you, and you are welcome in high society.'], ['Fine Clothes'], 25, { languageChoices: 1, toolChoices: { count: 1, from: GAMING_SETS, label: 'Gaming Set' } }),
  bg('outlander', 'Outlander', 'You grew up in the wilds, far from civilization and the comforts of town and city.', ['athletics', 'survival'], ['Wanderer', 'You have an excellent memory for maps and geography and can always find food and water for yourself and companions.'], ['Traveler\u2019s Clothes'], 10, { languageChoices: 1, toolChoices: { count: 1, from: MUSICAL_INSTRUMENTS, label: 'Musical Instrument' } }),
  bg('sage', 'Sage', 'You spent years studying the lore of the multiverse, poring over tomes and debating with scholars.', ['arcana', 'history'], ['Researcher', 'When you attempt to learn or recall a piece of lore, you often know where and from whom to obtain it.'], ['Book', 'Ink Bottle', 'Ink Pen', 'Common Clothes'], 10, { languageChoices: 2 }),
  bg('sailor', 'Sailor', 'You sailed on a seagoing vessel for years, facing storms and learning to work as part of a crew.', ['athletics', 'perception'], ['Ship\u2019s Passage', 'You can secure free passage on a sailing ship for yourself and your companions in exchange for help aboard.'], ['Hempen Rope (50 feet)', 'Common Clothes'], 10, { toolChoices: { count: 1, from: ["Navigator\u2019s Tools"], label: 'Tool Proficiency' } }),
  bg('soldier', 'Soldier', 'You trained with an army and learned discipline, teamwork, and how to keep fighting when the line breaks.', ['athletics', 'intimidation'], ['Military Rank', 'Soldiers loyal to your former organization still recognize your authority and influence.'], ['Gaming Set', 'Common Clothes'], 10, { toolChoices: { count: 1, from: GAMING_SETS, label: 'Gaming Set' } }),
  bg('urchin', 'Urchin', 'You grew up on the streets alone, orphaned and poor, with no one to watch over you.', ['sleight-of-hand', 'stealth'], ['City Secrets', 'You know the secret patterns and flow of cities and can find passages through them that others would miss.'], ['Common Clothes', 'Pouch'], 10, { toolChoices: { count: 1, from: ['Disguise Kit', "Thieves' Tools"], label: 'Tool Proficiency' } }),
];
