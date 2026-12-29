'use client';

import { useEffect, useState } from 'react';
import { Check, Coins, Package, Search, Settings2 } from 'lucide-react';
import { asInt, clamp, encumbrance } from '@/lib/dnd';
import type { Coins as CoinsType, InventoryCategory, InventoryItem } from '@/lib/types';
import { INVENTORY_CATEGORY_LABELS, ITEM_LABELS } from '@/lib/items';
import { EmptyHint } from './SheetBits';
import { RulesetBadge } from './RulesetBits';
import type { TabProps } from './tabTypes';

type Filter = 'all' | InventoryCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'equipment', label: 'Equipment' },
  { key: 'backpack', label: 'Backpack' },
  { key: 'attunement', label: 'Attunement' },
  { key: 'other', label: 'Other Possessions' },
];

const COIN_KEYS: { key: keyof CoinsType; label: string; name: string }[] = [
  { key: 'cp', label: 'CP', name: 'Copper pieces' },
  { key: 'sp', label: 'SP', name: 'Silver pieces' },
  { key: 'ep', label: 'EP', name: 'Electrum pieces' },
  { key: 'gp', label: 'GP', name: 'Gold pieces' },
  { key: 'pp', label: 'PP', name: 'Platinum pieces' },
];

function CoinsEditor({
  coins,
  readOnly,
  onCommit,
}: {
  coins: CoinsType;
  readOnly: boolean;
  onCommit: (key: keyof CoinsType, value: number) => void;
}) {
  const [draft, setDraft] = useState<CoinsType>(coins);

  useEffect(() => {
    setDraft(coins);
  }, [coins]);

  if (readOnly) {
    return (
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Coins">
        <Coins className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
        {COIN_KEYS.map((coin) => (
          <span key={coin.key} className="chip border-gold/30 bg-[#fbf4e6] text-ink/70">
            <span className="font-extrabold">{draft[coin.key]}</span> {coin.label}
          </span>
        ))}
      </div>
    );
  }

  function commit(key: keyof CoinsType) {
    const next = Math.max(0, asInt(draft[key], coins[key]));
    setDraft((previous) => ({ ...previous, [key]: next }));
    if (next !== coins[key]) onCommit(key, next);
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5" aria-label="Coins">
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink/50">
        <Coins className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
        Coins
      </span>
      {COIN_KEYS.map((coin) => (
        <label key={coin.key} className="flex items-center gap-1">
          <span className="sr-only">{coin.name}</span>
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={draft[coin.key]}
            onChange={(event) => setDraft((previous) => ({ ...previous, [coin.key]: clamp(asInt(event.target.value, 0), 0, 999999) }))}
            onBlur={() => commit(coin.key)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            className="h-8 w-12 rounded-md border border-stone-300 bg-white px-1 text-center text-xs font-bold text-ink focus:border-crimson focus:outline-none focus:ring-2 focus:ring-crimson/20"
            title={coin.name}
          />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.06em] text-ink/45">{coin.label}</span>
        </label>
      ))}
    </div>
  );
}

