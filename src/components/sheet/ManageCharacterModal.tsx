'use client';

import { useState, type ReactNode } from 'react';
import { Check, Settings2, X } from 'lucide-react';
import {
  ABILITIES,
  XP_THRESHOLDS,
  asInt,
  characterSubtitle,
  clamp,
  formatMod,
  levelFromXp,
  proficiencyBonus,
} from '@/lib/dnd';
import type { AbilityKey, Character, Ruleset } from '@/lib/types';
import { ModalShell } from './ModalShell';

interface Props {
  character: Character;
  onClose: () => void;
  onSave: (next: Character) => void;
}

function Input({
  id,
  label,
  value,
  onChange,
  type = 'text',
  min,
  max,
  placeholder,
  className = '',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'number';
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="sheet-label mb-1 block">{label}</label>
      <input
        id={id}
        type={type}
        min={min}
        max={max}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="field min-h-10 text-sm"
      />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-lg border border-crimson/12 bg-[#fffdf9] p-3 sm:p-4">
      <legend className="px-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-crimson-dark">{title}</legend>
      {children}
    </fieldset>
  );
}

export function ManageCharacterModal({ character, onClose, onSave }: Props) {
  const [name, setName] = useState(character.name);
  const [gender, setGender] = useState(character.gender);
  const [species, setSpecies] = useState(character.species);
  const [classLine, setClassLine] = useState(character.class_line);
  const [portraitUrl, setPortraitUrl] = useState(character.portrait_url ?? '');
  const [ruleset, setRuleset] = useState<Ruleset>(character.ruleset);
  const [level, setLevel] = useState(String(character.level));
  const [xp, setXp] = useState(String(character.xp));
  const [maxHp, setMaxHp] = useState(String(character.max_hp));
  const [ac, setAc] = useState(String(character.ac));
  const [speed, setSpeed] = useState(String(character.speed));
  const [initiative, setInitiative] = useState(String(character.initiative_bonus));
  const [abilities, setAbilities] = useState<Record<AbilityKey, string>>(
    () =>
      Object.fromEntries(ABILITIES.map((ability) => [ability.key, String(character.ability_scores[ability.key])])) as Record<AbilityKey, string>,
  );
  const [error, setError] = useState('');

  const previewLevel = clamp(asInt(level, character.level), 1, 20);
  const previewPb = proficiencyBonus(previewLevel);
  const nextThreshold = previewLevel >= 20 ? null : XP_THRESHOLDS[previewLevel] ?? character.xp_next;
  const xpLevel = levelFromXp(asInt(xp, 0));

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Character name is required.');
      return;
    }
    const cleanLevel = clamp(asInt(level, character.level), 1, 20);
    const cleanMaxHp = Math.max(0, asInt(maxHp, character.max_hp));
    const cleanAc = clamp(asInt(ac, character.ac), 0, 60);
    const cleanSpeed = Math.max(0, asInt(speed, character.speed));
    const cleanInit = asInt(initiative, character.initiative_bonus);
    const scores = Object.fromEntries(
      ABILITIES.map((ability) => [ability.key, clamp(asInt(abilities[ability.key], character.ability_scores[ability.key]), 1, 40)]),
    ) as Record<AbilityKey, number>;

    const next: Character = {
      ...character,
      name: cleanName,
      gender: gender.trim(),
      species: species.trim(),
      class_line: classLine.trim(),
      portrait_url: portraitUrl.trim() || null,
      level: cleanLevel,
      xp: Math.max(0, asInt(xp, 0)),
      xp_next: cleanLevel >= 20 ? XP_THRESHOLDS[19] : XP_THRESHOLDS[cleanLevel] ?? character.xp_next,
      max_hp: cleanMaxHp,
      current_hp: clamp(character.current_hp, 0, cleanMaxHp),
      ac: cleanAc,
      speed: cleanSpeed,
      initiative_bonus: cleanInit,
      proficiency_bonus: proficiencyBonus(cleanLevel),
      ruleset,
      ability_scores: scores,
      background: {
        ...character.background,
        species: species.trim() || character.background.species,
      },
    };
    next.subtitle = characterSubtitle(next);
    setError('');
    onSave(next);
  }

  return (
    <ModalShell eyebrow="Owner tools" title="Manage Character" icon={<Settings2 className="h-4 w-4" aria-hidden="true" />} onClose={onClose} maxWidth="lg">
      <form onSubmit={submit} noValidate>
        {error ? (
          <p role="alert" className="mb-4 rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2.5 text-sm text-crimson-ink">
            {error}
          </p>
        ) : null}

        <div className="space-y-4">
          <Section title="Identity">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input id="manage-name" label="Character name" value={name} onChange={setName} placeholder="Required" className="sm:col-span-2" />
              <Input id="manage-gender" label="Gender" value={gender} onChange={setGender} placeholder="e.g. male" />
              <Input id="manage-species" label="Species" value={species} onChange={setSpecies} placeholder="e.g. Goliath" />
              <Input id="manage-class" label="Class & level line" value={classLine} onChange={setClassLine} placeholder="e.g. Barbarian 3 / Warlock 1" className="sm:col-span-2" />
              <Input id="manage-portrait" label="Portrait image URL (optional)" value={portraitUrl} onChange={setPortraitUrl} placeholder="https://… or /sample-zuldrak.jpg" className="sm:col-span-2" />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/45">Leave the portrait blank to show initials. A portrait uploaded from the header (camera button) overrides this URL. The subtitle is built from gender, species, and class line.</p>
          </Section>

          <Section title="Level & Experience">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input id="manage-level" label="Level (1–20)" type="number" min={1} max={20} value={level} onChange={setLevel} />
              <Input id="manage-xp" label="Experience points" type="number" min={0} value={xp} onChange={setXp} />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/50" aria-live="polite">
              Proficiency Bonus <strong className="font-bold text-ink">+{previewPb}</strong> · Level {xpLevel} from XP alone
              {nextThreshold !== null ? ` · Level ${previewLevel + 1} at ${nextThreshold.toLocaleString()} XP` : ' · Maximum level'}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink/40">Saving recalculates Proficiency Bonus from the level and sets the next-level threshold.</p>
          </Section>

          <Section title="Ruleset">
            <div role="group" aria-label="Character ruleset" className="inline-flex rounded-md border border-crimson/25 bg-[#fbf6ec] p-0.5">
              {(['2024', '2014'] as const).map((option) => {
                const active = ruleset === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRuleset(option)}
                    aria-pressed={active}
                    className={`min-h-9 rounded px-4 text-[11px] font-extrabold uppercase tracking-[0.08em] transition-colors ${
                      active ? 'bg-crimson text-white shadow-sm' : 'text-ink/55 hover:bg-crimson-soft hover:text-crimson-dark'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/45">
              The compendium browser opens on this ruleset by default. 2024 uses SRD 5.2 and 2014 uses SRD 5.1. Only the owner can change it.
            </p>
          </Section>

          <Section title="Combat">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Input id="manage-maxhp" label="Max HP" type="number" min={0} value={maxHp} onChange={setMaxHp} />
              <Input id="manage-ac" label="Armor Class" type="number" min={0} max={60} value={ac} onChange={setAc} />
              <Input id="manage-speed" label="Speed (ft.)" type="number" min={0} value={speed} onChange={setSpeed} />
              <Input id="manage-init" label="Initiative misc." type="number" value={initiative} onChange={setInitiative} />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/45">Armor Class counts worn armor, shields, and AC features (for example Defense, Unarmored Defense, Draconic Resilience, and Iron Chin). Set a value here to override it. Initiative total = DEX modifier + Initiative misc. Current HP and Temp HP stay in the HP widget.</p>
          </Section>

          <Section title="Ability Scores">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {ABILITIES.map((ability) => (
                <div key={ability.key}>
                  <Input
                    id={`manage-ability-${ability.key}`}
                    label={ability.label}
                    type="number"
                    min={1}
                    max={40}
                    value={abilities[ability.key]}
                    onChange={(value) => setAbilities((previous) => ({ ...previous, [ability.key]: value }))}
                  />
                  <p className="mt-1 text-center text-[10px] font-semibold text-ink/45">
                    {formatMod(Math.floor((asInt(abilities[ability.key], 10) - 10) / 2))} modifier
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/45">Ability changes update saves, skills, passives, spell stats, and encumbrance right away.</p>
          </Section>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-4">
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
            <X className="h-4 w-4" aria-hidden="true" />
            Cancel
          </button>
          <button type="submit" className="btn btn-crimson min-h-10">
            <Check className="h-4 w-4" aria-hidden="true" />
            Save Character
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
