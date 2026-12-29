'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpenText,
  Check,
  Minus,
  Package,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import { actionHit, clamp, formatMod, ordinal, spellStats } from '@/lib/dnd';
import {
  conditionEffects,
  conditionSummary,
} from '@/lib/conditions';
import type { Character, DrawerData } from '@/lib/types';
import {
  ACTION_CATEGORY_LABELS,
  FEATURE_CATEGORY_LABELS,
  INVENTORY_CATEGORY_LABELS,
} from '@/lib/items';
import { conditionEffectText, modifierText, scalingText } from '@/lib/spell-library';
import { RulesText } from './SheetBits';

interface Props {
  data: DrawerData;
  character: Character;
  readOnly: boolean;
  onClose: () => void;
  onEdit: () => void;
  onEquip: () => void;
  onCustomize: (option: string) => void;
  onMove: (value: string) => void;
  onDelete: () => void;
  onConditionLevel: (level: number) => void;
}

function StatGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-md border border-crimson/10 bg-[#fbf6ec] px-2.5 py-2">
          <dt className="sheet-label">{item.label}</dt>
          <dd className="mt-0.5 whitespace-pre-line break-words text-sm font-semibold leading-snug text-ink">{item.value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="section-title">{title}</h3>
      <div className="ink-rule mt-1" />
      <div className="mt-2">{children}</div>
    </section>
  );
}

function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span key={tag} className="chip border-crimson/20 bg-[#fbf6ec] text-ink/60">
          {tag}
        </span>
      ))}
    </div>
  );
}

function EffectItem({ effect }: { effect: string }) {
  const match = effect.match(/^([^.]{2,60}\.)\s*(.*)$/s);
  if (!match) return <RulesText text={effect} />;
  return (
    <div className="text-sm leading-relaxed text-ink/75">
      <strong className="font-semibold text-ink">{match[1]}</strong>{' '}
      {match[2] ? <RulesText text={match[2]} className="inline [&>p]:inline" /> : null}
    </div>
  );
}

function emptyToDash(value: string): string {
  return value.trim() || '—';
}