export function InventoryTab({ character, readOnly, onOpen, onManage, onChange }: TabProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const carry = encumbrance(character);

  const items = character.inventory.items.filter((item) => {
    if (filter !== 'all') {
      if (filter === 'attunement') {
        if (item.category !== 'attunement' && !item.attuned) return false;
      } else if (item.category !== filter) {
        return false;
      }
    }
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return [item.name, item.description, item.notes, item.category, item.cost, item.source, ...item.tags]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });

  const statusStyle =
    carry.status === 'Unencumbered'
      ? 'border-emerald-700/25 bg-emerald-50 text-emerald-800'
      : carry.status === 'Encumbered'
        ? 'border-amber-600/30 bg-amber-50 text-amber-800'
        : 'border-crimson/30 bg-crimson-soft text-crimson-dark';
  const barColor = carry.status === 'Unencumbered' ? 'bg-emerald-600' : carry.status === 'Encumbered' ? 'bg-amber-500' : 'bg-crimson';

  function toggleEquipped(item: InventoryItem) {
    if (readOnly) return;
    onChange((previous) => ({
      ...previous,
      inventory: {
        ...previous.inventory,
        items: previous.inventory.items.map((entry) => (entry.id === item.id ? { ...entry, equipped: !entry.equipped } : entry)),
      },
    }));
  }

  function commitCoin(key: keyof CoinsType, value: number) {
    onChange((previous) => ({
      ...previous,
      inventory: { ...previous.inventory, coins: { ...previous.inventory.coins, [key]: Math.max(0, asInt(value, 0)) } },
    }));
  }

  return (
    <div>
      <div className="rounded-lg border border-crimson/12 bg-[#fbf6ec] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-crimson-dark">
            Weight Carried
            <span className="ml-1.5 font-extrabold normal-case tracking-normal text-ink">
              {carry.carried} lb. <span className="font-medium text-ink/45">/ {carry.capacity} lb.</span>
            </span>
          </p>
          <span className={`chip ${statusStyle}`}>{carry.status}</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-crimson/10"
          role="progressbar"
          aria-label="Carrying capacity used"
          aria-valuemin={0}
          aria-valuemax={carry.capacity}
          aria-valuenow={Math.min(carry.carried, carry.capacity)}
        >
          <div className={`h-full rounded-full transition-[width] duration-300 ${barColor}`} style={{ width: `${carry.percent}%` }} />
        </div>
        <p className="mt-1.5 text-[10px] leading-relaxed text-ink/45">
          Encumbered at {carry.encumberedAt} lb. · Heavily Encumbered at {carry.heavilyEncumberedAt} lb. (Strength × 5 / 10 / 15). Powerful Build may increase this at your table.
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <CoinsEditor coins={character.inventory.coins} readOnly={readOnly} onCommit={commitCoin} />
        {!readOnly ? (
          <button type="button" onClick={() => onManage('inventory')} className="btn btn-outline btn-sm min-h-8 px-2.5">
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            {ITEM_LABELS.inventory.manage}
          </button>
        ) : null}
      </div>

      <div className="relative mt-3">
        <label htmlFor="inventory-search" className="sr-only">
          Search inventory
        </label>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
        <input
          id="inventory-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search items, notes, properties, or tags"
          className="field min-h-10 pl-9 text-sm"
        />
      </div>

      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-2" role="group" aria-label="Filter inventory">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={`min-h-8 shrink-0 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
              filter === item.key ? 'border-crimson bg-crimson text-white' : 'border-stone-200 bg-white/60 text-ink/55 hover:border-crimson/40 hover:text-crimson-dark'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyHint>
          {character.inventory.items.length === 0
            ? readOnly
              ? 'No items are listed on this sheet.'
              : 'Your pack is empty. Use Manage Inventory to add weapons, gear, and possessions.'
            : 'No items match this search or filter.'}
        </EmptyHint>
      ) : (
        <div className="overflow-x-auto rounded-md border border-crimson/10">
          <table className="w-full min-w-[600px] table-fixed border-collapse text-left md:min-w-0">
            <caption className="sr-only">Inventory. Select an item name to open details.</caption>
            <colgroup>
              <col className="w-[37%]" />
              <col className="w-[8%]" />
              <col className="w-[11%]" />
              <col className="w-[11%]" />
              <col className="w-[33%]" />
            </colgroup>
            <thead>
              <tr className="bg-[#fbf6ec]">
                {['Item', 'Qty', 'Weight', 'Cost', 'Notes'].map((heading) => (
                  <th key={heading} scope="col" className="border-b border-crimson/15 px-1.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.08em] text-ink/45">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-crimson/[0.08]">
              {items.map((item) => {
                const totalWeight = Math.round(item.weight * item.quantity * 10) / 10;
                return (
                  <tr
                    key={item.id}
                    onClick={() => onOpen('inventory', item.id)}
                    className="cursor-pointer align-top transition-colors hover:bg-crimson-soft/40"
                  >
                    <td className="px-1.5 py-2 align-top">
                      <div className="flex items-start gap-1.5">
                        {readOnly ? (
                          <span
                            role="img"
                            aria-label={`${item.name}: ${item.equipped ? 'equipped' : 'not equipped'}`}
                            title={item.equipped ? 'Equipped / active' : 'Not equipped'}
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-2 border-crimson ${
                              item.equipped ? 'bg-crimson text-white' : 'bg-white'
                            }`}
                          >
                            {item.equipped ? <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" /> : null}
                          </span>
                        ) : (
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.equipped}
                            aria-label={`${item.equipped ? 'Unequip' : 'Equip'} ${item.name}`}
                            title={item.equipped ? 'Equipped / active. Click to unequip.' : 'Not equipped. Click to equip.'}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleEquipped(item);
                            }}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border-2 border-crimson transition-colors hover:bg-crimson-soft ${
                              item.equipped ? 'bg-crimson text-white hover:bg-crimson-dark' : 'bg-white'
                            }`}
                          >
                            {item.equipped ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> : null}
                          </button>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onOpen('inventory', item.id);
                              }}
                              className="break-words text-left font-display text-[13px] font-semibold leading-snug text-crimson-dark underline-offset-2 hover:underline"
                            >
                              {item.name}
                            </button>
                            {item.attuned ? (
                              <span className="chip !px-1.5 !py-0 !text-[8px] border-amber-300 bg-amber-50 text-amber-800">Attuned</span>
                            ) : null}
                            <RulesetBadge ruleset={item.ruleset} />
                          </div>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1 break-words text-[10px] leading-snug text-ink/45">
                            <Package className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            {[INVENTORY_CATEGORY_LABELS[item.category], item.custom?.pactWeapon ? 'Pact Weapon' : null].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-1.5 py-2 align-top text-xs font-bold tabular-nums text-ink">{item.quantity}</td>
                    <td className="px-1.5 py-2 align-top text-[11px] leading-snug text-ink/70">
                      {item.weight > 0 ? `${item.weight} lb.` : '—'}
                      {item.quantity > 1 && item.weight > 0 ? <span className="mt-0.5 block text-[9px] text-ink/40">{totalWeight} lb. total</span> : null}
                    </td>
                    <td className="break-words px-1.5 py-2 align-top text-[11px] leading-snug text-ink/70">{item.cost || '—'}</td>
                    <td className="px-1.5 py-2 align-top">
                      <p className="line-clamp-3 break-words text-[11px] leading-snug text-ink/60">{item.notes || item.description || '—'}</p>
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
