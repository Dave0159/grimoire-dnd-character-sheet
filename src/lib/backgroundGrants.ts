/**
 * Background grants shown on the sheet's Background tab (skills, tool, feat,
 * ability increases, equipment), like the D&D Beyond background section.
 *
 * This file stays free of the builder bundle (classes, feats, species data) so
 * the character sheet does not download the whole builder catalog.
 */
import { BACKGROUNDS_2014 } from '../data/dnd/backgrounds/phb2014';
import { BACKGROUNDS_2024, customBackground } from '../data/dnd/backgrounds/phb2024';
import { skillName } from '../data/dnd/options';
import type { BackgroundOption, EquipmentItemGrant } from '../data/dnd/types';
import type { AbilityKey, Character } from './types';

export interface BackgroundGrant {
  label: string;
  value: string;
  detail?: string;
}

export interface BackgroundGrantsView {
  name: string;
  source: string;
  summary: string;
  grants: BackgroundGrant[];
}

type BuilderDraft = NonNullable<Character['builder_state']>;

function skillLabel(value: string): string {
  return skillName(value);
}

function formatItems(items: EquipmentItemGrant[], gold: number): string {
  const counts = new Map<string, number>();
  for (const item of items) {
    const name = item.name.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + (item.quantity ?? 1));
  }
  const parts = [...counts.entries()].map(([name, quantity]) => (quantity > 1 ? `${name} ×${quantity}` : name));
  if (gold > 0) parts.push(`${gold} GP`);
  return parts.join(', ');
}

/** Same rule as the builder: PHB 2024 backgrounds only. */
function backgroundBonuses(draft: BuilderDraft, background: BackgroundOption): Partial<Record<AbilityKey, number>> {
  if (background.ruleset !== '2024' || !background.abilityScores?.length) return {};
  const allowed = new Set(background.abilityScores);
  const bonus: Partial<Record<AbilityKey, number>> = {};
  if (draft.backgroundAsiMode === '+1/+1/+1') {
    for (const ability of background.abilityScores.slice(0, 3)) bonus[ability] = (bonus[ability] ?? 0) + 1;
    return bonus;
  }
  const plus2 = draft.backgroundAsiPlus2;
  if (plus2 && allowed.has(plus2)) bonus[plus2] = (bonus[plus2] ?? 0) + 2;
  const plus1 = draft.backgroundAsiPlus1.find((ability) => ability !== plus2 && allowed.has(ability));
  if (plus1) bonus[plus1] = (bonus[plus1] ?? 0) + 1;
  return bonus;
}

/** Same rule as the builder: which background gear was actually granted. */
function grantedBackgroundItems(draft: BuilderDraft, background: BackgroundOption): EquipmentItemGrant[] {
  if (!background.equipment?.length) return [];
  if (draft.equipment.backgroundMode === 'none') return [];
  if (background.ruleset === '2024') {
    if (draft.equipment.backgroundMode !== 'equipment') return [];
    if (draft.backgroundSlug === 'custom') return [];
  }
  return background.equipment;
}

/** Find the catalog background for a sheet: builder draft first, then the name on the sheet. */
function resolveBackground(character: Character): BackgroundOption | null {
  const draft = character.builder_state;
  const all = [...BACKGROUNDS_2024, ...BACKGROUNDS_2014];
  if (draft?.backgroundSlug) {
    const ruleset = draft.backgroundRuleset ?? draft.ruleset;
    if (draft.backgroundSlug === 'custom') return customBackground(ruleset);
    const found = all.find((entry) => entry.slug === draft.backgroundSlug && entry.ruleset === ruleset);
    if (found) return found;
  }
  const wanted = character.background.background.trim().toLowerCase();
  if (!wanted) return null;
  return (
    all.find((entry) => entry.name.toLowerCase() === wanted && entry.ruleset === character.ruleset) ??
    all.find((entry) => entry.name.toLowerCase() === wanted) ??
    null
  );
}