export function DetailDrawer({
  data,
  character,
  readOnly,
  onClose,
  onEdit,
  onEquip,
  onCustomize,
  onMove,
  onDelete,
  onConditionLevel,
}: Props) {
  const [mounted, setMounted] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
    // Mount-only: the drawer remounts per selected item (keyed by the parent).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) return null;

  let icon: ReactNode = <Swords className="h-5 w-5" aria-hidden="true" />;
  let eyebrow = '';
  let title = '';
  let subtitle = '';
  let tags: string[] = [];
  let customizeOptions: { value: string; label: string }[] = [];
  let moveOptions: { value: string; label: string }[] = [];
  let currentMove = '';
  let canEquip = false;
  let equipLabel = '';
  let canEdit = !readOnly;
  let content: ReactNode = null;
  let footerNote = '';

  if (data.kind === 'action') {
    const item = data.item;
    const isSpell = /spell/i.test(item.type) || item.tags.some((tag) => /cantrip|spell/i.test(tag));
    icon = isSpell ? <Sparkles className="h-5 w-5" aria-hidden="true" /> : <Swords className="h-5 w-5" aria-hidden="true" />;
    eyebrow = `${ACTION_CATEGORY_LABELS[item.category]} · ${item.equipped ? 'Equipped' : 'Unequipped'}`;
    title = item.name;
    subtitle = item.type || ACTION_CATEGORY_LABELS[item.category];
    tags = [...(item.ruleset ? [item.ruleset] : []), ...item.tags, ...(item.custom?.pactWeapon ? ['Pact Weapon'] : []), ...(item.bonusOverride != null ? ['Custom hit bonus'] : [])];
    customizeOptions = [
      { value: 'pact-weapon', label: item.custom?.pactWeapon ? 'Release Pact Weapon bond' : 'Pact Weapon: bind this weapon' },
      { value: 'bonus-1', label: 'Override hit bonus: +1' },
      { value: 'bonus-3', label: 'Override hit bonus: +3' },
      ...(item.bonusOverride != null ? [{ value: 'bonus-clear', label: 'Clear hit bonus override' }] : []),
    ];
    moveOptions = Object.entries(ACTION_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
    currentMove = item.category;
    canEquip = true;
    equipLabel = item.equipped ? 'Unequip' : 'Equip';
    content = (
      <>
        <StatGrid
          items={[
            { label: 'Range', value: emptyToDash(item.range) },
            { label: 'Hit / DC', value: actionHit(item) },
            { label: 'Damage', value: [item.damage, item.damageType].filter(Boolean).join(' ') || '—' },
            { label: 'Attack Type', value: emptyToDash(item.type) },
            ...(item.uses
              ? [{ label: 'Uses Remaining', value: `${Math.max(0, item.uses.max - item.uses.used)} / ${item.uses.max} · ${item.uses.recharge === 'short' ? 'Short Rest' : 'Long Rest'}` }]
              : []),
          ]}
        />
        {item.custom?.pactWeapon ? (
          <div className="rounded-lg border border-crimson/20 bg-crimson-soft/50 px-3 py-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-crimson-dark">Pact Weapon</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">
              This weapon is bound to you through your Pact Magic. While you hold it, you can’t be disarmed of it unless you have the Incapacitated condition. You can bond with it again on a Short or Long Rest.
            </p>
          </div>
        ) : null}
        {item.description ? (
          <Block title="Description">
            <RulesText text={item.description} />
          </Block>
        ) : null}
        {item.properties.length > 0 ? (
          <Block title="Properties">
            <div className="flex flex-wrap gap-1.5">
              {item.properties.map((property) => (
                <span key={property} className="chip border-crimson/25 bg-white text-crimson-dark">{property}</span>
              ))}
            </div>
          </Block>
        ) : null}
        {item.mastery ? (
          <section className="rounded-lg border border-crimson/20 bg-gradient-to-b from-crimson-soft/70 to-[#fffaf4] px-3.5 py-3">
            <div className="flex items-start gap-2">
              <Star className="mt-0.5 h-4 w-4 shrink-0 text-crimson-dark" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-ink">Mastery: {item.mastery.name}</h3>
                <RulesText text={item.mastery.description} className="mt-1.5" />
              </div>
            </div>
          </section>
        ) : null}
        {item.notes ? (
          <Block title="Notes">
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink/70">{item.notes}</p>
          </Block>
        ) : null}
      </>
    );
    footerNote = item.source ? `Source: ${item.source}` : '';
  } else if (data.kind === 'spell') {
    const item = data.item;
    const stats = spellStats(character);
    const hitDc =
      item.attackBonus != null
        ? formatMod(item.attackBonus)
        : item.saveDc != null
          ? `DC ${item.saveDc}`
          : item.roll === 'attack'
            ? formatMod(stats.attack)
            : item.roll === 'save'
              ? `DC ${stats.dc}`
              : '—';
    icon = <Sparkles className="h-5 w-5" aria-hidden="true" />;
    eyebrow = item.level === 0 ? 'Cantrip' : `${ordinal(item.level)}-level spell`;
    title = item.name;
    subtitle = [item.school || null, item.source || null].filter(Boolean).join(' · ') || 'Spell';
    tags = [
      ...(item.ruleset ? [item.ruleset] : []),
      ...item.tags,
      ...(item.concentration ? ['Concentration'] : []),
      ...(item.ritual ? ['Ritual'] : []),
      ...(item.freeCast ? ['Free Cast'] : []),
    ];
    if (!readOnly) {
      customizeOptions = [{ value: 'free-cast', label: item.freeCast ? 'Require a spell slot again' : 'Cast without a spell slot (CAST)' }];
    }
    moveOptions = Array.from({ length: 10 }, (_, level) => ({
      value: String(level),
      label: level === 0 ? 'Cantrip' : `${ordinal(level)} level`,
    }));
    currentMove = String(item.level);
    content = (
      <>
        <StatGrid
          items={[
            { label: 'Casting Time', value: emptyToDash(item.castingTime) },
            { label: 'Range', value: emptyToDash(item.range) },
            { label: 'Components', value: emptyToDash(item.components) },
            { label: 'Duration', value: emptyToDash(item.duration) },
            { label: 'Hit / DC', value: hitDc },
            { label: 'Damage', value: [item.damage, item.damageType].filter(Boolean).join(' ') || '—' },
          ]}
        />
        {item.freeCast ? (
          <div className="rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-amber-800">Free Cast</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">
              This spell can be cast once without expending a spell slot. That use returns on a Long Rest, unless your table says otherwise.
            </p>
          </div>
        ) : null}
        {item.classes && item.classes.length > 0 ? (
          <p className="text-[11px] font-medium leading-relaxed text-ink/45">Class(es): {item.classes.join(', ')}</p>
        ) : null}
        {item.homebrew && item.modifiers && item.modifiers.length > 0 ? (
          <Block title="Modifiers">
            <ul className="space-y-1.5">
              {item.modifiers.map((modifier) => (
                <li key={modifier.id} className="text-sm leading-relaxed text-ink/75">
                  {modifierText(modifier)}
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
        {item.homebrew && item.higherLevels && item.higherLevels.length > 0 ? (
          <Block title="At Higher Levels">
            <ul className="space-y-1.5">
              {item.higherLevels.map((scaling) => (
                <li key={scaling.id} className="text-sm leading-relaxed text-ink/75">
                  {scalingText(scaling, item.modifiers ?? [])}
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
        {item.homebrew && item.spellConditions && item.spellConditions.some((condition) => !condition.hide) ? (
          <Block title="Conditions">
            <ul className="space-y-1.5">
              {item.spellConditions
                .filter((condition) => !condition.hide)
                .map((condition) => (
                  <li key={condition.id} className="text-sm leading-relaxed text-ink/75">
                    {conditionEffectText(condition)}
                  </li>
                ))}
            </ul>
          </Block>
        ) : null}
        {item.description ? (
          <Block title="Description">
            <RulesText text={item.description} />
          </Block>
        ) : null}
      </>
    );
    footerNote = item.source ? `Source: ${item.source}` : '';
  } else if (data.kind === 'inventory') {
    const item = data.item;
    icon = <Package className="h-5 w-5" aria-hidden="true" />;
    eyebrow = `${INVENTORY_CATEGORY_LABELS[item.category]} · ${item.equipped ? 'Equipped' : 'Not equipped'}`;
    title = item.name;
    subtitle = [item.category === 'attunement' || item.attuned ? 'Attuned item' : null, item.custom?.pactWeapon ? 'Pact Weapon' : null]
      .filter(Boolean)
      .join(' · ') || 'Inventory item';
    tags = [...(item.ruleset ? [item.ruleset] : []), ...item.tags, ...(item.attuned ? ['Attuned'] : []), ...(item.custom?.pactWeapon ? ['Pact Weapon'] : [])];
    customizeOptions = [
      { value: 'pact-weapon', label: item.custom?.pactWeapon ? 'Release Pact Weapon bond' : 'Pact Weapon: bind this item' },
      { value: 'attune-toggle', label: item.attuned ? 'End attunement' : 'Attune to this item' },
    ];
    moveOptions = Object.entries(INVENTORY_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
    currentMove = item.category;
    canEquip = true;
    equipLabel = item.equipped ? 'Unequip' : 'Equip';
    content = (
      <>
        <StatGrid
          items={[
            { label: 'Quantity', value: String(item.quantity) },
            { label: 'Weight', value: item.weight > 0 ? `${item.weight} lb. each${item.quantity > 1 ? ` · ${Math.round(item.weight * item.quantity * 10) / 10} lb. total` : ''}` : '—' },
            { label: 'Cost', value: emptyToDash(item.cost) },
            { label: 'Attunement', value: item.attuned ? 'Attuned' : 'Not attuned' },
            ...(item.damage ? [{ label: 'Damage', value: [item.damage, item.damageType].filter(Boolean).join(' ') }] : []),
            ...(item.range ? [{ label: 'Range', value: item.range }] : []),
          ]}
        />
        {item.mastery ? (
          <section className="rounded-lg border border-crimson/20 bg-gradient-to-b from-crimson-soft/70 to-[#fffaf4] px-3.5 py-3">
            <div className="flex items-start gap-2">
              <Star className="mt-0.5 h-4 w-4 shrink-0 text-crimson-dark" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-ink">Mastery: {item.mastery.name}</h3>
                <RulesText text={item.mastery.description} className="mt-1.5" />
              </div>
            </div>
          </section>
        ) : null}
        {item.custom?.pactWeapon ? (
          <div className="rounded-lg border border-crimson/20 bg-crimson-soft/50 px-3 py-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-crimson-dark">Pact Weapon</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">
              This item is bound to you through your Pact Magic. You can’t be disarmed of it while you hold it, unless you have the Incapacitated condition.
            </p>
          </div>
        ) : null}
        {item.description ? (
          <Block title="Description">
            <RulesText text={item.description} />
          </Block>
        ) : null}
        {item.properties.length > 0 ? (
          <Block title="Properties">
            <div className="flex flex-wrap gap-1.5">
              {item.properties.map((property) => (
                <span key={property} className="chip border-crimson/25 bg-white text-crimson-dark">{property}</span>
              ))}
            </div>
          </Block>
        ) : null}
        {item.notes ? (
          <Block title="Notes">
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink/70">{item.notes}</p>
          </Block>
        ) : null}
      </>
    );
    footerNote = item.source ? `Source: ${item.source}` : '';
  } else if (data.kind === 'feature') {
    const item = data.item;
    icon = <BookOpenText className="h-5 w-5" aria-hidden="true" />;
    eyebrow = FEATURE_CATEGORY_LABELS[item.category];
    title = item.name;
    subtitle = item.source || FEATURE_CATEGORY_LABELS[item.category];
    tags = item.tags;
    if (item.uses) {
      customizeOptions = [
        { value: 'recharge-short', label: 'Regain uses on a Short Rest' },
        { value: 'recharge-long', label: 'Regain uses on a Long Rest' },
      ];
    }
    moveOptions = Object.entries(FEATURE_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
    currentMove = item.category;
    content = (
      <>
        <StatGrid
          items={[
            { label: 'Category', value: FEATURE_CATEGORY_LABELS[item.category] },
            { label: 'Source', value: emptyToDash(item.source) },
            ...(item.uses
              ? [
                  { label: 'Uses Remaining', value: `${Math.max(0, item.uses.max - item.uses.used)} / ${item.uses.max}` },
                  { label: 'Recharge', value: item.uses.recharge === 'short' ? 'Short Rest' : 'Long Rest' },
                ]
              : []),
          ]}
        />
        <Block title="Rules">
          {item.description ? <RulesText text={item.description} /> : <p className="text-sm italic text-ink/40">No rules text yet.</p>}
        </Block>
      </>
    );
  } else {
    const item = data.item;
    icon = <AlertTriangle className="h-5 w-5" aria-hidden="true" />;
    const isExhaustion = item.conditionId === 'exhaustion' || item.id === 'exhaustion';
    const level = clamp(item.level ?? 1, 1, 6);
    const ruleset = item.ruleset ?? '2024';
    eyebrow = item.custom ? 'Custom condition' : isExhaustion ? `Condition · ${ruleset} rules · Cumulative` : `Condition · ${ruleset} rules`;
    title = item.name || 'Condition';
    subtitle = item.custom ? 'Added by the owner' : `D&D 5e (${ruleset}) rules glossary`;
    tags = item.ruleset ? [item.ruleset] : [];
    canEdit = !readOnly && !!item.custom;
    const effects = conditionEffects(item);
    content = (
      <>
        <div className="rounded-lg border border-crimson/20 bg-crimson-soft/50 px-3 py-2.5">
          <p className="text-sm leading-relaxed text-ink/75">{conditionSummary(item)}</p>
        </div>

        {isExhaustion ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-crimson/15 bg-[#fbf6ec] px-3 py-2.5">
            <div>
              <p className="sheet-label">Exhaustion Level</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">Level {level} of 6</p>
              <p className="mt-0.5 text-[10px] text-ink/45">Level 6 is death. A Long Rest removes 1 level.</p>
            </div>
            {readOnly ? (
              <span className="chip border-crimson/30 bg-white text-crimson-dark">Level {level}</span>
            ) : (
              <div className="flex items-center gap-1.5" role="group" aria-label="Adjust Exhaustion level">
                <button
                  type="button"
                  onClick={() => onConditionLevel(level - 1)}
                  disabled={level <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-crimson/30 bg-white text-crimson-dark transition-colors hover:bg-crimson-soft disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Decrease Exhaustion level"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-8 text-center text-lg font-extrabold tabular-nums text-ink" aria-live="polite">{level}</span>
                <button
                  type="button"
                  onClick={() => onConditionLevel(level + 1)}
                  disabled={level >= 6}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-crimson/30 bg-white text-crimson-dark transition-colors hover:bg-crimson-soft disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Increase Exhaustion level"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : null}

        {item.custom && item.description ? (
          <Block title="Description">
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink/75">{item.description}</p>
          </Block>
        ) : null}

        <Block title="Effects">
          {effects.length > 0 ? (
            <ul className="space-y-2.5">
              {effects.map((effect, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-crimson-soft text-[10px] font-extrabold text-crimson-dark">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <EffectItem effect={effect} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-ink/40">No additional rules text. Use the description above at your table.</p>
          )}
        </Block>

        <p className="text-[11px] leading-relaxed text-ink/45">
          {item.custom
            ? 'Custom condition. Its effects are reminders for your table, not official rules text.'
            : 'Reminder badges on saves, skills, and attacks are hints. Apply the full rule at the table and let your DM resolve edge cases.'}
        </p>
      </>
    );
  }

  const hasFooter = !readOnly;
  const isCondition = data.kind === 'condition';

  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-end print:hidden" role="presentation">
      <button
        type="button"
        aria-label="Close details"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 animate-fade-in cursor-default bg-black/45 backdrop-blur-[1px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="relative z-10 h-full w-full max-w-[480px] animate-drawer-in"
        style={{ '--cut': '14px' } as React.CSSProperties}
      >
        <div className="ornate h-full">
          <div className="ornate-inner flex h-full flex-col bg-[#fffdf9]">
            <header className="flex shrink-0 items-start gap-3 border-b border-crimson/15 px-4 pb-4 pt-5 sm:px-5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-crimson-soft text-crimson-dark">{icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-crimson-dark">{eyebrow}</p>
                <h2 id="drawer-title" className="mt-0.5 break-words font-display text-2xl font-semibold leading-tight text-ink">
                  {title}
                </h2>
                {subtitle ? <p className="mt-1 break-words text-sm text-ink/55">{subtitle}</p> : null}
                {tags.length > 0 || readOnly ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {readOnly ? <span className="chip border-stone-200 bg-stone-100 text-ink/55">Read-only view</span> : null}
                    <TagList tags={tags} />
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                {canEdit ? (
                  <button type="button" onClick={onEdit} className="icon-btn" aria-label={`Edit ${title}`} title="Edit">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
                <button ref={closeRef} type="button" onClick={onClose} className="icon-btn" aria-label="Close details" title="Close">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div className="thin-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              {!readOnly && customizeOptions.length > 0 ? (
                <div className="rounded-lg border border-crimson/15 bg-white px-3 py-2.5">
                  <label htmlFor="drawer-customize" className="sheet-label mb-1.5 block">Customize</label>
                  <select
                    id="drawer-customize"
                    value={customValue}
                    onChange={(event) => {
                      const option = event.target.value;
                      setCustomValue('');
                      if (option) onCustomize(option);
                    }}
                    className="field field-sm min-h-10"
                  >
                    <option value="">Choose an option…</option>
                    {customizeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {content}

              {footerNote ? <p className="border-t border-crimson/10 pt-3 text-[11px] font-medium text-ink/45">{footerNote}</p> : null}
            </div>

            {hasFooter ? (
              <footer className="shrink-0 border-t border-crimson/15 bg-[#fdf8f0] px-4 py-3.5 sm:px-5">
                <div className="flex flex-wrap items-end gap-2">
                  {canEquip ? (
                    <button type="button" onClick={onEquip} className="btn btn-outline min-h-10 px-3">
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      {equipLabel}
                    </button>
                  ) : null}
                  {!isCondition && moveOptions.length > 0 ? (
                    <label className="min-w-[130px] flex-1">
                      <span className="sheet-label mb-1 block">Move to</span>
                      <select
                        value={currentMove}
                        onChange={(event) => onMove(event.target.value)}
                        className="field field-sm min-h-10"
                        aria-label="Move to another group"
                      >
                        {moveOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  <button
                    type="button"
                    onClick={onDelete}
                    className="btn btn-crimson min-h-10 px-3"
                    aria-label={`Delete ${title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                  {canEquip && moveOptions.length === 0 ? null : !canEquip && isCondition && !readOnly ? (
                    <span className="ml-auto inline-flex h-10 items-center text-[11px] text-ink/40">
                      <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> You can also toggle this from Add Active Conditions.
                    </span>
                  ) : null}
                </div>
              </footer>
            ) : null}
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
