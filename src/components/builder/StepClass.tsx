'use client';

import { useState } from 'react';
import { Check, ChevronRight, Plus, X } from 'lucide-react';
import { DndAssetImage } from '@/components/DndAssetImage';
import { ModalShell } from '@/components/sheet/ModalShell';
import { assetSrc } from '@/data/dnd/assets';
import { ABILITY_SHORT, SOURCE_LABELS } from '@/data/dnd/options';
import type { ClassOption, Trait } from '@/data/dnd/types';
import { availableClassFeatures, choiceIsComplete, selectedValues } from '@/lib/builder/logic';
import type { BuilderDraft } from '@/lib/builder/types';
import { Accordion, BuilderCard, ListStatus, SearchBox, SourceBadge, TraitAccordion } from './BuilderBits';
import { useClassList } from './useCatalog';

interface Props {
  draft: BuilderDraft;
  klass: ClassOption | null;
  maxHp: number;
  hitDice: string;
  onSelect: (klass: ClassOption) => void;
  onClear: () => void;
  onChoice: (traitId: string, values: string[]) => void;
  onLevel: (level: number) => void;
}

const LEVELS = Array.from({ length: 20 }, (_, index) => index + 1);

function traitSummary(klass: ClassOption): { label: string; value: string }[] {
  return [
    { label: 'Primary Ability', value: klass.primaryAbility.map((key) => ABILITY_SHORT[key]).join(' or ') },
    { label: 'Hit Point Die', value: `d${klass.hitDie} per class level` },
    { label: 'Saving Throws', value: klass.savingThrows.map((key) => ABILITY_SHORT[key]).join(', ') },
    { label: 'Armor Training', value: klass.armorTraining.length ? klass.armorTraining.join(', ') : 'None' },
    { label: 'Weapon Training', value: klass.weaponTraining.join(', ') },
    { label: 'Tool Training', value: klass.toolTraining.length ? klass.toolTraining.join(', ') : 'None' },
    { label: 'Spellcasting', value: klass.spellcasting ? `${ABILITY_SHORT[klass.spellcasting.ability]} · ${klass.spellcasting.note ?? 'Spellcaster'}` : 'None' },
  ];
}

function level1Preview(klass: ClassOption): Trait[] {
  return klass.features.filter((feature) => (feature.level ?? 1) <= 1);
}

