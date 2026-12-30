/** Small builders shared by the species data files. */
import { ABILITY_OPTIONS, LANGUAGE_OPTIONS } from '../options';
import type { AbilityKey, ChoiceOption, Trait, TraitChoice } from '../types';

/** "Common and N other languages of your choice" as a required multi pick. */
export function languageTrait(count: number, fixedNote: string, extraPreset: string[] = []): Trait {
  const options: ChoiceOption[] = LANGUAGE_OPTIONS.filter((option) => option.value !== 'Common').map((option) => ({ ...option }));
  const choice: TraitChoice = {
    id: 'languages',
    label: 'Languages',
    kind: 'multi',
    required: true,
    count,
    options,
    help: 'Pick a different language for each slot. Common is already known.',
  };
  return {
    id: 'languages',
    name: 'Languages',
    description: `${fixedNote} You know Common and ${count} other language${count === 1 ? '' : 's'} of your choice.`,
    choice,
  };
}

/** Ability Score Increase trait for 2014 species. Fixed bonuses need no pick. */
export function asiTrait(fixed: Partial<Record<AbilityKey, number>>, picks?: { count: number; amount: number }[]): Trait {
  const fixedText = (Object.entries(fixed) as [AbilityKey, number][])
    .map(([key, value]) => `${key.toUpperCase()} +${value}`)
    .join(', ');
  const pickText = picks?.length
    ? ` Then increase ${picks.map((p) => `${p.count} other abilities of your choice by +${p.amount}`).join(' and ')}.`
    : '';
  const description = fixedText ? `Your ability scores increase: ${fixedText}.${pickText}` : `Increase your ability scores.${pickText}`;
  const trait: Trait = { id: 'ability-score-increase', name: 'Ability Score Increase', description };
  if (picks?.length) {
    trait.choice = {
      id: 'asi',
      label: 'Ability Score Increase',
      kind: 'asi',
      required: true,
      fixed,
      picks,
      options: ABILITY_OPTIONS,
      help: 'Each pick must be a different ability.',
    };
  } else if (Object.keys(fixed).length > 0) {
    trait.description += ` Applied automatically in the Abilities step.`;
  }
  return trait;
}

export function allLanguages(...known: string[]): ChoiceOption[] {
  return known.map((name) => ({ value: name, label: name }));
}

/** The ten dragon types of the Dragonborn. `resistance` feeds the sheet's damage resistances. */
export const DRACONIC_ANCESTRIES: ChoiceOption[] = [
  { value: 'Black', label: 'Black (Acid)', resistance: 'Acid', description: 'Breath Weapon: 5 by 30 ft. line (DEX save). Damage: Acid.' },
  { value: 'Blue', label: 'Blue (Lightning)', resistance: 'Lightning', description: 'Breath Weapon: 5 by 30 ft. line (DEX save). Damage: Lightning.' },
  { value: 'Brass', label: 'Brass (Fire)', resistance: 'Fire', description: 'Breath Weapon: 5 by 30 ft. line (DEX save). Damage: Fire.' },
  { value: 'Bronze', label: 'Bronze (Lightning)', resistance: 'Lightning', description: 'Breath Weapon: 5 by 30 ft. line (DEX save). Damage: Lightning.' },
  { value: 'Copper', label: 'Copper (Acid)', resistance: 'Acid', description: 'Breath Weapon: 5 by 30 ft. line (DEX save). Damage: Acid.' },
  { value: 'Gold', label: 'Gold (Fire)', resistance: 'Fire', description: 'Breath Weapon: 15 ft. cone (DEX save). Damage: Fire.' },
  { value: 'Green', label: 'Green (Poison)', resistance: 'Poison', description: 'Breath Weapon: 15 ft. cone (CON save). Damage: Poison.' },
  { value: 'Red', label: 'Red (Fire)', resistance: 'Fire', description: 'Breath Weapon: 15 ft. cone (DEX save). Damage: Fire.' },
  { value: 'Silver', label: 'Silver (Cold)', resistance: 'Cold', description: 'Breath Weapon: 15 ft. cone (CON save). Damage: Cold.' },
  { value: 'White', label: 'White (Cold)', resistance: 'Cold', description: 'Breath Weapon: 15 ft. cone (CON save). Damage: Cold.' },
];
