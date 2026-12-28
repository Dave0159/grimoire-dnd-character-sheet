'use client';

import { useState } from 'react';
import { Settings2, Sparkles, Swords } from 'lucide-react';
import { actionHit } from '@/lib/dnd';
import { combineBadges, remindersFor } from '@/lib/conditions';
import type { ActionCategory } from '@/lib/types';
import { ITEM_LABELS } from '@/lib/items';
import { ADBadge, EmptyHint } from './SheetBits';
import type { TabProps } from './tabTypes';

type Filter = 'all' | ActionCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'attack', label: 'Attack' },
  { key: 'action', label: 'Action' },
  { key: 'bonus', label: 'Bonus Action' },
  { key: 'reaction', label: 'Reaction' },
  { key: 'other', label: 'Other' },
  { key: 'limited', label: 'Limited Use' },
];

export function ActionsTab({ character, readOnly, reminders, onOpen, onManage }: TabProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const attackBadge = combineBadges(null, remindersFor(reminders, 'attack'));
  const actions = character.actions.filter((action) => {
    if (filter === 'all') return true;
    if (filter === 'limited') return action.category === 'limited' || !!action.uses;
    return action.category === filter;
  });
  const attacksPerAction = character.features.some((feature) => /extra attack/i.test(feature.name)) ? 2 : 1;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-crimson-dark">
          Actions
          <span className="ml-1.5 font-medium normal-case tracking-normal text-ink/45">· Attacks per Action: {attacksPerAction}</span>
        </p>
        {!readOnly ? (
          <button type="button" onClick={() => onManage('action')} className="btn btn-outline btn-sm min-h-8 px-2.5">
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            {ITEM_LABELS.action.manage}
          </button>
        ) : null}
      </div>

      <div className="no-scrollbar -mx-1 mb-1 flex gap-1.5 overflow-x-auto px-1 pb-2" role="group" aria-label="Filter actions">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={`min-h-8 shrink-0 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
              filter === item.key
                ? 'border-crimson bg-crimson text-white'
                : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {actions.length === 0 ? (
        <EmptyHint>
          {character.actions.length === 0
            ? readOnly
              ? 'No actions are listed on this sheet.'
              : 'No actions yet. Use Manage Custom to add a weapon attack, spell attack, or custom action.'
            : 'No actions match this filter.'}
        </EmptyHint>
      ) : (
        <div className="overflow-x-auto rounded-md border border-crimson/10">
          <table className="w-full min-w-[560px] table-fixed border-collapse text-left md:min-w-0">
            <caption className="sr-only">Actions and attacks. Select a name to open details.</caption>
            <colgroup>
              <col className="w-[29%]" />
              <col className="w-[12%]" />
              <col className="w-[11%]" />
              <col className="w-[18%]" />
              <col className="w-[30%]" />
            </colgroup>
            <thead>
              <tr className="bg-[#fbf6ec]">
                <th scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">Attack</th>
                <th scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">Range</th>
                <th scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">Hit / DC</th>
                <th scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">Damage</th>
                <th scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-crimson/[0.08]">
              {actions.map((action) => {
                const isSpellAttack = /spell/i.test(action.type) || action.tags.some((tag) => /cantrip|spell/i.test(tag));
                const Icon = isSpellAttack ? Sparkles : Swords;
                const showBadge = action.category === 'attack' && attackBadge;
                return (
                  <tr
                    key={action.id}
                    onClick={() => onOpen('action', action.id)}
                    className="cursor-pointer align-top transition-colors hover:bg-crimson-soft/40"
                  >
                    <td className="px-1.5 py-2 align-top">
                      <div className="flex items-start gap-1.5">
                        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson-dark" aria-hidden="true" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onOpen('action', action.id);
                              }}
                              className="break-words text-left font-display text-[13px] font-semibold leading-snug text-crimson-dark underline-offset-2 hover:underline"
                            >
                              {action.name}
                            </button>
                            {showBadge ? <ADBadge badge={attackBadge} /> : null}
                          </div>
                          <p className="mt-0.5 break-words text-[10px] leading-snug text-ink/45">
                            {[action.type || null, action.equipped ? null : 'Unequipped', action.custom?.pactWeapon ? 'Pact Weapon' : null]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="break-words px-1.5 py-2 align-top text-[11px] leading-snug text-ink/70">{action.range || '—'}</td>
                    <td className="whitespace-nowrap px-1.5 py-2 align-top text-xs font-extrabold text-ink">{actionHit(action)}</td>
                    <td className="px-1.5 py-2 align-top">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="whitespace-nowrap text-xs font-bold text-ink">{action.damage || '—'}</span>
                        {action.damage ? <Icon className="h-3 w-3 shrink-0 text-ink/35" aria-hidden="true" /> : null}
                      </div>
                      {action.damageType ? <p className="mt-0.5 break-words text-[10px] leading-snug text-ink/45">{action.damageType}</p> : null}
                    </td>
                    <td className="px-1.5 py-2 align-top">
                      <p className="line-clamp-3 break-words text-[11px] leading-snug text-ink/60">{action.notes || action.description || '—'}</p>
                      {action.uses ? (
                        <span className="mt-1 inline-block text-[10px] font-bold text-crimson-dark">
                          {Math.max(0, action.uses.max - action.uses.used)} / {action.uses.max} uses
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
