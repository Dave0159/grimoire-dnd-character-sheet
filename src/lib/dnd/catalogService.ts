/**
 * Catalog service / adapter layer for the Character Builder.
 *
 * The UI and the API routes only call these functions. Today they read the local modular
 * data in src/data/dnd/. To add an external source later (for example an SRD API with a
 * local fallback), implement `DndCatalogProvider` and call `setCatalogProvider()`; no UI
 * component has to change.
 */
import { BACKGROUNDS_2014 } from '../../data/dnd/backgrounds/phb2014';
import { BACKGROUNDS_2024, customBackground } from '../../data/dnd/backgrounds/phb2024';
import { CLASSES_2014 } from '../../data/dnd/classes/phb2014';
import { CLASSES_2024 } from '../../data/dnd/classes/phb2024';
import { equipmentForClass } from '../../data/dnd/equipment';
import { SPECIES_2014 } from '../../data/dnd/species/phb2014';
import { SPECIES_2024 } from '../../data/dnd/species/phb2024';
import type {
  BackgroundOption,
  ClassEquipment,
  ClassOption,
  Ruleset,
  RulesetFilterValue,
  SpeciesOption,
} from '../../data/dnd/types';

export interface CatalogQuery {
  ruleset?: RulesetFilterValue;
  /** Case-insensitive text matched against name, summary, and tagline. */
  q?: string;
}

export interface DndCatalogProvider {
  readonly id: string;
  getSpecies(query?: CatalogQuery): Promise<SpeciesOption[]>;
  getSpeciesBySlug(slug: string, ruleset?: RulesetFilterValue): Promise<SpeciesOption | null>;
  getBackgrounds(query?: CatalogQuery): Promise<BackgroundOption[]>;
  getBackgroundBySlug(slug: string, ruleset?: Ruleset): Promise<BackgroundOption | null>;
  getClasses(query?: CatalogQuery): Promise<ClassOption[]>;
  getClassBySlug(slug: string, ruleset?: RulesetFilterValue): Promise<ClassOption | null>;
  getEquipmentByClass(classSlug: string, ruleset: Ruleset): Promise<ClassEquipment | null>;
}

function matchesRuleset(entry: { ruleset: Ruleset }, ruleset: RulesetFilterValue | undefined): boolean {
  return !ruleset || ruleset === 'all' || entry.ruleset === ruleset;
}

function matchesText(haystacks: (string | undefined)[], q: string | undefined): boolean {
  const needle = (q ?? '').trim().toLowerCase();
  if (!needle) return true;
  return haystacks.some((text) => (text ?? '').toLowerCase().includes(needle));
}

function byName<T extends { name: string }>(a: T, b: T): number {
  return a.name.localeCompare(b.name);
}

function withCustomBackgrounds(ruleset: RulesetFilterValue | undefined): BackgroundOption[] {
  const list: BackgroundOption[] = [];
  if (!ruleset || ruleset === 'all' || ruleset === '2014') list.push(...BACKGROUNDS_2014);
  if (!ruleset || ruleset === 'all' || ruleset === '2024') list.push(...BACKGROUNDS_2024);
  // Custom Background sits at the end of each edition group.
  const customs: BackgroundOption[] = [];
  if (!ruleset || ruleset === 'all' || ruleset === '2014') customs.push(customBackground('2014'));
  if (!ruleset || ruleset === 'all' || ruleset === '2024') customs.push(customBackground('2024'));
  return [...list.sort(byName), ...customs];
}

/** Local dataset provider. This is the default and needs no network access. */
export const localCatalogProvider: DndCatalogProvider = {
  id: 'local-srd',
  async getSpecies(query = {}) {
    return [...SPECIES_2014, ...SPECIES_2024]
      .filter((entry) => matchesRuleset(entry, query.ruleset) && matchesText([entry.name, entry.summary, entry.source], query.q))
      .sort((a, b) => a.name.localeCompare(b.name) || a.ruleset.localeCompare(b.ruleset));
  },
  async getSpeciesBySlug(slug, ruleset) {
    return (
      [...SPECIES_2014, ...SPECIES_2024].find((entry) => entry.slug === slug && matchesRuleset(entry, ruleset)) ?? null
    );
  },
  async getBackgrounds(query = {}) {
    return withCustomBackgrounds(query.ruleset).filter((entry) =>
      matchesText([entry.name, entry.summary, entry.source], query.q),
    );
  },
  async getBackgroundBySlug(slug, ruleset = '2024') {
    if (slug === 'custom') return customBackground(ruleset);
    const all = [...BACKGROUNDS_2014, ...BACKGROUNDS_2024];
    return all.find((entry) => entry.slug === slug && entry.ruleset === ruleset) ?? null;
  },
  async getClasses(query = {}) {
    return [...CLASSES_2014, ...CLASSES_2024]
      .filter(
        (entry) =>
          matchesRuleset(entry, query.ruleset) &&
          matchesText([entry.name, entry.tagline, entry.description, entry.source], query.q),
      )
      .sort((a, b) => a.name.localeCompare(b.name) || a.ruleset.localeCompare(b.ruleset));
  },
  async getClassBySlug(slug, ruleset) {
    return [...CLASSES_2014, ...CLASSES_2024].find((entry) => entry.slug === slug && matchesRuleset(entry, ruleset)) ?? null;
  },
  async getEquipmentByClass(classSlug, ruleset) {
    const klass = await localCatalogProvider.getClassBySlug(classSlug, ruleset);
    if (!klass) return null;
    return equipmentForClass(ruleset, classSlug, klass.name);
  },
};

let activeProvider: DndCatalogProvider = localCatalogProvider;

/** Swap the data source (tests, future external adapter, or offline fallback). */
export function setCatalogProvider(provider: DndCatalogProvider): void {
  activeProvider = provider;
}

export function getCatalogProvider(): DndCatalogProvider {
  return activeProvider;
}

export function getSpecies(query?: CatalogQuery): Promise<SpeciesOption[]> {
  return activeProvider.getSpecies(query);
}

export function getSpeciesBySlug(slug: string, ruleset?: RulesetFilterValue): Promise<SpeciesOption | null> {
  return activeProvider.getSpeciesBySlug(slug, ruleset);
}

export function getBackgrounds(query?: CatalogQuery): Promise<BackgroundOption[]> {
  return activeProvider.getBackgrounds(query);
}

export function getBackgroundBySlug(slug: string, ruleset?: Ruleset): Promise<BackgroundOption | null> {
  return activeProvider.getBackgroundBySlug(slug, ruleset);
}

export function getClasses(query?: CatalogQuery): Promise<ClassOption[]> {
  return activeProvider.getClasses(query);
}

export function getClassBySlug(slug: string, ruleset?: RulesetFilterValue): Promise<ClassOption | null> {
  return activeProvider.getClassBySlug(slug, ruleset);
}

export function getEquipmentByClass(classSlug: string, ruleset: Ruleset): Promise<ClassEquipment | null> {
  return activeProvider.getEquipmentByClass(classSlug, ruleset);
}

/** The 12 core class slugs, shared by tests and tooling. */
export const CORE_CLASS_SLUGS = [
  'barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard',
] as const;