/** Step 3: Class list, Confirm Add Class modal, and the active class card with its features. */
export function StepClass({ draft, klass, maxHp, hitDice, onSelect, onClear, onChoice, onLevel }: Props) {
  const [source, setSource] = useState('all');
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState<ClassOption | null>(null);
  const { entries, loading, error } = useClassList(source, query);

  if (draft.classSlug && klass) {
    const active = availableClassFeatures(klass, draft.classLevel);
    const higher = klass.features.filter((feature) => (feature.level ?? 1) > draft.classLevel);
    const summary = traitSummary(klass);

    return (
      <div className="space-y-3">
        <BuilderCard>
          <div className="flex flex-wrap items-start gap-3">
            <DndAssetImage
              kind="class-logo"
              src={assetSrc('class-logo', klass.slug)}
              alt={`${klass.name} emblem`}
              slug={klass.slug}
              sizeClass="w-10 h-10"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-semibold leading-tight text-ink">{klass.name}</h2>
                <SourceBadge ruleset={klass.ruleset} />
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink/65">{klass.tagline}</p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="class-level" className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink/60">
                Level
              </label>
              <select
                id="class-level"
                value={draft.classLevel}
                onChange={(event) => onLevel(Number(event.target.value))}
                className="field min-h-9 w-20 text-sm"
              >
                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onClear}
                className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
                aria-label={`Remove ${klass.name} from this character`}
                title="Remove class"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-crimson/20 bg-[#fbf6ec] px-3 py-2">
              <dt className="sheet-label">Character Level</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-ink">{draft.classLevel}</dd>
            </div>
            <div className="rounded-lg border border-crimson/20 bg-[#fbf6ec] px-3 py-2">
              <dt className="sheet-label">Max Hit Points</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-ink">{maxHp}</dd>
            </div>
            <div className="rounded-lg border border-crimson/20 bg-[#fbf6ec] px-3 py-2">
              <dt className="sheet-label">Hit Dice</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-ink">{hitDice}</dd>
            </div>
            <div className="rounded-lg border border-crimson/20 bg-[#fbf6ec] px-3 py-2">
              <dt className="sheet-label">Proficiency</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-ink">+{2 + Math.floor((draft.classLevel - 1) / 4)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-[11px] leading-relaxed text-ink/50">
            Hit Points = Hit Die (d{klass.hitDie}) + CON modifier at level 1, then the average roll + CON modifier for each level after.
            Update CON in the Abilities step to recalculate.
          </p>
          <button type="button" onClick={onClear} className="btn btn-outline btn-sm mt-3 min-h-9">
            Change Class
          </button>
        </BuilderCard>

        <div className="flex items-center gap-2">
          <h3 className="section-title">Class Features</h3>
          <span className="h-px flex-1 bg-crimson/15" />
          <span className="text-[11px] font-medium text-ink/45">Blue border = a choice is still needed</span>
        </div>

        <div className="space-y-2">
          <Accordion title={`Core ${klass.name} Traits`} meta="Automatic">
            <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-2">
              {summary.map((row) => (
                <div key={row.label}>
                  <dt className="sheet-label">{row.label}</dt>
                  <dd className="mt-0.5 leading-snug text-ink/80">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Accordion>

          {active.map((feature) => (
            <TraitAccordion
              key={feature.id}
              trait={feature}
              values={selectedValues(draft, 'class', feature.id)}
              onChange={(values) => onChoice(feature.id, values)}
              ownerLabel={`class-${klass.slug}`}
              defaultOpen={!!feature.choice && !choiceIsComplete(feature.choice, selectedValues(draft, 'class', feature.id))}
            />
          ))}
        </div>

        {higher.length > 0 ? (
          <Accordion title={`Available at Higher Levels (${higher.length})`} meta="Raise the Level dropdown to unlock these">
            <div className="space-y-3">
              {higher.map((feature) => (
                <div key={feature.id} className="rounded-md border border-stone-200 bg-stone-50/60 px-3 py-2">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                    {feature.name}
                    <span className="rounded-full border border-stone-200 bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-ink/55">
                      Level {feature.level ?? 1}
                    </span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-ink/70">{feature.description}</p>
                </div>
              ))}
            </div>
          </Accordion>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <BuilderCard title="Choose a Class" subtitle="A class defines your adventurer's calling, Hit Die, and core features.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label htmlFor="class-source" className="block">
            <span className="sheet-label mb-1 block">Filter Source</span>
            <select id="class-source" value={source} onChange={(event) => setSource(event.target.value)} className="field min-h-10 text-sm">
              <option value="all">All Sources</option>
              <option value="2024">PHB 2024 (5.5e Core Rules)</option>
              <option value="2014">PHB 2014 (5e Core Rules)</option>
            </select>
          </label>
          <SearchBox id="class-search" value={query} onChange={setQuery} placeholder="Search classes…" />
        </div>
      </BuilderCard>

      <ListStatus loading={loading} error={error} empty={entries.length === 0} emptyText="No classes match that search." />

      <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
        {entries.map((entry) => (
          <li key={`${entry.ruleset}:${entry.slug}`}>
            <button
              type="button"
              onClick={() => setConfirm(entry)}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-200 bg-white/90 p-3 text-left transition-colors hover:border-crimson/45 hover:bg-[#fffdf9]"
            >
              <DndAssetImage
                kind="class-logo"
                src={assetSrc('class-logo', entry.slug)}
                alt={`${entry.name} emblem`}
                slug={entry.slug}
                sizeClass="w-12 h-12"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-semibold leading-tight text-ink">{entry.name}</span>
                  <SourceBadge ruleset={entry.ruleset} />
                </span>
                <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-ink/55">{entry.tagline}</span>
                <span className="mt-1 block text-[11px] font-medium text-ink/45">
                  d{entry.hitDie} Hit Die · {entry.primaryAbility.map((key) => ABILITY_SHORT[key]).join(' / ')}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink/35" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {confirm ? (
        <ConfirmAddClassModal
          klass={confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            onSelect(confirm);
            setConfirm(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ConfirmAddClassModal({ klass, onCancel, onConfirm }: { klass: ClassOption; onCancel: () => void; onConfirm: () => void }) {
  const summary = traitSummary(klass);
  const preview = level1Preview(klass);
  return (
    <ModalShell
      eyebrow="Confirm Add Class"
      title={`Add ${klass.name}?`}
      icon={<Plus className="h-4 w-4" aria-hidden="true" />}
      onClose={onCancel}
      maxWidth="lg"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 justify-center sm:block">
          <DndAssetImage
            kind="class-logo"
            src={assetSrc('class-logo', klass.slug)}
            alt={`${klass.name} emblem`}
            slug={klass.slug}
            sizeClass="w-24 h-24"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-semibold text-ink">{klass.name}</h3>
            <SourceBadge ruleset={klass.ruleset} />
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink/65">{klass.tagline}</p>
          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-2">
            {summary.slice(0, 3).map((row) => (
              <div key={row.label}>
                <dt className="sheet-label">{row.label}</dt>
                <dd className="mt-0.5 font-semibold leading-snug text-ink/80">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-ink/45">{SOURCE_LABELS[klass.ruleset]} · {klass.description}</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="section-title mb-2">Level 1 Features Preview</p>
        <div className="space-y-2">
          {preview.map((feature) => (
            <div key={feature.id} className="rounded-md border border-stone-200 bg-white px-3 py-2">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                {feature.name}
                {feature.choice ? (
                  <span className="chip border-sky-300 bg-sky-50 text-sky-700">
                    ! {feature.choice.count ?? 1} Choice{(feature.choice.count ?? 1) === 1 ? '' : 's'}
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5 whitespace-pre-line text-[12.5px] leading-relaxed text-ink/70">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-3">
        <button type="button" onClick={onCancel} className="btn btn-ghost min-h-10">
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </button>
        <button type="button" onClick={onConfirm} className="btn btn-crimson min-h-10">
          <Check className="h-4 w-4" aria-hidden="true" />
          Add Class
        </button>
      </div>
    </ModalShell>
  );
}
