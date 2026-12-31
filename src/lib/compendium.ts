import { clamp, uid } from './dnd';
import type {
  ActionItem,
  CompendiumCategory,
  CompendiumEntry,
  InventoryCategory,
  InventoryItem,
  Mastery,
  Ruleset,
  Spell,
} from './types';

/**
 * SRD compendium helpers. The D&D 5e API (https://www.dnd5eapi.co) returns
 * different payload shapes for 2014 (SRD 5.1) and 2024 (SRD 5.2). Everything
 * here normalizes both editions into one CompendiumEntry shape.
 */

export const COMPENDIUM_ATTRIBUTION =
  'SRD 5.1 (2014) and SRD 5.2 (2024) content from the D&D 5e API, licensed under Creative Commons CC-BY-4.0. Not affiliated with Wizards of the Coast.';

export type MasteryMap = Record<string, Mastery>;

type LooseRecord = Record<string, unknown>;

function isRecord(value: unknown): value is LooseRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function intValue(value: unknown, fallback: number): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : fallback;
}

function sourceLabel(ruleset: Ruleset): string {
  return `SRD ${ruleset === '2024' ? '5.2' : '5.1'} (${ruleset})`;
}

function entryKey(ruleset: Ruleset, kind: CompendiumEntry['kind'], index: string): string {
  return `${ruleset}:${kind}:${index}`;
}

function formatCost(value: unknown): string {
  if (!isRecord(value)) return '';
  const quantity = Number(value.quantity);
  const unit = text(value.unit);
  if (!unit) return '';
  return `${Number.isFinite(quantity) ? quantity : 0} ${unit}`;
}

function cleanParagraphs(value: unknown): string {
  const lines = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
  return lines
    .map((line) => String(line ?? '').trim())
    .filter(Boolean)
    .join('\n\n');
}

function normalizeCastingTime(value: unknown): string {
  const raw = text(value);
  if (!raw) return '';
  if (/^action$/i.test(raw)) return '1 action';
  if (/^bonus action$/i.test(raw)) return '1 bonus action';
  if (/^reaction$/i.test(raw)) return '1 reaction';
  return raw;
}

function pickLevelValue(map: LooseRecord, level: number): string | null {
  const exact = map[String(level)];
  if (typeof exact === 'string') return exact;
  const keys = Object.keys(map)
    .map((key) => Number(key))
    .filter((key) => Number.isFinite(key))
    .sort((a, b) => a - b);
  let best: number | null = null;
  for (const key of keys) {
    if (key <= level) best = key;
  }
  if (best !== null && typeof map[String(best)] === 'string') return String(map[String(best)]);
  return keys.length > 0 && typeof map[String(keys[0])] === 'string' ? String(map[String(keys[0])]) : null;
}

function extractSpellDamage(raw: LooseRecord, level: number): { damage: string; damageType: string } {
  const sources = Array.isArray(raw.damage) ? raw.damage : raw.damage ? [raw.damage] : [];
  const first = isRecord(sources[0]) ? sources[0] : null;
  if (!first) return { damage: '', damageType: '' };
  const damageType = isRecord(first.damage_type) ? text(first.damage_type.name).toLowerCase() : '';
  let damage = '';
  if (isRecord(first.damage_at_slot_level)) {
    damage = pickLevelValue(first.damage_at_slot_level, Math.max(1, level)) ?? '';
  } else if (isRecord(first.damage_at_character_level)) {
    damage = pickLevelValue(first.damage_at_character_level, 1) ?? '';
  } else if (typeof first.damage_dice === 'string') {
    damage = first.damage_dice;
  }
  return { damage, damageType };
}

