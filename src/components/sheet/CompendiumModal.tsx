'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Check, Plus, Search, Shield, Sparkles, Star, Swords } from 'lucide-react';
import {
  COMPENDIUM_ATTRIBUTION,
  entryToActionItem,
  entryToInventoryItem,
  entryToSpell,
  weaponRangeLabel,
} from '@/lib/compendium';
import { fetchCompendium } from '@/lib/compendium-client';
import type {
  ActionItem,
  Character,
  CompendiumEntry,
  InventoryItem,
  Ruleset,
  RulesetFilter,
  Spell,
} from '@/lib/types';
import { RulesetBadge, RulesetToggle } from './RulesetBits';
import { ModalShell } from './ModalShell';

type CompendiumModalKind = 'spell' | 'inventory';
type InventoryFilter = 'all' | 'weapon' | 'armor' | 'gear' | 'magic-item';

interface Props {
  character: Character;
  kind: CompendiumModalKind;
  onClose: () => void;
  onAddSpell: (spell: Spell) => void;
  onAddInventory: (item: InventoryItem, action: ActionItem | null) => void;
  onCreateCustom: () => void;
}

const PAGE_SIZE = 60;

const LEVEL_FILTERS = [
  { value: 'all', label: 'All levels' },
  { value: '0', label: 'Cantrip' },
  ...Array.from({ length: 9 }, (_, index) => ({ value: String(index + 1), label: `Level ${index + 1}` })),
];

const INVENTORY_FILTERS: { value: InventoryFilter; label: string }[] = [
  { value: 'all', label: 'All categories' },
  { value: 'weapon', label: 'Weapon' },
  { value: 'armor', label: 'Armor' },
  { value: 'gear', label: 'Gear' },
  { value: 'magic-item', label: 'Magic Item' },
];

const CATEGORY_ORDER: Record<string, number> = { weapon: 0, armor: 1, gear: 2, 'magic-item': 3 };

function levelLabel(level: number): string {
  return level === 0 ? 'Cantrip' : `Level ${level}`;
}

