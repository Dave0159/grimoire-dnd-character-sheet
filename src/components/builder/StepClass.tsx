'use client';

import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Swords, X } from 'lucide-react';
import { DndAssetImage } from '@/components/DndAssetImage';
import { ModalShell } from '@/components/sheet/ModalShell';
import { assetSrc } from '@/data/dnd/assets';
import { ABILITY_LABELS, ABILITY_SHORT, SOURCE_LABELS } from '@/data/dnd/options';
import type { ClassOption, Trait } from '@/data/dnd/types';
import {
  availableClassFeatures,
  availableFeats,
  choiceIsComplete,
  classTotalLevel,
  expandedRulesEnabled,
  featKey,
  filterExpandedTrait,
  higherClassFeatures,
  selectedValues,
} from '@/lib/builder/logic';
import type { BuilderDraft, ChoiceOwner } from '@/lib/builder/types';
import { proficiencyBonus } from '@/lib/dnd';
import { Accordion, BuilderCard, ListStatus, SearchBox, SourceBadge, TraitAccordion } from './BuilderBits';
import { useClassList } from './useCatalog';

interface Props {
  draft: BuilderDraft;
  klass: ClassOption | null;
  klass2: ClassOption | null;
  maxHp: number;
  hitDice: string;
  characterLevel: number;
  /** True when the builder was opened from Manage -> level up: open the new level features. */
  levelUpFocus?: boolean;
  onSelect: (klass: ClassOption) => void;
  onClear: () => void;
  onSelectSecond: (klass: ClassOption) => void;
  onClearSecond: () => void;
  onChoice: (owner: 'class' | 'class2', traitId: string, values: string[]) => void;
  onLevel: (level: number) => void;
  onLevel2: (level: number) => void;
  /** Toggle a feat (PHB core, or Xanathar's Guide while Expanded Rules is on) for the character. */
  onToggleFeat: (key: string) => void;
  /** Set the ability score increase picks of a feat, keyed by feat key (e.g. "2024:actor"). */
  onFeatChoice: (key: string, values: string[]) => void;
}

