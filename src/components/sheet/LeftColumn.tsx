'use client';

import { ABILITIES, formatMod, passiveScore, saveTotal } from '@/lib/dnd';
import { combineBadges, remindersFor } from '@/lib/conditions';
import type { AbilityKey, Character, Reminder } from '@/lib/types';
import { ADBadge, CardTitle } from './SheetBits';

interface Props {
  character: Character;
  reminders: Reminder[];
  readOnly: boolean;
  onToggleSaveProf: (key: AbilityKey) => void;
  onCycleSaveAd: (key: AbilityKey) => void;
}

function ValueOrDash({ value }: { value: string }) {
  const text = value.trim();
  return <span className={text && text !== '—' ? 'text-ink/75' : 'text-ink/35'}>{text || '—'}</span>;
}

export function LeftColumn({ character, reminders, readOnly, onToggleSaveProf, onCycleSaveAd }: Props) {
  const saveReminders = reminders.filter((reminder) => reminder.scope === 'save');
  const uniqueSaveReminders = [...new Set(saveReminders.map((reminder) => reminder.reason))];
  const saveNotes = ABILITIES.filter((ability) => (character.saving_throws[ability.key].note ?? '').trim());

  const senses: { key: 'perception' | 'investigation' | 'insight'; label: string }[] = [
    { key: 'perception', label: 'Perception' },
    { key: 'investigation', label: 'Investigation' },
    { key: 'insight', label: 'Insight' },
  ];

  return (
    <div className="space-y-4">
      <section className="ornate" aria-label="Saving Throws">
        <div className="ornate-inner p-3.5 sm:p-4">
          <CardTitle>Saving Throws</CardTitle>
          <div className="space-y-0.5">
            {ABILITIES.map((ability) => {
              const entry = character.saving_throws[ability.key];
              const manual = entry.ad ? { label: entry.ad, title: `${ability.label} saving throw` } : null;
              const badge = combineBadges(entry.ad, remindersFor(reminders, 'save', ability.key));
              const label = `${ability.label} saving throw`;
              return (
                <div key={ability.key} className="flex min-h-8 items-center gap-1.5 rounded-md px-0.5 hover:bg-crimson-soft/25">
                  {readOnly ? (
                    <span
                      role="img"
                      aria-label={`${ability.label} saving throw proficiency: ${entry.proficient ? 'proficient' : 'not proficient'}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center"
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${entry.proficient ? 'bg-crimson' : 'border border-stone-400 bg-white'}`} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleSaveProf(ability.key)}
                      aria-pressed={entry.proficient}
                      aria-label={`${ability.label} saving throw proficiency`}
                      title={entry.proficient ? 'Proficient. Click to remove proficiency.' : 'Not proficient. Click to add proficiency.'}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-crimson-soft"
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${entry.proficient ? 'bg-crimson' : 'border border-stone-400 bg-white'}`} />
                    </button>
                  )}
                  <span className="min-w-9 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink/80">{ability.key.toUpperCase()}</span>

                  {readOnly ? (
                    <ADBadge badge={badge} />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCycleSaveAd(ability.key)}
                      aria-label={
                        manual
                          ? `${ability.label} saving throw manual ${manual.label === 'A' ? 'Advantage' : 'Disadvantage'}. Click to cycle.`
                          : `Set manual Advantage or Disadvantage for ${ability.label} saving throws`
                      }
                      title={
                        badge
                          ? `${badge.title}${manual ? ' Click to cycle manual A/D.' : ''}`
                          : 'Tap to set a manual A/D badge for this save.'
                      }
                      className="flex h-6 min-w-6 items-center justify-center rounded-full transition-colors hover:bg-white"
                    >
                      {badge ? (
                        <ADBadge badge={badge} />
                      ) : (
                        <span className="text-[8px] font-extrabold uppercase tracking-tight text-ink/20 group-hover:text-crimson">AD</span>
                      )}
                    </button>
                  )}

                  <span className="ml-auto text-sm font-extrabold tabular-nums text-ink" title={entry.bonusOverride != null ? 'Overridden bonus' : 'Calculated bonus'}>
                    {formatMod(saveTotal(character, ability.key))}
                  </span>
                </div>
              );
            })}
          </div>

          {saveNotes.length > 0 ? (
            <div className="mt-2.5 space-y-1.5 border-t border-crimson/10 pt-2.5">
              {saveNotes.map((ability) => {
                const entry = character.saving_throws[ability.key];
                return (
                  <p key={ability.key} className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink/60">
                    {entry.ad ? <ADBadge badge={{ label: entry.ad, title: `${ability.label} saving throw` }} className="mt-0.5" /> : null}
                    <span>
                      <strong className="font-bold text-ink/75">{ability.key.toUpperCase()}:</strong> {entry.note}
                    </span>
                  </p>
                );
              })}
            </div>
          ) : null}

          {uniqueSaveReminders.length > 0 ? (
            <div className="mt-2.5 space-y-1 rounded-md border border-crimson/10 bg-crimson-soft/35 px-2.5 py-2">
              {uniqueSaveReminders.map((reason) => (
                <p key={reason} className="text-[10px] leading-relaxed text-ink/60">
                  {reason}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="ornate" aria-label="Senses">
        <div className="ornate-inner p-3.5 sm:p-4">
          <CardTitle>Senses</CardTitle>
          <div className="space-y-2">
            {senses.map((sense) => (
              <div key={sense.key} className="flex items-center gap-2.5">
                <span className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full border border-crimson/35 bg-white px-2 text-sm font-extrabold text-ink">
                  {passiveScore(character, sense.key)}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink/70">Passive {sense.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-crimson/10 pt-2.5">
            <p className="sheet-label">Additional Sense Types</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/75">
              <ValueOrDash value={character.senses.extras} />
            </p>
          </div>
        </div>
      </section>

      <section className="ornate" aria-label="Proficiencies and Training">
        <div className="ornate-inner p-3.5 sm:p-4">
          <CardTitle>Proficiencies &amp; Training</CardTitle>
          <dl className="divide-y divide-crimson/10">
            {(
              [
                ['Armor', character.proficiencies.armor],
                ['Weapons', character.proficiencies.weapons],
                ['Tools', character.proficiencies.tools],
                ['Languages', character.proficiencies.languages],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="py-2 first:pt-0 last:pb-0">
                <dt className="sheet-label">{label}</dt>
                <dd className="mt-1 text-sm leading-relaxed">
                  <ValueOrDash value={value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
