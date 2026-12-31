/** Trait builders shared by the class data files. */
import { BASE_EQUIPMENT } from '../equipment';
import { FIGHTING_STYLES, SKILL_OPTIONS, TOOL_OPTIONS, skillOption } from '../options';
import type { ChoiceOption, ClassOption, SkillKey, Trait, TraitChoice } from '../types';

const WEAPON_OPTIONS: ChoiceOption[] = Object.values(BASE_EQUIPMENT)
  .filter((item) => item.kind === 'weapon')
  .map((item) => ({ value: item.name, label: item.name, description: item.mastery ? `${item.damage} ${item.damageType} · Mastery: ${item.mastery}` : undefined }))
  .sort((a, b) => a.label.localeCompare(b.label));

const ASI_HELP = 'Pick a different option for each slot.';

function pick(
  id: string,
  name: string,
  description: string,
  choice: Omit<TraitChoice, 'id' | 'required'> & { required?: boolean },
  level?: number,
): Trait {
  return {
    id,
    name,
    description,
    ...(level ? { level } : {}),
    choice: { id: id, required: true, ...choice },
  };
}

/** "Skill Proficiencies": the wizard writes the skill ids straight into Character.skills. */
export function skillTrait(count: number, from: SkillKey[] | 'any', level?: number): Trait {
  const options = from === 'any' ? SKILL_OPTIONS : from.map(skillOption);
  return pick(
    'skill-proficiencies',
    'Skill Proficiencies',
    `Choose ${count} skill${count === 1 ? '' : 's'}${from === 'any' ? ' of your choice' : ` from the class list`}.`,
    { label: 'Skill Proficiencies', kind: 'multi', count, options, help: ASI_HELP },
    level,
  );
}

/** PHB 2024 Weapon Mastery: pick weapon kinds whose mastery property you can use. */
export function masteryTrait(count: number, level?: number): Trait {
  return pick(
    'weapon-mastery',
    'Weapon Mastery',
    `You can use the mastery properties of ${count} kinds of weapons of your choice. Each time you finish a Long Rest, you can replace one of those weapon choices.`,
    { label: 'Weapon Mastery', kind: 'multi', count, options: WEAPON_OPTIONS, help: 'Pick a different weapon for each slot.' },
    level,
  );
}

/** Fighting Style feat choice. */
export function fightingStyleTrait(level = 1): Trait {
  return pick(
    'fighting-style',
    'Fighting Style',
    'You gain a Fighting Style feat of your choice. You can\u2019t take the same feat more than once.',
    { label: 'Fighting Style', kind: 'single', options: FIGHTING_STYLES },
    level,
  );
}

/** Tool or instrument choice. */
export function toolTrait(count: number, from: string[] | 'any', label = 'Tool Proficiencies', level?: number): Trait {
  const options = from === 'any' ? TOOL_OPTIONS : from.map((name) => ({ value: name, label: name }));
  return pick(
    'tool-proficiencies',
    label,
    `Choose ${count} ${count === 1 ? 'option' : 'options'} of your choice.`,
    { label, kind: 'multi', count, options, help: 'Pick a different option for each slot.' },
    level,
  );
}

/** Multi-pick trait from arbitrary options (e.g. Rogue Expertise, 2014 Favored Enemy). */
export function multiTrait(
  id: string,
  name: string,
  description: string,
  count: number,
  options: ChoiceOption[],
  level?: number,
): Trait {
  return pick(id, name, description, { label: name, kind: 'multi', count, options, help: 'Pick a different option for each slot.' }, level);
}

/** Single-pick trait from arbitrary options (subclass, origin, fighting style alternatives). */
export function singleTrait(id: string, name: string, description: string, options: ChoiceOption[], level?: number): Trait {
  return pick(id, name, description, { label: name, kind: 'single', options }, level);
}

export function feature(id: string, name: string, description: string, level = 1): Trait {
  return { id, name, description, level };
}

export { WEAPON_OPTIONS };

/**
 * Skill lists for the 12 core classes (PHB 2014 and PHB 2024 use the same lists).
 * `attachClassSkills` prepends the matching "Skill Proficiencies" feature to each class so
 * the wizard shows it as a required "! 2 Choices" card and the mapper writes the picks into
 * Character.skills.
 */
export const CLASS_SKILL_CHOICES: Record<string, { count: number; from: SkillKey[] | 'any' }> = {
  barbarian: { count: 2, from: ['animal-handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] },
  bard: { count: 3, from: 'any' },
  cleric: { count: 2, from: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
  druid: { count: 2, from: ['arcana', 'animal-handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
  fighter: { count: 2, from: ['acrobatics', 'animal-handling', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'] },
  monk: { count: 2, from: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] },
  paladin: { count: 2, from: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'] },
  pugilist: { count: 2, from: ['acrobatics', 'athletics', 'deception', 'intimidation', 'perception', 'sleight-of-hand', 'stealth'] },
  ranger: { count: 3, from: ['animal-handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'] },
  rogue: { count: 4, from: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight-of-hand', 'stealth'] },
  sorcerer: { count: 2, from: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
  warlock: { count: 2, from: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
  wizard: { count: 2, from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'] },
};

export function attachClassSkills(classes: ClassOption[]): ClassOption[] {
  for (const klass of classes) {
    if (klass.features.some((trait) => trait.id === 'skill-proficiencies')) continue;
    const pick = CLASS_SKILL_CHOICES[klass.slug];
    if (pick) klass.features.unshift(skillTrait(pick.count, pick.from));
  }
  return classes;
}
