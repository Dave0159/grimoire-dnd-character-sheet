'use client';

import { useMemo, useState } from 'react';
import { ALIGNMENTS, LIFESTYLES } from '@/data/dnd/options';
import type { AbilityKey, BackgroundOption } from '@/data/dnd/types';
import { backgroundTraits, selectedValues } from '@/lib/builder/logic';
import type { SpellGrantSpec } from '@/lib/builder/spells';
import type { BuilderDraft, DraftDetails } from '@/lib/builder/types';
import type { Spell } from '@/lib/types';
import { Accordion, BuilderCard, ChoiceFields, ListStatus, SearchBox, SourceBadge, SourceSelect, TraitAccordion } from './BuilderBits';
import { SpellPicker } from './SpellPicker';
import { useBackgroundList } from './useCatalog';

interface Props {
  draft: BuilderDraft;
  background: BackgroundOption | null;
  onSelect: (background: BackgroundOption) => void;
  onChoice: (traitId: string, values: string[]) => void;
  onPatch: (patch: Partial<BuilderDraft>) => void;
  onDetails: (patch: Partial<DraftDetails>) => void;
  /** Spell picks granted by the background (Magic Initiate from the origin feat). */
  spellSpecs: SpellGrantSpec[];
  onSpellPicks: (key: string, picks: Spell[]) => void;
  onSpellClass: (key: string, className: string) => void;
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'number';
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="sheet-label mb-1 block">{label}</span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field min-h-9 text-sm"
        autoComplete="off"
      />
    </label>
  );
}

function TextAreaField({
  id,
  label,
  value,
  onChange,
  rows = 3,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="sheet-label mb-1 block">{label}</span>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field min-h-20 resize-y text-sm leading-relaxed"
      />
    </label>
  );
}