function range(from: number, to: number): number[] {
  if (to < from) return [];
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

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

/** One active class card: level dropdown, class traits, and the features unlocked so far. */
function ActiveClass({
  klass,
  owner,
  level,
  maxLevel,
  draft,
  levelUpFocus,
  onLevel,
  onRemove,
  removeLabel,
  changeLabel,
  onChangeClass,
  onChoice,
  children,
}: {
  klass: ClassOption;
  owner: 'class' | 'class2';
  level: number;
  maxLevel: number;
  draft: BuilderDraft;
  levelUpFocus?: boolean;
  onLevel: (level: number) => void;
  onRemove: () => void;
  removeLabel: string;
  changeLabel: string;
  onChangeClass: () => void;
  onChoice: (owner: ChoiceOwner, traitId: string, values: string[]) => void;
  children?: React.ReactNode;
}) {
  const active = availableClassFeatures(klass, level, draft.choices, owner);
  const higher = higherClassFeatures(klass, level, draft.choices, owner);
  // Expanded (Xanathar's Guide) subclass options only show while that source is on.
  const expandedOn = expandedRulesEnabled(draft.settings, klass.ruleset);
  const summary = traitSummary(klass);
  const levels = range(1, Math.max(1, maxLevel));

  return (
    <>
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
              {owner === 'class2' ? (
                <span className="chip border-stone-300 bg-stone-50 text-ink/60">Second class</span>
              ) : null}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">{klass.tagline}</p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={`class-level-${owner}`} className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink/60">
              Class Level
            </label>
            <select
              id={`class-level-${owner}`}
              value={level}
              onChange={(event) => onLevel(Number(event.target.value))}
              className="field min-h-9 w-20 text-sm"
            >
              {levels.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onRemove}
              className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
              aria-label={removeLabel}
              title={removeLabel}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {children}

        <p className="mt-2 text-[11px] leading-relaxed text-ink/50">
          Hit Points = Hit Die (d{klass.hitDie}) + CON modifier at level 1, then the average roll + CON modifier for each level after.
          Update CON in the Abilities step to recalculate. Class level is set by hand with the dropdown; both class levels add up to the
          character level (maximum 20).
        </p>
        <button type="button" onClick={onChangeClass} className="btn btn-outline btn-sm mt-3 min-h-9">
          {changeLabel}
        </button>
      </BuilderCard>

      <div className="flex items-center gap-2">
        <h3 className="section-title">{klass.name} Features</h3>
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

        {active.map((feature) => {
          // Open the features that arrive now: new at this level, or a level-scaled upgrade.
          const unlockedNow =
            (feature.level ?? 1) === level || (feature.scaling?.some((entry) => entry.level === level) ?? false);
          const values = selectedValues(draft, owner, feature.id);
          return (
            <TraitAccordion
              key={`${owner}:${feature.id}`}
              trait={expandedOn ? feature : filterExpandedTrait(feature, draft.settings, klass.ruleset)}
              values={values}
              onChange={(next) => onChoice(owner, feature.id, next)}
              ownerLabel={`${owner}-${klass.slug}`}
              defaultOpen={(!!feature.choice && !choiceIsComplete(feature.choice, values)) || (level > 1 && unlockedNow)}
            />
          );
        })}
        {level > 1 ? null : (
          <p className="text-[11px] leading-relaxed text-ink/45">
            Raise the Class Level dropdown to unlock the features of higher levels.
          </p>
        )}
      </div>

      {higher.length > 0 ? (
        <Accordion title={`Available at Higher Levels (${higher.length})`} meta="Raise the Class Level dropdown to unlock these">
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
    </>
  );
}

/**
 * Step 3: Class list, Confirm Add Class modal, active class card, and the optional second class
 * (multiclass). The class levels are picked by hand with dropdowns and add up to the character
 * level, which can be at most 20.
 */
export function StepClass({
  draft,
  klass,
  klass2,
  maxHp,
  hitDice,
  characterLevel,
  levelUpFocus,
  onSelect,
  onClear,
  onSelectSecond,
  onClearSecond,
  onChoice,
  onLevel,
  onLevel2,
  onToggleFeat,
  onFeatChoice,
}: Props) {
  const [source, setSource] = useState('all');
  const [query, setQuery] = useState('');
  const [featQuery, setFeatQuery] = useState('');
  const [picker, setPicker] = useState<'main' | 'second' | null>(null);
  const [confirm, setConfirm] = useState<{ klass: ClassOption; second: boolean } | null>(null);
  const hasFirst = !!(draft.classSlug && klass);
  const hasSecond = !!(draft.classSlug2 && klass2);
  const classRuleset = draft.classRuleset ?? draft.ruleset;
  // A second class must use the same ruleset as the first class.
  const secondMode = hasFirst && picker === 'second';
  const { entries, loading, error } = useClassList(secondMode ? classRuleset : source, query);
  const total = classTotalLevel(draft);
  const mainMax = 20 - (hasSecond ? draft.classLevel2 : 0);
  const secondMax = 20 - draft.classLevel;
  // Feats follow the class's edition (second classes always share it).
  const featRuleset = draft.classRuleset ?? draft.ruleset;
  const allFeats = availableFeats(featRuleset, draft.settings);
  const featFilter = featQuery.trim().toLowerCase();
  const feats = featFilter
    ? allFeats.filter(
        (feat) =>
          feat.name.toLowerCase().includes(featFilter) ||
          feat.category.toLowerCase().includes(featFilter) ||
          feat.prerequisite.toLowerCase().includes(featFilter),
      )
    : allFeats;
  const expandedFeatsOn = expandedRulesEnabled(draft.settings, featRuleset);

  // Show the picker when no class is chosen, or when the player adds/changes a class by hand.
  const picking: 'main' | 'second' | null = !hasFirst ? 'main' : picker;
  if (picking) {
    const second = picking === 'second';
    const listEntries = entries
      .filter((entry) => (second ? entry.ruleset === classRuleset : true))
      .filter((entry) => (second ? entry.slug !== klass?.slug : true));
    return (
      <div className="space-y-3">
        <BuilderCard
          title={second ? 'Choose a Second Class' : 'Choose a Class'}
          subtitle={
            second
              ? `Multiclass: pick one more class. ${klass?.name} ${draft.classLevel} + the second class can be at most level 20 in total.`
              : "A class defines your adventurer's calling, Hit Die, and core features."
          }
        >
          {second ? (
            <button type="button" onClick={() => setPicker(null)} className="btn btn-outline btn-sm mb-3 min-h-9 bg-white">
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to {klass?.name}
            </button>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label htmlFor="class-source" className="block">
              <span className="sheet-label mb-1 block">Filter Source</span>
              <select
                id="class-source"
                value={second ? classRuleset : source}
                disabled={second}
                onChange={(event) => setSource(event.target.value)}
                className="field min-h-10 text-sm disabled:opacity-70"
              >
                <option value={classRuleset}>{classRuleset === '2014' ? 'PHB 2014 (5e Core Rules)' : 'PHB 2024 (5.5e Core Rules)'}</option>
                <option value="all">All Sources</option>
                <option value="2014">PHB 2014 (5e Core Rules)</option>
                <option value="2024">PHB 2024 (5.5e Core Rules)</option>
              </select>
            </label>
            <SearchBox id="class-search" value={query} onChange={setQuery} placeholder="Search classes…" />
          </div>
        </BuilderCard>

        <ListStatus loading={loading} error={error} empty={listEntries.length === 0} emptyText="No classes match that search." />

        <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
          {listEntries.map((entry) => (
            <li key={`${entry.ruleset}:${entry.slug}`}>
              <button
                type="button"
                onClick={() => setConfirm({ klass: entry, second })}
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
            klass={confirm.klass}
            second={confirm.second}
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              if (confirm.second) onSelectSecond(confirm.klass);
              else onSelect(confirm.klass);
              setConfirm(null);
              setPicker(null);
            }}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {levelUpFocus ? (
        <p className="flex items-start gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2.5 text-sm leading-relaxed text-sky-900">
          <Swords className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Level up:</strong> raise the Class Level dropdown below. New features and choices open at once, and the sheet stats
            update when you save. Character level {total} of 20.
          </span>
        </p>
      ) : null}

      {klass ? (
        <ActiveClass
          klass={klass}
          owner="class"
          level={draft.classLevel}
          maxLevel={mainMax}
          draft={draft}
          levelUpFocus={levelUpFocus}
          onLevel={onLevel}
          onRemove={onClear}
          removeLabel={`Remove ${klass.name} from this character`}
          changeLabel="Change Class"
          onChangeClass={() => setPicker('main')}
          onChoice={(owner, traitId, values) => onChoice(owner === 'class2' ? 'class2' : 'class', traitId, values)}
        >
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-crimson/20 bg-[#fbf6ec] px-3 py-2">
              <dt className="sheet-label">Character Level</dt>
              <dd className="mt-0.5 text-xl font-extrabold text-ink">
                {characterLevel} <span className="text-xs font-semibold text-ink/45">/ 20</span>
              </dd>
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
              <dd className="mt-0.5 text-xl font-extrabold text-ink">+{proficiencyBonus(characterLevel)}</dd>
            </div>
          </dl>
        </ActiveClass>
      ) : null}

      {hasSecond && klass2 ? (
        <ActiveClass
          klass={klass2}
          owner="class2"
          level={draft.classLevel2}
          maxLevel={secondMax}
          draft={draft}
          levelUpFocus={levelUpFocus}
          onLevel={onLevel2}
          onRemove={onClearSecond}
          removeLabel={`Remove ${klass2.name} from this character`}
          changeLabel="Change Second Class"
          onChangeClass={() => setPicker('second')}
          onChoice={(owner, traitId, values) => onChoice(owner === 'class2' ? 'class2' : 'class', traitId, values)}
        >
          <p className="mt-3 text-[12px] leading-relaxed text-ink/60">
            {klass?.name ?? 'First class'} {draft.classLevel} / {klass2.name} {draft.classLevel2} = character level {total}. Saving throws
            and starting equipment stay with the first class.
          </p>
        </ActiveClass>
      ) : null}

      {!hasSecond && klass && draft.classLevel < 20 ? (
        <BuilderCard
          title="Multiclass"
          subtitle="Optional: add one more class. You can have two classes at most, and the two class levels add up to 20."
        >
          <button type="button" onClick={() => setPicker('second')} className="btn btn-outline min-h-10 bg-white">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add a Second Class
          </button>
        </BuilderCard>
      ) : null}

      {klass ? (
        <BuilderCard
          title="Feats"
          subtitle={`PHB ${featRuleset} feats${expandedFeatsOn ? " plus Xanathar’s Guide to Everything" : ''}. Take a feat only when the character meets its level and prerequisite.`}
        >
          <div className="mb-3">
            <SearchBox id="feat-search" value={featQuery} onChange={setFeatQuery} label="Search Feats" placeholder="Search feats…" />
          </div>
          {feats.length === 0 ? (
            <p className="rounded-lg border border-dashed border-stone-300 bg-white/70 px-4 py-4 text-center text-sm text-ink/55">
              No feats match that search.
            </p>
          ) : (
            <ul className="space-y-2">
              {feats.map((feat) => {
                const key = featKey(feat);
                const checked = draft.feats.includes(key);
                const picks = feat.abilityOptions?.length ? feat.abilityPicks ?? 1 : 0;
                const values = draft.choices[`feat:${key}`] ?? [];
                const slots = Array.from({ length: picks }, (_, index) => values[index] ?? '');
                return (
                  <li
                    key={key}
                    className={`rounded-lg border px-3 py-2.5 ${checked ? 'border-crimson/40 bg-crimson-soft/40' : 'border-stone-200 bg-white'}`}
                  >
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        id={`builder-feat-${key}`}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleFeat(key)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-crimson"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                          {feat.name}
                          <span className="rounded-full border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-ink/55">
                            {feat.category}
                          </span>
                          {feat.expanded ? (
                            <span className="rounded-full border border-amber-300/70 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-amber-800">
                              Expanded
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-semibold text-ink/50">Prerequisite: {feat.prerequisite}</span>
                        <span className="mt-1 block text-[12.5px] leading-relaxed text-ink/70">{feat.description}</span>
                      </span>
                    </label>
                    {checked && picks > 0 ? (
                      <div className="mt-2 grid grid-cols-1 gap-2 border-t border-crimson/10 pt-2 sm:grid-cols-2">
                        {slots.map((value, slotIndex) => {
                          const id = `builder-feat-ability-${key}-${slotIndex}`;
                          const taken = feat.abilityRepeat
                            ? []
                            : slots.filter((entry, index) => index !== slotIndex && entry);
                          return (
                            <label key={id} htmlFor={id} className="block">
                              <span className="sheet-label mb-1 block">
                                {picks > 1 ? `Ability Score Increase ${slotIndex + 1} (+1)` : 'Ability Score Increase (+1)'}
                              </span>
                              <select
                                id={id}
                                value={value}
                                onChange={(event) =>
                                  onFeatChoice(
                                    key,
                                    slots.map((entry, index) => (index === slotIndex ? event.target.value : entry)),
                                  )
                                }
                                className="field min-h-9 text-sm"
                              >
                                <option value="">— Choose —</option>
                                {(feat.abilityOptions ?? []).map((ability) => (
                                  <option key={ability} value={ability} disabled={taken.includes(ability)}>
                                    {ABILITY_SHORT[ability]} — {ABILITY_LABELS[ability]}
                                  </option>
                                ))}
                              </select>
                            </label>
                          );
                        })}
                        {picks > 1 ? (
                          <p className="text-[11px] leading-relaxed text-ink/50 sm:col-span-2">
                            Pick the same ability twice for +2, or two different abilities for +1/+1.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </BuilderCard>
      ) : null}
    </div>
  );
}

function ConfirmAddClassModal({
  klass,
  second,
  onCancel,
  onConfirm,
}: {
  klass: ClassOption;
  second: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const summary = traitSummary(klass);
  const preview = level1Preview(klass);
  return (
    <ModalShell
      eyebrow={second ? 'Confirm Add Second Class' : 'Confirm Add Class'}
      title={`Add ${klass.name}${second ? ' as a Second Class' : ''}?`}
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
