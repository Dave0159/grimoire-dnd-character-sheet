'use client';

import { useState } from 'react';
import { Coins as CoinsIcon, Plus, Trash2 } from 'lucide-react';
import { DndAssetImage } from '@/components/DndAssetImage';
import { assetSrc } from '@/data/dnd/assets';
import { BASE_EQUIPMENT, baseEquipmentNames } from '@/data/dnd/equipment';
import type { BackgroundOption, ClassEquipment, ClassOption, EquipmentPack } from '@/data/dnd/types';
import { inventoryWeight, uid } from '@/lib/dnd';
import { draftInventoryItems } from '@/lib/builder/logic';
import type { BuilderDraft, ClassPackChoice } from '@/lib/builder/types';
import type { Coins, InventoryItem } from '@/lib/types';
import { Accordion, BuilderCard } from './BuilderBits';

interface Props {
  draft: BuilderDraft;
  background: BackgroundOption | null;
  klass: ClassOption | null;
  equipment: ClassEquipment | null;
  onPack: (choice: ClassPackChoice) => void;
  onClearAll: () => void;
  onAddItem: (item: InventoryItem) => void;
  onRemoveItem: (id: string) => void;
  onOtherPossessions: (text: string) => void;
  onCoins: (coins: Coins) => void;
}

const COIN_KEYS: (keyof Coins)[] = ['cp', 'sp', 'ep', 'gp', 'pp'];
const COIN_LABELS: Record<keyof Coins, string> = { cp: 'CP', sp: 'SP', ep: 'EP', gp: 'GP', pp: 'PP' };
const COIN_GP_VALUE: Record<keyof Coins, number> = { cp: 0.01, sp: 0.1, ep: 0.5, gp: 1, pp: 10 };
const CATEGORIES: { value: InventoryItem['category']; label: string }[] = [
  { value: 'equipment', label: 'Equipment' },
  { value: 'backpack', label: 'Backpack' },
  { value: 'other', label: 'Other Possessions' },
];

function packOptionLabel(pack: EquipmentPack): string {
  return `(${pack.id}) ${pack.label}`;
}