/** Step 2: Background accordions + Character Details on the same step. */
export function StepBackground({ draft, background, onSelect, onChoice, onPatch, onDetails, spellSpecs, onSpellPicks, onSpellClass }: Props) {
  const [source, setSource] = useState('all');
  const [query, setQuery] = useState('');
  const { entries, loading, error } = useBackgroundList(source, query);

  const grouped = useMemo(() => {
    const byEdition = (ruleset: '2014' | '2024') => entries.filter((entry) => entry.ruleset === ruleset && !entry.custom);
    return {
      custom: entries.filter((entry) => entry.custom),
      y2024: byEdition('2024'),
      y2014: byEdition('2014'),
    };
  }, [entries]);

  const traits = background ? backgroundTraits(background) : [];
  const traitFor = (id: string) => traits.find((trait) => trait.id === id);
  const skillTrait = traitFor('skill-proficiencies');
  const toolTrait = traitFor('tool-proficiencies');
  const languageTrait = traitFor('languages');
  const bg = draft.backgroundCustom;
  const patchBg = (patch: Partial<BuilderDraft['backgroundCustom']>) => onPatch({ backgroundCustom: { ...bg, ...patch } });

  const asiIncomplete = (() => {
    if (!background || background.ruleset !== '2024' || !background.abilityScores?.length) return false;
    if (draft.backgroundAsiMode === '+1/+1/+1') return false;
    const allowed = background.abilityScores;
    const plus2Ok = !!draft.backgroundAsiPlus2 && allowed.includes(draft.backgroundAsiPlus2);
    const plus1Ok = draft.backgroundAsiPlus1.some((key) => key !== draft.backgroundAsiPlus2 && allowed.includes(key));
    return !plus2Ok || !plus1Ok;
  })();

  const equipmentIncomplete = (() => {
    if (!background || background.ruleset !== '2024' || !background.goldAlternative) return false;
    return draft.equipment.backgroundMode === null;
  })();

  function customNameMissing(): boolean {
    return !!background?.custom && !bg.name.trim();
  }

  return (
    <div className="space-y-3">
      <BuilderCard
        title="Background"
        subtitle="Your background shapes where your character came from, their skills, and (in PHB 2024) their ability score increases."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SourceSelect id="background-source" value={source} onChange={setSource} />
          <SearchBox id="background-search" value={query} onChange={setQuery} placeholder="Search backgrounds…" />
        </div>
        <label htmlFor="background-select" className="mt-3 block">
          <span className="sheet-label mb-1 block">Background</span>
          <select
            id="background-select"
            value={background ? `${background.ruleset}:${background.slug}` : ''}
            onChange={(event) => {
              const picked = entries.find((entry) => `${entry.ruleset}:${entry.slug}` === event.target.value);
              if (picked) onSelect(picked);
            }}
            className="field min-h-10 text-sm"
            disabled={loading || entries.length === 0}
          >
            <option value="">— Choose a background —</option>
            {grouped.y2024.length > 0 ? (
              <optgroup label="PHB 2024 (5.5e Core Rules)">
                {grouped.y2024.map((entry) => (
                  <option key={`2024:${entry.slug}`} value={`2024:${entry.slug}`}>
                    {entry.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
            {grouped.custom.length > 0 ? (
              <optgroup label="Custom">
                {grouped.custom.map((entry) => (
                  <option key={`${entry.ruleset}:custom`} value={`${entry.ruleset}:custom`}>
                    {entry.name} ({entry.source})
                  </option>
                ))}
              </optgroup>
            ) : null}
            {grouped.y2014.length > 0 ? (
              <optgroup label="PHB 2014 (5e Core Rules)">
                {grouped.y2014.map((entry) => (
                  <option key={`2014:${entry.slug}`} value={`2014:${entry.slug}`}>
                    {entry.name}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </label>
        {background ? (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs leading-relaxed text-ink/60">
            <SourceBadge ruleset={background.ruleset} />
            <span>{background.summary}</span>
          </p>
        ) : null}
        <ListStatus loading={loading} error={error} empty={false} />
      </BuilderCard>

      {background ? (
        <div className="space-y-2">
          {background.custom ? (
            <div
              className={`rounded-lg border bg-white px-3 py-3 sm:px-4 ${
                customNameMissing() ? 'border-sky-400 ring-1 ring-sky-200' : 'border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {customNameMissing() ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-[12px] font-extrabold leading-none text-white" aria-hidden="true">
                    !
                  </span>
                ) : null}
                <span className="text-sm font-bold text-ink">Background Name</span>
                <span className="text-[11px] font-medium text-ink/50">1 Choice</span>
              </div>
              <div className="mt-2">
                <TextField id="custom-bg-name" label="Name" value={bg.name} onChange={(value) => patchBg({ name: value })} placeholder="e.g. Airship Mechanic" />
              </div>
            </div>
          ) : null}

          {background.ruleset === '2024' && background.abilityScores?.length ? (
            <Accordion title="Ability Score Increases" attention={asiIncomplete} meta="1 Choice">
              <p className="text-[13px] leading-relaxed text-ink/75">
                Increase three abilities by +2/+1, or increase all three by +1. Available abilities:{' '}
                <strong>{background.abilityScores.map((key) => key.toUpperCase()).join(', ')}</strong>.
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="bg-asi-mode"
                    checked={draft.backgroundAsiMode === '+2/+1'}
                    onChange={() => onPatch({ backgroundAsiMode: '+2/+1' })}
                    className="accent-crimson"
                  />
                  +2 / +1
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="bg-asi-mode"
                    checked={draft.backgroundAsiMode === '+1/+1/+1'}
                    onChange={() =>
                      onPatch({ backgroundAsiMode: '+1/+1/+1', backgroundAsiPlus2: null, backgroundAsiPlus1: [] })
                    }
                    className="accent-crimson"
                  />
                  +1 / +1 / +1
                </label>
              </div>
              {draft.backgroundAsiMode === '+2/+1' ? (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label htmlFor="bg-asi-plus2" className="block">
                    <span className="sheet-label mb-1 block">+2 Ability</span>
                    <select
                      id="bg-asi-plus2"
                      value={draft.backgroundAsiPlus2 ?? ''}
                      onChange={(event) => {
                        const next = (event.target.value || null) as BuilderDraft['backgroundAsiPlus2'];
                        onPatch({
                          backgroundAsiPlus2: next,
                          backgroundAsiPlus1: draft.backgroundAsiPlus1.filter((key) => key !== next),
                        });
                      }}
                      className="field min-h-9 text-sm"
                    >
                      <option value="">— Choose —</option>
                      {background.abilityScores.map((key) => (
                        <option key={key} value={key}>
                          {key.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="bg-asi-plus1" className="block">
                    <span className="sheet-label mb-1 block">+1 Ability</span>
                    <select
                      id="bg-asi-plus1"
                      value={draft.backgroundAsiPlus1[0] ?? ''}
                      onChange={(event) =>
                        onPatch({ backgroundAsiPlus1: event.target.value ? [event.target.value as AbilityKey] : [] })
                      }
                      className="field min-h-9 text-sm"
                    >
                      <option value="">— Choose —</option>
                      {background.abilityScores
                        .filter((key) => key !== draft.backgroundAsiPlus2)
                        .map((key) => (
                          <option key={key} value={key}>
                            {key.toUpperCase()}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
              ) : (
                <p className="mt-2 rounded-md bg-stone-50 px-3 py-2 text-xs text-ink/65">
                  {background.abilityScores.slice(0, 3).map((key) => `${key.toUpperCase()} +1`).join(' · ')}
                </p>
              )}
            </Accordion>
          ) : null}

          {background.custom ? (
            <Accordion
              title={background.ruleset === '2024' ? 'Origin Feat' : 'Background Feature'}
              meta="Automatic"
            >
              {background.ruleset === '2024' ? (
                <div className="space-y-2">
                  <TextField
                    id="custom-origin-feat"
                    label="Origin Feat Name"
                    value={bg.originFeatName}
                    onChange={(value) => patchBg({ originFeatName: value })}
                    placeholder="e.g. Lucky"
                  />
                  <TextAreaField
                    id="custom-origin-feat-desc"
                    label="Origin Feat Description"
                    value={bg.originFeatDescription}
                    onChange={(value) => patchBg({ originFeatDescription: value })}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <TextField
                    id="custom-feature-name"
                    label="Feature Name"
                    value={bg.featureName}
                    onChange={(value) => patchBg({ featureName: value })}
                    placeholder="e.g. Guild Contact"
                  />
                  <TextAreaField
                    id="custom-feature-desc"
                    label="Feature Description"
                    value={bg.featureDescription}
                    onChange={(value) => patchBg({ featureDescription: value })}
                  />
                </div>
              )}
            </Accordion>
          ) : background.ruleset === '2024' && background.originFeat ? (
            <Accordion title="Origin Feat" meta="Automatic" defaultOpen>
              <p className="text-sm font-bold text-ink">{background.originFeat.name}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink/75">{background.originFeat.description}</p>
            </Accordion>
          ) : background.feature ? (
            <Accordion title="Background Feature" meta="Automatic">
              <p className="text-sm font-bold text-ink">{background.feature.name}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink/75">{background.feature.description}</p>
            </Accordion>
          ) : null}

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

          {skillTrait ? (
            <TraitAccordion
              trait={skillTrait}
              values={selectedValues(draft, 'background', skillTrait.id)}
              onChange={(values) => onChoice(skillTrait.id, values)}
              ownerLabel="background"
            />
          ) : (
            <Accordion title="Skill Proficiencies" meta="Automatic">
              <ul className="flex flex-wrap gap-1.5">
                {(background.skills ?? []).map((name) => (
                  <li key={name} className="chip border-emerald-300/70 bg-emerald-50 text-emerald-800">
                    {name}
                  </li>
                ))}
              </ul>
            </Accordion>
          )}

          {toolTrait ? (
            <TraitAccordion
              trait={toolTrait}
              values={selectedValues(draft, 'background', toolTrait.id)}
              onChange={(values) => onChoice(toolTrait.id, values)}
              ownerLabel="background"
            />
          ) : (
            <Accordion title="Tool Proficiency" meta="Automatic">
              <p className="text-[13px] text-ink/75">{background.toolProficiency || 'None'}</p>
            </Accordion>
          )}

          {languageTrait ? (
            <TraitAccordion
              trait={languageTrait}
              values={selectedValues(draft, 'background', languageTrait.id)}
              onChange={(values) => onChoice(languageTrait.id, values)}
              ownerLabel="background"
            />
          ) : null}

          <Accordion title="Starting Equipment" attention={equipmentIncomplete} meta={background.ruleset === '2024' && background.goldAlternative ? '1 Choice' : 'Automatic'}>
            {background.ruleset === '2024' && background.goldAlternative ? (
              <>
                <p className="text-[13px] leading-relaxed text-ink/75">
                  Take the listed background gear or the starting gold instead. You can see and edit both in the Equipment step.
                </p>
                <div className="mt-2 space-y-1.5 text-sm">
                  <label className="flex items-start gap-2">
                    <input
                      type="radio"
                      name="bg-equipment-mode"
                      checked={draft.equipment.backgroundMode === 'equipment'}
                      onChange={() =>
                        onPatch({ equipment: { ...draft.equipment, backgroundMode: 'equipment' } })
                      }
                      className="mt-1 accent-crimson"
                    />
                    <span>
                      <strong>Equipment:</strong>{' '}
                      {background.custom
                        ? bg.equipmentText.trim() || 'Enter the custom equipment below.'
                        : background.equipmentText || 'Background gear'}
                    </span>
                  </label>
                  <label className="flex items-start gap-2">
                    <input
                      type="radio"
                      name="bg-equipment-mode"
                      checked={draft.equipment.backgroundMode === 'gold'}
                      onChange={() => onPatch({ equipment: { ...draft.equipment, backgroundMode: 'gold' } })}
                      className="mt-1 accent-crimson"
                    />
                    <span>
                      <strong>Gold:</strong> {background.goldAlternative} GP
                    </span>
                  </label>
                </div>
                {background.custom ? (
                  <div className="mt-3">
                    <TextAreaField
                      id="custom-bg-equipment"
                      label="Custom Equipment (shown in Equipment step as Other Possessions text if you like)"
                      value={bg.equipmentText}
                      onChange={(value) => patchBg({ equipmentText: value })}
                    />
                  </div>
                ) : null}
                {draft.equipment.backgroundMode === 'none' ? (
                  <p className="mt-2 text-[11px] text-ink/50">
                    Background equipment was cleared in the Equipment step. Pick an option here to restore it.
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <p className="text-[13px] leading-relaxed text-ink/75">
                  {background.custom ? 'Use the field below to note your custom starting equipment, or add items in the Equipment step.' : background.equipmentText || 'No starting equipment.'}
                </p>
                {background.custom ? (
                  <div className="mt-3">
                    <TextAreaField
                      id="custom-bg-equipment"
                      label="Starting Equipment"
                      value={bg.equipmentText}
                      onChange={(value) => patchBg({ equipmentText: value })}
                    />
                  </div>
                ) : null}
              </>
            )}
          </Accordion>
        </div>
      ) : null}

      <BuilderCard title="Character Details" subtitle="These answers fill the Background and Notes sections of your sheet.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label htmlFor="details-alignment" className="block">
            <span className="sheet-label mb-1 block">Alignment</span>
            <select
              id="details-alignment"
              value={draft.details.alignment}
              onChange={(event) => onDetails({ alignment: event.target.value })}
              className="field min-h-9 text-sm"
            >
              <option value="">— Choose —</option>
              {ALIGNMENTS.map((alignment) => (
                <option key={alignment} value={alignment}>
                  {alignment}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="details-lifestyle" className="block">
            <span className="sheet-label mb-1 block">Lifestyle</span>
            <select
              id="details-lifestyle"
              value={draft.details.lifestyle}
              onChange={(event) => onDetails({ lifestyle: event.target.value })}
              className="field min-h-9 text-sm"
            >
              <option value="">— Choose —</option>
              {LIFESTYLES.map((lifestyle) => (
                <option key={lifestyle} value={lifestyle}>
                  {lifestyle}
                </option>
              ))}
            </select>
          </label>
          <TextField id="details-faith" label="Faith" value={draft.details.faith} onChange={(value) => onDetails({ faith: value })} />
          <TextField id="details-age" label="Age" value={draft.details.age} onChange={(value) => onDetails({ age: value })} />
          <TextField id="details-gender" label="Gender" value={draft.details.gender} onChange={(value) => onDetails({ gender: value })} />
          <TextField id="details-height" label="Height" value={draft.details.height} onChange={(value) => onDetails({ height: value })} />
          <TextField id="details-weight" label="Weight" value={draft.details.weight} onChange={(value) => onDetails({ weight: value })} />
          <TextField id="details-eyes" label="Eyes" value={draft.details.eyes} onChange={(value) => onDetails({ eyes: value })} />
          <TextField id="details-skin" label="Skin" value={draft.details.skin} onChange={(value) => onDetails({ skin: value })} />
          <TextField id="details-hair" label="Hair" value={draft.details.hair} onChange={(value) => onDetails({ hair: value })} />
        </div>
        <div className="mt-4 space-y-3">
          <TextAreaField id="details-personality" label="Personality Traits" value={draft.details.personality} onChange={(value) => onDetails({ personality: value })} rows={2} />
          <TextAreaField id="details-ideals" label="Ideals" value={draft.details.ideals} onChange={(value) => onDetails({ ideals: value })} rows={2} />
          <TextAreaField id="details-bonds" label="Bonds" value={draft.details.bonds} onChange={(value) => onDetails({ bonds: value })} rows={2} />
          <TextAreaField id="details-flaws" label="Flaws" value={draft.details.flaws} onChange={(value) => onDetails({ flaws: value })} rows={2} />
          <TextAreaField id="details-backstory" label="Backstory" value={draft.details.backstory} onChange={(value) => onDetails({ backstory: value })} rows={4} />
          <TextAreaField id="details-allies" label="Allies & Organizations" value={draft.details.allies} onChange={(value) => onDetails({ allies: value })} rows={2} />
          <TextAreaField id="details-notes" label="Notes" value={draft.details.notes} onChange={(value) => onDetails({ notes: value })} rows={3} />
        </div>
      </BuilderCard>
    </div>
  );
}
