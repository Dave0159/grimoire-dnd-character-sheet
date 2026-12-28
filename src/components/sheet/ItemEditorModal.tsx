'use client';

import { useState, type ReactNode } from 'react';
import { Check, Pencil, Plus, X } from 'lucide-react';
import { clamp, ordinal } from '@/lib/dnd';
import {
  ACTION_CATEGORY_LABELS,
  FEATURE_CATEGORY_LABELS,
  INVENTORY_CATEGORY_LABELS,
  ITEM_LABELS,
  type AnyItem,
  type ItemKind,
} from '@/lib/items';
import type { ActionItem, Feature, InventoryItem, Spell, Uses } from '@/lib/types';
import { ModalShell } from './ModalShell';

type Draft = Record<string, any>;

interface Props {
  kind: ItemKind;
  initial: AnyItem;
  isNew: boolean;
  onClose: () => void;
  onSave: (item: AnyItem) => void;
}

function optionsFrom(map: Record<string, string>): { value: string; label: string }[] {
  return Object.entries(map).map(([value, label]) => ({ value, label }));
}

function optInt(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : null;
}

function reqInt(value: unknown, fallback: number, min = 0): number {
  const number = optInt(value);
  return number === null ? fallback : Math.max(min, number);
}

function splitList(value: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of value.split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

function FieldWrap({ id, label, className = '', children }: { id: string; label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="sheet-label mb-1 block">
        {label}
      </label>
      {children}
    </div>
  );
}

function TextInput({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  min,
  step = 1,
  className = '',
}: {
  id: string;
  label: string;
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  type?: 'text' | 'number';
  placeholder?: string;
  min?: number;
  step?: number;
  className?: string;
}) {
  return (
    <FieldWrap id={id} label={label} className={className}>
      <input
        id={id}
        type={type}
        min={min}
        step={step}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="field min-h-10 text-sm"
      />
    </FieldWrap>
  );
}

function SelectInput({
  id,
  label,
  value,
  onChange,
  options,
  className = '',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <FieldWrap id={id} label={label} className={className}>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="field min-h-10 text-sm">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldWrap>
  );
}

function TextArea({
  id,
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  className = 'sm:col-span-2',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <FieldWrap id={id} label={label} className={className}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="field min-h-20 resize-y text-sm leading-relaxed"
      />
    </FieldWrap>
  );
}

function CheckInput({
  id,
  label,
  checked,
  onChange,
  help,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  help?: string;
}) {
  return (
    <label htmlFor={id} className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded-md border border-crimson/12 bg-white px-3 py-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#b22222]"
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {help ? <span className="block text-[11px] leading-snug text-ink/45">{help}</span> : null}
      </span>
    </label>
  );
}

export function ItemEditorModal({ kind, initial, isNew, onClose, onSave }: Props) {
  const labels = ITEM_LABELS[kind];
  const [draft, setDraft] = useState<Draft>(() => ({ ...initial }));
  const [tagsText, setTagsText] = useState((initial.tags ?? []).join(', '));
  const [propsText, setPropsText] = useState(((initial as Partial<ActionItem>).properties ?? []).join(', '));
  const [masteryName, setMasteryName] = useState((initial as Partial<ActionItem>).mastery?.name ?? '');
  const [masteryDesc, setMasteryDesc] = useState((initial as Partial<ActionItem>).mastery?.description ?? '');
  const initialUses = (initial as { uses?: Uses | null }).uses ?? null;
  const [hasUses, setHasUses] = useState(!!initialUses);
  const [usesMax, setUsesMax] = useState(String(initialUses?.max ?? 1));
  const [usesUsed, setUsesUsed] = useState(String(initialUses?.used ?? 0));
  const [recharge, setRecharge] = useState<'short' | 'long'>(initialUses?.recharge ?? 'long');
  const [error, setError] = useState('');

  function set(field: string, value: unknown) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  function buildUses(): Uses | null {
    const max = Math.max(0, reqInt(usesMax, 0, 0));
    if (!hasUses || max <= 0) return null;
    return { max, used: clamp(reqInt(usesUsed, 0, 0), 0, max), recharge };
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(draft.name ?? '').trim();
    if (!name) {
      setError(`${labels.singular.charAt(0).toUpperCase()}${labels.singular.slice(1)} name is required.`);
      return;
    }
    setError('');

    if (kind === 'action') {
      const base = initial as ActionItem;
      const item: ActionItem = {
        ...base,
        name,
        category: ['attack', 'action', 'bonus', 'reaction', 'other', 'limited'].includes(draft.category) ? draft.category : 'action',
        type: String(draft.type ?? '').trim(),
        attackBonus: optInt(draft.attackBonus),
        bonusOverride: optInt(draft.bonusOverride),
        range: String(draft.range ?? '').trim(),
        hitDc: optInt(draft.hitDc),
        damage: String(draft.damage ?? '').trim(),
        damageType: String(draft.damageType ?? '').trim(),
        notes: String(draft.notes ?? '').trim(),
        description: String(draft.description ?? '').trim(),
        properties: splitList(propsText),
        mastery: masteryName.trim() ? { name: masteryName.trim(), description: masteryDesc.trim() } : null,
        source: String(draft.source ?? '').trim(),
        tags: splitList(tagsText),
        equipped: Boolean(draft.equipped),
        uses: buildUses(),
      };
      onSave(item);
      return;
    }

    if (kind === 'spell') {
      const base = initial as Spell;
      const item: Spell = {
        ...base,
        name,
        level: clamp(reqInt(draft.level, 0, 0), 0, 9),
        school: String(draft.school ?? '').trim(),
        castingTime: String(draft.castingTime ?? '').trim(),
        range: String(draft.range ?? '').trim(),
        components: String(draft.components ?? '').trim(),
        duration: String(draft.duration ?? '').trim(),
        concentration: Boolean(draft.concentration),
        ritual: Boolean(draft.ritual),
        roll: draft.roll === 'attack' || draft.roll === 'save' ? draft.roll : null,
        attackBonus: optInt(draft.attackBonus),
        saveDc: optInt(draft.saveDc),
        damage: String(draft.damage ?? '').trim(),
        damageType: String(draft.damageType ?? '').trim(),
        description: String(draft.description ?? '').trim(),
        source: String(draft.source ?? '').trim(),
        tags: splitList(tagsText),
        freeCast: Boolean(draft.freeCast),
      };
      onSave(item);
      return;
    }

    if (kind === 'inventory') {
      const base = initial as InventoryItem;
      const item: InventoryItem = {
        ...base,
        name,
        category: ['equipment', 'backpack', 'attunement', 'other'].includes(draft.category) ? draft.category : 'backpack',
        description: String(draft.description ?? '').trim(),
        quantity: reqInt(draft.quantity, 1, 0),
        weight: Math.max(0, Number(draft.weight) || 0),
        cost: String(draft.cost ?? '').trim(),
        equipped: Boolean(draft.equipped),
        attuned: Boolean(draft.attuned),
        notes: String(draft.notes ?? '').trim(),
        properties: splitList(propsText),
        source: String(draft.source ?? '').trim(),
        tags: splitList(tagsText),
      };
      onSave(item);
      return;
    }

    const base = initial as Feature;
    const item: Feature = {
      ...base,
      name,
      category: ['class', 'species', 'feat'].includes(draft.category) ? draft.category : 'class',
      source: String(draft.source ?? '').trim(),
      description: String(draft.description ?? '').trim(),
      uses: buildUses(),
      tags: splitList(tagsText),
    };
    onSave(item);
  }

  const hasUsesField = kind === 'action' || kind === 'feature';

  return (
    <ModalShell
      eyebrow={isNew ? 'Owner tools' : 'Owner tools · Edit'}
      title={`${isNew ? labels.add : `Edit ${String((initial as { name: string }).name)}`}`}
      icon={isNew ? <Plus className="h-4 w-4" aria-hidden="true" /> : <Pencil className="h-4 w-4" aria-hidden="true" />}
      onClose={onClose}
      maxWidth="lg"
    >
      <form onSubmit={submit} noValidate>
        {error ? (
          <p role="alert" className="mb-4 rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2.5 text-sm text-crimson-ink">
            {error}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
          <TextInput id="item-name" label="Name" value={draft.name} onChange={(value) => set('name', value)} placeholder="Required" className="sm:col-span-2" />

          {kind === 'action' ? (
            <>
              <SelectInput id="item-category" label="Action group" value={String(draft.category)} onChange={(value) => set('category', value)} options={optionsFrom(ACTION_CATEGORY_LABELS)} />
              <TextInput id="item-type" label="Attack type" value={draft.type} onChange={(value) => set('type', value)} placeholder="Melee Weapon, Ranged Spell Attack…" />
              <TextInput id="item-attack" label="Hit bonus (blank for none)" type="number" value={draft.attackBonus} onChange={(value) => set('attackBonus', value)} placeholder="e.g. 4" />
              <TextInput id="item-hitdc" label="Save DC (optional)" type="number" min={0} value={draft.hitDc} onChange={(value) => set('hitDc', value)} placeholder="e.g. 13" />
              <TextInput id="item-override" label="Hit bonus override (optional)" type="number" value={draft.bonusOverride} onChange={(value) => set('bonusOverride', value)} placeholder="Replaces hit bonus" />
              <TextInput id="item-range" label="Range" value={draft.range} onChange={(value) => set('range', value)} placeholder="5 ft., 20/60 ft., 120 ft." />
              <TextInput id="item-damage" label="Damage" value={draft.damage} onChange={(value) => set('damage', value)} placeholder="1d12+2" />
              <TextInput id="item-damage-type" label="Damage type" value={draft.damageType} onChange={(value) => set('damageType', value)} placeholder="Slashing, Force…" />
              <TextInput id="item-props" label="Properties (comma separated)" value={propsText} onChange={setPropsText} placeholder="Heavy, Two-Handed, Cleave" className="sm:col-span-2" />
              <TextInput id="item-source" label="Source" value={draft.source} onChange={(value) => set('source', value)} placeholder="2024 Player's Handbook" />
              <TextInput id="item-tags" label="Tags (comma separated)" value={tagsText} onChange={setTagsText} placeholder="Damage, Combat" />
              <TextArea id="item-notes" label="Table notes" value={String(draft.notes ?? '')} onChange={(value) => set('notes', value)} rows={2} placeholder="Short reminders shown in the Actions table." className="sm:col-span-2" />
              <TextArea id="item-description" label="Description" value={String(draft.description ?? '')} onChange={(value) => set('description', value)} rows={4} />
              <CheckInput id="item-equipped" label="Equipped / active" checked={Boolean(draft.equipped)} onChange={(checked) => set('equipped', checked)} help="Unequipped actions stay listed with a note." />
              <TextInput id="item-mastery-name" label="Weapon mastery name (optional)" value={masteryName} onChange={setMasteryName} placeholder="Graze, Cleave, Vex…" />
              <TextArea id="item-mastery-desc" label="Weapon mastery rule (optional)" value={masteryDesc} onChange={setMasteryDesc} rows={3} className="sm:col-span-2" />
            </>
          ) : null}

          {kind === 'spell' ? (
            <>
              <SelectInput
                id="item-level"
                label="Spell level"
                value={String(draft.level)}
                onChange={(value) => set('level', value)}
                options={Array.from({ length: 10 }, (_, level) => ({ value: String(level), label: level === 0 ? 'Cantrip (0)' : `${ordinal(level)} level` }))}
              />
              <TextInput id="item-school" label="School" value={draft.school} onChange={(value) => set('school', value)} placeholder="Evocation, Enchantment…" />
              <TextInput id="item-casting-time" label="Casting time" value={draft.castingTime} onChange={(value) => set('castingTime', value)} placeholder="1 action" />
              <TextInput id="item-range" label="Range" value={draft.range} onChange={(value) => set('range', value)} placeholder="120 ft., Self, Touch…" />
              <TextInput id="item-components" label="Components" value={draft.components} onChange={(value) => set('components', value)} placeholder="V, S, M (a petrified eye of a newt)" />
              <TextInput id="item-duration" label="Duration" value={draft.duration} onChange={(value) => set('duration', value)} placeholder="Instantaneous, 1 hour…" />
              <SelectInput
                id="item-roll"
                label="Attack or save"
                value={draft.roll ?? ''}
                onChange={(value) => set('roll', value)}
                options={[
                  { value: '', label: 'Neither (utility / buff)' },
                  { value: 'attack', label: 'Spell attack roll (uses Spell Attack)' },
                  { value: 'save', label: 'Saving throw (uses Save DC)' },
                ]}
              />
              <TextInput id="item-attack" label="Attack bonus override (optional)" type="number" value={draft.attackBonus} onChange={(value) => set('attackBonus', value)} placeholder="Blank = use Spell Attack" />
              <TextInput id="item-savedc" label="Save DC override (optional)" type="number" min={0} value={draft.saveDc} onChange={(value) => set('saveDc', value)} placeholder="Blank = use Save DC" />
              <TextInput id="item-damage" label="Damage / effect" value={draft.damage} onChange={(value) => set('damage', value)} placeholder="1d10, +1d6, 5…" />
              <TextInput id="item-damage-type" label="Damage type" value={draft.damageType} onChange={(value) => set('damageType', value)} placeholder="Force, Fire, Cold…" />
              <TextInput id="item-source" label="Source" value={draft.source} onChange={(value) => set('source', value)} placeholder="2024 Player's Handbook" />
              <TextInput id="item-tags" label="Tags (comma separated)" value={tagsText} onChange={setTagsText} placeholder="Damage, Warlock" />
              <TextArea id="item-description" label="Description" value={String(draft.description ?? '')} onChange={(value) => set('description', value)} rows={5} placeholder="Full spell text or a short reminder." />
              <div className="grid grid-cols-1 gap-2 sm:col-span-2 sm:grid-cols-3">
                <CheckInput id="item-concentration" label="Concentration" checked={Boolean(draft.concentration)} onChange={(checked) => set('concentration', checked)} />
                <CheckInput id="item-ritual" label="Ritual" checked={Boolean(draft.ritual)} onChange={(checked) => set('ritual', checked)} />
                <CheckInput id="item-free-cast" label="Free cast (CAST)" checked={Boolean(draft.freeCast)} onChange={(checked) => set('freeCast', checked)} help="Shown with a CAST badge." />
              </div>
            </>
          ) : null}

          {kind === 'inventory' ? (
            <>
              <SelectInput id="item-category" label="Inventory group" value={String(draft.category)} onChange={(value) => set('category', value)} options={optionsFrom(INVENTORY_CATEGORY_LABELS)} />
              <TextInput id="item-source" label="Source" value={draft.source} onChange={(value) => set('source', value)} placeholder="2024 Player's Handbook, reward…" />
              <TextInput id="item-quantity" label="Quantity" type="number" min={0} value={draft.quantity} onChange={(value) => set('quantity', value)} />
              <TextInput id="item-weight" label="Weight each (lb.)" type="number" min={0} step={0.1} value={draft.weight} onChange={(value) => set('weight', value)} />
              <TextInput id="item-cost" label="Cost" value={draft.cost} onChange={(value) => set('cost', value)} placeholder="30 gp" />
              <TextInput id="item-props" label="Properties (comma separated)" value={propsText} onChange={setPropsText} placeholder="Heavy, Two-Handed, Pack…" />
              <TextInput id="item-tags" label="Tags (comma separated)" value={tagsText} onChange={setTagsText} placeholder="Weapon, Equipment" />
              <div className="grid grid-cols-1 gap-2 sm:col-span-2 sm:grid-cols-2">
                <CheckInput id="item-equipped" label="Equipped / active" checked={Boolean(draft.equipped)} onChange={(checked) => set('equipped', checked)} />
                <CheckInput id="item-attuned" label="Attuned" checked={Boolean(draft.attuned)} onChange={(checked) => set('attuned', checked)} help="Counts toward the Attunement filter." />
              </div>
              <TextArea id="item-description" label="Description" value={String(draft.description ?? '')} onChange={(value) => set('description', value)} rows={3} />
              <TextArea id="item-notes" label="Notes" value={String(draft.notes ?? '')} onChange={(value) => set('notes', value)} rows={2} />
            </>
          ) : null}

          {kind === 'feature' ? (
            <>
              <SelectInput id="item-category" label="Feature group" value={String(draft.category)} onChange={(value) => set('category', value)} options={optionsFrom(FEATURE_CATEGORY_LABELS)} />
              <TextInput id="item-source" label="Source" value={draft.source} onChange={(value) => set('source', value)} placeholder="Barbarian 1, Goliath, Origin Feat…" />
              <TextArea id="item-description" label="Rules text" value={String(draft.description ?? '')} onChange={(value) => set('description', value)} rows={5} />
              <TextInput id="item-tags" label="Tags (comma separated)" value={tagsText} onChange={setTagsText} placeholder="Barbarian, Bonus Action" className="sm:col-span-2" />
            </>
          ) : null}

          {hasUsesField ? (
            <div className="rounded-lg border border-crimson/12 bg-[#fbf6ec] p-3 sm:col-span-2">
              <CheckInput
                id="item-has-uses"
                label="Limited uses"
                checked={hasUses}
                onChange={setHasUses}
                help="Shows clickable use boxes on the sheet. Rests reset these uses."
              />
              {hasUses ? (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <TextInput id="item-uses-max" label="Maximum uses" type="number" min={1} value={usesMax} onChange={setUsesMax} />
                  <TextInput id="item-uses-used" label="Uses spent" type="number" min={0} value={usesUsed} onChange={setUsesUsed} />
                  <SelectInput
                    id="item-recharge"
                    label="Regains on"
                    value={recharge}
                    onChange={(value) => setRecharge(value === 'short' ? 'short' : 'long')}
                    options={[
                      { value: 'long', label: 'Long Rest' },
                      { value: 'short', label: 'Short Rest' },
                    ]}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-4">
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
            <X className="h-4 w-4" aria-hidden="true" />
            Cancel
          </button>
          <button type="submit" className="btn btn-crimson min-h-10">
            <Check className="h-4 w-4" aria-hidden="true" />
            {isNew ? labels.add : 'Save Changes'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
