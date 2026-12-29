'use client';

import { AlertTriangle, Plus } from 'lucide-react';
import { formatMod, initiativeTotal } from '@/lib/dnd';
import { combineBadges, conditionDisplayName, conditionSummary, remindersFor } from '@/lib/conditions';
import type { Character, ConditionAnchor, Reminder } from '@/lib/types';
import { ADBadge } from './SheetBits';
import { RulesetBadge } from './RulesetBits';

interface Props {
  character: Character;
  reminders: Reminder[];
  readOnly: boolean;
  onOpenConditions: (anchor: ConditionAnchor) => void;
  onOpenCondition: (id: string) => void;
}

const HEX_CLIP = 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)';
const SHIELD_CLIP = 'polygon(50% 0%, 100% 13%, 94% 64%, 50% 100%, 6% 64%, 0% 13%)';

const DEFENSES: { label: string; key: 'resistances' | 'immunities' | 'vulnerabilities' }[] = [
  { label: 'Resistances', key: 'resistances' },
  { label: 'Immunities', key: 'immunities' },
  { label: 'Vulnerabilities', key: 'vulnerabilities' },
];

export function CombatStrip({ character, reminders, readOnly, onOpenConditions, onOpenCondition }: Props) {
  const initiative = initiativeTotal(character);
  const initiativeBadge = combineBadges(null, remindersFor(reminders, 'initiative'));

  function openConditions(event: React.MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(344, window.innerWidth - 24);
    // Keep the whole popover on screen so its internal scroll reaches the custom form.
    const maxHeight = Math.max(260, Math.min(680, window.innerHeight - 24));
    const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
    const top = Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - maxHeight - 12));
    onOpenConditions({ top, left, width, maxHeight });
  }

  return (
    <section aria-label="Combat overview" className="grid grid-cols-2 gap-3 sm:grid-cols-[96px_96px_minmax(0,1fr)]">
      <div className="ornate ornate-sm">
        <div className="ornate-inner flex h-full flex-col items-center px-1.5 py-2.5 text-center">
          <h2 className="section-title !text-[9px] !tracking-[0.14em]">Initiative</h2>
          <div className="mt-2 bg-crimson p-[2px]" style={{ clipPath: HEX_CLIP }} aria-label={`Initiative bonus ${formatMod(initiative)}`}>
            <div className="flex h-[58px] w-[58px] flex-col items-center justify-center bg-[#fffdf8]" style={{ clipPath: HEX_CLIP }}>
              <span className="text-xl font-extrabold leading-none tracking-tight text-ink">{formatMod(initiative)}</span>
              {initiativeBadge ? <ADBadge badge={initiativeBadge} className="mt-1 !h-4 !min-w-4 !text-[8px]" /> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="ornate ornate-sm">
        <div className="ornate-inner flex h-full flex-col items-center px-1.5 py-2.5 text-center">
          <h2 className="section-title !text-[9px] !tracking-[0.14em]">Armor Class</h2>
          <div className="mt-1.5 bg-crimson p-[2px]" style={{ clipPath: SHIELD_CLIP }} aria-label={`Armor Class ${character.ac}`}>
            <div className="flex h-[64px] w-[58px] flex-col items-center justify-center bg-[#fffdf8] pb-1" style={{ clipPath: SHIELD_CLIP }}>
              <span className="text-2xl font-extrabold leading-none tracking-tight text-ink">{character.ac}</span>
              <span className="mt-0.5 text-[7px] font-bold uppercase tracking-[0.12em] text-ink/45">Class</span>
            </div>
          </div>
        </div>
      </div>

      <div className="ornate ornate-sm col-span-2 sm:col-span-1">
        <div className="ornate-inner h-full px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title !text-[9px] !tracking-[0.14em]">Defenses &amp; Conditions</h2>
            {readOnly ? (
              <span className="text-[10px] font-medium italic text-ink/40">View only</span>
            ) : (
              <button type="button" onClick={openConditions} className="btn btn-outline btn-sm min-h-8 border-dashed border-crimson/35 px-2.5 text-[10px]">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Conditions
              </button>
            )}
          </div>

          <table className="mt-2 w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Defenses and active conditions</caption>
            <tbody className="divide-y divide-crimson/[0.08]">
              {DEFENSES.map((defense) => {
                const value = character.defenses[defense.key].trim();
                return (
                  <tr key={defense.key}>
                    <th scope="row" className="w-[88px] py-1 pr-2 align-top text-[9px] font-bold uppercase tracking-[0.1em] text-ink/40">
                      {defense.label}
                    </th>
                    <td className={`break-words py-1 pl-2 align-top text-[11px] leading-snug ${value && value !== '—' ? 'text-ink/75' : 'text-ink/35'}`}>
                      {value || '—'}
                    </td>
                  </tr>
                );
              })}
              <tr>
                <th scope="row" className="py-1.5 pr-2 align-top text-[9px] font-bold uppercase tracking-[0.1em] text-ink/40">
                  Conditions
                </th>
                <td className="py-1.5 pl-2 align-top">
                  {character.conditions.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5" aria-label="Active conditions">
                      {character.conditions.map((condition) => (
                        <button
                          key={condition.id}
                          type="button"
                          onClick={() => onOpenCondition(condition.id)}
                          title={`${conditionSummary(condition)} Click for full rules.`}
                          className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-crimson-dark bg-crimson px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-white shadow-sm transition-colors hover:bg-crimson-dark"
                        >
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {conditionDisplayName(condition)}
                          <RulesetBadge ruleset={condition.ruleset} tone="inverse" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] leading-snug text-ink/45">
                      {readOnly ? 'No active conditions.' : 'No active conditions. Add one to track its effects and roll reminders.'}
                    </p>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
