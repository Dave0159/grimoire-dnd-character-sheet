'use client';

import { useState } from 'react';
import { Check, Settings2 } from 'lucide-react';
import type { Feature } from '@/lib/types';
import { FEATURE_CATEGORY_LABELS, ITEM_LABELS } from '@/lib/items';
import { EmptyHint, RulesText } from './SheetBits';
import type { TabProps } from './tabTypes';

type Filter = 'all' | Feature['category'];

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'class', label: 'Class Features' },
  { key: 'species', label: 'Species Traits' },
  { key: 'feat', label: 'Feats' },
];

const CATEGORY_STYLE: Record<Feature['category'], string> = {
  class: 'border-crimson/30 bg-crimson-soft text-crimson-dark',
  species: 'border-emerald-700/25 bg-emerald-50 text-emerald-800',
  feat: 'border-amber-600/30 bg-amber-50 text-amber-800',
};

export function FeaturesTab({ character, readOnly, onOpen, onManage, onChange }: TabProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const features = character.features.filter((feature) => filter === 'all' || feature.category === filter);

  function toggleUse(feature: Feature, index: number) {
    if (readOnly || !feature.uses) return;
    const { max, used } = feature.uses;
    const remaining = Math.max(0, max - used);
    const available = index < remaining;
    const nextUsed = available ? Math.min(max, used + 1) : Math.max(0, used - 1);
    onChange(
      (previous) => ({
        ...previous,
        features: previous.features.map((entry) =>
          entry.id === feature.id && entry.uses ? { ...entry, uses: { ...entry.uses, used: nextUsed } } : entry,
        ),
      }),
      `${feature.name}: ${Math.max(0, max - nextUsed)} of ${max} uses remaining.`,
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-crimson-dark">
          Features &amp; Traits
          <span className="ml-1.5 font-medium normal-case tracking-normal text-ink/45">· {character.features.length} total</span>
        </p>
        {!readOnly ? (
          <button type="button" onClick={() => onManage('feature')} className="btn btn-outline btn-sm min-h-8 px-2.5">
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            {ITEM_LABELS.feature.manage}
          </button>
        ) : null}
      </div>

      <div className="no-scrollbar -mx-1 mb-1 flex gap-1.5 overflow-x-auto px-1 pb-2" role="group" aria-label="Filter features">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={`min-h-8 shrink-0 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
              filter === item.key ? 'border-crimson bg-crimson text-white' : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {features.length === 0 ? (
        <EmptyHint>
          {character.features.length === 0
            ? readOnly
              ? 'No features or traits are listed on this sheet.'
              : 'No features yet. Use Manage Features to add class features, species traits, and feats.'
            : 'No features match this filter.'}
        </EmptyHint>
      ) : (
        <div className="space-y-2.5">
          {features.map((feature) => {
            const max = feature.uses?.max ?? 0;
            const used = feature.uses?.used ?? 0;
            const remaining = Math.max(0, max - used);
            return (
              <article
                key={feature.id}
                onClick={() => onOpen('feature', feature.id)}
                className="cursor-pointer rounded-lg border border-crimson/12 bg-white/75 px-3 py-3 transition-colors hover:border-crimson/35 hover:bg-crimson-soft/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                  <div className="min-w-0 flex-1 basis-52">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`chip ${CATEGORY_STYLE[feature.category]}`}>{FEATURE_CATEGORY_LABELS[feature.category]}</span>
                      {feature.source ? <span className="text-[10px] font-medium text-ink/45">{feature.source}</span> : null}
                    </div>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpen('feature', feature.id);
                      }}
                      className="mt-1.5 break-words text-left font-display text-base font-semibold leading-snug text-crimson-dark underline-offset-2 hover:underline"
                    >
                      {feature.name}
                    </button>
                  </div>

                  {feature.uses ? (
                    <div
                      className="shrink-0 rounded-md border border-crimson/15 bg-[#fbf6ec] px-2.5 py-1.5"
                      role="group"
                      aria-label={`${feature.name} uses: ${remaining} of ${max} remaining`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">Uses</span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: max }, (_, index) => {
                            const available = index < remaining;
                            const label = `${feature.name} use ${index + 1} of ${max}, ${available ? 'available. Tap to spend' : 'spent. Tap to recover'}`;
                            const visual = (
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded-[3px] border-2 border-crimson ${
                                  available ? 'bg-crimson text-white' : 'bg-white'
                                }`}
                              >
                                {available ? <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" /> : null}
                              </span>
                            );
                            if (readOnly) {
                              return (
                                <span key={index} role="img" aria-label={label} title={label} className="flex h-7 w-7 items-center justify-center">
                                  {visual}
                                </span>
                              );
                            }
                            return (
                              <button
                                key={index}
                                type="button"
                                role="checkbox"
                                aria-checked={available}
                                aria-label={label}
                                title={label}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleUse(feature, index);
                                }}
                                className="flex h-7 w-7 items-center justify-center rounded transition-colors hover:bg-crimson-soft"
                              >
                                {visual}
                              </button>
                            );
                          })}
                        </div>
                        <span className="ml-1 whitespace-nowrap text-[10px] font-extrabold tabular-nums text-crimson-dark">
                          {remaining}/{max}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9px] leading-snug text-ink/40">
                        Regains on {feature.uses.recharge === 'short' ? 'Short Rest' : 'Long Rest'}
                      </p>
                    </div>
                  ) : null}
                </div>

                {feature.description ? <RulesText text={feature.description} className="mt-2.5" /> : <p className="mt-2 text-sm text-ink/40">No rules text yet.</p>}

                {feature.tags.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {feature.tags.map((tag) => (
                      <span key={tag} className="chip border-stone-200 bg-stone-50 text-ink/50">
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
