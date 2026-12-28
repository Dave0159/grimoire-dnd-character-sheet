'use client';

import { useState, type ReactNode } from 'react';
import { Check, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { BUILTIN_CONDITIONS } from '@/lib/conditions';
import {
  CASTING_TIME_UNITS,
  CONDITION_EFFECTS,
  DAMAGE_TYPES,
  DIE_TYPES,
  DURATION_TYPES,
  DURATION_UNITS,
  MODIFIER_TYPES,
  RANGE_TYPES,
  SCALE_EFFECTS,
  SCALING_TYPES,
  SPELL_CLASSES,
  SPELL_SCHOOLS,
  conditionEffectText,
  libraryId,
  modifierLabel,
  modifierText,
  normalizeLibraryEntry,
  scalingText,
} from '@/lib/spell-library';
import type {
  SpellConditionEffect,
  SpellConditionMode,
  SpellLibraryEntry,
  SpellModifier,
  SpellScaling,
} from '@/lib/types';
import { ModalShell } from './ModalShell';

interface Props {
  /** Existing homebrew spell to edit. Leave empty to create a new one. */
  initial?: SpellLibraryEntry | null;
  defaultClass?: string;
  onClose: () => void;
  /** Persist to the Akashic Record. `addToCharacter` is true when the spell should also join the open sheet. */
  onSave: (entry: SpellLibraryEntry, addToCharacter: boolean) => Promise<void> | void;
}

function Req() {
  return (
    <span className="text-crimson" aria-hidden="true">
      {' '}
      *
    </span>
  );
}

function Field({ id, label, required, hint, className = '', children }: { id: string; label: string; required?: boolean; hint?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="sheet-label mb-1 block">
        {label}
        {required ? <Req /> : null}
      </label>
      {children}
      {hint ? <p className="mt-1 text-[10px] leading-snug text-ink/45">{hint}</p> : null}
    </div>
  );
}

function blankModifier(): SpellModifier {
  return {
    id: libraryId(),
    type: 'Damage',
    subtype: 'Lightning',
    diceCount: 1,
    dieType: 'd6',
    fixedValue: 0,
    usePrimaryStat: false,
    durationValue: 0,
    durationUnit: 'minute',
    details: '',
  };
}

function blankScaling(modifierId: string): SpellScaling {
  return {
    id: libraryId(),
    scalingLevelValue: 1,
    modifierId,
    scaleEffect: 'Add Dice',
    diceCount: 1,
    dieType: 'd6',
    fixedValue: 0,
    details: '',
  };
}

function blankCondition(): SpellConditionEffect {
  return {
    id: libraryId(),
    hide: false,
    effect: 'apply',
    condition: 'Stunned',
    durationValue: 1,
    durationUnit: 'round',
    details: '',
  };
}

function blankEntry(defaultClass?: string): SpellLibraryEntry {
  // Built directly instead of normalizeLibraryEntry, which requires a non-empty name.
  return {
    id: libraryId(),
    seedKey: null,
    name: '',
    version: '1',
    level: 1,
    school: 'Evocation',
    castingTimeValue: 1,
    castingTimeUnit: 'action',
    reactionDescription: '',
    components: { v: true, s: true, m: false },
    materialDescription: '',
    rangeType: 'ranged',
    rangeDistance: 60,
    durationType: 'instantaneous',
    durationValue: 1,
    durationUnit: 'minute',
    description: '',
    ritual: false,
    higherLevelScaling: false,
    higherLevelScalingType: 'spell-slot',
    classes: defaultClass ? [defaultClass] : [],
    modifiers: [],
    higherLevels: [],
    conditions: [],
    homebrew: true,
    source: 'Homebrew',
    roll: null,
    owner_id: null,
  };
}

function num(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
}

function SectionCard({ step, title, description, children }: { step: string; title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-crimson/15 bg-white p-3 sm:p-4">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-crimson text-[11px] font-extrabold text-white">{step}</span>
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold leading-tight text-ink">{title}</h3>
          <p className="mt-0.5 text-[11px] leading-snug text-ink/50">{description}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function HomebrewSpellModal({ initial, defaultClass, onClose, onSave }: Props) {
  const editing = !!initial;
  const [entry, setEntry] = useState<SpellLibraryEntry>(() => (initial ? { ...initial } : blankEntry(defaultClass)));
  const [addToCharacter, setAddToCharacter] = useState(!editing);
  const [modifierDraft, setModifierDraft] = useState<SpellModifier | null>(null);
  const [scalingDraft, setScalingDraft] = useState<SpellScaling | null>(null);
  const [conditionDraft, setConditionDraft] = useState<SpellConditionEffect | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function set<K extends keyof SpellLibraryEntry>(key: K, value: SpellLibraryEntry[K]) {
    setEntry((previous) => ({ ...previous, [key]: value }));
  }

  function toggleClass(name: string) {
    setEntry((previous) => {
      const has = previous.classes.some((item) => item.toLowerCase() === name.toLowerCase());
      return { ...previous, classes: has ? previous.classes.filter((item) => item.toLowerCase() !== name.toLowerCase()) : [...previous.classes, name] };
    });
  }

  function saveModifier() {
    if (!modifierDraft) return;
    if (!modifierDraft.type.trim()) {
      setError('Choose a modifier type before saving the modifier.');
      return;
    }
    setError('');
    setEntry((previous) => {
      const exists = previous.modifiers.some((item) => item.id === modifierDraft.id);
      return {
        ...previous,
        modifiers: exists ? previous.modifiers.map((item) => (item.id === modifierDraft.id ? modifierDraft : item)) : [...previous.modifiers, modifierDraft],
      };
    });
    setModifierDraft(null);
  }

  function removeModifier(id: string) {
    setEntry((previous) => ({
      ...previous,
      modifiers: previous.modifiers.filter((item) => item.id !== id),
      higherLevels: previous.higherLevels.filter((item) => item.modifierId !== id),
    }));
  }

  function saveScaling() {
    if (!scalingDraft) return;
    if (!scalingDraft.modifierId || !entry.modifiers.some((item) => item.id === scalingDraft.modifierId)) {
      setError('Add a modifier first, then choose which modifier this higher-level effect scales.');
      return;
    }
    setError('');
    setEntry((previous) => {
      const exists = previous.higherLevels.some((item) => item.id === scalingDraft.id);
      return {
        ...previous,
        higherLevelScaling: true,
        higherLevels: exists ? previous.higherLevels.map((item) => (item.id === scalingDraft.id ? scalingDraft : item)) : [...previous.higherLevels, scalingDraft],
      };
    });
    setScalingDraft(null);
  }

  function saveCondition() {
    if (!conditionDraft) return;
    if (!conditionDraft.condition.trim()) {
      setError('Choose a condition before saving the condition effect.');
      return;
    }
    setError('');
    setEntry((previous) => {
      const exists = previous.conditions.some((item) => item.id === conditionDraft.id);
      return {
        ...previous,
        conditions: exists ? previous.conditions.map((item) => (item.id === conditionDraft.id ? conditionDraft : item)) : [...previous.conditions, conditionDraft],
      };
    });
    setConditionDraft(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problems: string[] = [];
    if (!entry.name.trim()) problems.push('Spell name is required.');
    if (!entry.school.trim()) problems.push('Spell school is required.');
    if (!entry.castingTimeUnit) problems.push('Casting time unit is required.');
    if (!entry.rangeType) problems.push('Range type is required.');
    if (!entry.durationType) problems.push('Duration type is required.');
    if (!entry.description.trim()) problems.push('Description is required.');
    if (entry.classes.length === 0) problems.push('Choose at least one class that can use this spell.');
    if (entry.components.m && !entry.materialDescription.trim()) problems.push('Add the material components description, or turn off the M component.');
    if (entry.castingTimeUnit === 'reaction' && !entry.reactionDescription.trim()) problems.push('Describe the reaction trigger, or choose another casting time.');
    if (problems.length > 0) {
      setError(problems.join(' '));
      return;
    }
    const clean = normalizeLibraryEntry({
      ...entry,
      castingTimeValue: Math.max(1, entry.castingTimeValue),
      rangeDistance: Math.max(0, entry.rangeDistance),
      durationValue: entry.durationType === 'instantaneous' || entry.durationType === 'until-dispelled' ? 0 : Math.max(0, entry.durationValue),
      higherLevelScaling: entry.higherLevelScaling && entry.higherLevels.length > 0 ? true : entry.higherLevels.length > 0,
    });
    if (!clean) {
      setError('Spell name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(clean, addToCharacter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the homebrew spell.');
      setSaving(false);
    }
  }

  const needsRange = entry.rangeType === 'ranged';
  const needsDuration = entry.durationType === 'concentration' || entry.durationType === 'timed';
  const diceOptions = DIE_TYPES.map((die) => ({ value: die, label: die }));

  return (
    <ModalShell
      eyebrow="Akashic Record · Homebrew"
      title={editing ? `Edit ${initial?.name ?? 'homebrew spell'}` : 'Create a homebrew spell'}
      icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
      onClose={onClose}
      maxWidth="xl"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {error ? (
          <p role="alert" className="rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2.5 text-sm text-crimson-ink">
            {error}
          </p>
        ) : null}

        <SectionCard step="1" title="Basic spell information" description="Name, level, casting rules, and the rules text players read at the table.">
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field id="hb-name" label="Spell name" required className="sm:col-span-2 lg:col-span-1">
              <input id="hb-name" value={entry.name} onChange={(event) => set('name', event.target.value)} placeholder="Lightning Smite" className="field min-h-10 text-sm" autoFocus />
            </Field>
            <Field id="hb-version" label="Version" hint="Track balance revisions, e.g. 1, 1.5, A.">
              <input id="hb-version" value={entry.version} onChange={(event) => set('version', event.target.value)} placeholder="1" className="field min-h-10 text-sm" />
            </Field>
            <Field id="hb-school" label="Spell school" required>
              <select id="hb-school" value={SPELL_SCHOOLS.includes(entry.school as (typeof SPELL_SCHOOLS)[number]) ? entry.school : ''} onChange={(event) => set('school', event.target.value)} className="field min-h-10 text-sm">
                <option value="">Choose a school…</option>
                {SPELL_SCHOOLS.map((school) => (
                  <option key={school} value={school}>
                    {school}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="hb-level" label="Spell level" required>
              <select id="hb-level" value={entry.level} onChange={(event) => set('level', num(event.target.value))} className="field min-h-10 text-sm">
                <option value={0}>Cantrip</option>
                {Array.from({ length: 9 }, (_, index) => index + 1).map((level) => (
                  <option key={level} value={level}>
                    Level {level}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="hb-cast-value" label="Casting time" required>
              <div className="flex gap-2">
                <input id="hb-cast-value" type="number" min={0} step={1} value={entry.castingTimeValue} onChange={(event) => set('castingTimeValue', Math.max(0, num(event.target.value)))} className="field min-h-10 w-20 text-sm" aria-label="Casting time amount" />
                <select value={entry.castingTimeUnit} onChange={(event) => set('castingTimeUnit', event.target.value)} className="field min-h-10 flex-1 text-sm" aria-label="Casting time unit">
                  {CASTING_TIME_UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value}>
                      {unit.label}
                    </option>
                  ))}
                </select>
              </div>
            </Field>
            <Field id="hb-reaction" label="Reaction casting time description" hint={entry.castingTimeUnit === 'reaction' ? 'Required for reactions. Example: when a creature you can see hits you with an attack.' : 'Only used when the casting time is Reaction.'}>
              <input
                id="hb-reaction"
                value={entry.reactionDescription}
                onChange={(event) => set('reactionDescription', event.target.value)}
                disabled={entry.castingTimeUnit !== 'reaction'}
                placeholder="Which you take when…"
                className="field min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-45"
              />
            </Field>
            <Field id="hb-range-type" label="Spell range type" required>
              <select id="hb-range-type" value={entry.rangeType} onChange={(event) => set('rangeType', event.target.value)} className="field min-h-10 text-sm">
                {RANGE_TYPES.map((range) => (
                  <option key={range.value} value={range.value}>
                    {range.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="hb-range-distance" label="Range distance (ft.)" hint={needsRange ? undefined : 'Only used for ranged spells.'}>
              <input
                id="hb-range-distance"
                type="number"
                min={0}
                step={5}
                value={entry.rangeDistance}
                onChange={(event) => set('rangeDistance', Math.max(0, num(event.target.value)))}
                disabled={!needsRange}
                placeholder="60"
                className="field min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-45"
              />
            </Field>

            <Field id="hb-duration-type" label="Duration type" required>
              <select id="hb-duration-type" value={entry.durationType} onChange={(event) => set('durationType', event.target.value)} className="field min-h-10 text-sm">
                {DURATION_TYPES.map((duration) => (
                  <option key={duration.value} value={duration.value}>
                    {duration.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="hb-duration-value" label="Duration" hint={needsDuration ? undefined : 'Only used for timed or concentration spells.'} className="sm:col-span-2 lg:col-span-1">
              <div className="flex gap-2">
                <input
                  id="hb-duration-value"
                  type="number"
                  min={0}
                  step={1}
                  value={entry.durationValue}
                  onChange={(event) => set('durationValue', Math.max(0, num(event.target.value)))}
                  disabled={!needsDuration}
                  className="field min-h-10 w-20 text-sm disabled:cursor-not-allowed disabled:opacity-45"
                  aria-label="Duration amount"
                />
                <select
                  value={entry.durationUnit}
                  onChange={(event) => set('durationUnit', event.target.value)}
                  disabled={!needsDuration}
                  className="field min-h-10 flex-1 text-sm disabled:cursor-not-allowed disabled:opacity-45"
                  aria-label="Duration unit"
                >
                  {DURATION_UNITS.map((unit) => (
                    <option key={unit.value} value={unit.value}>
                      {unit.label}
                    </option>
                  ))}
                </select>
              </div>
            </Field>

            <div className="sm:col-span-2 lg:col-span-3">
              <Field id="hb-description" label="Description" required>
                <textarea
                  id="hb-description"
                  rows={5}
                  value={entry.description}
                  onChange={(event) => set('description', event.target.value)}
                  placeholder="Describe what the spell does, including attack rolls, saving throws, and special rules. This text is for players and the DM to read; the modifiers below drive the mechanics."
                  className="field min-h-24 resize-y text-sm leading-relaxed"
                />
              </Field>
            </div>

            <Field id="hb-components" label="Components" required className="sm:col-span-2">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Spell components">
                {(
                  [
                    ['v', 'V · Verbal'],
                    ['s', 'S · Somatic'],
                    ['m', 'M · Material'],
                  ] as const
                ).map(([key, label]) => {
                  const active = entry.components[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      role="switch"
                      aria-checked={active}
                      onClick={() => set('components', { ...entry.components, [key]: !active })}
                      className={`min-h-10 rounded-md border px-3 text-sm font-semibold transition-colors ${
                        active ? 'border-crimson bg-crimson text-white' : 'border-stone-300 bg-white text-ink/60 hover:border-crimson/40 hover:text-crimson-dark'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field id="hb-material" label="Material components description" hint={entry.components.m ? 'Name the materials, their cost, and whether the spell consumes them.' : 'Only used when the M component is on.'} className="sm:col-span-2 lg:col-span-2">
              <input
                id="hb-material"
                value={entry.materialDescription}
                onChange={(event) => set('materialDescription', event.target.value)}
                disabled={!entry.components.m}
                placeholder="A silvered weapon or a splash of holy water"
                className="field min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-45"
              />
            </Field>

            <div className="sm:col-span-2 lg:col-span-3">
              <Field id="hb-classes" label="Available for class(es)" required hint="The spell is listed under each selected class in the Akashic Record.">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Available for classes">
                  {SPELL_CLASSES.map((name) => {
                    const active = entry.classes.some((item) => item.toLowerCase() === name.toLowerCase());
                    return (
                      <button
                        key={name}
                        type="button"
                        role="checkbox"
                        aria-checked={active}
                        onClick={() => toggleClass(name)}
                        className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-bold uppercase tracking-[0.06em] transition-colors ${
                          active ? 'border-crimson bg-crimson text-white' : 'border-stone-300 bg-white text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
                        }`}
                      >
                        {active ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                        {name}
                      </button>
                    );
                  })}
                </div>
              </Field>
            </div>

            <div className="rounded-lg border border-crimson/12 bg-[#fbf6ec] p-3 sm:col-span-2 lg:col-span-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label htmlFor="hb-ritual" className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded-md border border-crimson/12 bg-white px-3 py-2">
                  <input id="hb-ritual" type="checkbox" checked={entry.ritual} onChange={(event) => set('ritual', event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]" />
                  <span>
                    <span className="block text-sm font-medium text-ink">Ritual spell</span>
                    <span className="block text-[11px] leading-snug text-ink/45">Can be cast as a ritual without a spell slot.</span>
                  </span>
                </label>
                <label htmlFor="hb-scales" className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded-md border border-crimson/12 bg-white px-3 py-2">
                  <input
                    id="hb-scales"
                    type="checkbox"
                    checked={entry.higherLevelScaling}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setEntry((previous) => ({ ...previous, higherLevelScaling: checked, higherLevels: checked ? previous.higherLevels : [] }));
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-ink">At Higher Levels scaling</span>
                    <span className="block text-[11px] leading-snug text-ink/45">Gets stronger with a higher spell slot or character level.</span>
                  </span>
                </label>
              </div>
              <div className="mt-3 max-w-sm">
                <Field id="hb-scaling-type" label="Higher level scaling type">
                  <select
                    id="hb-scaling-type"
                    value={entry.higherLevelScalingType}
                    onChange={(event) => set('higherLevelScalingType', event.target.value)}
                    disabled={!entry.higherLevelScaling}
                    className="field min-h-10 text-sm disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {SCALING_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard step="2" title="Modifiers" description="Mechanical effects such as damage, healing, or bonuses. Add a modifier before setting up higher-level scaling.">
          {entry.modifiers.length > 0 ? (
            <ul className="space-y-2">
              {entry.modifiers.map((modifier) => (
                <li key={modifier.id} className="flex items-start gap-2 rounded-md border border-crimson/12 bg-[#fbf6ec] px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold text-ink">{modifierLabel(modifier)}</p>
                    <p className="mt-0.5 break-words text-[11px] leading-snug text-ink/55">{modifierText(modifier)}</p>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => setModifierDraft({ ...modifier })} aria-label={`Edit ${modifierLabel(modifier)} modifier`} title="Edit modifier">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white" onClick={() => removeModifier(modifier.id)} aria-label={`Remove ${modifierLabel(modifier)} modifier`} title="Remove modifier">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-ink/45">No modifiers yet.</p>
          )}

          {modifierDraft ? (
            <div className="mt-3 rounded-lg border border-crimson/20 bg-[#fbf6ec] p-3">
              <p className="section-title">Add a modifier</p>
              <div className="mt-2 grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Field id="mod-type" label="Modifier type" required>
                  <select id="mod-type" value={modifierDraft.type} onChange={(event) => setModifierDraft({ ...modifierDraft, type: event.target.value })} className="field min-h-10 text-sm">
                    {MODIFIER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="mod-subtype" label="Modifier subtype" hint="For Damage, pick a damage type; otherwise free text.">
                  <input
                    id="mod-subtype"
                    list="hb-damage-types"
                    value={modifierDraft.subtype}
                    onChange={(event) => setModifierDraft({ ...modifierDraft, subtype: event.target.value })}
                    placeholder="Lightning"
                    className="field min-h-10 text-sm"
                  />
                  <datalist id="hb-damage-types">
                    {DAMAGE_TYPES.map((type) => (
                      <option key={type} value={type} />
                    ))}
                  </datalist>
                </Field>
                <Field id="mod-dice-count" label="Dice count">
                  <input id="mod-dice-count" type="number" min={0} step={1} value={modifierDraft.diceCount} onChange={(event) => setModifierDraft({ ...modifierDraft, diceCount: Math.max(0, num(event.target.value)) })} className="field min-h-10 text-sm" />
                </Field>
                <Field id="mod-die" label="Die type">
                  <select id="mod-die" value={modifierDraft.dieType} onChange={(event) => setModifierDraft({ ...modifierDraft, dieType: event.target.value })} className="field min-h-10 text-sm">
                    {diceOptions.map((die) => (
                      <option key={die.value} value={die.value}>
                        {die.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="mod-fixed" label="Fixed value" hint="Static bonus or flat value. Negative numbers subtract.">
                  <input id="mod-fixed" type="number" step={1} value={modifierDraft.fixedValue} onChange={(event) => setModifierDraft({ ...modifierDraft, fixedValue: num(event.target.value) })} className="field min-h-10 text-sm" />
                </Field>
                <Field id="mod-duration" label="Duration (optional)">
                  <div className="flex gap-2">
                    <input
                      id="mod-duration"
                      type="number"
                      min={0}
                      step={1}
                      value={modifierDraft.durationValue}
                      onChange={(event) => setModifierDraft({ ...modifierDraft, durationValue: Math.max(0, num(event.target.value)) })}
                      className="field min-h-10 w-20 text-sm"
                      aria-label="Modifier duration amount"
                    />
                    <select
                      value={modifierDraft.durationUnit}
                      onChange={(event) => setModifierDraft({ ...modifierDraft, durationUnit: event.target.value })}
                      className="field min-h-10 flex-1 text-sm"
                      aria-label="Modifier duration unit"
                    >
                      {DURATION_UNITS.map((unit) => (
                        <option key={unit.value} value={unit.value}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </Field>
                <label htmlFor="mod-stat" className="flex min-h-10 cursor-pointer items-start gap-2.5 self-end rounded-md border border-crimson/12 bg-white px-3 py-2 sm:col-span-2">
                  <input id="mod-stat" type="checkbox" checked={modifierDraft.usePrimaryStat} onChange={(event) => setModifierDraft({ ...modifierDraft, usePrimaryStat: event.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]" />
                  <span className="text-sm font-medium text-ink">Use Primary Stat (adds the character&apos;s spellcasting modifier)</span>
                </label>
                <Field id="mod-details" label="Details" className="sm:col-span-2 lg:col-span-4">
                  <input id="mod-details" value={modifierDraft.details} onChange={(event) => setModifierDraft({ ...modifierDraft, details: event.target.value })} placeholder="When does this effect trigger?" className="field min-h-10 text-sm" />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setModifierDraft(null)} className="btn btn-ghost btn-sm min-h-9">
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
                </button>
                <button type="button" onClick={saveModifier} className="btn btn-crimson btn-sm min-h-9">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Save modifier
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => { setError(''); setModifierDraft(blankModifier()); }} className="btn btn-outline btn-sm mt-3 min-h-9">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add a Modifier
            </button>
          )}
        </SectionCard>

        <SectionCard step="3" title="Higher level scaling" description="Pick which saved modifier gets stronger at higher levels, and by how much.">
          {entry.higherLevels.length > 0 ? (
            <ul className="space-y-2">
              {entry.higherLevels.map((scaling) => (
                <li key={scaling.id} className="flex items-start gap-2 rounded-md border border-crimson/12 bg-[#fbf6ec] px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold text-ink">{scaling.scaleEffect}</p>
                    <p className="mt-0.5 break-words text-[11px] leading-snug text-ink/55">{scalingText(scaling, entry.modifiers)}</p>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => setScalingDraft({ ...scaling })} aria-label="Edit higher level scaling" title="Edit scaling">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
                    onClick={() => setEntry((previous) => ({ ...previous, higherLevels: previous.higherLevels.filter((item) => item.id !== scaling.id) }))}
                    aria-label="Remove higher level scaling"
                    title="Remove scaling"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-ink/45">{entry.modifiers.length === 0 ? 'Add a modifier in step 2 first.' : 'No higher level scaling yet.'}</p>
          )}

          {scalingDraft ? (
            <div className="mt-3 rounded-lg border border-crimson/20 bg-[#fbf6ec] p-3">
              <p className="section-title">Add a higher level</p>
              <div className="mt-2 grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <Field id="scale-step" label="Scaling level value" required hint="Usually 1: one step for each slot level above the spell's level.">
                  <input id="scale-step" type="number" min={1} step={1} value={scalingDraft.scalingLevelValue} onChange={(event) => setScalingDraft({ ...scalingDraft, scalingLevelValue: Math.max(1, num(event.target.value)) })} className="field min-h-10 text-sm" />
                </Field>
                <Field id="scale-modifier" label="Modifier to scale" required className="sm:col-span-1 lg:col-span-2">
                  <select id="scale-modifier" value={scalingDraft.modifierId} onChange={(event) => setScalingDraft({ ...scalingDraft, modifierId: event.target.value })} className="field min-h-10 text-sm" disabled={entry.modifiers.length === 0}>
                    <option value="">Choose a modifier…</option>
                    {entry.modifiers.map((modifier) => (
                      <option key={modifier.id} value={modifier.id}>
                        {modifierLabel(modifier)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="scale-effect" label="Scale effect" required>
                  <select id="scale-effect" value={scalingDraft.scaleEffect} onChange={(event) => setScalingDraft({ ...scalingDraft, scaleEffect: event.target.value })} className="field min-h-10 text-sm">
                    {SCALE_EFFECTS.map((effect) => (
                      <option key={effect} value={effect}>
                        {effect}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="scale-dice-count" label="Dice count">
                  <input id="scale-dice-count" type="number" min={0} step={1} value={scalingDraft.diceCount} onChange={(event) => setScalingDraft({ ...scalingDraft, diceCount: Math.max(0, num(event.target.value)) })} className="field min-h-10 text-sm" />
                </Field>
                <Field id="scale-die" label="Die type">
                  <select id="scale-die" value={scalingDraft.dieType} onChange={(event) => setScalingDraft({ ...scalingDraft, dieType: event.target.value })} className="field min-h-10 text-sm">
                    {diceOptions.map((die) => (
                      <option key={die.value} value={die.value}>
                        {die.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="scale-fixed" label="Fixed value">
                  <input id="scale-fixed" type="number" step={1} value={scalingDraft.fixedValue} onChange={(event) => setScalingDraft({ ...scalingDraft, fixedValue: num(event.target.value) })} className="field min-h-10 text-sm" />
                </Field>
                <Field id="scale-details" label="Details" className="sm:col-span-2 lg:col-span-4">
                  <input id="scale-details" value={scalingDraft.details} onChange={(event) => setScalingDraft({ ...scalingDraft, details: event.target.value })} placeholder="Optional reminder about the upgrade." className="field min-h-10 text-sm" />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setScalingDraft(null)} className="btn btn-ghost btn-sm min-h-9">
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
                </button>
                <button type="button" onClick={saveScaling} className="btn btn-crimson btn-sm min-h-9">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Save higher level
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={entry.modifiers.length === 0}
              title={entry.modifiers.length === 0 ? 'Add a modifier first' : undefined}
              onClick={() => {
                setError('');
                setEntry((previous) => ({ ...previous, higherLevelScaling: true }));
                setScalingDraft(blankScaling(entry.modifiers[0]?.id ?? ''));
              }}
              className="btn btn-outline btn-sm mt-3 min-h-9 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add a Higher Level
            </button>
          )}
        </SectionCard>

        <SectionCard step="4" title="Conditions" description="Official 5e (2024) conditions this spell applies, removes, or suppresses.">
          {entry.conditions.length > 0 ? (
            <ul className="space-y-2">
              {entry.conditions.map((condition) => (
                <li key={condition.id} className="flex items-start gap-2 rounded-md border border-crimson/12 bg-[#fbf6ec] px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold text-ink">
                      {condition.condition}
                      {condition.hide ? <span className="ml-2 text-[10px] font-bold uppercase tracking-[0.08em] text-ink/40">Hidden in summary</span> : null}
                    </p>
                    <p className="mt-0.5 break-words text-[11px] leading-snug text-ink/55">{conditionEffectText(condition)}</p>
                  </div>
                  <button type="button" className="icon-btn" onClick={() => setConditionDraft({ ...condition })} aria-label={`Edit ${condition.condition} condition effect`} title="Edit condition">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
                    onClick={() => setEntry((previous) => ({ ...previous, conditions: previous.conditions.filter((item) => item.id !== condition.id) }))}
                    aria-label={`Remove ${condition.condition} condition effect`}
                    title="Remove condition"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-ink/45">No condition effects yet.</p>
          )}

          {conditionDraft ? (
            <div className="mt-3 rounded-lg border border-crimson/20 bg-[#fbf6ec] p-3">
              <p className="section-title">Add a condition</p>
              <div className="mt-2 grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
                <label htmlFor="cond-hide" className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded-md border border-crimson/12 bg-white px-3 py-2 sm:col-span-2">
                  <input id="cond-hide" type="checkbox" checked={conditionDraft.hide} onChange={(event) => setConditionDraft({ ...conditionDraft, hide: event.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]" />
                  <span>
                    <span className="block text-sm font-medium text-ink">Hide from the spell summary</span>
                    <span className="block text-[11px] leading-snug text-ink/45">Keeps the condition data but do not show it as a quick reminder.</span>
                  </span>
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className="sheet-label mb-1 block">
                    Condition effect
                    <Req />
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {CONDITION_EFFECTS.map((option) => (
                      <label
                        key={option.value}
                        htmlFor={`cond-effect-${option.value}`}
                        className={`flex min-h-10 cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm ${
                          conditionDraft.effect === option.value ? 'border-crimson bg-crimson-soft text-crimson-ink' : 'border-crimson/12 bg-white text-ink/70'
                        }`}
                      >
                        <input
                          id={`cond-effect-${option.value}`}
                          type="radio"
                          name="cond-effect"
                          value={option.value}
                          checked={conditionDraft.effect === option.value}
                          onChange={() => setConditionDraft({ ...conditionDraft, effect: option.value as SpellConditionMode })}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]"
                        />
                        <span className="leading-snug">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field id="cond-name" label="Condition" required>
                  <select id="cond-name" value={conditionDraft.condition} onChange={(event) => setConditionDraft({ ...conditionDraft, condition: event.target.value })} className="field min-h-10 text-sm">
                    <option value="">Choose a condition…</option>
                    {BUILTIN_CONDITIONS.map((condition) => (
                      <option key={condition.id} value={condition.name}>
                        {condition.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="cond-duration" label="Condition duration">
                  <div className="flex gap-2">
                    <input
                      id="cond-duration"
                      type="number"
                      min={0}
                      step={1}
                      value={conditionDraft.durationValue}
                      onChange={(event) => setConditionDraft({ ...conditionDraft, durationValue: Math.max(0, num(event.target.value)) })}
                      className="field min-h-10 w-20 text-sm"
                      aria-label="Condition duration amount"
                    />
                    <select
                      value={conditionDraft.durationUnit}
                      onChange={(event) => setConditionDraft({ ...conditionDraft, durationUnit: event.target.value })}
                      className="field min-h-10 flex-1 text-sm"
                      aria-label="Condition duration unit"
                    >
                      {DURATION_UNITS.map((unit) => (
                        <option key={unit.value} value={unit.value}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </Field>
                <Field id="cond-details" label="Details" className="sm:col-span-2">
                  <input id="cond-details" value={conditionDraft.details} onChange={(event) => setConditionDraft({ ...conditionDraft, details: event.target.value })} placeholder="Example: the target repeats the save at the end of each turn." className="field min-h-10 text-sm" />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setConditionDraft(null)} className="btn btn-ghost btn-sm min-h-9">
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
                </button>
                <button type="button" onClick={saveCondition} className="btn btn-crimson btn-sm min-h-9">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Save condition
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => { setError(''); setConditionDraft(blankCondition()); }} className="btn btn-outline btn-sm mt-3 min-h-9">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add a Condition
            </button>
          )}
        </SectionCard>

        <div className="rounded-lg border border-crimson/15 bg-[#fbf6ec] px-3 py-2.5">
          <label htmlFor="hb-add-character" className="flex cursor-pointer items-start gap-2.5">
            <input id="hb-add-character" type="checkbox" checked={addToCharacter} onChange={(event) => setAddToCharacter(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]" />
            <span>
              <span className="block text-sm font-medium text-ink">Also add this spell to the open character sheet</span>
              <span className="block text-[11px] leading-snug text-ink/45">The spell is saved to the Akashic Record either way, so other users can add it later.</span>
            </span>
          </label>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-4">
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10" disabled={saving}>
            <X className="h-4 w-4" aria-hidden="true" /> Cancel
          </button>
          <button type="submit" className="btn btn-crimson min-h-10" disabled={saving}>
            <Check className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Save homebrew spell'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
