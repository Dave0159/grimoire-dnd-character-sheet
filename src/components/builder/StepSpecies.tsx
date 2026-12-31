'use client';

import { useState } from 'react';
import { ChevronRight, Users } from 'lucide-react';
import { DndAssetImage } from '@/components/DndAssetImage';
import { assetSrc } from '@/data/dnd/assets';
import type { SpeciesOption } from '@/data/dnd/types';
import { selectedValues } from '@/lib/builder/logic';
import type { SpellGrantSpec } from '@/lib/builder/spells';
import type { BuilderDraft } from '@/lib/builder/types';
import type { Spell } from '@/lib/types';
import { BuilderCard, ListStatus, SearchBox, SourceBadge, SourceSelect, TraitAccordion } from './BuilderBits';
import { SpellPicker } from './SpellPicker';
import { useSpeciesList } from './useCatalog';

interface Props {
  draft: BuilderDraft;
  species: SpeciesOption | null;
  onSelect: (species: SpeciesOption) => void;
  onClear: () => void;
  onChoice: (traitId: string, values: string[]) => void;
  /** Spell picks granted by the species (Human Versatile Magic Initiate). */
  spellSpecs: SpellGrantSpec[];
  onSpellPicks: (key: string, picks: Spell[]) => void;
  onSpellClass: (key: string, className: string) => void;
}

/** Step 1: Species (Race). List + detail with accordion traits. */
export function StepSpecies({ draft, species, onSelect, onClear, onChoice, spellSpecs, onSpellPicks, onSpellClass }: Props) {
  const [source, setSource] = useState('all');
  const [query, setQuery] = useState('');
  const { entries, loading, error } = useSpeciesList(source, query);

  if (draft.speciesSlug && species) {
    const quickFacts: [string, string][] = [
      ['Creature Type', species.creatureType],
      ['Size', species.size],
      ['Speed', `${species.speed} ft.`],
      ['Darkvision', species.darkvision ? `${species.darkvision} ft.` : '—'],
    ];
    return (
      <div className="space-y-3">
        <BuilderCard>
          <div className="flex items-start gap-3 sm:gap-4">
            <DndAssetImage
              kind="species-logo"
              src={assetSrc('species-logo', species.slug)}
              alt={`${species.name} emblem`}
              slug={species.slug}
              sizeClass="w-8 h-8"
              className="mt-1"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-semibold leading-tight text-ink">{species.name}</h2>
                <SourceBadge ruleset={species.ruleset} />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{species.summary}</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                {quickFacts.map(([label, value]) => (
                  <div key={label} className="rounded-md border border-stone-200 bg-[#fbf6ec] px-2.5 py-1.5">
                    <dt className="sheet-label">{label}</dt>
                    <dd className="mt-0.5 font-bold text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Species traits">
                {species.traits.map((trait) => (
                  <li key={trait.id} className="chip border-stone-200 bg-stone-50 text-ink/65">
                    {trait.name}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={onClear} className="btn btn-outline btn-sm mt-3 min-h-9">
                Change Species
              </button>
            </div>
            <DndAssetImage
              kind="species-portrait"
              src={assetSrc('species-portrait', species.slug)}
              alt={`${species.name} portrait`}
              slug={species.slug}
              sizeClass="w-24 h-24 md:w-28 md:h-28"
            />
          </div>
        </BuilderCard>

        <div className="flex items-center gap-2">
          <h3 className="section-title">Species Traits</h3>
          <span className="h-px flex-1 bg-crimson/15" />
          <span className="text-[11px] font-medium text-ink/45">Cards with a blue border need a choice</span>
        </div>

        <div className="space-y-2">
          {species.traits.map((trait, index) => (
            <TraitAccordion
              key={trait.id}
              trait={trait}
              values={selectedValues(draft, 'species', trait.id)}
              onChange={(values) => onChoice(trait.id, values)}
              ownerLabel={`species-${species.slug}`}
              defaultOpen={index === 0}
            />
          ))}

          {spellSpecs.map((spec) => (
            <SpellPicker
              key={spec.key}
              spec={spec}
              picks={draft.spellPicks[spec.key] ?? []}
              chosenClass={draft.spellClasses[spec.key] ?? null}
              onChange={(picks) => onSpellPicks(spec.key, picks)}
              onClassChange={(className) => onSpellClass(spec.key, className)}
              defaultOpen
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <BuilderCard title="Choose a Species" subtitle="Pick the people your adventurer belongs to. You can change this at any time.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SourceSelect id="species-source" value={source} onChange={setSource} />
          <SearchBox id="species-search" value={query} onChange={setQuery} placeholder="Search species…" />
        </div>
      </BuilderCard>

      <ListStatus loading={loading} error={error} empty={entries.length === 0} emptyText="No species match that search." />

      <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
        {entries.map((entry) => (
          <li key={`${entry.ruleset}:${entry.slug}`}>
            <button
              type="button"
              onClick={() => onSelect(entry)}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-200 bg-white/90 p-3 text-left transition-colors hover:border-crimson/45 hover:bg-[#fffdf9]"
            >
              <DndAssetImage
                kind="species-portrait"
                src={assetSrc('species-portrait', entry.slug)}
                alt={`${entry.name} portrait`}
                slug={entry.slug}
                sizeClass="w-12 h-12"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-semibold leading-tight text-ink">{entry.name}</span>
                  <DndAssetImage
                    kind="species-logo"
                    src={assetSrc('species-logo', entry.slug)}
                    alt={`${entry.name} emblem`}
                    slug={entry.slug}
                    sizeClass="w-7 h-7"
                  />
                  <SourceBadge ruleset={entry.ruleset} />
                </span>
                <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-ink/55">{entry.summary}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink/35" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {!loading && !error && entries.length === 0 ? (
        <p className="flex items-center justify-center gap-2 text-xs text-ink/45">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Change the source filter or clear the search.
        </p>
      ) : null}
    </div>
  );
}
