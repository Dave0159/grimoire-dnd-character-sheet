'use client';

import { useState } from 'react';
import { Settings2, Sparkles, Swords } from 'lucide-react';
import { actionHit, formatMod, ordinal, spellStats } from '@/lib/dnd';
import { combineBadges, remindersFor } from '@/lib/conditions';
import type { ActionCategory, ActionItem, Character, Feature, Mastery, Ruleset, Spell, Uses } from '@/lib/types';
import { FEATURE_CATEGORY_LABELS, ITEM_LABELS } from '@/lib/items';
import { ADBadge, EmptyHint, RulesText } from './SheetBits';
import { RulesetBadge } from './RulesetBits';
import type { TabProps } from './tabTypes';

type Filter = 'all' | ActionCategory;
type EntryKind = 'action' | 'spell' | 'feature';

interface ActionEntry {
  key: string;
  id: string;
  kind: EntryKind;
  name: string;
  category: ActionCategory;
  typeLabel: string;
  source: string;
  attack: string;
  range: string;
  damage: string;
  damageType: string;
  description: string;
  notes: string;
  mastery?: Mastery | null;
  uses?: Uses | null;
  tags: string[];
  ruleset?: Ruleset;
  /** Attack table only: an unequipped weapon, or a Pact of the Blade weapon. */
  equipped?: boolean;
  pactWeapon?: boolean;
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'attack', label: 'Attacks' },
  { key: 'action', label: 'Actions' },
  { key: 'bonus', label: 'Bonus Actions' },
  { key: 'reaction', label: 'Reactions' },
  { key: 'other', label: 'Other' },
  { key: 'limited', label: 'Limited Use' },
];

// Attacks are shown in the weapon table above the groups, so the "All" view lists only the other groups.
const CATEGORY_ORDER: ActionCategory[] = ['action', 'bonus', 'reaction', 'other', 'limited'];
const CATEGORY_HEADINGS: Record<ActionCategory, string> = {
  attack: 'Attacks',
  action: 'Actions',
  bonus: 'Bonus Actions',
  reaction: 'Reactions',
  other: 'Other Actions',
  limited: 'Limited Use',
};
const CATEGORY_SHORT: Record<ActionCategory, string> = {
  attack: 'Attack',
  action: 'Action',
  bonus: 'Bonus Action',
  reaction: 'Reaction',
  other: 'Other',
  limited: 'Limited Use',
};

function normName(value: string): string {
  return value.trim().toLowerCase();
}

function actionAttackLabel(action: ActionItem): string {
  const hit = actionHit(action);
  if (!hit || hit === '—') return '';
  return /^DC/i.test(hit) ? hit : `Attack ${hit}`;
}

function actionEntry(action: ActionItem): ActionEntry {
  return {
    key: `action:${action.id}`,
    id: action.id,
    kind: 'action',
    name: action.name,
    category: action.category,
    typeLabel: action.type || CATEGORY_SHORT[action.category],
    source: action.source,
    attack: actionAttackLabel(action),
    range: action.range,
    damage: action.damage,
    damageType: action.damageType,
    description: action.description || action.notes || '',
    notes: action.description ? action.notes : '',
    mastery: action.mastery,
    uses: action.uses,
    tags: action.tags,
    ruleset: action.ruleset,
    equipped: action.equipped,
    pactWeapon: Boolean(action.custom?.pactWeapon),
  };
}

function spellCategory(spell: Spell): ActionCategory | null {
  const time = spell.castingTime.trim().toLowerCase();
  if (/bonus action/.test(time)) return 'bonus';
  if (/reaction/.test(time)) return 'reaction';
  if (/\b1\s+action\b/.test(time) || time === 'action' || time === '1a') return 'action';
  return null;
}

function isSpellAttack(spell: Spell): boolean {
  return spell.roll === 'attack' || spell.attackBonus != null;
}

function spellAttackLabel(character: Character, spell: Spell): string {
  const stats = spellStats(character);
  if (spell.attackBonus != null) return `Attack ${formatMod(spell.attackBonus)}`;
  if (spell.saveDc != null) return `DC ${spell.saveDc}`;
  if (spell.roll === 'attack') return `Attack ${formatMod(stats.attack)}`;
  if (spell.roll === 'save') return `DC ${stats.dc}`;
  return '';
}