/** Step 5: Starting equipment, current inventory, manual items, and currency. */
export function StepEquipment({ draft, background, klass, equipment, onPack, onClearAll, onAddItem, onRemoveItem, onOtherPossessions, onCoins }: Props) {
  const items = draftInventoryItems(draft, background, klass, equipment);
  const totalWeight = inventoryWeight(items);
  const packs = equipment?.packs ?? [];
  const coins = draft.equipment.coins;
  const totalGp = COIN_KEYS.reduce((sum, key) => sum + (Number(coins[key]) || 0) * COIN_GP_VALUE[key], 0);

  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [category, setCategory] = useState<InventoryItem['category']>('equipment');
  const [weight, setWeight] = useState('');
  const [damage, setDamage] = useState('');
  const [damageType, setDamageType] = useState('');
  const [addError, setAddError] = useState('');

  function addItem() {
    const name = itemName.trim();
    if (!name) {
      setAddError('Enter an item name.');
      return;
    }
    const base = BASE_EQUIPMENT[name];
    const qty = Math.max(1, Math.trunc(Number(quantity) || 1));
    const baseWeight = base ? base.weight : 0;
    const weightValue = weight.trim() === '' ? baseWeight : Math.max(0, Number(weight) || 0);
    const finalDamage = damage.trim() || base?.damage || '';
    const finalDamageType = damageType.trim() || base?.damageType || '';
    const isWeapon = !!finalDamage;
    const item: InventoryItem = {
      id: uid(),
      name,
      category: finalDamage || base?.kind === 'armor' || base?.kind === 'shield' ? 'equipment' : category,
      description: base?.description ?? '',
      quantity: qty,
      weight: weightValue,
      cost: base?.cost ?? '',
      equipped: finalDamage ? true : category === 'equipment',
      attuned: false,
      notes: '',
      properties: base?.properties ?? [],
      source: 'Added manually',
      tags: isWeapon ? ['Weapon'] : base?.kind === 'armor' ? ['Armor'] : base?.kind === 'shield' ? ['Shield'] : ['Gear'],
      ...(finalDamage ? { damage: finalDamage } : {}),
      ...(finalDamageType ? { damageType: finalDamageType } : {}),
      ...(base?.range ? { range: base.range } : {}),
      ruleset: draft.ruleset,
    };
    onAddItem(item);
    setItemName('');
    setQuantity('1');
    setWeight('');
    setDamage('');
    setDamageType('');
    setAddError('');
  }

  function setCoin(key: keyof Coins, raw: string) {
    const value = Math.max(0, Math.trunc(Number(raw) || 0));
    onCoins({ ...coins, [key]: value });
  }

  return (
    <div className="space-y-3">
      <BuilderCard
        title="Starting Equipment"
        subtitle="Choose one class package, or take the starting gold. You can add or remove items below."
        action={
          <button type="button" onClick={onClearAll} className="btn btn-outline btn-sm min-h-9 border-crimson/35 text-crimson-dark">
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All
          </button>
        }
      >
        {klass ? (
          <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-[#fbf6ec] px-3 py-2">
            <DndAssetImage kind="class-logo" src={assetSrc('class-logo', klass.slug)} alt={`${klass.name} emblem`} slug={klass.slug} sizeClass="w-10 h-10" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink">{klass.name} starting equipment</p>
              <p className="text-[11px] text-ink/50">PHB {klass.ruleset} · Level {draft.classLevel}</p>
            </div>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-stone-300 bg-white/70 px-4 py-4 text-sm text-ink/55">
            Choose a class in the Class step to see its starting equipment options.
          </p>
        )}

        {klass && packs.length > 0 ? (
          <fieldset className="mt-3 space-y-1.5">
            <legend className="sheet-label mb-1">Class Package</legend>
            {packs.map((pack) => (
              <label
                key={pack.id}
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                  draft.equipment.classPack === pack.id ? 'border-crimson/50 bg-crimson-soft/50' : 'border-stone-200 bg-white hover:border-crimson/30'
                }`}
              >
                <input
                  type="radio"
                  name="class-pack"
                  checked={draft.equipment.classPack === pack.id}
                  onChange={() => onPack(pack.id)}
                  className="mt-1 accent-crimson"
                />
                <span>
                  <span className="font-bold text-ink">({pack.id})</span>{' '}
                  <span className="text-ink/80">{pack.label}</span>
                  {pack.items.length > 0 ? (
                    <span className="mt-1 block text-[11px] text-ink/45">
                      {pack.items.map((item) => (item.quantity && item.quantity > 1 ? `${item.name} ×${item.quantity}` : item.name)).join(' · ')}
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                draft.equipment.classPack === 'skip' ? 'border-crimson/50 bg-crimson-soft/50' : 'border-stone-200 bg-white hover:border-crimson/30'
              }`}
            >
              <input
                type="radio"
                name="class-pack"
                checked={draft.equipment.classPack === 'skip'}
                onChange={() => onPack('skip')}
                className="mt-1 accent-crimson"
              />
              <span className="text-ink/80">Skip Starting Equipment</span>
            </label>
          </fieldset>
        ) : null}

        {background ? (
          <p className="mt-3 rounded-md bg-stone-50 px-3 py-2 text-[11px] leading-relaxed text-ink/55">
            {background.ruleset === '2024' && background.goldAlternative ? (
              <>
                Background ({background.custom ? draft.backgroundCustom.name.trim() || 'Custom Background' : background.name}):{' '}
                <strong>
                  {draft.equipment.backgroundMode === 'gold'
                    ? `${background.goldAlternative} GP`
                    : draft.equipment.backgroundMode === 'equipment'
                      ? 'listed gear'
                      : 'cleared'}
                </strong>
                . Change this choice in Step 2.
              </>
            ) : background.equipment?.length ? (
              <>
                Background gear from <strong>{background.name}</strong> is included in your inventory.
              </>
            ) : (
              <>Background: {background.name}.</>
            )}
          </p>
        ) : null}
      </BuilderCard>

      <Accordion title={`Current Inventory (${items.length})`} meta={`Total Weight: ${totalWeight} lb`} defaultOpen>
        {items.length === 0 ? (
          <p className="text-sm italic text-ink/45">No items yet. Pick a class package above or add an item below.</p>
        ) : (
          <ul className="divide-y divide-stone-200">
            {items.map((item) => {
              const manual = item.source === 'Added manually';
              return (
                <li key={item.id} className="flex items-start gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink">
                      {item.name}
                      {item.quantity !== 1 ? <span className="ml-1 font-semibold text-ink/55">×{item.quantity}</span> : null}
                    </p>
                    <p className="text-[11px] leading-relaxed text-ink/50">
                      {[
                        item.damage ? `${item.damage}${item.damageType ? ` ${item.damageType}` : ''}` : null,
                        item.weight ? `${Math.round(item.weight * item.quantity * 10) / 10} lb` : '0 lb',
                        item.category,
                        item.source,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {manual ? (
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="icon-btn h-8 w-8 text-crimson-dark hover:bg-crimson hover:text-white"
                      aria-label={`Remove ${item.name}`}
                      title="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-2 border-t border-stone-200 pt-2 text-[11px] font-semibold text-ink/60">
          Total Weight: {totalWeight} lb
        </p>
      </Accordion>

      <Accordion title="Other Possessions" meta={draft.equipment.otherPossessions.trim() ? 'Saved' : 'Optional'}>
        <label htmlFor="other-possessions" className="block">
          <span className="sheet-label mb-1 block">Other Possessions (trinkets, keepsakes, notes)</span>
          <textarea
            id="other-possessions"
            rows={3}
            value={draft.equipment.otherPossessions}
            onChange={(event) => onOtherPossessions(event.target.value)}
            className="field min-h-20 resize-y text-sm leading-relaxed"
          />
        </label>
      </Accordion>

      <Accordion title="Add Items" meta="Manual item with optional category and damage">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label htmlFor="add-item-name" className="block sm:col-span-2">
            <span className="sheet-label mb-1 block">Item Name</span>
            <input
              id="add-item-name"
              type="text"
              list="base-equipment-options"
              value={itemName}
              onChange={(event) => setItemName(event.target.value)}
              placeholder="e.g. Longsword"
              className="field min-h-9 text-sm"
              autoComplete="off"
            />
            <datalist id="base-equipment-options">
              {baseEquipmentNames().map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>
          <label htmlFor="add-item-qty" className="block">
            <span className="sheet-label mb-1 block">Quantity</span>
            <input
              id="add-item-qty"
              type="number"
              min={1}
              max={99}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="field min-h-9 text-sm"
            />
          </label>
          <label htmlFor="add-item-category" className="block">
            <span className="sheet-label mb-1 block">Category</span>
            <select
              id="add-item-category"
              value={category}
              onChange={(event) => setCategory(event.target.value as InventoryItem['category'])}
              className="field min-h-9 text-sm"
            >
              {CATEGORIES.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="add-item-weight" className="block">
            <span className="sheet-label mb-1 block">Weight (lb each, optional)</span>
            <input
              id="add-item-weight"
              type="number"
              min={0}
              step="0.1"
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
              placeholder="Auto from catalog"
              className="field min-h-9 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label htmlFor="add-item-damage" className="block">
              <span className="sheet-label mb-1 block">Damage (optional)</span>
              <input
                id="add-item-damage"
                type="text"
                value={damage}
                onChange={(event) => setDamage(event.target.value)}
                placeholder="1d8"
                className="field min-h-9 text-sm"
                autoComplete="off"
              />
            </label>
            <label htmlFor="add-item-damage-type" className="block">
              <span className="sheet-label mb-1 block">Damage Type</span>
              <input
                id="add-item-damage-type"
                type="text"
                value={damageType}
                onChange={(event) => setDamageType(event.target.value)}
                placeholder="Slashing"
                className="field min-h-9 text-sm"
                autoComplete="off"
              />
            </label>
          </div>
        </div>
        {addError ? (
          <p role="alert" className="mt-2 text-sm text-crimson-ink">
            {addError}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] leading-relaxed text-ink/50">
            Weapon items with damage become attacks on the sheet. Items named like the catalog use its weight and stats when a field is empty.
          </p>
          <button type="button" onClick={addItem} className="btn btn-crimson btn-sm min-h-9">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </button>
        </div>
      </Accordion>

      <Accordion title="Currency" meta={`${totalGp.toFixed(2)} GP total`}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {COIN_KEYS.map((key) => (
            <label key={key} htmlFor={`coin-${key}`} className="block">
              <span className="sheet-label mb-1 block">{COIN_LABELS[key]}</span>
              <input
                id={`coin-${key}`}
                type="number"
                min={0}
                value={coins[key]}
                onChange={(event) => setCoin(key, event.target.value)}
                className="field min-h-9 text-sm tabular-nums"
              />
            </label>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-2 rounded-md border border-gold/40 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900">
          <CoinsIcon className="h-4 w-4" aria-hidden="true" />
          Total in GP: {totalGp.toFixed(2)}
        </p>
        <p className="mt-1.5 text-[11px] text-ink/50">1 PP = 10 GP · 1 EP = 5 SP · 1 GP = 10 SP = 100 CP</p>
      </Accordion>
    </div>
  );
}