export function normalizeSpell(raw: unknown, ruleset: Ruleset): CompendiumEntry | null {
  if (!isRecord(raw)) return null;
  const index = text(raw.index);
  const name = text(raw.name);
  if (!index || !name) return null;

  const level = clamp(intValue(raw.level, 0), 0, 9);
  const school = isRecord(raw.school) ? text(raw.school.name) : text(raw.school);
  const classes = Array.isArray(raw.classes)
    ? raw.classes.map((item) => (isRecord(item) ? text(item.name) : text(item))).filter(Boolean)
    : [];
  const description = (Array.isArray(raw.desc) ? raw.desc.map((line) => String(line ?? '')).join('\n\n') : String(raw.description ?? ''))
    .replace(/[ \t]+\n/g, '\n')
    .trim();
  const higherLevels = (Array.isArray(raw.higher_level)
    ? raw.higher_level.map((line) => String(line ?? '')).join(' ')
    : String(raw.higher_level ?? '')
  ).trim();
  const componentList = Array.isArray(raw.components) ? raw.components.map((item) => String(item)) : [];
  const material = text(raw.material).replace(/\.$/, '');
  const components = componentList.length
    ? `${componentList.join(', ')}${material ? ` (${material})` : ''}`
    : material
      ? `M (${material})`
      : '';

  const { damage, damageType } = extractSpellDamage(raw, level);
  let roll: 'attack' | 'save' | null = null;
  if (raw.dc) roll = 'save';
  else if (raw.attack_type || /spell attack/i.test(description)) roll = 'attack';

  return {
    key: entryKey(ruleset, 'spells', index),
    index,
    name,
    ruleset,
    kind: 'spells',
    category: 'spell',
    subtype: level === 0 ? 'Cantrip' : `Level ${level}`,
    source: sourceLabel(ruleset),
    description,
    ...(typeof raw.url === 'string' ? { url: raw.url } : {}),
    level,
    school,
    castingTime: normalizeCastingTime(raw.casting_time),
    range: text(raw.range),
    components,
    duration: text(raw.duration),
    concentration: Boolean(raw.concentration),
    ritual: Boolean(raw.ritual),
    classes,
    damage,
    damageType,
    roll,
    higherLevels,
  };
}

function weaponSubtype(raw: LooseRecord, categoryNames: string[]): string {
  const direct = text(raw.category_range);
  if (direct) return direct;
  const specific = categoryNames.find((name) => /(?:simple|martial).*(?:melee|ranged)/i.test(name));
  if (specific) return specific.replace(/\s*weapons?$/i, '');
  return [text(raw.weapon_category), text(raw.weapon_range)].filter(Boolean).join(' ');
}

function armorSubtype(raw: LooseRecord, categoryNames: string[]): string {
  const direct = text(raw.armor_category);
  if (direct) return direct;
  const specific = categoryNames.find((name) => /(?:light|medium|heavy|shield)/i.test(name));
  if (specific) return /^shields?$/i.test(specific) ? 'Shield' : specific;
  return 'Armor';
}

export function normalizeEquipment(raw: unknown, ruleset: Ruleset, masteryMap: MasteryMap = {}): CompendiumEntry | null {
  if (!isRecord(raw)) return null;
  const index = text(raw.index);
  const name = text(raw.name);
  if (!index || !name) return null;

  const rawDamage = isRecord(raw.damage) ? raw.damage : null;
  const damageDice = rawDamage ? text(rawDamage.damage_dice) : '';
  const damageType = rawDamage && isRecord(rawDamage.damage_type) ? text(rawDamage.damage_type.name).toLowerCase() : '';
  const twoHanded = isRecord(raw.two_handed_damage) ? text(raw.two_handed_damage.damage_dice) : '';
  const armorClass = isRecord(raw.armor_class) ? raw.armor_class : null;

  const category: CompendiumCategory = damageDice ? 'weapon' : armorClass ? 'armor' : 'gear';
  const categoryNames = Array.isArray(raw.equipment_categories)
    ? raw.equipment_categories.map((item) => (isRecord(item) ? text(item.name) : text(item))).filter(Boolean)
    : [];
  const category2014 = isRecord(raw.equipment_category) ? text(raw.equipment_category.name) : text(raw.equipment_category);

  const subtype =
    category === 'weapon'
      ? weaponSubtype(raw, categoryNames) || 'Weapon'
      : category === 'armor'
        ? armorSubtype(raw, categoryNames)
        : category2014 || categoryNames[0] || 'Adventuring Gear';

  let mastery: Mastery | null = null;
  if (ruleset === '2024' && isRecord(raw.mastery) && text(raw.mastery.name)) {
    const masteryIndex = text(raw.mastery.index);
    mastery = {
      name: text(raw.mastery.name),
      description: masteryMap[masteryIndex]?.description ?? '',
    };
  }

  const range = isRecord(raw.range) ? raw.range : null;
  const throwRange = isRecord(raw.throw_range) ? raw.throw_range : null;
  const activeRange = throwRange && typeof throwRange.normal === 'number' ? throwRange : range;
  const rangeNormal = activeRange && typeof activeRange.normal === 'number' ? activeRange.normal : null;
  const rangeLong = activeRange && typeof activeRange.long === 'number' ? activeRange.long : null;

  const properties = Array.isArray(raw.properties)
    ? raw.properties.map((item) => (isRecord(item) ? text(item.name) : text(item))).filter(Boolean)
    : [];

  const descriptionParts = [
    cleanParagraphs(raw.desc),
    cleanParagraphs(raw.description),
    cleanParagraphs(raw.special),
    cleanParagraphs(raw.notes),
  ].filter(Boolean);

  return {
    key: entryKey(ruleset, 'equipment', index),
    index,
    name,
    ruleset,
    kind: 'equipment',
    category,
    subtype,
    source: sourceLabel(ruleset),
    description: descriptionParts.join('\n\n'),
    ...(typeof raw.url === 'string' ? { url: raw.url } : {}),
    weight: Number(raw.weight) || 0,
    quantity: typeof raw.quantity === 'number' && raw.quantity > 0 ? raw.quantity : 1,
    cost: formatCost(raw.cost),
    properties,
    damageDice,
    damageDiceTwoHanded: twoHanded,
    damageType,
    rangeNormal,
    rangeLong,
    acBase: armorClass && typeof armorClass.base === 'number' ? armorClass.base : null,
    acDexBonus: armorClass ? Boolean(armorClass.dex_bonus) : false,
    acMaxBonus: armorClass && typeof armorClass.max_bonus === 'number' ? armorClass.max_bonus : null,
    stealthDisadvantage: Boolean(raw.stealth_disadvantage),
    strMinimum: typeof raw.str_minimum === 'number' ? raw.str_minimum : null,
    mastery,
  };
}

