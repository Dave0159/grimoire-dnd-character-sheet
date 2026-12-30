/**
 * Central image manifest for species portraits, species logos, and class logos.
 *
 * The image files are added later. Every entry starts as `null`, so the wizard renders
 * <DndAssetImage /> placeholders and the browser never requests a missing file (no 404s).
 *
 * HOW TO ENABLE AN IMAGE AFTER YOU UPLOAD IT
 * 1. Put the file at the path in `expected*Path` (see public/images/README.md for sizes).
 * 2. Change its value below from `null` to that path, for example:
 *      portrait: '/images/species/dragonborn.webp',
 * 3. Save and redeploy. No component change is needed: <DndAssetImage /> uses the value
 *    returned by `assetSrc()`. If a file is missing or broken, the component falls back
 *    to its placeholder again through onError.
 */
import { CLASSES_2014 } from './classes/phb2014';
import { CLASSES_2024 } from './classes/phb2024';
import { SPECIES_2014 } from './species/phb2014';
import { SPECIES_2024 } from './species/phb2024';

export type AssetKind = 'species-portrait' | 'species-logo' | 'class-logo';

export interface SpeciesAssetEntry {
  /** Portrait image path, or null to show the placeholder. */
  portrait: string | null;
  /** Emblem / logo path, or null to show the placeholder. */
  logo: string | null;
  /** Where the portrait file is expected once uploaded (512x512 px, 1:1, WebP). */
  expectedPortraitPath: string;
  /** Where the logo file is expected once uploaded (128x128 px, 1:1, transparent WebP/SVG). */
  expectedLogoPath: string;
}

export interface ClassAssetEntry {
  /** Class emblem path, or null to show the placeholder. */
  logo: string | null;
  /** Where the logo file is expected once uploaded (256x256 px, 1:1, transparent WebP/SVG). */
  expectedLogoPath: string;
}

const speciesSlugs = [...new Set([...SPECIES_2014, ...SPECIES_2024].map((entry) => entry.slug))].sort();
const classSlugs = [...new Set([...CLASSES_2014, ...CLASSES_2024].map((entry) => entry.slug))].sort();

export const SPECIES_ASSETS: Record<string, SpeciesAssetEntry> = Object.fromEntries(
  speciesSlugs.map((slug) => [
    slug,
    {
      portrait: null,
      logo: null,
      expectedPortraitPath: `/images/species/${slug}.webp`,
      expectedLogoPath: `/images/species/logos/${slug}.webp`,
    },
  ]),
);

export const CLASS_ASSETS: Record<string, ClassAssetEntry> = Object.fromEntries(
  classSlugs.map((slug) => [
    slug,
    {
      logo: null,
      expectedLogoPath: `/images/classes/${slug}.webp`,
    },
  ]),
);

/** Resolve the configured image path for a slug. Returns null when the image is not uploaded yet. */
export function assetSrc(kind: AssetKind, slug: string): string | null {
  if (kind === 'species-portrait') return SPECIES_ASSETS[slug]?.portrait ?? null;
  if (kind === 'species-logo') return SPECIES_ASSETS[slug]?.logo ?? null;
  return CLASS_ASSETS[slug]?.logo ?? null;
}

/** Expected file path, shown in the asset README and useful for tooling. */
export function expectedAssetPath(kind: AssetKind, slug: string): string | null {
  if (kind === 'species-portrait') return SPECIES_ASSETS[slug]?.expectedPortraitPath ?? null;
  if (kind === 'species-logo') return SPECIES_ASSETS[slug]?.expectedLogoPath ?? null;
  return CLASS_ASSETS[slug]?.expectedLogoPath ?? null;
}