export function backgroundGrantsFor(character: Character): BackgroundGrantsView | null {
  const draft = character.builder_state;
  const background = resolveBackground(character);
  const name = background?.name ?? character.background.background.trim();
  const originFeatFromBackground = character.background.originFeat.trim();
  if (!background && !name && !originFeatFromBackground) return null;

  const grants: BackgroundGrant[] = [];
  const choices = draft?.choices ?? {};
  const chosen = (key: string): string[] => (choices[key] ?? []).map((value) => value.trim()).filter(Boolean);
  const mode = draft?.equipment.backgroundMode ?? null;
  const isCustom = draft?.backgroundSlug === 'custom';

  // Ability increases (PHB 2024 backgrounds only).
  if (background?.ruleset === '2024') {
    const bonuses = draft ? backgroundBonuses(draft, background) : {};
    const applied = (['str', 'dex', 'con', 'int', 'wis', 'cha'] as AbilityKey[])
      .filter((key) => (bonuses[key] ?? 0) > 0)
      .map((key) => `${key.toUpperCase()} +${bonuses[key]}`);
    if (applied.length > 0) {
      grants.push({ label: 'Ability Increases', value: applied.join(', ') });
    } else {
      const allowed = background.abilityScores?.map((key) => key.toUpperCase()).join(', ');
      grants.push({
        label: 'Ability Increases',
        value: allowed ? `Choose: ${allowed}` : 'Choose one ability +2 and another +1, or three abilities +1',
        detail: 'Increase one score by 2 and another by 1, or increase three scores by 1.',
      });
    }
  }

  // Skills.
  if (background?.skills?.length) {
    grants.push({ label: 'Skills', value: background.skills.join(', ') });
  } else if (background?.skillChoices) {
    const picks = chosen('background:skill-proficiencies').map(skillLabel);
    grants.push({
      label: 'Skills',
      value: picks.length > 0 ? picks.join(', ') : `Choose ${background.skillChoices.count} skills`,
      ...(picks.length > 0 ? {} : { detail: `From: ${background.skillChoices.from.map(skillLabel).join(', ')}` }),
    });
  } else if (isCustom) {
    const picks = chosen('background:skill-proficiencies').map(skillLabel);
    if (picks.length > 0) grants.push({ label: 'Skills', value: picks.join(', ') });
  }

  // Tool proficiency.
  if (background?.toolProficiency) {
    grants.push({ label: 'Tool', value: background.toolProficiency });
  } else if (background?.toolChoices) {
    const picks = chosen('background:tool-proficiencies');
    grants.push({
      label: 'Tool',
      value: picks.length > 0 ? picks.join(', ') : `Choose ${background.toolChoices.count} ${background.toolChoices.label ?? 'tool'}`,
      ...(picks.length > 0 ? {} : { detail: `From: ${background.toolChoices.from.join(', ')}` }),
    });
  } else if (isCustom) {
    const picks = chosen('background:tool-proficiencies');
    if (picks.length > 0) grants.push({ label: 'Tool', value: picks.join(', ') });
  }

  // Extra languages (PHB 2014 backgrounds).
  if (background?.languageChoices) {
    const picks = chosen('background:languages');
    grants.push({
      label: 'Languages',
      value: picks.length > 0 ? picks.join(', ') : `Choose ${background.languageChoices} languages`,
      ...(picks.length > 0 ? {} : { detail: 'Any standard languages.' }),
    });
  }

  // Origin feat (2024) or the custom background feat.
  if (background?.originFeat) {
    grants.push({
      label: 'Origin Feat',
      value: background.originFeat.name,
      ...(background.originFeat.description ? { detail: background.originFeat.description } : {}),
    });
  } else if (isCustom && draft?.backgroundCustom.originFeatName.trim()) {
    const detail = draft.backgroundCustom.originFeatDescription.trim();
    grants.push({
      label: 'Origin Feat',
      value: draft.backgroundCustom.originFeatName.trim(),
      ...(detail ? { detail } : {}),
    });
  } else if (originFeatFromBackground) {
    grants.push({ label: 'Origin Feat', value: originFeatFromBackground });
  }

  // PHB 2014 background feature.
  if (background?.feature) {
    grants.push({
      label: 'Background Feature',
      value: background.feature.name,
      ...(background.feature.description ? { detail: background.feature.description } : {}),
    });
  }

  // Equipment or the gold alternative.
  if (background) {
    if (background.custom) {
      const text = draft?.backgroundCustom.equipmentText.trim() ?? '';
      if (text) grants.push({ label: 'Equipment', value: text });
      else if (background.ruleset === '2024' && mode === 'gold' && background.goldAlternative)
        grants.push({ label: 'Equipment', value: `${background.goldAlternative} GP`, detail: 'Gold alternative.' });
    } else if (background.ruleset === '2024') {
      if (mode === 'gold') {
        grants.push({
          label: 'Equipment',
          value: `${background.goldAlternative ?? 50} GP`,
          detail: 'Gold alternative instead of the background gear.',
        });
      } else if (mode === 'none') {
        // The player skipped the background gear on the Equipment step.
      } else if (mode === 'equipment' && draft) {
        const items = grantedBackgroundItems(draft, background);
        grants.push({
          label: 'Equipment',
          value: formatItems(items, background.equipmentGold ?? 0) || 'None',
          ...(background.goldAlternative ? { detail: `Instead of the gear, you can take ${background.goldAlternative} GP.` } : {}),
        });
      } else {
        grants.push({
          label: 'Equipment',
          value: formatItems(background.equipment ?? [], background.equipmentGold ?? 0),
          ...(background.goldAlternative ? { detail: `Or take ${background.goldAlternative} GP instead.` } : {}),
        });
      }
    } else if (mode !== 'none') {
      grants.push({
        label: 'Equipment',
        value: formatItems(background.equipment ?? [], background.equipmentGold ?? 0),
      });
    }
  }

  return {
    name,
    source: background?.source ?? '',
    summary: background?.summary ?? '',
    grants,
  };
}
