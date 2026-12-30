'use client';

import { useEffect, useState } from 'react';
import type { AssetKind } from '@/data/dnd/assets';

interface Props {
  kind: AssetKind;
  /** Image path from the asset manifest. Null (the default) shows the placeholder. */
  src: string | null;
  /** Accessible name, e.g. "Dragonborn portrait" or "Barbarian emblem". */
  alt: string;
  /** Species or class slug. Used for the placeholder tint and initials. */
  slug: string;
  /** Tailwind size classes, e.g. "w-12 h-12" or "w-24 h-24 md:w-28 md:h-28". */
  sizeClass?: string;
  className?: string;
}

const TINTS = [
  'border-stone-300 bg-stone-100 text-stone-500',
  'border-amber-300/70 bg-amber-50 text-amber-700',
  'border-sky-300/70 bg-sky-50 text-sky-700',
  'border-emerald-300/70 bg-emerald-50 text-emerald-700',
  'border-violet-300/70 bg-violet-50 text-violet-700',
  'border-rose-300/70 bg-rose-50 text-rose-700',
  'border-teal-300/70 bg-teal-50 text-teal-700',
];

function tintFor(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return TINTS[hash % TINTS.length];
}

function initialsFor(slug: string): string {
  const parts = slug.split(/[^a-z0-9]+/i).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

/** Pick a readable initials size from the Tailwind width class. */
function textSizeFor(sizeClass: string): string {
  const match = sizeClass.match(/(?:^|\s)(?:w|h)-(\d+)/);
  const size = match ? Number(match[1]) : 12;
  if (size >= 24) return 'text-xl';
  if (size >= 14) return 'text-sm';
  if (size >= 12) return 'text-xs';
  if (size >= 10) return 'text-[11px]';
  if (size >= 8) return 'text-[10px]';
  return 'text-[8px]';
}

function Silhouette() {
  return (
    <svg viewBox="0 0 48 48" className="h-[62%] w-[62%] opacity-65" fill="currentColor" aria-hidden="true">
      <circle cx="24" cy="15" r="8" />
      <path d="M7 43c0-9.4 7.6-16 17-16s17 6.6 17 16v1H7z" />
    </svg>
  );
}

/**
 * Reusable image for species portraits, species logos, and class logos.
 *
 * When `src` is null, or the file fails to load, an elegant 1:1 placeholder is shown
 * instead: a dashed tinted box with a simple silhouette (portraits) or two-letter
 * initials (logos). No <img> is rendered for a missing file, so there are no 404 requests.
 */
export function DndAssetImage({ kind, src, alt, slug, sizeClass = 'w-12 h-12', className = '' }: Props) {
  const [failed, setFailed] = useState(false);

  // A new source gets a fresh chance, even if an older path failed to load.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = !!src && !failed;
  const shape = kind === 'species-logo' ? 'rounded-full' : kind === 'class-logo' ? 'rounded-lg' : 'rounded-lg';
  const fit = kind === 'species-portrait' ? 'object-cover' : 'object-contain';
  const pad = kind === 'species-portrait' ? '' : 'p-[12%]';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${shape} ${sizeClass} ${className}`}
      data-asset-kind={kind}
      data-asset-state={showImage ? 'image' : 'placeholder'}
      {...(showImage ? {} : { role: 'img', 'aria-label': alt })}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src ?? ''}
          alt={alt}
          className={`h-full w-full ${fit} ${pad}`}
          onError={() => setFailed(true)}
          loading="lazy"
          draggable={false}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`flex h-full w-full items-center justify-center border border-dashed font-display font-bold uppercase tracking-wide ${shape} ${tintFor(slug)} ${textSizeFor(sizeClass)}`}
        >
          {kind === 'species-portrait' ? <Silhouette /> : <span>{initialsFor(slug)}</span>}
        </span>
      )}
    </span>
  );
}