function categoryLabel(category: CompendiumEntry['category']): string {
  if (category === 'magic-item') return 'Magic Item';
  if (category === 'spell') return 'Spell';
  if (category === 'condition') return 'Condition';
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function rulesetsFor(filter: RulesetFilter): Ruleset[] {
  return filter === 'both' ? ['2024', '2014'] : [filter];
}

function StatGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-md border border-crimson/10 bg-[#fbf6ec] px-2.5 py-2">
          <dt className="sheet-label">{item.label}</dt>
          <dd className="mt-0.5 whitespace-pre-line break-words text-sm font-semibold leading-snug text-ink">
            {item.value || '—'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CompendiumModal({ character, kind, onClose, onAddSpell, onAddInventory, onCreateCustom }: Props) {
  const [rulesetFilter, setRulesetFilter] = useState<RulesetFilter>(character.ruleset);
  const [entries, setEntries] = useState<CompendiumEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [inventoryFilter, setInventoryFilter] = useState<InventoryFilter>('all');
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selectedKey, setSelectedKey] = useState('');

  const isSpell = kind === 'spell';

  useEffect(() => {
    let active = true;
    const rulesets = rulesetsFor(rulesetFilter);
    const kinds: ('spells' | 'equipment' | 'magic-items')[] = isSpell ? ['spells'] : ['equipment', 'magic-items'];
    setLoading(true);
    setError('');
    Promise.all(rulesets.flatMap((ruleset) => kinds.map((entryKind) => fetchCompendium(ruleset, entryKind))))
      .then((lists) => {
        if (!active) return;
        setEntries(lists.flat());
      })
      .catch((err: unknown) => {
        if (!active) return;
        setEntries([]);
        setError(err instanceof Error ? err.message : 'Could not load the SRD compendium.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isSpell, rulesetFilter, retryKey]);

  useEffect(() => {
    setSelectedKey('');
    setVisible(PAGE_SIZE);
  }, [rulesetFilter]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [query, levelFilter, schoolFilter, classFilter, inventoryFilter]);

  const schoolOptions = useMemo(
    () =>
      Array.from(new Set(entries.map((entry) => entry.school ?? '').filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [entries],
  );

  const classOptions = useMemo(
    () =>
      Array.from(new Set(entries.flatMap((entry) => entry.classes ?? []))).sort((a, b) => a.localeCompare(b)),
    [entries],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    // Name matches come first; rules-text matches follow.
    const nameRank = (entry: CompendiumEntry) => (needle && entry.name.toLowerCase().includes(needle) ? 0 : 1);
    const list = entries.filter((entry) => {
      if (isSpell) {
        if (levelFilter !== 'all' && entry.level !== Number(levelFilter)) return false;
        if (schoolFilter !== 'all' && (entry.school ?? '') !== schoolFilter) return false;
        if (classFilter !== 'all' && !(entry.classes ?? []).includes(classFilter)) return false;
      } else if (inventoryFilter !== 'all' && entry.category !== inventoryFilter) {
        return false;
      }
      if (!needle) return true;
      const haystack = [
        entry.name,
        entry.school ?? '',
        entry.subtype,
        entry.rarity ?? '',
        entry.description,
        ...(entry.classes ?? []),
        ...(entry.properties ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });

    if (isSpell) {
      return list.sort(
        (a, b) =>
          nameRank(a) - nameRank(b) ||
          (a.level ?? 0) - (b.level ?? 0) ||
          a.name.localeCompare(b.name) ||
          b.ruleset.localeCompare(a.ruleset),
      );
    }
    return list.sort(
      (a, b) =>
        nameRank(a) - nameRank(b) ||
        (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9) ||
        a.name.localeCompare(b.name) ||
        b.ruleset.localeCompare(a.ruleset),
    );
  }, [entries, isSpell, query, levelFilter, schoolFilter, classFilter, inventoryFilter]);

  const selected = useMemo(
    () => entries.find((entry) => entry.key === selectedKey) ?? null,
    [entries, selectedKey],
  );

  function handleAdd() {
    if (!selected) return;
    if (isSpell) {
      onAddSpell(entryToSpell(selected));
      return;
    }
    const item = entryToInventoryItem(selected);
    const action = entryToActionItem(selected, item.id);
    onAddInventory(item, action);
  }

  const metaFor = (entry: CompendiumEntry): string => {
    if (entry.category === 'spell') {
      return [levelLabel(entry.level ?? 0), entry.school, (entry.classes ?? []).slice(0, 3).join(', ')]
        .filter(Boolean)
        .join(' · ');
    }
    return [
      categoryLabel(entry.category),
      entry.subtype,
      entry.cost || '',
      entry.rarity || '',
      entry.attunement ? 'Attunement' : '',
    ]
      .filter(Boolean)
      .join(' · ');
  };

  const previewStats = (entry: CompendiumEntry): { label: string; value: string }[] => {
    if (entry.category === 'spell') {
      return [
        { label: 'Casting Time', value: entry.castingTime ?? '' },
        { label: 'Range', value: entry.range ?? '' },
        { label: 'Components', value: entry.components ?? '' },
        { label: 'Duration', value: entry.duration ?? '' },
        { label: 'Level & School', value: [levelLabel(entry.level ?? 0), entry.school].filter(Boolean).join(' · ') },
        { label: 'Classes', value: (entry.classes ?? []).join(', ') },
        {
          label: 'Attack / Save',
          value: entry.roll === 'attack' ? 'Spell attack roll' : entry.roll === 'save' ? 'Saving throw' : '',
        },
        {
          label: 'Damage',
          value: [entry.damage, entry.damageType].filter(Boolean).join(' '),
        },
      ];
    }
    if (entry.category === 'weapon') {
      return [
        { label: 'Category', value: [categoryLabel(entry.category), entry.subtype].filter(Boolean).join(' · ') },
        { label: 'Damage', value: [entry.damageDice, entry.damageType].filter(Boolean).join(' ') },
        { label: 'Versatile', value: entry.damageDiceTwoHanded ?? '' },
        { label: 'Range', value: weaponRangeLabel(entry) },
        { label: 'Cost', value: entry.cost ?? '' },
        { label: 'Weight', value: entry.weight ? `${entry.weight} lb.` : '' },
        { label: 'Properties', value: (entry.properties ?? []).join(', ') },
        { label: 'Weapon Mastery', value: entry.mastery ? entry.mastery.name : '' },
      ];
    }
    if (entry.category === 'armor') {
      const dex = entry.acDexBonus ? (entry.acMaxBonus ? ` + DEX (max ${entry.acMaxBonus})` : ' + DEX') : '';
      return [
        { label: 'Category', value: [categoryLabel(entry.category), entry.subtype].filter(Boolean).join(' · ') },
        { label: 'Armor Class', value: entry.acBase != null ? `${entry.acBase}${dex}` : '' },
        { label: 'Strength', value: entry.strMinimum ? `${entry.strMinimum} required` : '' },
        { label: 'Stealth', value: entry.stealthDisadvantage ? 'Disadvantage' : '' },
        { label: 'Cost', value: entry.cost ?? '' },
        { label: 'Weight', value: entry.weight ? `${entry.weight} lb.` : '' },
      ];
    }
    return [
      { label: 'Category', value: [categoryLabel(entry.category), entry.subtype].filter(Boolean).join(' · ') },
      { label: 'Rarity', value: entry.rarity ?? '' },
      { label: 'Attunement', value: entry.attunement ? 'Required' : 'Not required' },
      { label: 'Bonus', value: entry.magicBonus ? `+${entry.magicBonus}` : '' },
      { label: 'Cost', value: entry.cost ?? '' },
      { label: 'Weight', value: entry.weight ? `${entry.weight} lb.` : '' },
    ];
  };

  return (
    <ModalShell
      eyebrow="Owner tools · SRD Compendium"
      title={isSpell ? 'Add Spell' : 'Add Equipment / Item'}
      icon={<BookOpenText className="h-4 w-4" aria-hidden="true" />}
      onClose={onClose}
      maxWidth="xl"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="max-w-xl text-[11px] leading-relaxed text-ink/50">
            {isSpell
              ? 'Search the official SRD spell lists for 2024 (SRD 5.2) and 2014 (SRD 5.1). Select a result to read the full spell, then add it to this sheet.'
              : 'Search the official SRD weapons, armor, gear, and magic items for 2024 (SRD 5.2) and 2014 (SRD 5.1). Weapons are added equipped and also appear on the Actions tab.'}
          </p>
          <button type="button" onClick={onCreateCustom} className="btn btn-outline btn-sm min-h-9 shrink-0">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Custom
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RulesetToggle value={rulesetFilter} onChange={setRulesetFilter} label="Ruleset filter" />
          <span className="text-[10px] leading-snug text-ink/45">
            Default for this character: <strong className="font-bold text-ink/65">{character.ruleset}</strong> · SRD 5.1 / 5.2
          </span>
        </div>

        <div className="relative">
          <label htmlFor="compendium-search" className="sr-only">
            Search the compendium
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
          <input
            id="compendium-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isSpell ? 'Search spell names, schools, or classes' : 'Search item names, types, or rules text'}
            className="field min-h-10 pl-9 text-sm"
          />
        </div>

        {isSpell ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <label htmlFor="compendium-level" className="sheet-label mb-1 block">
                Level
              </label>
              <select
                id="compendium-level"
                value={levelFilter}
                onChange={(event) => setLevelFilter(event.target.value)}
                className="field min-h-10 text-sm"
              >
                {LEVEL_FILTERS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="compendium-school" className="sheet-label mb-1 block">
                School
              </label>
              <select
                id="compendium-school"
                value={schoolFilter}
                onChange={(event) => setSchoolFilter(event.target.value)}
                className="field min-h-10 text-sm"
              >
                <option value="all">All schools</option>
                {schoolOptions.map((school) => (
                  <option key={school} value={school}>
                    {school}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="compendium-class" className="sheet-label mb-1 block">
                Class
              </label>
              <select
                id="compendium-class"
                value={classFilter}
                onChange={(event) => setClassFilter(event.target.value)}
                className="field min-h-10 text-sm"
              >
                <option value="all">All classes</option>
                {classOptions.map((className) => (
                  <option key={className} value={className}>
                    {className}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="sm:max-w-xs">
            <label htmlFor="compendium-category" className="sheet-label mb-1 block">
              Category
            </label>
            <select
              id="compendium-category"
              value={inventoryFilter}
              onChange={(event) => setInventoryFilter(event.target.value as InventoryFilter)}
              className="field min-h-10 text-sm"
            >
              {INVENTORY_FILTERS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2.5 text-sm text-crimson-ink">
            <span>{error}</span>
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn btn-outline btn-sm min-h-8">
              Try again
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="min-w-0">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/40" aria-live="polite">
              {loading ? 'Loading SRD entries…' : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}`}
            </p>
            <div className="thin-scrollbar max-h-[380px] overflow-y-auto rounded-lg border border-crimson/12">
              {loading ? (
                <p className="px-3 py-8 text-center text-sm text-ink/45">Loading the SRD compendium…</p>
              ) : filtered.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm leading-relaxed text-ink/50">
                  {entries.length === 0
                    ? 'No SRD entries were found. Try another ruleset or use Create Custom.'
                    : 'No entries match these filters. Try another ruleset, search word, or filter.'}
                </p>
              ) : (
                <ul className="divide-y divide-crimson/10">
                  {filtered.slice(0, visible).map((entry) => {
                    const active = entry.key === selectedKey;
                    return (
                      <li key={entry.key}>
                        <button
                          type="button"
                          onClick={() => setSelectedKey(entry.key)}
                          aria-pressed={active}
                          className={`flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors ${
                            active ? 'bg-crimson-soft/70' : 'hover:bg-crimson-soft/30'
                          }`}
                        >
                          <span className="mt-0.5 shrink-0 text-crimson-dark" aria-hidden="true">
                            {entry.category === 'spell' ? (
                              <Sparkles className="h-3.5 w-3.5" />
                            ) : entry.category === 'armor' ? (
                              <Shield className="h-3.5 w-3.5" />
                            ) : entry.category === 'weapon' ? (
                              <Swords className="h-3.5 w-3.5" />
                            ) : (
                              <BookOpenText className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="break-words text-sm font-semibold text-ink">{entry.name}</span>
                              <RulesetBadge ruleset={entry.ruleset} />
                            </span>
                            <span className="mt-0.5 block break-words text-[11px] leading-snug text-ink/50">
                              {metaFor(entry)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {!loading && filtered.length > visible ? (
              <div className="mt-2 text-center">
                <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="btn btn-outline btn-sm min-h-8">
                  Show more ({filtered.length - visible} left)
                </button>
              </div>
            ) : null}
          </div>

          <div className="thin-scrollbar min-w-0 rounded-lg border border-crimson/12 bg-white/70 md:max-h-[420px] md:overflow-y-auto">
            {selected ? (
              <div className="space-y-3 p-3.5">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="break-words font-display text-lg font-semibold leading-tight text-ink">{selected.name}</h3>
                    <RulesetBadge ruleset={selected.ruleset} />
                    {selected.ritual ? (
                      <span className="chip border-stone-200 bg-stone-50 !px-1.5 !py-0 !text-[8px] !tracking-[0.06em] text-ink/50">
                        RITUAL
                      </span>
                    ) : null}
                    {selected.concentration ? (
                      <span className="chip border-amber-300 bg-amber-50 !px-1.5 !py-0 !text-[8px] !tracking-[0.06em] text-amber-800">
                        CONCENTRATION
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 break-words text-[11px] leading-snug text-ink/50">
                    {[selected.subtype, selected.source].filter(Boolean).join(' · ')}
                  </p>
                </div>

                <StatGrid items={previewStats(selected)} />

                {selected.category === 'weapon' && selected.mastery ? (
                  <section className="rounded-lg border border-crimson/20 bg-gradient-to-b from-crimson-soft/70 to-[#fffaf4] px-3 py-2.5">
                    <div className="flex items-start gap-2">
                      <Star className="mt-0.5 h-4 w-4 shrink-0 text-crimson-dark" aria-hidden="true" />
                      <div>
                        <h4 className="font-display text-sm font-semibold text-ink">Mastery: {selected.mastery.name}</h4>
                        <p className="mt-1 text-sm leading-relaxed text-ink/75">
                          {selected.mastery.description || 'See the Weapon Mastery property in the rules.'}
                        </p>
                      </div>
                    </div>
                  </section>
                ) : null}

                {selected.description ? (
                  <section>
                    <h4 className="section-title">Description</h4>
                    <div className="ink-rule mt-1" />
                    <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink/75">
                      {selected.description}
                    </p>
                  </section>
                ) : null}

                {selected.higherLevels ? (
                  <section className="rounded-lg border border-crimson/15 bg-[#fbf6ec] px-3 py-2.5">
                    <h4 className="section-title">At Higher Levels</h4>
                    <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-ink/75">
                      {selected.higherLevels}
                    </p>
                  </section>
                ) : null}

                <button type="button" onClick={handleAdd} className="btn btn-crimson min-h-10 w-full">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add to Sheet
                </button>
              </div>
            ) : (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                <BookOpenText className="h-6 w-6 text-crimson/50" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-ink/50">
                  {loading
                    ? 'Loading SRD entries…'
                    : 'Select a result on the left to preview its full details and add it to your sheet.'}
                </p>
                <p className="text-[11px] text-ink/40">
                  <Check className="mr-1 inline h-3 w-3" aria-hidden="true" />
                  You can also create a custom homebrew {isSpell ? 'spell' : 'item'} at any time.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-crimson/10 pt-3">
          <p className="max-w-lg text-[10px] leading-relaxed text-ink/40">{COMPENDIUM_ATTRIBUTION}</p>
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
            Close
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