function parseMagicBonus(name: string, description: string): number | null {
  const match = description.match(/\+\s*(\d)\s+bonus to (?:AC|Armor Class|attack rolls and damage rolls|attack and damage rolls|attack rolls)/i);
  if (match) return Number(match[1]);
  const nameMatch = name.match(/\+\s*(\d)\s*$/);
  return nameMatch ? Number(nameMatch[1]) : null;
}

export function normalizeMagicItem(raw: unknown, ruleset: Ruleset): CompendiumEntry | null {
  if (!isRecord(raw)) return null;
  const index = text(raw.index);
  const name = text(raw.name);
  if (!index || !name) return null;

  const descLines = Array.isArray(raw.desc) ? raw.desc.map((line) => String(line ?? '').trim()).filter(Boolean) : [];
  const description = descLines.join('\n\n');
  const equipmentCategory = isRecord(raw.equipment_category)
    ? text(raw.equipment_category.name)
    : text(raw.equipment_category);
  const rarity = isRecord(raw.rarity) ? text(raw.rarity.name) : '';
  const attunement = typeof raw.attunement === 'boolean' ? raw.attunement : /requires attunement/i.test(description);
  const magicBonus = parseMagicBonus(name, description);
  const subtype = equipmentCategory || descLines[0]?.replace(/\s*\(.*$/, '') || 'Magic Item';

  const properties = [rarity, attunement ? 'Requires attunement' : ''].filter(Boolean);

  return {
    key: entryKey(ruleset, 'magic-items', index),
    index,
    name,
    ruleset,
    kind: 'magic-items',
    category: 'magic-item',
    subtype,
    source: sourceLabel(ruleset),
    description,
    ...(typeof raw.url === 'string' ? { url: raw.url } : {}),
    properties,
    magicBonus,
    rarity,
    attunement,
  };
}

export function normalizeCondition(raw: unknown, ruleset: Ruleset): CompendiumEntry | null {
  if (!isRecord(raw)) return null;
  const index = text(raw.index);
  const name = text(raw.name);
  if (!index || !name) return null;

  let effects: string[] = [];
  let summary = '';
  if (typeof raw.description === 'string') {
    // 2024 format: an intro line, then "**Effect Name.** Rules text" lines.
    const lines = raw.description
      .split('\n')
      .map((line) => line.replace(/\*\*/g, '').trim())
      .filter(Boolean);
    if (lines.length > 1) {
      // The first line is the intro ("While you have ..."); the rest are the effects.
      effects = lines.slice(1);
      summary = effects[0] ?? lines[0];
    } else {
      effects = lines;
    }
  } else if (Array.isArray(raw.desc)) {
    // 2014 format: a list of "- ..." bullets.
    effects = raw.desc
      .map((line) => String(line ?? '').replace(/^[-•]\s*/, '').trim())
      .filter(Boolean);
    summary = effects[0] ?? '';
  }
  if (!summary) summary = effects[0] ?? '';

  return {
    key: entryKey(ruleset, 'conditions', index),
    index,
    name,
    ruleset,
    kind: 'conditions',
    category: 'condition',
    subtype: 'Condition',
    source: sourceLabel(ruleset),
    description: [summary, ...effects].filter(Boolean).join('\n'),
    ...(typeof raw.url === 'string' ? { url: raw.url } : {}),
    conditionId: index,
    summary,
    effects,
  };
}

export function weaponRangeLabel(entry: Pick<CompendiumEntry, 'rangeNormal' | 'rangeLong'>): string {
  const normal = entry.rangeNormal ?? null;
  const long = entry.rangeLong ?? null;
  if (normal && long && long > normal) return `${normal}/${long} ft.`;
  if (normal) return `${normal} ft.`;
  return '';
}

export function entryToSpell(entry: CompendiumEntry): Spell {
  const description = [
    entry.description ?? '',
    entry.higherLevels ? `At Higher Levels. ${entry.higherLevels}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  return {
    id: uid(),
    name: entry.name,
    level: entry.level ?? 0,
    school: entry.school ?? '',
    castingTime: entry.castingTime ?? '',
    range: entry.range ?? '',
    components: entry.components ?? '',
    duration: entry.duration ?? '',
    concentration: Boolean(entry.concentration),
    ritual: Boolean(entry.ritual),
    roll: entry.roll ?? null,
    attackBonus: null,
    saveDc: null,
    damage: entry.damage ?? '',
    damageType: entry.damageType ?? '',
    description,
    source: entry.source,
    tags: ['SRD'],
    freeCast: false,
    classes: entry.classes ?? [],
    ruleset: entry.ruleset,
  };
}

function buildItemNotes(entry: CompendiumEntry): string {
  const parts: string[] = [];
  if (entry.category === 'weapon') {
    const range = weaponRangeLabel(entry);
    if (range) parts.push(`Range: ${range}`);
    if (entry.damageDice) parts.push(`Damage: ${entry.damageDice}${entry.damageType ? ` ${entry.damageType}` : ''}`);
    if (entry.damageDiceTwoHanded) parts.push(`Versatile: ${entry.damageDiceTwoHanded}`);
    if (entry.mastery) {
      parts.push(`Mastery: ${entry.mastery.name}${entry.mastery.description ? ` — ${entry.mastery.description}` : ''}`);
    }
  } else if (entry.category === 'armor') {
    if (entry.acBase !== null && entry.acBase !== undefined) {
      const dex = entry.acDexBonus ? (entry.acMaxBonus ? ` + DEX (max ${entry.acMaxBonus})` : ' + DEX') : '';
      parts.push(`AC: ${entry.acBase}${dex}`);
    }
    if (entry.strMinimum) parts.push(`Strength ${entry.strMinimum} required`);
    if (entry.stealthDisadvantage) parts.push('Disadvantage on Stealth');
  } else if (entry.category === 'magic-item') {
    if (entry.rarity) parts.push(entry.rarity);
    if (entry.attunement) parts.push('Requires attunement');
    if (entry.magicBonus) parts.push(`+${entry.magicBonus} bonus`);
  }
  if (entry.quantity && entry.quantity > 1) parts.push(`Bundle of ${entry.quantity}`);
  return parts.join(' · ');
}

export function entryToInventoryItem(entry: CompendiumEntry): InventoryItem {
  const isWeapon = entry.category === 'weapon';
  const isArmor = entry.category === 'armor';
  const isMagic = entry.category === 'magic-item';
  const category: InventoryCategory = isWeapon || isArmor ? 'equipment' : isMagic ? (entry.attunement ? 'attunement' : 'other') : 'backpack';
  const armorKind: InventoryItem['armorKind'] =
    isArmor && entry.acBase !== null && entry.acBase !== undefined
      ? /shield/i.test(entry.subtype ?? '')
        ? 'shield'
        : 'armor'
      : undefined;
  const tags: string[] = [isWeapon ? 'Weapon' : isArmor ? (armorKind === 'shield' ? 'Shield' : 'Armor') : isMagic ? 'Magic Item' : 'Gear'];
  if (entry.rarity) tags.push(entry.rarity);
  const properties = [...(entry.properties ?? []), ...(entry.subtype ? [entry.subtype] : [])];

  return {
    id: uid(),
    name: entry.name,
    category,
    description: entry.description ?? '',
    quantity: entry.quantity ?? 1,
    weight: entry.weight ?? 0,
    cost: entry.cost ?? '',
    // Compendium weapons start equipped so they also appear on the Actions tab.
    equipped: isWeapon,
    attuned: false,
    notes: buildItemNotes(entry),
    properties,
    source: entry.source,
    tags,
    ...(isWeapon
      ? {
          damage: entry.damageDice ?? '',
          damageType: entry.damageType ?? '',
          range: weaponRangeLabel(entry),
          mastery: entry.mastery ?? null,
          ruleset: entry.ruleset,
        }
      : { ruleset: entry.ruleset }),
    ...(armorKind && typeof entry.acBase === 'number'
      ? {
          armorKind,
          acBase: entry.acBase,
          ...(armorKind === 'armor'
            ? { acDexBonus: Boolean(entry.acDexBonus), acMaxBonus: entry.acMaxBonus ?? null }
            : {}),
        }
      : {}),
  };
}

export function entryToActionItem(entry: CompendiumEntry, inventoryId?: string, equipped = true): ActionItem | null {
  if (entry.category !== 'weapon') return null;
  const range = weaponRangeLabel(entry);
  const typeLabel = /weapon$/i.test(entry.subtype) ? entry.subtype : entry.subtype ? `${entry.subtype} Weapon` : 'Weapon';
  const notesParts: string[] = [];
  if (entry.damageDiceTwoHanded) notesParts.push(`Versatile: ${entry.damageDiceTwoHanded}`);
  if (entry.mastery) notesParts.push(`Mastery: ${entry.mastery.name}`);

  return {
    id: uid(),
    name: entry.name,
    category: 'attack',
    type: typeLabel,
    attackBonus: null,
    bonusOverride: null,
    range: range || '5 ft.',
    hitDc: null,
    damage: entry.damageDice ?? '',
    damageType: entry.damageType ?? '',
    notes: notesParts.join(' · '),
    description: entry.description ?? '',
    properties: entry.properties ?? [],
    mastery: entry.mastery ?? null,
    source: entry.source,
    tags: ['Weapon', entry.ruleset],
    equipped,
    uses: null,
    ...(inventoryId ? { custom: { inventoryId } } : {}),
    ruleset: entry.ruleset,
  };
}

/** True when an inventory item has enough weapon data to make a rollable attack entry. */
export function isWeaponInventoryItem(item: InventoryItem): boolean {
  if (item.damage) return true;
  if (item.tags.some((tag) => /^weapons?$/i.test(tag.trim()))) return true;
  return item.properties.some((property) => /^(?:weapon|weapons)$/i.test(property.trim()));
}

/** Build the Actions-tab attack entry that mirrors an equipped inventory weapon. */
export function actionFromInventoryItem(item: InventoryItem, equipped = item.equipped): ActionItem | null {
  if (!isWeaponInventoryItem(item)) return null;
  const subtype = item.properties.find((property) => /(?:simple|martial|melee|ranged)/i.test(property)) ?? '';
  const typeLabel = subtype ? (/weapon$/i.test(subtype) ? subtype : `${subtype} Weapon`) : 'Weapon';
  const notesParts: string[] = [];
  if (item.range) notesParts.push(`Range: ${item.range}`);
  if (item.mastery) notesParts.push(`Mastery: ${item.mastery.name}`);
  return {
    id: uid(),
    name: item.name,
    category: 'attack',
    type: typeLabel,
    attackBonus: null,
    bonusOverride: null,
    range: item.range || '5 ft.',
    hitDc: null,
    damage: item.damage ?? '',
    damageType: item.damageType ?? '',
    notes: notesParts.join(' · '),
    description: item.description,
    properties: item.properties,
    mastery: item.mastery ?? null,
    source: item.source,
    tags: ['Weapon', ...(item.ruleset ? [item.ruleset] : [])],
    equipped,
    uses: null,
    custom: { inventoryId: item.id },
    ...(item.ruleset ? { ruleset: item.ruleset } : {}),
  };
}

/** Case-insensitive duplicate check used before adding an item to the sheet. */
export function compendiumNameKey(name: string, extra?: string | number): string {
  return `${name.trim().toLowerCase()}|${extra ?? ''}`;
}