function spellEntry(character: Character, spell: Spell, category: ActionCategory): ActionEntry {
  const levelLabel = spell.level === 0 ? 'Cantrip' : `${ordinal(spell.level)} Level`;
  const details = [
    spell.castingTime,
    spell.duration,
    spell.concentration ? 'Concentration' : '',
    spell.ritual ? 'Ritual' : '',
    spell.components ? `Components ${spell.components}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    key: `spell:${spell.id}`,
    id: spell.id,
    kind: 'spell',
    name: spell.name,
    category,
    typeLabel: ['Spell', levelLabel, spell.school].filter(Boolean).join(' · '),
    source: spell.source,
    attack: spellAttackLabel(character, spell),
    range: spell.range,
    damage: spell.damage,
    damageType: spell.damageType,
    description: spell.description,
    notes: details,
    mastery: null,
    uses: null,
    tags: spell.tags,
    ruleset: spell.ruleset,
  };
}

function featureCategory(feature: Feature): ActionCategory | null {
  const tags = feature.tags.map((tag) => tag.toLowerCase());
  const text = feature.description.toLowerCase();
  if (tags.includes('bonus action') || /\bbonus action\b/.test(text)) return 'bonus';
  if (tags.includes('reaction') || /\breaction\b/.test(text)) return 'reaction';
  if (tags.includes('action')) return 'action';
  if (tags.includes('attack')) return 'attack';
  // Every other feature is listed under Other, like the play reference in the books.
  return 'other';
}

function featureEntry(feature: Feature, category: ActionCategory): ActionEntry {
  return {
    key: `feature:${feature.id}`,
    id: feature.id,
    kind: 'feature',
    name: feature.name,
    category,
    typeLabel: `Feature · ${FEATURE_CATEGORY_LABELS[feature.category]}`,
    source: feature.source,
    attack: '',
    range: '',
    damage: '',
    damageType: '',
    description: feature.description,
    notes: '',
    mastery: null,
    uses: feature.uses,
    tags: feature.tags,
  };
}

export function ActionsTab({ character, readOnly, reminders, onOpen, onManage, onChange }: TabProps) {
  const [filter, setFilter] = useState<Filter>('all');

  /** Set how many uses are left for a limited-use action or feature. */
  function setUsesUsed(entry: ActionEntry, used: number) {
    if (!entry.uses || readOnly) return;
    const nextUsed = Math.min(entry.uses.max, Math.max(0, used));
    if (entry.kind === 'feature') {
      void onChange((previous) => ({
        ...previous,
        features: previous.features.map((feature) =>
          feature.id === entry.id && feature.uses ? { ...feature, uses: { ...feature.uses, used: nextUsed } } : feature,
        ),
      }));
    } else if (entry.kind === 'action') {
      void onChange((previous) => ({
        ...previous,
        actions: previous.actions.map((action) =>
          action.id === entry.id && action.uses ? { ...action, uses: { ...action.uses, used: nextUsed } } : action,
        ),
      }));
    }
  }
  const attackBadge = combineBadges(null, remindersFor(reminders, 'attack'));
  const attacksPerAction = character.features.some((feature) => /extra attack/i.test(feature.name)) ? 2 : 1;

  const actionNames = new Set(character.actions.map((action) => normName(action.name)));
  const spellNames = new Set(character.spells.items.map((spell) => normName(spell.name)));

  // Attacks table: equipped weapons from Actions, plus spell attacks that are not listed there yet.
  const attackActions = character.actions.filter((action) => action.category === 'attack');
  const spellAttackEntries = character.spells.items.flatMap((spell) => {
    if (!isSpellAttack(spell) || actionNames.has(normName(spell.name))) return [];
    return [spellEntry(character, spell, 'attack')];
  });
  const attackRows: ActionEntry[] = [...attackActions.map(actionEntry), ...spellAttackEntries];

  // Group entries: non-attack actions, spells with an action time, and features.
  const spellEntries = character.spells.items.flatMap((spell) => {
    if (isSpellAttack(spell)) return [];
    const category = spellCategory(spell);
    if (!category || actionNames.has(normName(spell.name))) return [];
    return [spellEntry(character, spell, category)];
  });

  const featureEntries = character.features.flatMap((feature) => {
    const category = featureCategory(feature);
    const name = normName(feature.name);
    if (!category || actionNames.has(name) || spellNames.has(name)) return [];
    return [featureEntry(feature, category)];
  });

  const groupEntries = [
    ...character.actions.filter((action) => action.category !== 'attack').map(actionEntry),
    ...spellEntries,
    ...featureEntries,
  ];
  const totalEntries = attackRows.length + groupEntries.length;
  const entries = groupEntries.filter((entry) => {
    if (filter === 'all') return true;
    if (filter === 'limited') return entry.category === 'limited' || !!entry.uses;
    return entry.category === filter;
  });

  const groups =
    filter === 'attack'
      ? []
      : filter === 'all'
        ? CATEGORY_ORDER.map((category) => ({
            key: category,
            label: CATEGORY_HEADINGS[category],
            entries: entries.filter((entry) => entry.category === category),
          })).filter((group) => group.entries.length > 0)
        : [
            {
              key: filter,
              label: filter === 'limited' ? 'Limited Use' : CATEGORY_HEADINGS[filter],
              entries,
            },
          ];

  const showAttacks = filter === 'all' || filter === 'attack';
  const showGroups = filter !== 'attack';
  const nothingForFilter =
    filter === 'attack'
      ? attackRows.length === 0
      : filter === 'all'
        ? attackRows.length === 0 && entries.length === 0
        : entries.length === 0;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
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

      <div className="no-scrollbar -mx-1 mb-3 flex gap-3 overflow-x-auto border-b border-crimson/15 px-1" role="group" aria-label="Filter actions">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={`min-h-9 shrink-0 whitespace-nowrap border-b-2 px-0.5 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] transition-colors ${
              filter === item.key
                ? 'border-crimson text-crimson-dark'
                : 'border-transparent text-ink/50 hover:border-crimson/25 hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {showAttacks && attackRows.length > 0 ? (
        <section aria-label="Attacks" className="mb-4">
          <h3 className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-crimson-dark">
            Attacks
            <span className="font-semibold tracking-normal text-ink/35">({attackRows.length})</span>
            <span className="h-px flex-1 bg-crimson/15" aria-hidden="true" />
          </h3>
          <div className="mt-2 overflow-x-auto rounded-md border border-crimson/10">
            <table className="w-full min-w-[560px] table-fixed border-collapse text-left md:min-w-0">
              <caption className="sr-only">Weapons and spell attacks. Select a name to open details.</caption>
              <colgroup>
                <col className="w-[29%]" />
                <col className="w-[12%]" />
                <col className="w-[11%]" />
                <col className="w-[18%]" />
                <col className="w-[30%]" />
              </colgroup>
              <thead>
                <tr className="bg-[#fbf6ec]">
                  {['Attack', 'Range', 'Hit / DC', 'Damage', 'Notes'].map((heading) => (
                    <th key={heading} scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink/45">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-crimson/[0.08]">
                {attackRows.map((entry) => {
                  const Icon = entry.kind === 'spell' ? Sparkles : Swords;
                  return (
                    <tr
                      key={entry.key}
                      onClick={() => onOpen(entry.kind, entry.id)}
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
                                  onOpen(entry.kind, entry.id);
                                }}
                                className="break-words text-left font-display text-[13px] font-semibold leading-snug text-crimson-dark underline-offset-2 hover:underline"
                              >
                                {entry.name}
                              </button>
                              <RulesetBadge ruleset={entry.ruleset} />
                              {attackBadge ? <ADBadge badge={attackBadge} /> : null}
                            </div>
                            <p className="mt-0.5 break-words text-[10px] leading-snug text-ink/45">
                              {[entry.typeLabel || null, entry.equipped === false ? 'Unequipped' : null, entry.pactWeapon ? 'Pact Weapon' : null]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="break-words px-1.5 py-2 align-top text-[11px] leading-snug text-ink/70">{entry.range || '—'}</td>
                      <td className="whitespace-nowrap px-1.5 py-2 align-top text-xs font-extrabold text-ink">{entry.attack || '—'}</td>
                      <td className="px-1.5 py-2 align-top">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="whitespace-nowrap text-xs font-bold text-ink">{entry.damage || '—'}</span>
                          {entry.damage ? <Icon className="h-3 w-3 shrink-0 text-ink/35" aria-hidden="true" /> : null}
                        </div>
                        {entry.damageType ? <p className="mt-0.5 break-words text-[10px] leading-snug text-ink/45">{entry.damageType}</p> : null}
                      </td>
                      <td className="px-1.5 py-2 align-top">
                        <p className="line-clamp-3 break-words text-[11px] leading-snug text-ink/60">{entry.notes || entry.description || '—'}</p>
                        {entry.mastery ? (
                          <p className="mt-1 break-words text-[10px] leading-snug text-ink/50">
                            <strong className="font-semibold text-ink/65">Mastery:</strong> {entry.mastery.name}
                          </p>
                        ) : null}
                        {entry.uses ? (
                          <span className="mt-1 inline-block text-[10px] font-bold text-crimson-dark">
                            {Math.max(0, entry.uses.max - entry.uses.used)} / {entry.uses.max} uses
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {nothingForFilter ? (
        <EmptyHint>
          {totalEntries === 0
            ? readOnly
              ? 'No actions are listed on this sheet.'
              : 'No actions yet. Use Manage Custom to add a weapon attack, spell attack, or custom action.'
            : filter === 'attack'
              ? 'No attacks yet. Equip a weapon in Inventory, or add a spell attack.'
              : 'No actions match this filter.'}
        </EmptyHint>
      ) : null}

      {showGroups && groups.length > 0 ? (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <h3 className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-crimson-dark">
                {group.label}
                <span className="font-semibold tracking-normal text-ink/35">({group.entries.length})</span>
                <span className="h-px flex-1 bg-crimson/15" aria-hidden="true" />
              </h3>

              <ul className="mt-2 space-y-2">
                {group.entries.map((entry) => {
                  const Icon = entry.kind === 'spell' ? Sparkles : Swords;
                  const showBadge = entry.kind === 'action' && entry.category === 'attack' && attackBadge;
                  const remaining = entry.uses ? Math.max(0, entry.uses.max - entry.uses.used) : 0;
                  return (
                    <li key={entry.key}>
                      <article
                        onClick={() => onOpen(entry.kind, entry.id)}
                        className="cursor-pointer rounded-lg border border-crimson/12 bg-white/75 px-3 py-3 transition-colors hover:border-crimson/35 hover:bg-crimson-soft/20"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                          <div className="min-w-0 flex-1 basis-48">
                            <div className="flex items-start gap-1.5">
                              <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson-dark" aria-hidden="true" />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      onOpen(entry.kind, entry.id);
                                    }}
                                    className="break-words text-left font-display text-[15px] font-semibold leading-snug text-crimson-dark underline-offset-2 hover:underline"
                                  >
                                    {entry.name}
                                  </button>
                                  <RulesetBadge ruleset={entry.ruleset} />
                                  {showBadge ? <ADBadge badge={attackBadge} /> : null}
                                  {filter === 'limited' ? (
                                    <span className="chip border-stone-200 bg-stone-50 !px-1.5 !py-0 !text-[8px] !tracking-[0.06em] text-ink/55">
                                      {CATEGORY_SHORT[entry.category]}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 break-words text-[10px] leading-snug text-ink/45">
                                  {[entry.typeLabel, entry.source].filter(Boolean).join(' · ') || '—'}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {entry.range ? (
                              <span className="rounded border border-crimson/15 bg-[#fbf6ec] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-ink/65">
                                Range {entry.range}
                              </span>
                            ) : null}
                            {entry.attack ? (
                              <span className="rounded border border-crimson/15 bg-[#fbf6ec] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.06em] text-ink">
                                {entry.attack}
                              </span>
                            ) : null}
                            {entry.damage ? (
                              <span className="rounded border border-crimson/15 bg-[#fbf6ec] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-ink/65">
                                {entry.damage}
                                {entry.damageType ? ` ${entry.damageType}` : ''}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {entry.description ? <RulesText text={entry.description} className="mt-2 !text-[12.5px]" /> : null}

                        {entry.mastery ? (
                          <p className="mt-2 text-[11px] leading-relaxed text-ink/65">
                            <strong className="font-semibold text-ink">{entry.mastery.name}:</strong> {entry.mastery.description}
                          </p>
                        ) : null}

                        {entry.notes && entry.notes !== entry.description ? (
                          <p className="mt-2 break-words text-[10px] leading-relaxed text-ink/50">{entry.notes}</p>
                        ) : null}

                        {entry.uses ? (
                          <div
                            className="mt-2 flex flex-wrap items-center gap-2"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div
                              className="flex items-center gap-1"
                              role="group"
                              aria-label={`${entry.name} uses left`}
                            >
                              {Array.from({ length: entry.uses.max }, (_, index) => {
                                const available = index < remaining;
                                return (
                                  <button
                                    key={index}
                                    type="button"
                                    disabled={readOnly}
                                    aria-label={`${available ? 'Use' : 'Restore'} charge ${index + 1} of ${entry.uses!.max}`}
                                    aria-pressed={available}
                                    title={available ? 'Spend this use' : 'Mark this use as available'}
                                    onClick={() =>
                                      setUsesUsed(entry, available ? entry.uses!.max - index : entry.uses!.max - (index + 1))
                                    }
                                    className={`h-4 w-4 rounded-sm border transition-colors disabled:cursor-default ${
                                      available
                                        ? 'border-crimson bg-crimson hover:bg-crimson-dark'
                                        : 'border-stone-400 bg-white hover:border-crimson/60'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                            <span className="text-[10px] font-bold text-crimson-dark">
                              {remaining} / {entry.uses.max} · {entry.uses.recharge === 'short' ? 'Short Rest' : 'Long Rest'}
                            </span>
                          </div>
                        ) : null}
                      </article>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
