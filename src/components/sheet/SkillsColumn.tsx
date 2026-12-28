'use client';

import { SKILLS, formatMod, skillTotal } from '@/lib/dnd';
import { combineBadges, remindersFor } from '@/lib/conditions';
import type { Character, Reminder, SkillKey } from '@/lib/types';
import { ADBadge, CardTitle } from './SheetBits';

interface Props {
  character: Character;
  reminders: Reminder[];
  readOnly: boolean;
  onCycleSkillProf: (id: SkillKey) => void;
  onCycleSkillAd: (id: SkillKey) => void;
}

function profLabel(entry: Character['skills'][SkillKey]): string {
  if (entry.expertise) return 'Expertise';
  return entry.proficient ? 'Proficient' : 'Not proficient';
}

export function SkillsColumn({ character, reminders, readOnly, onCycleSkillProf, onCycleSkillAd }: Props) {
  const skillReminders = reminders.filter((reminder) => reminder.scope === 'skill');
  const uniqueReasons = [...new Set(skillReminders.map((reminder) => reminder.reason))];

  return (
    <section className="ornate h-full" aria-label="Skills">
      <div className="ornate-inner flex h-full flex-col p-3.5 sm:p-4">
        <CardTitle>Skills</CardTitle>

        <div
          className="mb-1 grid grid-cols-[28px_34px_minmax(0,1fr)_26px_34px] items-center gap-1 px-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-ink/40"
          aria-hidden="true"
        >
          <span className="text-center">Prof</span>
          <span>Mod</span>
          <span>Skill</span>
          <span />
          <span className="text-right">Bonus</span>
        </div>

        <div className="divide-y divide-crimson/[0.07]">
          {SKILLS.map((skill) => {
            const entry = character.skills[skill.id];
            const total = skillTotal(character, skill.id);
            const manual = entry.ad ? { label: entry.ad, title: `${skill.name}` } : null;
            const badge = combineBadges(entry.ad, remindersFor(reminders, 'skill'));
            const state = profLabel(entry);

            return (
              <div key={skill.id} className="grid min-h-8 grid-cols-[28px_34px_minmax(0,1fr)_26px_34px] items-center gap-1 rounded-md px-0.5 hover:bg-crimson-soft/25">
                {readOnly ? (
                  <span role="img" aria-label={`${skill.name}: ${state}`} className="flex h-7 w-7 items-center justify-center">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        entry.expertise ? 'bg-crimson ring-2 ring-crimson/25 ring-offset-1' : entry.proficient ? 'bg-crimson' : 'border border-stone-400 bg-white'
                      }`}
                    />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCycleSkillProf(skill.id)}
                    aria-label={`${skill.name} proficiency: ${state}. Activate to change.`}
                    title={`${state}. Click to cycle: none → proficient → expertise.`}
                    className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-crimson-soft"
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        entry.expertise ? 'bg-crimson ring-2 ring-crimson/25 ring-offset-1' : entry.proficient ? 'bg-crimson' : 'border border-stone-400 bg-white'
                      }`}
                    />
                  </button>
                )}

                <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-ink/45" title={`${skill.name} uses ${skill.ability.toUpperCase()}`}>
                  {skill.ability.toUpperCase()}
                </span>

                <span className="truncate text-[13px] font-medium text-ink" title={skill.name}>
                  {skill.name}
                </span>

                {readOnly ? (
                  <span className="flex h-6 w-6 items-center justify-center">
                    <ADBadge badge={badge} />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCycleSkillAd(skill.id)}
                    aria-label={
                      manual
                        ? `${skill.name} manual ${manual.label === 'A' ? 'Advantage' : 'Disadvantage'}. Activate to cycle.`
                        : `Set manual Advantage or Disadvantage for ${skill.name}`
                    }
                    title={badge ? `${badge.title}${manual ? ' Click to cycle manual A/D.' : ''}` : 'Tap to set a manual A/D badge for this skill.'}
                    className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-white"
                  >
                    {badge ? <ADBadge badge={badge} /> : <span className="text-[8px] font-extrabold uppercase tracking-tight text-ink/20">AD</span>}
                  </button>
                )}

                <span
                  className="text-right text-sm font-extrabold tabular-nums text-ink"
                  title={entry.bonusOverride != null ? 'Overridden bonus' : 'Calculated bonus'}
                >
                  {formatMod(total)}
                </span>
              </div>
            );
          })}
        </div>

        {uniqueReasons.length > 0 ? (
          <div className="mt-3 space-y-1 border-t border-crimson/10 pt-2.5" aria-label="Skill rule reminders from active conditions">
            <p className="sheet-label">Condition Reminders</p>
            {uniqueReasons.map((reason) => (
              <p key={reason} className="text-[10px] leading-relaxed text-ink/60">
                {reason}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-3 border-t border-crimson/10 pt-2.5 text-[10px] leading-relaxed text-ink/40">
            Hover or tap an A/D badge for the rule. Double proficiency is shown with a ring around the dot.
          </p>
        )}
      </div>
    </section>
  );
}
