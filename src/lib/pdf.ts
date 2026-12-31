import {
  ABILITIES,
  ABILITY_KEYS,
  SKILLS,
  XP_THRESHOLDS,
  abilityModifier,
  asInt,
  blankCharacter,
  characterSubtitle,
  clamp,
  levelFromXp,
  normalizeCharacter,
  proficiencyBonus,
  uid,
} from './dnd';
import type {
  AbilityKey,
  ActionCategory,
  ActionItem,
  Character,
  Feature,
  FeatureCategory,
  ImportResult,
  InventoryItem,
  ReviewField,
  Spell,
} from './types';

export interface AcroField {
  name: string;
  value: string;
  checked?: boolean;
}

/** One text token with its position on a PDF page. Used by layout-based readers. */
export interface PositionedText {
  page: number;
  x: number;
  y: number;
  text: string;
  width?: number;
  height?: number;
}

interface Section {
  aliases: string[];
  level?: number;
}

interface Reader {
  kind: 'acroform' | 'text';
  get: (aliases: string[]) => string | undefined;
  section: (aliases: string[], level?: number, keepSpellHeadings?: boolean) => string | undefined;
  getBool?: (aliases: string[]) => boolean | undefined;
  all: () => AcroField[];
  text: string;
}

function norm(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clean(value: string | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function lines(value: string | undefined): string[] {
  return (value ?? '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/^[\s•*\-–—]+/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function firstInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = value.replace(/,/g, '').match(/[+-]?\d+/);
  return match ? Number(match[0]) : undefined;
}

function compactNumber(value: string): number | undefined {
  const match = value.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : undefined;
}

function makeAcroReader(fields: AcroField[]): Reader {
  const map = new Map<string, AcroField>();
  for (const field of fields) {
    const key = norm(field.name);
    if (key) map.set(key, field);
  }
  const find = (aliases: string[]): AcroField | undefined => {
    for (const alias of aliases) {
      const found = map.get(norm(alias));
      if (found) return found;
    }
    return undefined;
  };
  return {
    kind: 'acroform',
    text: '',
    all: () => [...map.values()],
    get: (aliases) => {
      const field = find(aliases);
      if (!field) return undefined;
      const value = clean(field.value);
      return value || undefined;
    },
    section: (aliases) => {
      const field = find(aliases);
      if (!field) return undefined;
      const value = field.value.replace(/\r/g, '').trim();
      return value || undefined;
    },
    getBool: (aliases) => {
      const field = find(aliases);
      if (!field) return undefined;
      if (typeof field.checked === 'boolean') return field.checked;
      const value = clean(field.value).toLowerCase();
      // D&D Beyond uses bullets and "P" as proficiency marks in its widgets.
      if (['true', 'yes', 'on', '1', 'x', 'p', 'y', '•', '✓', '✔'].includes(value)) return true;
      if (['false', 'no', 'off', '0', '', '-', '--', '—'].includes(value)) return false;
      return undefined;
    },
  };
}

function makeTextReader(rawText: string): Reader {
  const text = rawText.replace(/\r/g, '');
  const get = (aliases: string[]): string | undefined => {
    for (const alias of aliases) {
      // Accept "Label: value", "Label - value" and "Label value" (Shard style).
      const re = new RegExp(`(?:^|\\n)\\s*${escapeRegex(alias)}\\s*(?::|-|\\s)\\s*([^\\n]+)`, 'i');
      const match = text.match(re);
      if (match && clean(match[1])) return clean(match[1]);
    }
    return undefined;
  };
  return {
    kind: 'text',
    text,
    all: () => [],
    get,
    section: (aliases, _level, keepSpellHeadings) => {
      // In a spell block, lines such as "Cantrip: Fire Bolt" or "3rd Level
      // Spells:" belong to the block instead of ending it.
      const boundary = keepSpellHeadings
        ? `(?=\\n\\s*(?!(?:cantrips?|level\\s+\\d+|\\d+(?:st|nd|rd|th)[- ]level)\\s*[:\\-–—]\\s*\\S)[A-Z][A-Za-z0-9 &/'’()-]{1,44}\\s*[:\\-]|$)`
        : `(?=\\n\\s*[A-Z][A-Za-z0-9 &/'’()-]{1,44}\\s*[:\\-]|$)`;
      for (const alias of aliases) {
        const re = new RegExp(
          `(?:^|\\n)\\s*${escapeRegex(alias)}\\s*[:\\-]\\s*([\\s\\S]*?)${boundary}`,
          'i',
        );
        const match = text.match(re);
        if (match && match[1].trim()) return match[1].trim();
      }
      return undefined;
    },
  };
}

// ---------------------------------------------------------------------------
// Section text parsers. They accept readable lines and skip headings.
// ---------------------------------------------------------------------------

export function parseActionsText(text: string | undefined): ActionItem[] {
  const result: ActionItem[] = [];
  for (const rawLine of lines(text)) {
    if (/^(actions?|attacks?(?:\s*(?:&|and)\s*spellcasting)?|name|atk|attack|damage|notes|weapon|type)\b[:\s]*$/i.test(rawLine)) continue;
    if (/^(name|attack|atk bonus|damage\/type|notes)\b/i.test(rawLine) && rawLine.length < 60) continue;
    if (rawLine.length > 220) continue;

    const match = rawLine.match(
      /^(.{2,70}?)\s+([+-]\d{1,2})(?:\s+(?:reach\s+)?(\d+(?:\/\d+)?\s*(?:ft\.?|feet)))?\s+(\d+d\d+(?:\s*[+-]\s*\d+)?)\s*(.*)$/i,
    );
    if (match) {
      const [, name, bonus, range, damage, rest] = match;
      const typeParts = rest.split(/[,;·]/).map((part) => part.trim()).filter(Boolean);
      const damageType = typeParts[0] ?? '';
      const notes = typeParts.slice(1).join(', ');
      result.push({
        id: uid(),
        name: clean(name),
        category: 'attack',
        type: 'Attack (imported)',
        attackBonus: Number(bonus),
        bonusOverride: null,
        range: clean(range ?? '').replace(/(ft|feet)$/i, '$1.'),
        hitDc: null,
        damage: damage.replace(/\s+/g, ''),
        damageType: /^[A-Za-z ]{2,20}$/.test(damageType) ? damageType : '',
        notes: notes || clean(rest),
        description: '',
        properties: [],
        mastery: null,
        source: 'PDF import',
        tags: ['Imported'],
        equipped: true,
        uses: null,
      });
      continue;
    }

    if (/^(cantrips?|spells?|features?|traits?|equipment|inventory|notes?)\b/i.test(rawLine)) continue;
    result.push({
      id: uid(),
      name: rawLine.slice(0, 70),
      category: 'other',
      type: 'Imported',
      attackBonus: null,
      bonusOverride: null,
      range: '',
      hitDc: null,
      damage: '',
      damageType: '',
      notes: rawLine.length > 70 ? rawLine.slice(70) : '',
      description: '',
      properties: [],
      mastery: null,
      source: 'PDF import',
      tags: ['Imported'],
      equipped: false,
      uses: null,
    });
  }
  return result.slice(0, 40);
}

export function parseSpellsText(text: string | undefined, defaultLevel = 1): Spell[] {
  const result: Spell[] = [];
  const seen = new Set<string>();
  let currentLevel = defaultLevel;
  for (const rawLine of lines(text)) {
    if (rawLine.length > 160) continue;
    // Standalone headings set the level for the lines that follow.
    const heading = rawLine.match(/^(cantrips?|(?:(?:level\s+)?(\d+)(?:st|nd|rd|th)[- ]level|level\s+(\d+))(?:\s+spells?)?)\s*:?\s*$/i);
    if (heading) {
      currentLevel = /^cantrip/i.test(heading[1]) ? 0 : clamp(asInt(heading[2] ?? heading[3], defaultLevel), 0, 9);
      continue;
    }
    if (/^(spells?|spellcasting)\s*:?\s*$/i.test(rawLine)) {
      currentLevel = defaultLevel === 0 ? 1 : defaultLevel;
      continue;
    }
    if (/^(name|spell save dc|spell attack bonus|spellcasting ability)\b[^:]*:?\s*$/i.test(rawLine)) continue;
    if (/^(spellcasting ability|spell save dc|spell attack bonus)\b/i.test(rawLine)) continue;
    let line = rawLine;
    let level = currentLevel;
    const prefix = line.match(/^(cantrip|level\s+(\d+)|(\d+)(?:st|nd|rd|th)[- ]level)\s*[:\-–—]\s*/i);
    if (prefix) {
      level = /cantrip/i.test(prefix[1]) ? 0 : clamp(asInt(prefix[2] ?? prefix[3], defaultLevel), 0, 9);
      line = line.slice(prefix[0].length);
    }
    const parts = line.split(/\s+[—–]\s+|\s+-\s+/);
    let name = parts[0].trim();
    const details = parts.slice(1).join(' — ');
    name = name.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+\d+(?:st|nd|rd|th)[- ]level.*$/i, '').trim();
    if (name.length < 2 || name.length > 60) continue;
    const key = `${level}:${name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      id: uid(),
      name,
      level: clamp(level, 0, 9),
      school: '',
      castingTime: '',
      range: '',
      components: '',
      duration: '',
      concentration: /concentration/i.test(details),
      ritual: /ritual/i.test(details),
      roll: null,
      attackBonus: null,
      saveDc: null,
      damage: '',
      damageType: '',
      description: details,
      source: 'PDF import',
      tags: ['Imported'],
      freeCast: false,
    });
  }
  return result.slice(0, 80);
}

export function parseInventoryText(text: string | undefined): InventoryItem[] {
  const result: InventoryItem[] = [];
  for (const rawLine of lines(text)) {
    if (/^(equipment|inventory|treasure|other possessions|name|qty|weight|cost)\b[:\s]*$/i.test(rawLine)) continue;
    if (rawLine.length > 200) continue;
    let base = rawLine;
    let quantity = 1;
    let weight = 0;
    let cost = '';
    const paren = rawLine.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    if (paren) {
      base = paren[1].trim();
      const meta = paren[2];
      const qtyMatch = meta.match(/(?:qty|quantity|x|×)\s*(\d+)/i);
      if (qtyMatch) quantity = Math.max(1, Number(qtyMatch[1]));
      const weightMatch = meta.match(/([\d.]+)\s*lb\.?/i);
      if (weightMatch) weight = Number(weightMatch[1]);
      const costMatch = meta.match(/([\d.,]+)\s*(gp|sp|cp|pp|ep)\b/i);
      if (costMatch) cost = `${costMatch[1]} ${costMatch[2].toLowerCase()}`;
    }
    const qtyMatch = base.match(/^(.*?)\s*(?:[x×]\s*(\d+)|\((\d+)\))\s*$/i);
    let name = base;
    if (qtyMatch) {
      name = qtyMatch[1].trim();
      quantity = Math.max(1, Number(qtyMatch[2] ?? qtyMatch[3]));
    }
    name = name.replace(/^[•*\-–—]\s*/, '').trim();
    if (name.length < 2 || name.length > 80) continue;
    if (/^(equipment|inventory|treasure|other possessions)$/i.test(name)) continue;
    result.push({
      id: uid(),
      name,
      category: 'backpack',
      description: '',
      quantity,
      weight: Number.isFinite(weight) ? weight : 0,
      cost,
      equipped: false,
      attuned: false,
      notes: '',
      properties: [],
      source: 'PDF import',
      tags: ['Imported'],
    });
  }
  return result.slice(0, 80);
}

export function parseFeaturesText(text: string | undefined, category: FeatureCategory = 'class'): Feature[] {
  const result: Feature[] = [];
  const seen = new Set<string>();
  for (const rawLine of lines(text)) {
    if (/^(features?|traits?|class features|species traits|racial traits|feats?|name)\b[:\s]*$/i.test(rawLine)) continue;
    if (rawLine.length > 500) continue;
    const split = rawLine.match(/^(.{2,60}?)\s*(?:[—–:]|\s-\s)\s+(.+)$/);
    const name = (split ? split[1] : rawLine).replace(/\.$/, '').trim();
    if (name.length < 2 || name.length > 60) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      id: uid(),
      name,
      category,
      source: 'PDF import',
      description: split ? split[2].trim() : '',
      uses: null,
      tags: ['Imported'],
    });
  }
  return result.slice(0, 60);
}

// ---------------------------------------------------------------------------
// Structured field helpers (AcroForm widgets, D&D Beyond widgets, Shard export)
// ---------------------------------------------------------------------------

function fieldMap(reader: Reader): Map<string, string> {
  const map = new Map<string, string>();
  for (const field of reader.all()) map.set(norm(field.name), field.value ?? '');
  return map;
}

function formatRangeValue(raw: string): string {
  const value = clean(raw);
  if (!value) return '';
  if (/^(self|touch|special|sight|unlimited)$/i.test(value)) return value[0].toUpperCase() + value.slice(1).toLowerCase();
  if (/ft\.?|feet/i.test(value)) return value.replace(/ft\b\.?/i, 'ft.');
  return `${value} ft.`;
}

function parseDdbActions(reader: Reader): ActionItem[] {
  const map = fieldMap(reader);
  if (![...map.keys()].some((key) => key.startsWith('wpn'))) return [];
  const get = (name: string) => clean(map.get(norm(name)));
  const result: ActionItem[] = [];
  const categories: ActionCategory[] = ['attack', 'action', 'bonus', 'reaction', 'other', 'limited'];

  for (let i = 1; i <= 20; i += 1) {
    const name = get(`Wpn Name ${i}`) || (i === 1 ? get('Wpn Name') : '');
    if (!name) continue;
    const attackBonus = firstInt(get(`Wpn${i} AtkBonus`));
    const hitDc = firstInt(get(`Wpn${i} HitDc`));
    const categoryRaw = get(`Wpn${i} Category`).toLowerCase() as ActionCategory;
    const category = categories.includes(categoryRaw) ? categoryRaw : 'attack';
    const damageRaw = get(`Wpn${i} Damage`);
    const notesRaw = get(`Wpn Notes ${i}`);
    const description = get(`Wpn${i} Description`);
    const rangeRaw = get(`Wpn${i} Range`);
    const rangeMatch = notesRaw.match(/Range\s*\(([^)]+)\)/i);
    const damageMatch = damageRaw.match(/^(\d+(?:d\d+)?(?:\s*[+-]\s*\d+)?)\s*(.*)$/i);
    const damageType = damageMatch ? damageMatch[2].trim() : '';
    const notes = notesRaw.replace(/,?\s*Range\s*\([^)]+\)/i, '').replace(/^,\s*|,\s*$/g, '').trim();

    result.push({
      id: uid(),
      name,
      category,
      type: get(`Wpn${i} Type`) || (category === 'attack' ? 'Attack (imported)' : 'Imported'),
      attackBonus: attackBonus ?? null,
      bonusOverride: null,
      range: formatRangeValue(rangeMatch?.[1] ?? rangeRaw),
      hitDc: hitDc ?? null,
      damage: damageMatch ? damageMatch[1].replace(/\s+/g, '') : damageRaw,
      damageType: damageType && damageType.length <= 30 ? damageType : '',
      notes,
      description,
      properties: notes.split(/,\s*/).map((part) => part.trim()).filter(Boolean),
      mastery: null,
      source: 'PDF import',
      tags: ['Imported'],
      equipped: true,
      uses: null,
    });
  }
  return result;
}

function spellLevelFromHeading(value: string | undefined): number | undefined {
  const heading = clean(value);
  if (!heading) return undefined;
  if (/cantrip/i.test(heading)) return 0;
  const match = heading.match(/\b(\d+)(?:st|nd|rd|th)\s+(?:level|spells?)|\blevel\s+(\d+)\b|^\W*(\d+)\W*$/i);
  if (!match) return undefined;
  return clamp(asInt(match[1] ?? match[2] ?? match[3], 1), 0, 9);
}

function formatCastingTime(raw: string): string {
  const value = clean(raw);
  const short = value.match(/^(\d+)\s*(BA|[ABR])$/i);
  if (short) {
    const unit = short[2].toUpperCase() === 'A' ? 'action' : short[2].toUpperCase() === 'BA' ? 'bonus action' : 'reaction';
    return `${short[1]} ${unit}`;
  }
  return value;
}

function normalizeComponents(raw: string): string {
  return clean(raw).replace(/\s*,\s*/g, ', ');
}

function parseDdbSpells(reader: Reader): Spell[] {
  const all = reader.all();
  if (!all.some((field) => /^spellname\d+$/i.test(norm(field.name)))) return [];
  const map = new Map<string, string>();
  for (const field of all) map.set(norm(field.name), field.value ?? '');
  const get = (name: string) => clean(map.get(norm(name)));

  const result: Spell[] = [];
  const seen = new Set<string>();
  let level = 1;
  for (const field of all) {
    const key = norm(field.name);
    const header = key.match(/^spellheader(\d+)$/);
    if (header) {
      const parsed = spellLevelFromHeading(field.value);
      if (parsed !== undefined) level = parsed;
      continue;
    }
    const nameKey = key.match(/^spellname(\d+)$/);
    if (!nameKey) continue;
    const index = nameKey[1];
    const name = get(`spellName${index}`).replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (name.length < 2) continue;
    const explicitLevel = firstInt(get(`spellLevel${index}`));
    const spellLevel = clamp(explicitLevel ?? level, 0, 9);
    const dedupe = `${spellLevel}:${name.toLowerCase()}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);

    const saveHit = get(`spellSaveHit${index}`);
    const saveDc = firstInt(saveHit.match(/(?:STR|DEX|CON|INT|WIS|CHA|DC)\s*(\d+)/i)?.[1]);
    const attackBonus = firstInt(saveHit.match(/([+-]\d+)/)?.[1]);
    const castingTime = formatCastingTime(get(`spellCastingTime${index}`));
    const duration = get(`spellDuration${index}`);
    const source = get(`spellSource${index}`);
    const description = get(`spellDescription${index}`) || get(`spellNotes${index}`);

    result.push({
      id: uid(),
      name,
      level: spellLevel,
      school: get(`spellSchool${index}`),
      castingTime,
      range: get(`spellRange${index}`),
      components: normalizeComponents(get(`spellComponents${index}`)),
      duration,
      concentration: /concentration/i.test(duration),
      ritual: /ritual/i.test(duration) || /ritual/i.test(castingTime),
      roll: attackBonus !== undefined ? 'attack' : saveDc !== undefined ? 'save' : null,
      attackBonus: attackBonus ?? null,
      saveDc: saveDc ?? null,
      damage: '',
      damageType: '',
      description,
      source: 'PDF import',
      tags: source ? ['Imported', source] : ['Imported'],
      freeCast: false,
    });
  }
  return result;
}

function parseDdbInventory(reader: Reader): InventoryItem[] {
  const map = fieldMap(reader);
  if (![...map.keys()].some((key) => key.startsWith('eqname'))) return [];
  const get = (name: string) => clean(map.get(norm(name)));
  const result: InventoryItem[] = [];

  for (let i = 0; i <= 99; i += 1) {
    const name = get(`Eq Name${i}`);
    if (!name || /^(cp|sp|ep|gp|pp|copper|silver|electrum|gold|platinum)( pieces?)?$/i.test(name)) continue;
    const quantity = Math.max(1, firstInt(get(`Eq Qty${i}`)) ?? 1);
    const totalWeight = compactNumber(get(`Eq Weight${i}`)) ?? 0;
    const weight = quantity > 1 ? Math.round((totalWeight / quantity) * 100) / 100 : totalWeight;
    result.push({
      id: uid(),
      name,
      category: 'backpack',
      description: '',
      quantity,
      weight,
      cost: get(`Eq Cost${i}`),
      equipped: false,
      attuned: false,
      notes: '',
      properties: [],
      source: 'PDF import',
      tags: ['Imported'],
    });
  }
  return result;
}

function parseProficiencyBlock(text: string | undefined): Partial<Record<'armor' | 'weapons' | 'tools' | 'languages', string>> {
  const result: Partial<Record<'armor' | 'weapons' | 'tools' | 'languages', string>> = {};
  if (!text) return result;
  const re = /===\s*(ARMOR|WEAPONS|TOOLS|LANGUAGES)\s*===([\s\S]*?)(?====|$)/gi;
  for (const match of text.matchAll(re)) {
    const key = match[1].toLowerCase() as 'armor' | 'weapons' | 'tools' | 'languages';
    const value = clean(match[2]);
    if (value) result[key] = value;
  }
  return result;
}

function parseDdbFeatures(reader: Reader): Feature[] {
  const map = fieldMap(reader);
  const keys = [...map.keys()]
    .map((key) => ({ key, match: key.match(/^featurestraits(\d+)$/) }))
    .filter((entry): entry is { key: string; match: RegExpMatchArray } => !!entry.match)
    .sort((a, b) => Number(a.match[1]) - Number(b.match[1]));
  if (keys.length === 0) return [];

  const raw = keys.map((entry) => map.get(entry.key) ?? '').join('\n');
  const result: Feature[] = [];
  let category: FeatureCategory = 'class';
  let current: Feature | null = null;
  const flush = () => {
    if (!current) return;
    current.description = current.description.replace(/\n{2,}/g, '\n').trim();
    if (!(current.name.startsWith('Core ') && !current.description)) result.push(current);
    current = null;
  };

  for (const rawLine of raw.split('\n')) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) {
      if (current && current.description && !current.description.endsWith('\n')) current.description += '\n';
      continue;
    }
    const heading = line.match(/^===\s*(.+?)\s*===$/);
    if (heading) {
      flush();
      const title = heading[1];
      category = /species|racial/i.test(title) ? 'species' : /\bfeats?\b/i.test(title) ? 'feat' : 'class';
      continue;
    }
    const nameMatch = line.match(/^\*\s+(.+?)(?:\s+•.*)?$/);
    if (nameMatch) {
      flush();
      const name = nameMatch[1].trim();
      if (name.length >= 2) {
        current = { id: uid(), name, category, source: 'PDF import', description: '', uses: null, tags: ['Imported'] };
      }
      continue;
    }
    if (!current) continue;
    const cleaned = line.replace(/^\|\s*/, '').trim();
    if (!cleaned) continue;
    current.description = current.description ? `${current.description.replace(/\n+$/, '')} ${cleaned}` : cleaned;
  }
  flush();
  return result;
}

// ---------------------------------------------------------------------------
// Mapping to the character JSON schema
// ---------------------------------------------------------------------------

const REVIEW_SPEC: { key: string; label: string; group: string }[] = [
  { key: 'name', label: 'Character name', group: 'Identity' },
  { key: 'class_line', label: 'Class & level', group: 'Identity' },
  { key: 'species', label: 'Species', group: 'Identity' },
  { key: 'gender', label: 'Gender', group: 'Identity' },
  { key: 'background', label: 'Background', group: 'Identity' },
  { key: 'level_xp', label: 'Level & XP', group: 'Core stats' },
  { key: 'abilities', label: 'Ability scores', group: 'Core stats' },
  { key: 'hp', label: 'Hit Points', group: 'Core stats' },
  { key: 'ac', label: 'Armor Class', group: 'Core stats' },
  { key: 'initiative', label: 'Initiative', group: 'Core stats' },
  { key: 'speed', label: 'Speed', group: 'Core stats' },
  { key: 'proficiency_bonus', label: 'Proficiency Bonus', group: 'Core stats' },
  { key: 'saving_throws', label: 'Saving throw proficiencies', group: 'Training' },
  { key: 'skills', label: 'Skill bonuses', group: 'Training' },
  { key: 'senses', label: 'Senses & passives', group: 'Training' },
  { key: 'proficiencies', label: 'Armor, weapons, tools, languages', group: 'Training' },
  { key: 'defenses', label: 'Defenses', group: 'Training' },
  { key: 'actions', label: 'Actions & attacks', group: 'Sheet sections' },
  { key: 'spells', label: 'Spells', group: 'Sheet sections' },
  { key: 'inventory', label: 'Inventory', group: 'Sheet sections' },
  { key: 'features', label: 'Features & traits', group: 'Sheet sections' },
  { key: 'notes', label: 'Notes', group: 'Sheet sections' },
  { key: 'extras', label: 'Allies, contacts & enemies (Notes)', group: 'Sheet sections' },
];

const SAVE_ALIASES: Record<AbilityKey, { prof: string[]; expertise: string[]; total: string[] }> = {
  str: {
    prof: ['ST Strength Prof', 'StrProf', 'Strength Save Prof', 'Saving Throw Strength Proficient', 'Str Save Proficiency', 'Save Prof STR'],
    expertise: ['ST Strength Expertise', 'StrExpertise', 'Strength Save Expertise'],
    total: ['ST Strength', 'Strength Save', 'Strength Saving Throw', 'Save STR'],
  },
  dex: {
    prof: ['ST Dexterity Prof', 'DexProf', 'Dexterity Save Prof', 'Saving Throw Dexterity Proficient', 'Dex Save Proficiency', 'Save Prof DEX'],
    expertise: ['ST Dexterity Expertise', 'DexExpertise', 'Dexterity Save Expertise'],
    total: ['ST Dexterity', 'Dexterity Save', 'Dexterity Saving Throw', 'Save DEX'],
  },
  con: {
    prof: ['ST Constitution Prof', 'ConProf', 'Constitution Save Prof', 'Saving Throw Constitution Proficient', 'Con Save Proficiency', 'Save Prof CON'],
    expertise: ['ST Constitution Expertise', 'ConExpertise', 'Constitution Save Expertise'],
    total: ['ST Constitution', 'Constitution Save', 'Constitution Saving Throw', 'Save CON'],
  },
  int: {
    prof: ['ST Intelligence Prof', 'IntProf', 'Intelligence Save Prof', 'Saving Throw Intelligence Proficient', 'Int Save Proficiency', 'Save Prof INT'],
    expertise: ['ST Intelligence Expertise', 'IntExpertise', 'Intelligence Save Expertise'],
    total: ['ST Intelligence', 'Intelligence Save', 'Intelligence Saving Throw', 'Save INT'],
  },
  wis: {
    prof: ['ST Wisdom Prof', 'WisProf', 'Wisdom Save Prof', 'Saving Throw Wisdom Proficient', 'Wis Save Proficiency', 'Save Prof WIS'],
    expertise: ['ST Wisdom Expertise', 'WisExpertise', 'Wisdom Save Expertise'],
    total: ['ST Wisdom', 'Wisdom Save', 'Wisdom Saving Throw', 'Save WIS'],
  },
  cha: {
    prof: ['ST Charisma Prof', 'ChaProf', 'Charisma Save Prof', 'Saving Throw Charisma Proficient', 'Cha Save Proficiency', 'Save Prof CHA'],
    expertise: ['ST Charisma Expertise', 'ChaExpertise', 'Charisma Save Expertise'],
    total: ['ST Charisma', 'Charisma Save', 'Charisma Saving Throw', 'Save CHA'],
  },
};

function skillAliases(name: string): string[] {
  return [name, `Skill ${name}`, `${name} Total`, `${name} Bonus`];
}

function skillProfAliases(name: string): string[] {
  return [`${name} Prof`, `${name} Proficiency`, `${name} Proficient`, `${name} Prof.`, `Skill ${name} Prof`];
}

function skillExpertiseAliases(name: string): string[] {
  return [`${name} Expertise`, `${name} Expert`, `Skill ${name} Expertise`];
}

function abilityAliases(key: AbilityKey): string[] {
  const short = key.toUpperCase();
  const labels: Record<AbilityKey, string[]> = {
    str: ['Strength', 'Strength Score', 'STR Score', 'STR'],
    dex: ['Dexterity', 'Dexterity Score', 'DEX Score', 'DEX'],
    con: ['Constitution', 'Constitution Score', 'CON Score', 'CON'],
    int: ['Intelligence', 'Intelligence Score', 'INT Score', 'INT'],
    wis: ['Wisdom', 'Wisdom Score', 'WIS Score', 'WIS'],
    cha: ['Charisma', 'Charisma Score', 'CHA Score', 'CHA'],
  };
  return [short, ...labels[key]];
}

function mapWithReader(reader: Reader): ImportResult {
  const source = reader.kind;
  const status: Record<string, boolean> = {};
  const mark = (key: string, found: boolean) => {
    if (found) status[key] = true;
  };

  const draft = blankCharacter();
  const now = new Date().toISOString();

  // Identity
  const name = reader.get(['CharacterName', 'Character Name', 'Name']);
  if (name) draft.name = name;
  mark('name', !!name);
  const gender = reader.get(['Gender', 'Sex']);
  if (gender) draft.gender = gender;
  mark('gender', !!gender);
  const species = reader.get(['Species', 'Race', 'Character Race']);
  if (species) draft.species = species;
  mark('species', !!species);

  // Class & level
  const classRaw = reader.get(['ClassLevel', 'Class & Level', 'Class and Level', 'Class', 'Classes', 'Multiclass', 'ClassLevels']);
  const explicitLevel = firstInt(reader.get(['Level', 'Character Level', 'Total Level']));
  let classLine = clean(classRaw);
  if (classLine && explicitLevel && !/\d/.test(classLine)) classLine = `${classLine} ${explicitLevel}`;
  if (classLine) draft.class_line = classLine;
  let parsedLevel = explicitLevel;
  if (!parsedLevel && classLine) {
    const nums = classLine.match(/\b\d{1,2}\b/g)?.map(Number) ?? [];
    if (nums.length) parsedLevel = nums.reduce((a, b) => a + b, 0);
  }
  const xp = firstInt(reader.get(['XP', 'Experience Points', 'Experience', 'Total XP']));
  if (!parsedLevel && xp !== undefined) parsedLevel = levelFromXp(xp);
  const level = clamp(parsedLevel ?? 1, 1, 20);
  draft.level = level;
  if (xp !== undefined) draft.xp = Math.max(0, xp);
  draft.xp_next = level >= 20 ? (XP_THRESHOLDS[19] ?? 355000) : (XP_THRESHOLDS[level] ?? 300);
  draft.proficiency_bonus = proficiencyBonus(level);
  mark('class_line', !!classLine || explicitLevel !== undefined);
  mark('level_xp', explicitLevel !== undefined || xp !== undefined || !!classLine);

  // Ability scores
  let abilityCount = 0;
  for (const def of ABILITIES) {
    let score: number | undefined;
    if (source === 'text' && reader.text) {
      const pattern = new RegExp(`(?:^|[^A-Za-z])(?:${escapeRegex(def.label)}|${def.key})\\s*[:=]?\\s*(\\d{1,2})\\b`, 'i');
      const match = reader.text.match(pattern);
      if (match) score = Number(match[1]);
    } else {
      score = firstInt(reader.get(abilityAliases(def.key)));
    }
    if (score !== undefined && score >= 1 && score <= 40) {
      draft.ability_scores[def.key] = score;
      abilityCount += 1;
    }
  }
  mark('abilities', abilityCount > 0);

  // HP / AC / initiative / speed / proficiency
  let hpFound = false;
  const hpMaxRaw = firstInt(reader.get(['HPMax', 'Max HP', 'Maximum Hit Points', 'Max Hit Points', 'Hit Point Maximum']));
  let hpCurrentRaw = firstInt(reader.get(['HPCurrent', 'Current HP', 'Current Hit Points', 'HP Current']));
  const hpTempRaw = firstInt(reader.get(['HPTemp', 'Temp HP', 'Temporary Hit Points', 'Temp Hit Points']));
  const hpCombined = reader.get(['Hit Points', 'HP', 'HitPoints', 'Hit Point Total']);
  if (hpCombined && /\d+\s*\/\s*\d+/.test(hpCombined)) {
    const pair = hpCombined.match(/(\d+)\s*\/\s*(\d+)/);
    if (pair) {
      hpCurrentRaw ??= Number(pair[1]);
      if (hpMaxRaw === undefined) {
        draft.max_hp = Number(pair[2]);
        hpFound = true;
      }
    }
  }
  if (hpMaxRaw !== undefined) {
    draft.max_hp = Math.max(0, hpMaxRaw);
    hpFound = true;
  }
  if (hpCurrentRaw !== undefined) {
    draft.current_hp = Math.max(0, hpCurrentRaw);
    hpFound = true;
  }
  if (hpTempRaw !== undefined) {
    draft.temp_hp = Math.max(0, hpTempRaw);
    hpFound = true;
  }
  if (draft.max_hp > 0 || draft.current_hp > 0) {
    if (hpMaxRaw === undefined && draft.max_hp === 0 && hpCurrentRaw !== undefined && hpCurrentRaw > 0) draft.max_hp = hpCurrentRaw;
    if (hpCurrentRaw === undefined) draft.current_hp = draft.max_hp;
  }
  draft.current_hp = clamp(draft.current_hp, 0, draft.max_hp);
  mark('hp', hpFound);

  const ac = firstInt(reader.get(['AC', 'Armor Class', 'Armour Class']));
  if (ac !== undefined) draft.ac = ac;
  mark('ac', ac !== undefined);

  const initiative = firstInt(reader.get(['Initiative', 'Initiative Bonus', 'Init', 'Init Bonus']));
  if (initiative !== undefined) {
    draft.initiative_bonus = initiative - abilityModifier(draft.ability_scores.dex);
  }
  mark('initiative', initiative !== undefined);

  const speed = firstInt(reader.get(['Speed', 'Walking Speed', 'Base Speed']));
  if (speed !== undefined) draft.speed = speed;
  mark('speed', speed !== undefined);

  const pb = firstInt(reader.get(['Proficiency Bonus', 'Prof Bonus', 'Proficiency', 'PB']));
  if (pb !== undefined && pb > 0 && pb <= 9) draft.proficiency_bonus = pb;
  mark('proficiency_bonus', pb !== undefined);

  // Saving throws
  let saveCount = 0;
  for (const key of ABILITY_KEYS) {
    const aliases = SAVE_ALIASES[key];
    const prof = reader.getBool?.(aliases.prof);
    const expertise = reader.getBool?.(aliases.expertise);
    const total = firstInt(reader.get(aliases.total));
    const entry = draft.saving_throws[key];
    if (prof !== undefined) {
      entry.proficient = prof;
      saveCount += 1;
    }
    if (expertise) entry.proficient = true;
    if (prof === undefined && total !== undefined) {
      entry.bonusOverride = total;
      saveCount += 1;
      mark('saving_throws', true);
    }
  }
  const saveModifierText = reader.get(['SaveModifiers', 'Saving Throw Modifiers', 'Save Modifiers']);
  if (saveModifierText) {
    const mode: 'A' | 'D' | null = /\badvantage\b/i.test(saveModifierText) ? 'A' : /\bdisadvantage\b/i.test(saveModifierText) ? 'D' : null;
    const keyMatch = saveModifierText.match(/\b(STR|DEX|CON|INT|WIS|CHA)\b/i);
    if (mode && keyMatch) {
      const entry = draft.saving_throws[keyMatch[1].toLowerCase() as AbilityKey];
      entry.ad = mode;
      entry.note = saveModifierText;
      saveCount += 1;
    }
  }
  mark('saving_throws', saveCount > 0);

  // Skills
  let skillCount = 0;
  for (const skill of SKILLS) {
    const aliases = skillAliases(skill.name);
    const profAliases = skillProfAliases(skill.name);
    const expertiseAliases = skillExpertiseAliases(skill.name);
    const prof = reader.getBool?.(profAliases);
    const expertise = reader.getBool?.(expertiseAliases);
    let total: number | undefined;
    if (source === 'text' && reader.text) {
      const pattern = new RegExp(`(?:^|\\n)\\s*${escapeRegex(skill.name)}\\s*(?:\\([^)]*\\))?\\s*([+-]\\d{1,2})\\b`, 'i');
      const match = reader.text.match(pattern);
      if (match) total = Number(match[1]);
    } else {
      total = firstInt(reader.get(aliases));
    }
    if (prof !== undefined || expertise !== undefined || total !== undefined) skillCount += 1;
    if (expertise) {
      draft.skills[skill.id] = { proficient: true, expertise: true };
    } else if (prof !== undefined) {
      draft.skills[skill.id] = { proficient: prof, expertise: false };
    }
    if (total !== undefined && !expertise && prof === undefined) {
      draft.skills[skill.id] = { proficient: false, expertise: false, bonusOverride: total };
    }
  }
  mark('skills', skillCount > 0);

  // Senses
  let sensesCount = 0;
  for (const key of ['perception', 'investigation', 'insight'] as const) {
    const label = key === 'perception' ? 'Perception' : key === 'investigation' ? 'Investigation' : 'Insight';
    let passive: number | undefined;
    if (source === 'text' && reader.text) {
      const match = reader.text.match(new RegExp(`Passive\\s+${label}\\s*[:\\-]?\\s*(\\d{1,2})\\b`, 'i'));
      if (match) passive = Number(match[1]);
    } else {
      const ddbKey = key === 'perception' ? 'Passive1' : key === 'insight' ? 'Passive2' : 'Passive3';
      passive = firstInt(reader.get([`Passive ${label}`, ddbKey]));
    }
    if (passive !== undefined && passive >= 1 && passive <= 40) {
      draft.senses.passiveOverrides[key] = passive;
      sensesCount += 1;
    }
  }
  const senseExtras = reader.get(['Senses', 'Other Senses', 'Additional Senses', 'Additional Sense Types', 'Special Senses']);
  if (senseExtras) {
    draft.senses.extras = senseExtras;
    sensesCount += 1;
  }
  mark('senses', sensesCount > 0);

  // Proficiencies
  const profGroups = {
    armor: ['Armor', 'Armor Proficiencies', 'Armor Training', 'Armor Proficiency'],
    weapons: ['Weapons', 'Weapon Proficiencies', 'Weapon Training', 'Weapon Proficiency'],
    tools: ['Tools', 'Tool Proficiencies', 'Tool Proficiency', 'Tools & Kits'],
    languages: ['Languages', 'Language Proficiencies', 'Language Proficiency'],
  };
  let profCount = 0;
  const proficiencyBlock = parseProficiencyBlock(
    reader.section(['ProficienciesLang', 'Proficiencies & Training', 'Proficiencies and Training', 'Proficiency Block']),
  );
  for (const key of ['armor', 'weapons', 'tools', 'languages'] as const) {
    const value = reader.get(profGroups[key]) || proficiencyBlock[key];
    if (value) {
      draft.proficiencies[key] = value;
      profCount += 1;
    }
  }
  mark('proficiencies', profCount > 0);

  let defenseCount = 0;
  const defenseGroups = {
    resistances: ['Resistances', 'Damage Resistances'],
    immunities: ['Immunities', 'Damage Immunities'],
    vulnerabilities: ['Vulnerabilities', 'Damage Vulnerabilities'],
  };
  for (const key of ['resistances', 'immunities', 'vulnerabilities'] as const) {
    const value = reader.get(defenseGroups[key]);
    if (value) {
      draft.defenses[key] = value;
      defenseCount += 1;
    }
  }
  if (reader.get(['Defenses', 'Defenses & Conditions'])) defenseCount += 1;
  mark('defenses', defenseCount > 0);

  // Background
  const bgMap: { key: keyof Character['background']; aliases: string[]; section?: boolean }[] = [
    { key: 'background', aliases: ['Background'] },
    { key: 'alignment', aliases: ['Alignment'] },
    { key: 'age', aliases: ['Age'] },
    { key: 'height', aliases: ['Height'] },
    { key: 'weight', aliases: ['Weight'] },
    { key: 'size', aliases: ['Size'] },
    { key: 'faith', aliases: ['Faith', 'Religion / Faith', 'Deity'] },
    { key: 'originFeat', aliases: ['Origin Feat', 'Origin Feats'] },
    { key: 'appearance', aliases: ['Appearance', 'Appearance & Personality'], section: true },
    { key: 'personality', aliases: ['Personality Traits', 'Personality'], section: true },
    { key: 'ideals', aliases: ['Ideals'], section: true },
    { key: 'bonds', aliases: ['Bonds'], section: true },
    { key: 'flaws', aliases: ['Flaws'], section: true },
    { key: 'backstory', aliases: ['Backstory', 'Character Backstory', 'History'], section: true },
  ];
  let bgCount = 0;
  for (const item of bgMap) {
    const value = reader[item.section ? 'section' : 'get'](item.aliases);
    if (value) {
      draft.background[item.key] = value;
      bgCount += 1;
    }
  }
  if (draft.species) draft.background.species = draft.species;
  if (draft.background.background) bgCount += 1;
  mark('background', bgCount > 0);

  // Actions
  const actionText = reader.section([
    'Attacks & Spellcasting',
    'Attacks and Spellcasting',
    'Attacks & Spellcasting Attacks',
    'Weapon Attacks & Cantrips',
    'Weapon Attacks and Cantrips',
    'Actions',
    'Attacks',
  ]);
  draft.actions = parseDdbActions(reader);
  if (draft.actions.length === 0) draft.actions = parseActionsText(actionText);
  mark('actions', draft.actions.length > 0);

  // Spells
  const spellMap = new Map<string, Spell>();
  const spellSections: Section[] = [
    { aliases: ['Cantrips', 'Cantrips Known', 'Cantrips & Spellcasting'], level: 0 },
    { aliases: ['Spells', 'Spellcasting', 'Spells Known', 'Prepared Spells'], level: 1 },
    { aliases: ['1st Level Spells', '1st Level', 'Level 1 Spells'], level: 1 },
    { aliases: ['2nd Level Spells', 'Level 2 Spells'], level: 2 },
    { aliases: ['3rd Level Spells', 'Level 3 Spells'], level: 3 },
    { aliases: ['4th Level Spells', 'Level 4 Spells'], level: 4 },
    { aliases: ['5th Level Spells', 'Level 5 Spells'], level: 5 },
  ];
  for (const part of spellSections) {
    const text = reader.section(part.aliases, part.level, true);
    for (const spell of parseSpellsText(text, part.level ?? 1)) {
      const key = `${spell.level}:${spell.name.toLowerCase()}`;
      if (!spellMap.has(key)) spellMap.set(key, spell);
    }
  }
  // AcroForm forms often use one "Spells" field with levels written as headings.
  const genericSpellText = reader.section(['Spells', 'Spellcasting'], 1, true);
  if (genericSpellText) {
    for (const spell of parseSpellsText(genericSpellText, 1)) {
      const key = `${spell.level}:${spell.name.toLowerCase()}`;
      if (!spellMap.has(key)) spellMap.set(key, spell);
    }
  }
  // Structured spell tables (D&D Beyond widgets and converted Shard exports).
  for (const spell of parseDdbSpells(reader)) {
    const key = `${spell.level}:${spell.name.toLowerCase()}`;
    if (!spellMap.has(key)) spellMap.set(key, spell);
  }
  draft.spells.items = [...spellMap.values()].sort((a, b) => a.level - b.level);
  const spellAbilityRaw = reader.get(['Spellcasting Ability', 'Spell Ability', 'spellCastingAbility0', 'spellCastingAbility']);
  const spellAbilityMatch = spellAbilityRaw?.match(/\b(STR|DEX|CON|INT|WIS|CHA)\b/i);
  if (spellAbilityMatch) draft.spells.ability = spellAbilityMatch[1].toLowerCase() as AbilityKey;
  if (draft.class_line) draft.spells.className = draft.class_line;
  mark('spells', draft.spells.items.length > 0);

  // Inventory
  const inventoryText = reader.section(['Equipment', 'Inventory', 'Treasure', 'Other Possessions', 'Equipment & Treasure']);
  draft.inventory.items = parseDdbInventory(reader);
  if (draft.inventory.items.length === 0) draft.inventory.items = parseInventoryText(inventoryText);
  const coinsRaw = reader.get(['Coins', 'Currency']);
  let coinsFound = false;
  for (const coin of ['cp', 'sp', 'ep', 'gp', 'pp'] as const) {
    const individual = firstInt(reader.get([coin.toUpperCase()]));
    if (individual !== undefined) {
      draft.inventory.coins[coin] = Math.max(0, individual);
      coinsFound = true;
    } else if (coinsRaw) {
      const match = coinsRaw.match(new RegExp(`([\\d,]+)\\s*${coin}\\b`, 'i'));
      if (match) {
        draft.inventory.coins[coin] = Math.max(0, asInt(match[1].replace(/,/g, '')));
        coinsFound = true;
      }
    }
  }
  mark('inventory', draft.inventory.items.length > 0 || coinsFound);

  // Features & traits
  const featureGroups: { aliases: string[]; category: FeatureCategory }[] = [
    { aliases: ['Features & Traits', 'Features and Traits', 'Class Features', 'Features'], category: 'class' },
    { aliases: ['Species Traits', 'Racial Traits', 'Traits'], category: 'species' },
    { aliases: ['Feats', 'Origin Feat Features'], category: 'feat' },
  ];
  const featureMap = new Map<string, Feature>();
  for (const feature of parseDdbFeatures(reader)) {
    const key = `${feature.category}:${feature.name.toLowerCase()}`;
    if (!featureMap.has(key)) featureMap.set(key, feature);
  }
  for (const group of featureGroups) {
    const text = reader.section(group.aliases);
    for (const feature of parseFeaturesText(text, group.category)) {
      const key = `${feature.category}:${feature.name.toLowerCase()}`;
      if (!featureMap.has(key)) featureMap.set(key, feature);
    }
  }
  draft.features = [...featureMap.values()];
  mark('features', draft.features.length > 0);

  // Notes
  const notesText = reader.section(['Notes', 'Other Notes', 'Session Notes', 'Additional Notes']);
  const extraNotes = [1, 2, 3]
    .map((index) => reader.section([`Additional Notes ${index}`, `AdditionalNotes${index}`]))
    .filter((value): value is string => !!value);
  const combinedNotes = [notesText, ...extraNotes].filter((value): value is string => !!value).join('\n\n');
  if (combinedNotes) {
    draft.notes = [{ id: uid(), title: 'Imported notes', body: combinedNotes, updated_at: now }];
  }
  mark('notes', draft.notes.length > 0);

  // Extras
  let extrasCount = 0;
  const extrasGroups = {
    allies: ['Allies', 'Allies & Organizations', 'Allies & Organization', 'Allies and Organizations', 'Allies and Organization'],
    organizations: ['Organizations', 'Organisations'],
    contacts: ['Contacts'],
    enemies: ['Enemies', 'Rivals'],
    other: ['Other', 'Other Details'],
  };
  for (const key of ['allies', 'organizations', 'contacts', 'enemies', 'other'] as const) {
    const value = reader.section(extrasGroups[key]);
    if (value) {
      draft.extras[key] = value;
      extrasCount += 1;
    }
  }
  mark('extras', extrasCount > 0);

  draft.subtitle = characterSubtitle(draft);
  draft.created_at = now;
  draft.updated_at = now;
  const normalized = normalizeCharacter(draft);
  normalized.subtitle = characterSubtitle(normalized);

  const fields: ReviewField[] = REVIEW_SPEC.map((spec) => {
    const found = !!status[spec.key];
    return {
      ...spec,
      status: found ? (source === 'text' ? 'uncertain' : 'ok') : 'missing',
      note: found
        ? source === 'text'
          ? 'Estimated from flattened PDF text. Check this value.'
          : undefined
        : 'Not found in the PDF. The default is used.',
      value: reviewValue(spec.key, normalized),
    };
  });

  const warnings: string[] = [];
  if (source === 'text') {
    warnings.push('No filled AcroForm fields were found. Values were estimated from the PDF text, so every “Needs check” field should be reviewed.');
  }
  const missingCount = fields.filter((f) => f.status === 'missing').length;
  if (missingCount > 0) warnings.push(`${missingCount} field${missingCount === 1 ? '' : 's'} could not be found and use defaults.`);

  return {
    draft: normalized,
    fields,
    source,
    warnings,
    extractedCount: fields.filter((f) => f.status !== 'missing').length,
  };
}

// ---------------------------------------------------------------------------
// Shard Tabletop export: rebuild canonical fields, then reuse the same mapper.
// ---------------------------------------------------------------------------

function makeShardFields(rawText: string): AcroField[] {
  const fields: AcroField[] = [];
  const add = (name: string, value: string | number | undefined | null) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (text) fields.push({ name, value: text });
  };
  const lines = rawText
    .replace(/[\uE000-\uF8FF]/g, ' ')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const text = lines.join('\n');

  // Identity
  const name = lines[0] && !/Shard Tabletop|^\d+\/\d+$/i.test(lines[0]) ? lines[0] : lines.find((line) => /^[A-Z][A-Za-z'’ -]+$/.test(line) && !/^Shard Tabletop$/i.test(line));
  add('CharacterName', name);
  const levelMatch = text.match(/Level\s+(\d+)\s+([A-Za-z][A-Za-z '’/-]+?)\s+XP\s+(\d+)/i);
  const level = levelMatch ? firstInt(levelMatch[1]) : undefined;
  if (levelMatch) {
    add('ClassLevel', `${clean(levelMatch[2])} ${levelMatch[1]}`);
    add('Level', levelMatch[1]);
    add('XP', levelMatch[3]);
  }
  const speciesNames = /^(Human|Elf|Dwarf|Dragonborn|Gnome|Halfling|Half-Elf|Half-Orc|Orc|Tiefling|Goliath|Aasimar|Tabaxi|Firbolg|Kenku|Goblin|Hobgoblin|Bugbear|Satyr|Changeling|Warforged|Shifter|Leonin|Centaur|Loxodon|Minotaur|Tortle|Aarakocra|Genasi|Githyanki|Githzerai|Kobold|Autognome|Hadozee|Plasmoid|Thri-kreen|Owlin|Fairy|Harengon|Duergar|Eladrin|Shadar-kai)\b(.*)$/i;
  const headerLine = name ? lines[lines.indexOf(name) + 1] ?? '' : '';
  const speciesMatch = headerLine.match(speciesNames);
  if (speciesMatch) {
    add('Species', speciesMatch[1]);
    const background = clean(speciesMatch[2]);
    if (background) add('Background', background);
  }

  // Combat stats
  add('AC', firstInt(text.match(/(?:^|\n)AC\s+([+-]?\d+)/)?.[1]));
  add('MaxHP', firstInt(text.match(/Hit Points\s+(\d+)\s*\/\s*\d+/)?.[1]));
  add('HPCurrent', firstInt(text.match(/Hit Points\s+\d+\s*\/\s*(\d+)/)?.[1]));
  const tempHp = firstInt(text.match(/Temp HP\s+([+-]?\d+)/)?.[1]);
  if (tempHp !== undefined) add('TempHP', tempHp);
  const initiative = firstInt(text.match(/Initiative\s+(?:--|[+-]?\d+)\s*\(([+-]?\d+)\)/)?.[1]);
  if (initiative !== undefined) add('Initiative', initiative);
  else add('Initiative', firstInt(text.match(/Initiative\s+([+-]?\d+)/)?.[1]));
  add('Proficiency Bonus', firstInt(text.match(/Proficiency Bonus\s+([+-]?\d+)/)?.[1]));
  add('Speed', firstInt(text.match(/Speed\s+(?:walk\s+)?(\d+)\s*ft/i)?.[1]));

  // Ability scores: STR / +3 / 16
  const scores: Partial<Record<AbilityKey, number>> = {};
  for (let i = 0; i < lines.length - 2; i += 1) {
    const key = lines[i].toLowerCase();
    if (!ABILITY_KEYS.includes(key as AbilityKey)) continue;
    if (!/^[+-]\d+$/.test(lines[i + 1]) || !/^\d{1,2}$/.test(lines[i + 2])) continue;
    scores[key as AbilityKey] = Number(lines[i + 2]);
    add(key.toUpperCase(), lines[i + 2]);
  }
  const pb = firstInt(text.match(/Proficiency Bonus\s+([+-]?\d+)/)?.[1]) ?? proficiencyBonus(level ?? 1);

  // Saving throws: compare the printed totals with the expected modifier.
  const saveNames: Record<string, AbilityKey> = {
    Strength: 'str', Dexterity: 'dex', Constitution: 'con', Intelligence: 'int', Wisdom: 'wis', Charisma: 'cha',
  };
  const saveAbbr: Record<AbilityKey, string> = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };
  for (const match of text.matchAll(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+([+-]\d+)\b/g)) {
    const key = saveNames[match[1]];
    if (!key) continue;
    const total = Number(match[2]);
    const base = abilityModifier(scores[key] ?? 10);
    add(`ST ${match[1]}`, total);
    if (total === base + pb) add(`${saveAbbr[key]}Prof`, 'true');
    else if (total === base) add(`${saveAbbr[key]}Prof`, 'false');
  }

  // Skills: +7 Acrobatics (dex)
  const skillByNorm = new Map(SKILLS.map((skill) => [norm(skill.name), skill]));
  for (const match of text.matchAll(/([+-]\d+)\s+([A-Za-z][A-Za-z ]+?)\s*\((str|dex|con|int|wis|cha)\)/gi)) {
    const total = Number(match[1]);
    const skill = skillByNorm.get(norm(match[2]));
    if (!skill) continue;
    const base = abilityModifier(scores[skill.ability] ?? 10);
    add(`Skill ${skill.name}`, total);
    if (total === base + 2 * pb) {
      add(`${skill.name} Prof`, 'true');
      add(`${skill.name} Expertise`, 'true');
    } else if (total === base + pb) {
      add(`${skill.name} Prof`, 'true');
    } else if (total === base) {
      add(`${skill.name} Prof`, 'false');
    }
  }

  // Senses
  const passive = text.match(/Passive Perception\s+(\d+)\s*\|\s*Insight\s+(\d+)\s*\|\s*Investigate\s+(\d+)/i);
  if (passive) {
    add('Passive Perception', passive[1]);
    add('Passive Insight', passive[2]);
    add('Passive Investigation', passive[3]);
  }

  // Proficiencies
  for (const [label, key] of [['Languages', 'Languages'], ['Weapons', 'Weapons'], ['Tools', 'Tools']] as const) {
    const match = text.match(new RegExp(`(?:^|\\n)${label}\\s+([^\\n]+)`, 'i'));
    if (match) add(key, match[1]);
  }

  // Actions: header line, then one or more lines per weapon.
  const actionStart = lines.findIndex((line) => /^WEAPONS,\s*ARMOR\s*&\s*TOOLS$/i.test(line));
  if (actionStart >= 0) {
    const actionLines: string[] = [];
    for (let i = actionStart + 1; i < lines.length; i += 1) {
      if (/^(STR|DEX|CON|INT|WIS|CHA)$/.test(lines[i]) && /^[+-]\d+$/.test(lines[i + 1] ?? '') && /^\d{1,2}$/.test(lines[i + 2] ?? '')) break;
      actionLines.push(lines[i]);
    }
    let current: { name: string; atk?: string; parts: string[] } | null = null;
    const rows: { name: string; atk?: string; parts: string[] }[] = [];
    const skip = /^(equip|range|hit|damage|notes|use|simple|martial|quantity\b.*)$/i;
    for (let i = 0; i < actionLines.length; i += 1) {
      const line = actionLines[i];
      if (/^equip range hit damage notes$/i.test(line) || skip.test(line)) continue;
      const inline = line.match(/^(.+?)\s+([+-]\d+)$/);
      const next = actionLines[i + 1] ?? '';
      const standalone = !inline && /^[A-Za-z0-9][A-Za-z0-9 '’+\-]+$/.test(line) && (/^(simple|martial)$/i.test(next) || /^[+-]\d+$/.test(next));
      if (inline || standalone) {
        const nameValue = inline ? inline[1] : line;
        if (!/^[A-Za-z]/.test(nameValue) || /^quantity\b/i.test(nameValue)) continue;
        current = { name: clean(nameValue), atk: inline?.[2], parts: [] };
        rows.push(current);
        continue;
      }
      if (current) current.parts.push(line);
    }
    rows.forEach((row, index) => {
      const joined = row.parts.join(' ');
      const atkMatch = joined.match(/([+-]\d+)\s+(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+([A-Za-z]+)(?:\s*\|\s*(.*))?/i);
      const dmgMatch = joined.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+([A-Za-z]+)(?:\s*\|\s*(.*))?/i);
      const attackBonus = atkMatch?.[1] ?? row.atk ?? row.parts.find((part) => /^[+-]\d+$/.test(part));
      const damageRaw = atkMatch ? `${atkMatch[2]} ${atkMatch[3]}` : dmgMatch ? `${dmgMatch[1]} ${dmgMatch[2]}` : '';
      const range = joined.match(/\b(\d{1,3}\/\d{1,3})\b/)?.[1];
      const notes = (atkMatch?.[4] ?? dmgMatch?.[3] ?? '').trim();
      const i = index + 1;
      add(i === 1 ? 'Wpn Name' : `Wpn Name ${i}`, row.name);
      add(`Wpn${i} AtkBonus`, attackBonus);
      add(`Wpn${i} Damage`, damageRaw);
      add(`Wpn Notes ${i}`, [notes, range ? `Range (${range})` : ''].filter(Boolean).join(', '));
    });
  }

  // Spells: stat blocks have a school/level line and labelled details.
  let spellIndex = 0;
  for (let i = 0; i < lines.length - 1; i += 1) {
    const schoolLine = lines[i + 1];
    const cantrip = schoolLine.match(/^([A-Za-z]+)\s+cantrip$/i);
    const leveled = schoolLine.match(/^(\d+)(?:st|nd|rd|th)-level\s+([A-Za-z]+)$/i);
    if (!cantrip && !leveled) continue;
    const nameLine = lines[i];
    if (!/^[A-Z][A-Za-z '’\-]+$/.test(nameLine)) continue;
    const detail = { level: cantrip ? 0 : Number(leveled?.[1] ?? 1), school: clean((cantrip?.[1] ?? leveled?.[2]) ?? '') };
    const details: Record<string, string> = {};
    const descriptionLines: string[] = [];
    let afterDuration = false;
    let inDescription = false;
    for (let j = i + 2; j < lines.length; j += 1) {
      const line = lines[j];
      const labelled = line.match(/^(Casting Time|Range|Components?|Duration):\s*(.*)$/i);
      if (labelled) {
        const key = labelled[1].toLowerCase().replace(/^component$/, 'components');
        details[key] = labelled[2];
        if (key === 'duration') afterDuration = true;
        continue;
      }
      if (/^Classes?:/i.test(line)) break;
      if (/^(Cantrip Upgrade|Using a Higher-Level Spell Slot)/i.test(line)) {
        inDescription = afterDuration;
      }
      if (afterDuration && line && !/^Component:/i.test(line)) {
        inDescription = true;
        descriptionLines.push(line);
      } else if (inDescription && line) {
        descriptionLines.push(line);
      }
      if (j > i + 2 && /^\d+\/\d+$/.test(line)) break;
    }
    add(`spellName${spellIndex}`, nameLine);
    add(`spellLevel${spellIndex}`, detail.level);
    add(`spellSchool${spellIndex}`, detail.school);
    add(`spellCastingTime${spellIndex}`, details['casting time']);
    add(`spellRange${spellIndex}`, details.range);
    add(`spellComponents${spellIndex}`, details.components);
    add(`spellDuration${spellIndex}`, details.duration);
    add(`spellDescription${spellIndex}`, descriptionLines.join(' '));
    if (/Toll the Dead/i.test(nameLine)) add(`spellSaveHit${spellIndex}`, 'WIS 14');
    spellIndex += 1;
  }
  const spellAbility = text.match(/WIS\s+DC\s*\d+|WIS\s+DC\d+/i)?.[0]?.slice(0, 3) ?? text.match(/\b(STR|DEX|CON|INT|WIS|CHA)\b[^\n]*DC\s*\d+/i)?.[1];
  if (spellAbility) add('Spellcasting Ability', spellAbility);

  // Equipment and coins
  const equipmentStart = lines.findIndex((line) => /^EQUIPMENT\b/i.test(line));
  const traitsStart = lines.findIndex((line, index) => index > equipmentStart && line === 'TRAITS');
  if (equipmentStart >= 0) {
    const end = traitsStart > equipmentStart ? traitsStart : lines.length;
    const section = lines.slice(equipmentStart + 1, end);
    for (const coin of ['cp', 'sp', 'ep', 'gp', 'pp'] as const) {
      const at = section.findIndex((line) => line.toLowerCase() === coin);
      if (at >= 0 && /^\d+$/.test(section[at + 1] ?? '')) add(coin.toUpperCase(), section[at + 1]);
    }
    let eqIndex = 0;
    for (const line of section) {
      if (/^(cp|sp|ep|gp|pp)$/i.test(line) || /^\d+$/.test(line) || /^carry\b/i.test(line)) continue;
      const match = line.match(/^(?:(\d+)\s+)?([A-Za-z][A-Za-z '’\-]+)$/);
      if (!match) continue;
      const itemName = clean(match[2]);
      if (/^(Gold|Silver|Copper|Electrum|Platinum) Pieces$/i.test(itemName)) continue;
      add(`Eq Name${eqIndex}`, itemName);
      add(`Eq Qty${eqIndex}`, match[1] ?? '1');
      eqIndex += 1;
    }
  }

  // Traits table
  const alignmentLine = lines.find((line) => /^(Lawful|Neutral|Chaotic|True Neutral|Unaligned)\b.*\b(Tiny|Small|Medium|Large|Huge|Gargantuan)\s+\S+$/i.test(line));
  if (alignmentLine) {
    const match = alignmentLine.match(/^(Lawful Good|Neutral Good|Chaotic Good|Lawful Neutral|True Neutral|Neutral|Chaotic Neutral|Lawful Evil|Neutral Evil|Chaotic Evil|Unaligned)\s+(\S+)\s+(\S+)\s+(Tiny|Small|Medium|Large|Huge|Gargantuan)\s+(\S+)$/i);
    if (match) {
      add('Alignment', match[1]);
      add('Gender', match[2]);
      add('Size', match[4]);
      add('Height', match[5]);
    }
  }
  const traitValues = lines.find((line) => /^(--|\S+)\s+\S+\s+\S+\s+\d+\s+\d+$/.test(line) && /\d+\s+\d+$/.test(line));
  if (traitValues) {
    const match = traitValues.match(/^(--|\S+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\d+)$/);
    if (match) {
      if (match[1] !== '--') add('Faith', match[1]);
      add('Age', match[4]);
      add('Weight', match[5]);
    }
  }
  const bondsAt = lines.findIndex((line) => /^Bonds\s+/i.test(line));
  if (bondsAt >= 0) {
    const bonds: string[] = [lines[bondsAt].replace(/^Bonds\s+/i, '')];
    for (let i = bondsAt + 1; i < lines.length && lines[i].includes('|') && !/^Allies & Organizations?\b/i.test(lines[i]); i += 1) bonds.push(lines[i]);
    add('Bonds', bonds.join('\n'));
  }
  const alliesAt = lines.findIndex((line) => /^Allies & Organizations?\s+/i.test(line));
  if (alliesAt >= 0) {
    const allies: string[] = [lines[alliesAt].replace(/^Allies & Organizations?\s+/i, '')];
    for (let i = alliesAt + 1; i < lines.length && lines[i].includes('|'); i += 1) allies.push(lines[i]);
    add('Allies & Organizations', allies.join('\n'));
  }

  // Notes: the Shard "notes" block holds Luck Points text.
  const notesAt = lines.findIndex((line) => /^notes$/i.test(line));
  const notesEnd = lines.findIndex((line, index) => index > notesAt && /^WEAPONS,\s*ARMOR\s*&\s*TOOLS$/i.test(line));
  if (notesAt >= 0) {
    const bodyLines = lines.slice(notesAt + 1, notesEnd > notesAt ? notesEnd : undefined);
    const body = bodyLines
      .join(' ')
      .replace(/\buse\s+(Advantage|Disadvantage)\b/g, '\n$1: ')
      .replace(/\.\s+(?=Disadvantage:)/g, '.\n')
      .replace(/:\s+/g, ': ')
      .replace(/\s+\n/g, '\n')
      .trim();
    add('Notes', body);
  }

  // Features
  const featureBlocks: string[] = [];
  const martialAt = lines.findIndex((line) => /^Martial Arts\.\s+/i.test(line));
  if (martialAt >= 0) {
    const desc: string[] = [lines[martialAt].replace(/^Martial Arts\.\s*/i, '')];
    let i = martialAt + 1;
    for (; i < lines.length && lines[i] !== 'Human'; i += 1) desc.push(lines[i]);
    featureBlocks.push('=== CLASS FEATURES ===', '* Martial Arts • Shard Tabletop', desc.join(' '));
    if (lines[i] === 'Human') {
      featureBlocks.push('=== SPECIES TRAITS ===');
      for (let j = i + 1; j < lines.length; j += 1) {
        const line = lines[j];
        if (/^Resourceful\s*\.\s*/i.test(line)) featureBlocks.push('* Resourceful • Shard Tabletop', line.replace(/^Resourceful\s*\.\s*/i, ''));
        else if (/^Versatile\b/i.test(line)) featureBlocks.push('* Versatile • Shard Tabletop', line.replace(/^Versatile\s*/i, ''));
        else if (/^Lucky\s*\.\s*/i.test(line)) featureBlocks.push('=== FEATS ===', '* Lucky • Shard Tabletop', line.replace(/^Lucky\s*\.\s*/i, ''));
        else if (/^all$/i.test(line)) break;
      }
    }
  }
  if (featureBlocks.length) add('FeaturesTraits1', featureBlocks.join('\n'));

  return fields;
}

/** Map text from a Shard Tabletop export. Every field stays "Needs check" for review. */
export function mapShardText(text: string): ImportResult {
  const fields = makeShardFields(text);
  const reader = makeAcroReader(fields);
  reader.kind = 'text';
  return mapWithReader(reader);
}

/** Map positioned text from a Shard Tabletop print. Reads the action and weapon tables by column. */
export function mapShardLayout(tokens: PositionedText[], rawText = ''): ImportResult {
  const baseFields = makeShardFields(rawText).filter((field) => !/^(?:wpn|eq)/i.test(norm(field.name)));
  const fields: AcroField[] = [...baseFields];
  const add = (name: string, value: string | number | undefined | null) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (text) fields.push({ name, value: text });
  };
  const pageRows = (page: number) =>
    layoutRows(tokens.filter((token) => token.page === page && token.y > 35 && token.y < 820));
  let actionIndex = 0;
  const addAction = (entry: {
    name: string;
    category: ActionCategory;
    type: string;
    attackBonus?: number;
    hitDc?: number;
    range?: string;
    damage?: string;
    notes?: string;
    description?: string;
  }) => {
    const i = actionIndex + 1;
    actionIndex += 1;
    add(i === 1 ? 'Wpn Name' : `Wpn Name ${i}`, entry.name);
    add(`Wpn${i} AtkBonus`, entry.attackBonus);
    add(`Wpn${i} HitDc`, entry.hitDc);
    add(`Wpn${i} Range`, entry.range);
    add(`Wpn${i} Damage`, entry.damage);
    add(`Wpn Notes ${i}`, entry.notes);
    add(`Wpn${i} Description`, entry.description);
    add(`Wpn${i} Category`, entry.category);
    add(`Wpn${i} Type`, entry.type);
  };
  const actionType = (category: ActionCategory): string => {
    if (category === 'attack') return 'Attack (imported)';
    if (category === 'bonus') return 'Bonus Action (imported)';
    if (category === 'reaction') return 'Reaction (imported)';
    if (category === 'action') return 'Action (imported)';
    return 'Other (imported)';
  };
  const cleanColumnText = (parts: string[]): string =>
    clean(parts.join(' '))
      .replace(/\s+([.,;:!?])/g, '$1')
      .replace(/^\|\s*/, '')
      .replace(/\s*\|\s*/g, ' ')
      .trim();

  // Action table: pages 2 and 3, before the weapons table.
  let parentHeading = '';
  for (const page of [2, 3]) {
    const rows = pageRows(page);
    let start = 0;
    let end = rows.length;
    if (page === 2) {
      const headerIndex = rows.findIndex((row) => rowCompact(row).startsWith('ACTIONRANGEHIT/DC'));
      if (headerIndex < 0) continue;
      start = headerIndex + 1;
    }
    const weaponsIndex = rows.findIndex((row) => rowCompact(row).includes('WEAPONS,ARMOR&TOOLS'));
    if (weaponsIndex >= 0) end = weaponsIndex;

    const names: { index: number; name: string; token: PositionedText; topLevel: boolean; parent: string }[] = [];
    for (let i = start; i < end; i += 1) {
      const row = rows[i];
      const left = row.tokens.find(
        (token) => token.x >= 50 && token.x <= 110 && /[A-Za-z0-9]/.test(clean(token.text)),
      );
      if (!left || !/^[A-Z]/.test(clean(left.text)) || /^(use|end|quantity|equip|range|hit|damage|notes)$/i.test(clean(left.text))) continue;
      const name = clean(left.text);
      if (name.length < 2 || name.length > 35 || name.split(/\s+/).length > 5) continue;
      if (left.x < 70) {
        parentHeading = name;
        names.push({ index: i, name, token: left, topLevel: true, parent: '' });
        continue;
      }
      const hasDescription = row.tokens.some(
        (token) => token !== left && token.x > 120 && token.x < 330 && /[A-Za-z]/.test(clean(token.text)),
      );
      if (!hasDescription) continue;
      names.push({ index: i, name, token: left, topLevel: false, parent: parentHeading });
    }

    for (let n = 0; n < names.length; n += 1) {
      const entry = names[n];
      if (entry.topLevel) continue;
      const nextIndex = names[n + 1]?.index ?? end;
      const regionRows = rows.slice(entry.index, nextIndex);
      const regionTokens = regionRows.flatMap((row) => row.tokens);
      const hasUse = regionTokens.some((token) => token.x < 75 && /^use$/i.test(clean(token.text)));
      if (!hasUse) continue;

      const name = entry.parent === 'Luck Points' && /^(Advantage|Disadvantage)$/i.test(entry.name) ? `Luck Points: ${entry.name}` : entry.name;
      const descriptionParts: string[] = [];
      for (const row of regionRows) {
        const isNameRow = row === rows[entry.index];
        for (const token of row.tokens) {
          if (token === entry.token) continue;
          if (token.x < 78 || token.x >= 330) continue;
          if (isNameRow && token.x <= entry.token.x + (entry.token.width ?? 0) + 1) continue;
          const value = clean(token.text);
          if (value) descriptionParts.push(value);
        }
      }
      const description = cleanColumnText(descriptionParts);

      const categoryText = regionTokens
        .filter((token) => token.x >= 330 && token.x < 360)
        .map((token) => clean(token.text))
        .join(' ');
      let category: ActionCategory = 'other';
      if (/\bBA\b|bonus action/i.test(categoryText)) category = 'bonus';
      else if (/\bRA\b|\breaction\b/i.test(categoryText)) category = 'reaction';
      else if (/^\s*(?:A|action)\s*$/i.test(categoryText)) category = 'action';
      else if (/\breaction\b/i.test(description)) category = 'reaction';
      else if (/\bbonus action\b/i.test(description)) category = 'bonus';

      const rangeRaw = clean(
        regionTokens
          .filter((token) => token.x >= 360 && token.x < 398)
          .map((token) => clean(token.text))
          .join(' '),
      );
      const hitText = clean(
        regionTokens
          .filter((token) => token.x >= 398 && token.x < 425)
          .map((token) => clean(token.text))
          .join(' '),
      );
      const hitDc = /DC\s*\d+/i.test(hitText) ? firstInt(hitText) : undefined;
      const attackBonus = hitDc === undefined ? firstInt(hitText.match(/[+-]\d+/)?.[0]) : undefined;
      const effectText = clean(
        regionTokens
          .filter((token) => token.x >= 425 && token.x < 465)
          .map((token) => clean(token.text))
          .join(' '),
      );
      const damageRaw = effectText.match(/^(\d+(?:d\d+)?(?:\s*[+-]\s*\d+)?)/i)?.[1]?.replace(/\s+/g, '');
      const notes = cleanColumnText(
        regionTokens.filter((token) => token.x >= 465).map((token) => clean(token.text)),
      );

      addAction({
        name,
        category,
        type: actionType(category),
        attackBonus,
        hitDc,
        range: formatRangeValue(rangeRaw),
        damage: damageRaw,
        notes,
        description,
      });
    }
  }

  // Weapons and tools table on page 3.
  const rows3 = pageRows(3);
  const weaponsHeaderIndex = rows3.findIndex((row) => rowCompact(row).includes('WEAPONS,ARMOR&TOOLS'));
  if (weaponsHeaderIndex >= 0) {
    const names: { index: number; name: string; token: PositionedText }[] = [];
    for (let i = weaponsHeaderIndex + 1; i < rows3.length; i += 1) {
      const row = rows3[i];
      const left = row.tokens.find(
        (token) => token.x >= 78 && token.x <= 220 && /[A-Za-z0-9]/.test(clean(token.text)),
      );
      if (!left || !/^[A-Z]/.test(clean(left.text)) || /^(simple|martial|use|end|quantity|equip|range|hit|damage|notes)$/i.test(clean(left.text))) continue;
      const name = clean(left.text);
      if (name.length < 2 || name.length > 35 || name.split(/\s+/).length > 4) continue;
      const hasStats = row.tokens.some((token) => token.x >= 215 && token.x < 500 && /[0-9]/.test(clean(token.text)));
      if (!hasStats) continue;
      names.push({ index: i, name, token: left });
    }
    const damageTypes = /^(bludgeoning|piercing|slashing|fire|cold|acid|thunder|lightning|poison|psychic|radiant|necrotic|force|heal)$/i;
    for (let n = 0; n < names.length; n += 1) {
      const entry = names[n];
      const nextIndex = names[n + 1]?.index ?? rows3.length;
      const regionTokens = rows3.slice(entry.index, nextIndex).flatMap((row) => row.tokens);
      const rangeRaw = clean(
        regionTokens
          .filter((token) => token.x >= 215 && token.x < 255)
          .map((token) => clean(token.text))
          .join(' '),
      );
      const hitText = clean(
        regionTokens
          .filter((token) => token.x >= 255 && token.x < 280)
          .map((token) => clean(token.text))
          .join(' '),
      );
      const hitDc = /DC\s*\d+/i.test(hitText) ? firstInt(hitText) : undefined;
      const attackBonus = hitDc === undefined ? firstInt(hitText.match(/[+-]\d+/)?.[0]) : undefined;
      const damage = clean(
        regionTokens
          .filter((token) => token.x >= 280 && token.x < 322)
          .map((token) => clean(token.text))
          .find((value) => /^\d+d\d+(?:[+-]\d+)?$/i.test(value)) ?? '',
      );
      const typeToken = regionTokens.find(
        (token) => token.x >= 322 && token.x < 365 && damageTypes.test(clean(token.text)),
      );
      const damageType = typeToken ? clean(typeToken.text).toLowerCase() : '';
      const notes = cleanColumnText(
        regionTokens
          .filter(
            (token) =>
              token !== typeToken &&
              token.x >= 322 &&
              /[A-Za-z]/.test(clean(token.text)) &&
              !/^quantity$/i.test(clean(token.text)) &&
              !damageTypes.test(clean(token.text)),
          )
          .map((token) => clean(token.text)),
      );
      const isOther = /^(Potion|Scroll|Wand|Rod|Staff of)/i.test(entry.name) || damageType === 'heal';
      const category: ActionCategory = isOther ? 'other' : 'attack';
      addAction({
        name: entry.name,
        category,
        type: category === 'attack' ? 'Attack (imported)' : 'Item (imported)',
        attackBonus,
        hitDc,
        range: formatRangeValue(rangeRaw),
        damage: damage ? `${damage}${damageType ? ` ${damageType}` : ''}` : '',
        notes,
      });
    }
  }

  // Inventory list on page 5: rows have a quantity cell and an item name cell.
  const rows5 = pageRows(5);
  const carryHeaderIndex = rows5.findIndex((row) => {
    const compact = rowCompact(row);
    return compact.includes('CARRY') && compact.includes('EQUIP') && compact.includes('USES');
  });
  if (carryHeaderIndex >= 0) {
    let eqIndex = 0;
    for (let i = carryHeaderIndex + 1; i < rows5.length; i += 1) {
      const row = rows5[i];
      if (rowCompact(row).includes('TRAITS') || rowCompact(row).includes('CREATURECOMPANIONS')) break;
      const nameToken = row.tokens.find(
        (token) =>
          token.x >= 160 &&
          token.x < 400 &&
          /^[A-Za-z]/.test(clean(token.text)) &&
          clean(token.text).length <= 60 &&
          !/^(uses|carry|equip)$/i.test(clean(token.text)),
      );
      if (!nameToken) continue;
      const itemName = clean(nameToken.text)
        .replace(/2024$/, '')
        .replace(/^2H\s+/i, '')
        .trim();
      if (itemName.length < 2 || /^(Gold|Silver|Copper|Electrum|Platinum) Pieces$/i.test(itemName)) continue;
      const quantityToken = row.tokens.find((token) => token.x >= 118 && token.x < 160 && /^\d+$/.test(clean(token.text)));
      const quantity = quantityToken ? Math.max(1, Number(quantityToken.text)) : 1;
      add(`Eq Name${eqIndex}`, itemName);
      add(`Eq Qty${eqIndex}`, quantity);
      add(`Eq Weight${eqIndex}`, 0);
      eqIndex += 1;
    }
  }

  const reader = makeAcroReader(fields);
  reader.kind = 'text';
  return mapWithReader(reader);
}

// ---------------------------------------------------------------------------
// Character Craft 5.5e export: AcroForm fields with generic widget names.
// ---------------------------------------------------------------------------

const CC_SKILL_FIELDS: { prefix: string; name: string; ability: AbilityKey }[] = [
  { prefix: 'ac', name: 'Acrobatics', ability: 'dex' },
  { prefix: 'ah', name: 'Animal Handling', ability: 'wis' },
  { prefix: 'arc', name: 'Arcana', ability: 'int' },
  { prefix: 'ath', name: 'Athletics', ability: 'str' },
  { prefix: 'dec', name: 'Deception', ability: 'cha' },
  { prefix: 'his', name: 'History', ability: 'int' },
  { prefix: 'ins', name: 'Insight', ability: 'wis' },
  { prefix: 'intimidation', name: 'Intimidation', ability: 'cha' },
  { prefix: 'inve', name: 'Investigation', ability: 'int' },
  { prefix: 'me', name: 'Medicine', ability: 'wis' },
  { prefix: 'na', name: 'Nature', ability: 'int' },
  { prefix: 'perc', name: 'Perception', ability: 'wis' },
  { prefix: 'perf', name: 'Performance', ability: 'cha' },
  { prefix: 'persuasion', name: 'Persuasion', ability: 'cha' },
  { prefix: 'rel', name: 'Religion', ability: 'int' },
  { prefix: 'soh', name: 'Sleight of Hand', ability: 'dex' },
  { prefix: 'ste', name: 'Stealth', ability: 'dex' },
  { prefix: 'sur', name: 'Survival', ability: 'wis' },
];

const SAVE_FIELD_NAMES: Record<AbilityKey, string> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  int: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma',
};

const SAVE_FIELD_ABBR: Record<AbilityKey, string> = {
  str: 'Str',
  dex: 'Dex',
  con: 'Con',
  int: 'Int',
  wis: 'Wis',
  cha: 'Cha',
};

function stripEdition(value: string | undefined): string {
  return clean(value).replace(/\s*\[[^\]]*\]\s*$/, '').trim();
}

function titleCaseWords(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b([a-z])/g, (letter) => letter.toUpperCase())
    .replace(/\b(Of|The|And|In|On|At|To|For)\b/g, (word) => word.toLowerCase());
}

function titleCaseName(value: string): string {
  return value
    .split(/([ -])/)
    .map((part) => (/^[a-z]/.test(part) ? part[0].toUpperCase() + part.slice(1) : part))
    .join('');
}

function normalizeAlignment(value: string): string {
  return clean(value).replace(/\b(good|neutral|evil|chaotic|lawful|true|unaligned)\b/gi, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
}

function checkedValue(field: AcroField | undefined): boolean | undefined {
  if (!field) return undefined;
  if (typeof field.checked === 'boolean') return field.checked;
  const value = clean(field.value).toLowerCase();
  if (['true', 'yes', 'on', '1', 'x', 'p', 'y', '•', '✓', '✔'].includes(value)) return true;
  if (['false', 'no', 'off', '0', '', '-', '--', '—'].includes(value)) return false;
  return undefined;
}

function isCharacterCraftFields(fields: AcroField[]): boolean {
  const keys = new Set(fields.map((field) => norm(field.name)));
  return ['strval', 'dexval', 'conval', 'currenthp', 'maxhp', 'classfeatures1'].every((key) => keys.has(key));
}

function makeCharacterCraftFields(input: AcroField[]): AcroField[] {
  const fields: AcroField[] = [];
  const add = (name: string, value: string | number | undefined | null) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (text) fields.push({ name, value: text });
  };
  const raw = new Map<string, AcroField>();
  for (const field of input) raw.set(norm(field.name), field);
  const get = (name: string): string => clean(raw.get(norm(name))?.value);
  const getRaw = (name: string): string => (raw.get(norm(name))?.value ?? '').replace(/\r/g, '').trim();
  const getChecked = (name: string): boolean | undefined => checkedValue(raw.get(norm(name)));

  const name = get('name');
  if (name) add('CharacterName', name);
  const species = stripEdition(get('species'));
  if (species) add('Species', species);
  const background = stripEdition(get('background'));
  if (background) add('Background', background);
  const alignment = get('alignment');
  if (alignment) add('Alignment', normalizeAlignment(alignment));
  const level = firstInt(get('level'));
  const classValue = stripEdition(get('class'));
  if (classValue) add('ClassLevel', level && !/\d/.test(classValue) ? `${classValue} ${level}` : classValue);
  if (level !== undefined) add('Level', level);
  const xp = firstInt(get('xp'));
  if (xp !== undefined) add('XP', xp);
  const pb = firstInt(get('prof_bonus')) ?? proficiencyBonus(level ?? 1);
  add('Proficiency Bonus', pb);
  const speed = firstInt(get('speed'));
  if (speed !== undefined) add('Speed', speed);
  const initiative = firstInt(get('initiative'));
  if (initiative !== undefined) add('Initiative', initiative);
  const ac = firstInt(get('armorclass'));
  if (ac !== undefined) add('AC', ac);
  const maxHp = firstInt(get('max_hp'));
  const currentHp = firstInt(get('current_hp'));
  const tempHp = firstInt(get('temp_hp'));
  if (maxHp !== undefined) add('MaxHP', maxHp);
  if (currentHp !== undefined) add('HPCurrent', currentHp);
  if (tempHp !== undefined) add('TempHP', tempHp);
  const passive = firstInt(get('passive_perception'));
  if (passive !== undefined) add('Passive Perception', passive);
  const size = get('size');
  if (size) add('Size', size);
  const languages = get('languages');
  if (languages) add('Languages', languages.replace(/\s*\n\s*/g, ', '));

  const scores: Partial<Record<AbilityKey, number>> = {};
  for (const def of ABILITIES) {
    const score = firstInt(get(`${def.key}_val`));
    if (score === undefined || score < 1 || score > 40) continue;
    scores[def.key] = score;
    add(def.key.toUpperCase(), score);
    const save = firstInt(get(`${def.key}_save_val`));
    const saveProf = getChecked(`${def.key}_save_check`);
    if (save === undefined) continue;
    add(`ST ${def.label}`, save);
    if (saveProf !== undefined) {
      const expected = abilityModifier(score) + (saveProf ? pb : 0);
      if (save === expected) add(`${SAVE_FIELD_ABBR[def.key]}Prof`, saveProf ? 'true' : 'false');
    }
  }

  for (const skill of CC_SKILL_FIELDS) {
    const total = firstInt(get(`${skill.prefix}_text`));
    const prof = getChecked(`${skill.prefix}_check`);
    if (total === undefined && prof === undefined) continue;
    if (total !== undefined) add(`Skill ${skill.name}`, total);
    if (total !== undefined && prof !== undefined) {
      const score = scores[skill.ability] ?? 10;
      const expected = abilityModifier(score) + (prof ? pb : 0);
      if (total === expected) add(`${skill.name} Prof`, prof ? 'true' : 'false');
    } else if (prof !== undefined) {
      add(`${skill.name} Prof`, prof ? 'true' : 'false');
    }
  }

  const armor: string[] = [];
  if (getChecked('la_check')) armor.push('Light Armor');
  if (getChecked('ma_check')) armor.push('Medium Armor');
  if (getChecked('ha_check')) armor.push('Heavy Armor');
  if (getChecked('shield_check') || getChecked('has_shield')) armor.push('Shields');
  if (armor.length) add('Armor', armor.join(', '));
  const weapons = get('weap_prof');
  if (weapons) add('Weapons', weapons.replace(/\s*\n\s*/g, ', '));
  const tools = get('tools_prof');
  if (tools) add('Tools', tools.replace(/\s*\n\s*/g, ', '));

  for (let i = 1; i <= 6; i += 1) {
    const actionName = get(`damage_name_${i}`);
    if (!actionName) continue;
    add(i === 1 ? 'Wpn Name' : `Wpn Name ${i}`, actionName);
    const atk = get(`damage_atk_${i}`);
    if (/dc/i.test(atk)) add(`Wpn${i} HitDc`, firstInt(atk));
    else add(`Wpn${i} AtkBonus`, firstInt(atk));
    add(`Wpn${i} Damage`, get(`damage_val_type_${i}`));
    add(`Wpn Notes ${i}`, get(`damage_notes_${i}`));
  }

  let spellIndex = 0;
  for (let i = 1; i <= 30; i += 1) {
    const spellName = get(`spell_text_${i}`);
    if (!spellName) continue;
    add(`spellName${spellIndex}`, spellName);
    const levelRaw = get(`spell_level_${i}`);
    add(`spellLevel${spellIndex}`, /cantrip/i.test(levelRaw) ? 0 : clamp(firstInt(levelRaw) ?? 1, 0, 9));
    add(`spellCastingTime${spellIndex}`, get(`cast_time_text_${i}`));
    add(`spellRange${spellIndex}`, get(`range_text_${i}`));
    add(`spellDescription${spellIndex}`, get(`spell_notes_text_${i}`));
    const flags: string[] = [];
    if (getChecked(`spell_c_${i}`)) flags.push('Concentration');
    if (getChecked(`spell_r_${i}`)) flags.push('Ritual');
    add(`spellDuration${spellIndex}`, flags.join(', '));
    if (getChecked(`spell_m_${i}`)) add(`spellComponents${spellIndex}`, 'M');
    spellIndex += 1;
  }
  const spellAbility = get('spellcasting_ability').match(/\b(STR|DEX|CON|INT|WIS|CHA)\b/i)?.[1];
  if (spellAbility) add('Spellcasting Ability', spellAbility);

  const classFeatures = [getRaw('class_features_1'), getRaw('class_features_2')]
    .flatMap((value) => value.split('\n').map((line) => clean(line)).filter(Boolean))
    .filter((line) => !/^(?:Starting|Multiclass)\b/i.test(line));
  if (classFeatures.length) add('Class Features', classFeatures.join('\n'));
  const speciesTraits = getRaw('species_traits');
  if (speciesTraits) add('Species Traits', speciesTraits);
  const featLines = getRaw('feats')
    .split('\n')
    .map((line) => stripEdition(line.replace(/^Origin:\s*/i, '')))
    .filter(Boolean);
  if (featLines.length) add('Feats', featLines.join('\n'));
  const originFeat = getRaw('feats').match(/Origin:\s*([^\n]+)/i)?.[1];
  if (originFeat) add('Origin Feat', stripEdition(originFeat));

  const appearance = getRaw('appearance');
  if (appearance) add('Appearance', appearance);
  const bio = getRaw('bio');
  if (bio) add('Backstory', bio);

  const equipment = getRaw('equipment');
  if (equipment && !/^You start with|Alternatively/mi.test(equipment)) {
    let eqIndex = 0;
    for (const line of equipment.split('\n').map((value) => clean(value)).filter(Boolean)) {
      if (/^\(?[a-c]\)?\s/i.test(line)) continue;
      add(`Eq Name${eqIndex}`, line);
      add(`Eq Qty${eqIndex}`, 1);
      eqIndex += 1;
    }
  }

  for (const coin of ['cp', 'sp', 'ep', 'gp', 'pp'] as const) {
    const value = firstInt(get(coin));
    if (value !== undefined) add(coin.toUpperCase(), value);
  }

  return fields;
}

// ---------------------------------------------------------------------------
// Roll20 2024 character sheet export (flattened text).
// ---------------------------------------------------------------------------

function parseRoll20Actions(lines: string[], add: (name: string, value: string | number | undefined | null) => void): void {
  const start = lines.findIndex((line, index) => line === 'ATTACKS' && /^NAME\s+ATK\/DC/i.test(lines[index + 1] ?? ''));
  if (start < 0) return;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^(WEAPON MASTERIES|ACTIONS|BONUS ACTIONS|REACTIONS|DEFENSES, SENSES)/i.test(lines[i])) {
      end = i;
      break;
    }
  }
  const body = lines.slice(start + 2, end);
  const rowRe = /^(.{2,60}?)\s+(?:([+-]\d{1,2})|(?:STR|DEX|CON|INT|WIS|CHA)\s+(\d{1,2}))\s+(\d+(?:d\d+)?(?:\s*[+-]\s*\d+)?)\s+([A-Za-z]+)(?:\s+(\d+(?:\/\d+)?\s*ft\.?))?(?:\s+(.*))?$/i;
  const rows: { name: string; bonus?: string; dc?: string; damage: string; type: string; range: string; notes: string }[] = [];
  let current: (typeof rows)[number] | null = null;
  for (const line of body) {
    const match = line.match(rowRe);
    if (match) {
      current = {
        name: clean(match[1]),
        bonus: match[2],
        dc: match[3],
        damage: match[4].replace(/\s+/g, ''),
        type: clean(match[5]),
        range: clean(match[6] ?? ''),
        notes: clean(match[7] ?? ''),
      };
      rows.push(current);
    } else if (current) {
      current.notes = clean(`${current.notes} ${line}`);
    }
  }
  rows.forEach((row, index) => {
    const i = index + 1;
    add(i === 1 ? 'Wpn Name' : `Wpn Name ${i}`, row.name);
    add(`Wpn${i} AtkBonus`, row.bonus);
    add(`Wpn${i} HitDc`, row.dc);
    add(`Wpn${i} Damage`, `${row.damage} ${row.type}`);
    add(`Wpn${i} Range`, row.range);
    add(`Wpn Notes ${i}`, row.notes);
    add(`Wpn${i} Category`, 'attack');
    add(`Wpn${i} Type`, 'Attack (imported)');
  });
}

function parseRoll20Spells(lines: string[], add: (name: string, value: string | number | undefined | null) => void): void {
  const start = lines.indexOf('CANTRIPS & SPELLS');
  if (start < 0) return;
  let index = start + 1;
  let spellIndex = 0;
  while (index < lines.length) {
    const row = lines[index].match(/^(\d+|Cantrip)\s+(.+)$/i);
    if (!row) {
      if (/^(CHA|INT|WIS)\s+Spellcasting/.test(lines[index])) break;
      index += 1;
      continue;
    }
    const level = /cantrip/i.test(row[1]) ? 0 : clamp(Number(row[1]), 0, 9);
    const name = clean(row[2]);
    const detail = lines[index + 1] ?? '';
    const detailMatch = detail.match(/^(.+?)\s+(\d+\s*(?:feet|ft\.?|miles?)|Self|Touch|Special)\s+((?:V|S|M|,|\s)+)$/i);
    if (name.length < 2) {
      index += 1;
      continue;
    }
    add(`spellName${spellIndex}`, name);
    add(`spellLevel${spellIndex}`, level);
    if (detailMatch) {
      add(`spellCastingTime${spellIndex}`, clean(detailMatch[1]));
      add(`spellRange${spellIndex}`, clean(detailMatch[2]));
      add(`spellComponents${spellIndex}`, clean(detailMatch[3]).replace(/\s+/g, ' '));
    }
    index += 2;
    if (/^[RC\s]+$/i.test(lines[index] ?? '')) index += 1;
    const description: string[] = [];
    while (index < lines.length && !/^(\d+|Cantrip)\s+\S/i.test(lines[index]) && !/^(CHA|INT|WIS)\s+Spellcasting/.test(lines[index]) && !/^SPELL SLOTS$/i.test(lines[index])) {
      description.push(lines[index]);
      index += 1;
    }
    add(`spellDescription${spellIndex}`, clean(description.join(' ')));
    spellIndex += 1;
  }
}

function parseRoll20Features(lines: string[], add: (name: string, value: string | number | undefined | null) => void): void {
  const featureStart = lines.lastIndexOf('CLASS FEATURES');
  if (featureStart < 0) return;
  const sections: Record<string, string> = { 'CLASS FEATURES': 'class', 'SPECIES TRAITS': 'species', 'OTHER FEATURES': 'feat' };
  let category = 'class';
  let currentName = '';
  let currentDescription: string[] = [];
  const features: { name: string; category: string; description: string }[] = [];
  const flush = () => {
    if (currentName) features.push({ name: currentName, category, description: clean(currentDescription.join(' ')) });
    currentName = '';
    currentDescription = [];
  };
  for (let i = featureStart; i < lines.length; i += 1) {
    const line = lines[i];
    if (sections[line]) {
      flush();
      category = sections[line];
      continue;
    }
    const heading = line.match(/^(.+?)\s+\((Paladin|Goliath|Feat)\)$/);
    if (heading) {
      flush();
      currentName = clean(heading[1]);
      continue;
    }
    if (currentName) {
      if (line === currentName) continue;
      currentDescription.push(line);
    }
  }
  flush();
  if (!features.length) return;
  const blocks: string[] = [];
  const headings: Record<string, string> = { class: '=== CLASS FEATURES ===', species: '=== SPECIES TRAITS ===', feat: '=== FEATS ===' };
  let lastCategory = '';
  for (const feature of features) {
    if (feature.category !== lastCategory) {
      blocks.push(headings[feature.category]);
      lastCategory = feature.category;
    }
    blocks.push(`* ${feature.name} • Roll20`);
    if (feature.description) blocks.push(feature.description);
  }
  add('FeaturesTraits1', blocks.join('\n'));
}

/** Map text from a Roll20 2024 character sheet export. Every field stays "Needs check" for review. */
export function mapRoll20Text(rawText: string): ImportResult {
  const fields: AcroField[] = [];
  const add = (name: string, value: string | number | undefined | null) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (text) fields.push({ name, value: text });
  };
  const text = rawText.replace(/\r/g, '');
  const lines = text.split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const skillNames = new Map(SKILLS.map((skill) => [norm(skill.name), skill]));

  const nameIndex = lines.indexOf('NAME');
  if (nameIndex > 0) add('CharacterName', lines[nameIndex - 1]);
  const backgroundIndex = lines.indexOf('BACKGROUND');
  if (backgroundIndex > 0) add('Background', lines[backgroundIndex - 1]);
  const classIndex = lines.findIndex((line, index) => line === 'CLASS' && index > backgroundIndex);
  if (classIndex > 0) {
    add('ClassLevel', lines[classIndex - 1]);
    if (lines[classIndex + 1]) add('Species', lines[classIndex + 1]);
  }
  const levelIndex = lines.indexOf('LEVEL');
  if (levelIndex > 0) add('Level', firstInt(lines[levelIndex - 1]));
  const xpIndex = lines.indexOf('XP');
  if (xpIndex > 0) add('XP', firstInt(lines[xpIndex - 1]));
  const armorIndex = lines.findIndex((line, index) => line === 'ARMOR' && lines[index + 1] === 'CLASS' && index > xpIndex);
  if (armorIndex >= 0) add('AC', firstInt(lines[armorIndex + 2]));
  const pbIndex = lines.indexOf('PROFICIENCY BONUS');
  if (pbIndex >= 0) add('Proficiency Bonus', firstInt(lines[pbIndex + 1]));

  const hpIndex = lines.indexOf('HIT POINTS');
  const hitDiceIndex = lines.indexOf('HIT DICE');
  if (hpIndex >= 0 && hitDiceIndex > hpIndex) {
    const numbers = lines.slice(hpIndex + 1, hitDiceIndex).filter((line) => /^\d+$/.test(line)).map(Number);
    if (numbers.length) {
      add('HPMax', numbers[1] ?? numbers[0]);
      add('HPCurrent', numbers[0]);
      if (numbers.length > 2) add('TempHP', numbers[2]);
    }
  }

  const initiative = text.match(/\bINITIATIVE\s+([+-]\d{1,2})/);
  if (initiative) add('Initiative', firstInt(initiative[1]));
  const speed = text.match(/\bSPEED\s+(\d+)\s*ft/i);
  if (speed) add('Speed', firstInt(speed[1]));
  const size = text.match(/\bSIZE\s+(Tiny|Small|Medium|Large|Huge|Gargantuan)/i);
  if (size) add('Size', size[1]);
  const passive = text.match(/PASSIVE PERCEPTION\s+(\d+)/i);
  if (passive) add('Passive Perception', firstInt(passive[1]));
  const darkvision = text.match(/DARKVISION\s+(\d+)/i);
  if (darkvision && Number(darkvision[1]) > 0) add('Senses', `Darkvision ${darkvision[1]} ft.`);
  const alignment = text.match(/ALIGNMENT\s+([^\n]+)/i);
  if (alignment) add('Alignment', normalizeAlignment(alignment[1]));

  const abilityLabels = ABILITIES.map((ability) => ability.label.toUpperCase());
  const pb = firstInt(text.match(/PROFICIENCY BONUS\s+([+-]?\d+)/)?.[1]) ?? 2;
  for (const def of ABILITIES) {
    const label = def.label.toUpperCase();
    const start = lines.indexOf(label);
    if (start < 0) continue;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i += 1) {
      if (abilityLabels.includes(lines[i]) || lines[i] === 'HEROIC INSPIRATION' || lines[i] === 'EQUIPMENT TRAINING & PROFICIENCIES') {
        end = i;
        break;
      }
    }
    const block = lines.slice(start + 1, end);
    const modIndex = block.indexOf('MODIFIER');
    const scoreIndex = block.indexOf('SCORE');
    const score = scoreIndex > 0 ? firstInt(block[scoreIndex - 1]) : undefined;
    if (score === undefined || score < 1 || score > 40) continue;
    add(def.key.toUpperCase(), score);
    const saveIndex = block.findIndex((line) => /^Saving Throw/i.test(line));
    if (saveIndex < 0) continue;
    const attached = block[saveIndex].match(/^Saving Throw\s*([+-]\d{1,2})/i)?.[1];
    const names: string[] = [];
    const values: string[] = [];
    if (attached) values.push(attached);
    else {
      names.push('Saving Throw');
      let readingNames = true;
      for (let i = saveIndex + 1; i < block.length; i += 1) {
        const line = block[i];
        if (/^[+-]\d{1,2}$/.test(line)) {
          readingNames = false;
          values.push(line);
        } else if (readingNames) {
          if (/^Saving Throw$/i.test(line)) names.push('Saving Throw');
          else if (skillNames.has(norm(line))) names.push(line);
        }
      }
    }
    if (names.length !== values.length) continue;
    const base = abilityModifier(score);
    for (let i = 0; i < names.length; i += 1) {
      const total = firstInt(values[i]);
      if (total === undefined) continue;
      const delta = total - base;
      if (/^Saving Throw$/i.test(names[i])) {
        add(`ST ${def.label}`, total);
        if (delta === pb) add(`${SAVE_FIELD_ABBR[def.key]}Prof`, 'true');
        else if (delta === 0) add(`${SAVE_FIELD_ABBR[def.key]}Prof`, 'false');
        continue;
      }
      const skill = skillNames.get(norm(names[i]));
      if (!skill) continue;
      add(`Skill ${skill.name}`, total);
      if (delta === 2 * pb) {
        add(`${skill.name} Prof`, 'true');
        add(`${skill.name} Expertise`, 'true');
      } else if (delta === pb) {
        add(`${skill.name} Prof`, 'true');
      } else if (delta === 0) {
        add(`${skill.name} Prof`, 'false');
      }
    }
  }

  const armorMatch = text.match(/TRAINING\s+([A-Z]+(?:\s+[A-Z]+)*)\s+WEAPONS/i);
  if (armorMatch) {
    const armorWords = armorMatch[1].split(/\s+/).map((word) => titleCaseName(word.toLowerCase()));
    const armor = armorWords.map((word) => (word === 'Shields' ? 'Shields' : `${word} Armor`));
    if (armor.length) add('Armor', armor.join(', '));
  }
  const weapons = text.match(/\bWEAPONS\s*([^\n]+)/);
  if (weapons && !weapons[1].trim().startsWith('&')) add('Weapons', clean(weapons[1]));
  const tools = text.match(/\bTOOLS\s+([^\n]+)/);
  if (tools) add('Tools', clean(tools[1]));
  const languages = text.match(/\bLANGUAGES\s*\n?([^\n]+)/);
  if (languages) add('Languages', clean(languages[1]));
  for (const [label, key] of [['RESISTANCES', 'Resistances'], ['VULNERABILITIES', 'Vulnerabilities'], ['IMMUNITIES', 'Immunities']] as const) {
    const match = text.match(new RegExp(`(?:^|\\n)${label}\\s+([^\\n]+)`, 'i'));
    const value = clean(match?.[1]);
    if (value && value.toLowerCase() !== 'none') add(key, value);
  }

  parseRoll20Actions(lines, add);
  parseRoll20Spells(lines, add);
  const spellAbility = text.match(/\b(CHA|INT|WIS)\s+Spellcasting\s+Ability/i)?.[1];
  if (spellAbility) add('Spellcasting Ability', spellAbility);

  let eqIndex = 0;
  const seenItems = new Set<string>();
  for (const line of lines) {
    const item = line.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*lbs?\s+(\d+)$/i);
    if (!item) continue;
    const itemName = clean(item[1]);
    if (itemName.length < 2 || itemName.length > 70 || /^(weight|current total)/i.test(itemName)) continue;
    const key = itemName.toLowerCase();
    if (seenItems.has(key)) continue;
    seenItems.add(key);
    const quantity = Math.max(1, Number(item[3]));
    const totalWeight = Number(item[2]);
    add(`Eq Name${eqIndex}`, itemName);
    add(`Eq Qty${eqIndex}`, quantity);
    add(`Eq Weight${eqIndex}`, totalWeight);
    eqIndex += 1;
  }
  const coins = text.match(/COINS\s*\nCP SP EP GP PP\s*\n([^\n]+)/i);
  if (coins) {
    const values = coins[1].trim().split(/\s+/);
    ['cp', 'sp', 'ep', 'gp', 'pp'].forEach((coin, index) => {
      if (/^\d+$/.test(values[index] ?? '')) add(coin.toUpperCase(), Number(values[index]));
    });
  }

  parseRoll20Features(lines, add);

  const backstoryHeading = lines.lastIndexOf('BACKSTORY & PERSONALITY');
  if (backstoryHeading >= 0) {
    const start = lines.findIndex((line, index) => index > backstoryHeading && /^[A-Z][A-Z ]+$/.test(line));
    if (start > backstoryHeading) {
      const body: string[] = [];
      for (let i = start + 1; i < lines.length; i += 1) {
        if (/^Alignment\b/i.test(lines[i])) break;
        body.push(lines[i]);
      }
      if (body.length) add('Backstory', clean(body.join(' ')));
    }
  }

  const reader = makeAcroReader(fields);
  reader.kind = 'text';
  return mapWithReader(reader);
}

// ---------------------------------------------------------------------------
// DiceCloud character sheet print: positioned text in several columns.
// ---------------------------------------------------------------------------

const DC_FILLED = '\u{F00DA}';
const DC_EMPTY = '\u{F0130}';

interface LayoutRow {
  y: number;
  tokens: PositionedText[];
}

function layoutRows(tokens: PositionedText[]): LayoutRow[] {
  const sorted = tokens
    .filter((token) => clean(token.text))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: LayoutRow[] = [];
  for (const token of sorted) {
    const tolerance = Math.max(3.5, (token.height ?? 10) * 0.35);
    const row = rows.find((candidate) => Math.abs(candidate.y - token.y) <= tolerance);
    if (row) row.tokens.push(token);
    else rows.push({ y: token.y, tokens: [token] });
  }
  for (const row of rows) row.tokens.sort((a, b) => a.x - b.x);
  rows.sort((a, b) => a.y - b.y);
  return rows;
}

function rowCompact(row: LayoutRow): string {
  return row.tokens
    .map((token) => clean(token.text))
    .join('')
    .replace(/\s+/g, '')
    .replace(/[\uE000-\uF8FF]/g, '')
    .toUpperCase();
}

function rowText(row: LayoutRow): string {
  return clean(row.tokens.map((token) => clean(token.text)).join(' '));
}

/** Map positioned text from a DiceCloud character sheet print. */
export function mapDiceCloudLayout(tokens: PositionedText[], rawText = ''): ImportResult {
  const fields: AcroField[] = [];
  const add = (name: string, value: string | number | undefined | null) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (text) fields.push({ name, value: text });
  };
  const pageTokens = (page: number) => tokens.filter((token) => token.page === page);
  const pageRows = (page: number) => layoutRows(pageTokens(page));
  const page1Rows = pageRows(1);

  // Identity: name/gender/species, alignment/background, class/level.
  let nameY = 100;
  const identityRow = page1Rows.find((row) => {
    const right = row.tokens.filter((token) => token.x >= 350).map((token) => token.text).join(' ');
    return /^(male|female|nonbinary|non-binary|agender|genderfluid)\b/i.test(clean(right));
  });
  if (identityRow) {
    add('CharacterName', clean(identityRow.tokens.filter((token) => token.x < 350).map((token) => token.text).join(' ')));
    const right = clean(identityRow.tokens.filter((token) => token.x >= 350).map((token) => token.text).join(' '));
    const genderSpecies = right.match(/^(\S+)\s+(.+)$/);
    if (genderSpecies) {
      add('Gender', genderSpecies[1]);
      add('Species', titleCaseName(genderSpecies[2]));
    }
    nameY = identityRow.y;
  }
  const levelToken = pageTokens(1).find((token) => /^Level\s+\d+/i.test(clean(token.text)));
  if (levelToken) {
    const match = clean(levelToken.text).match(/^Level\s+(\d+)\s+(.+)$/i);
    if (match) {
      add('Level', match[1]);
      add('ClassLevel', `${clean(match[2])} ${match[1]}`);
    }
  }
  const alignmentToken = pageTokens(1).find(
    (token) => token.x > 300 && token.y < nameY && /^(Lawful|Neutral|Chaotic|True|Unaligned)\b/i.test(clean(token.text)),
  );
  if (alignmentToken) {
    const match = clean(alignmentToken.text).match(
      /^(Lawful Good|Neutral Good|Chaotic Good|Lawful Neutral|True Neutral|Neutral|Chaotic Neutral|Lawful Evil|Neutral Evil|Chaotic Evil|Unaligned)\s+(.+)$/i,
    );
    if (match) {
      add('Alignment', normalizeAlignment(match[1]));
      add('Background', stripEdition(match[2]));
    }
  }

  // Ability scores: left column has modifier + vertical label, then the score below.
  const leftRows = page1Rows
    .map((row) => ({ y: row.y, tokens: row.tokens.filter((token) => token.x < 200) }))
    .filter((row) => row.tokens.length > 0);
  for (const def of ABILITIES) {
    const label = def.label.toUpperCase();
    const index = leftRows.findIndex((row) => rowCompact(row).includes(label));
    if (index < 0) continue;
    let score: number | undefined;
    for (let i = index + 1; i < leftRows.length; i += 1) {
      if (leftRows[i].y > leftRows[index].y + 35) break;
      const token = leftRows[i].tokens.find((candidate) => candidate.x < 95 && /^\d{1,2}$/.test(clean(candidate.text)));
      if (token) {
        score = Number(token.text);
        break;
      }
    }
    if (score !== undefined && score >= 1 && score <= 40) add(def.key.toUpperCase(), score);
  }

  // Combat summary and hit points.
  let totals: string[] = [];
  for (const row of page1Rows) {
    const compact = rowCompact(row);
    if (/^[+-]\d+INITIATIVE/.test(compact) && !fields.some((field) => field.name === 'Initiative')) {
      add('Initiative', firstInt(compact.match(/^([+-]\d+)/)?.[1]));
    }
    if (/^\d+SPEED/.test(compact) && !fields.some((field) => field.name === 'Speed')) {
      add('Speed', firstInt(compact.match(/^(\d+)/)?.[1]));
    }
    if (/^\d+ARMORCLASS/.test(compact) && !fields.some((field) => field.name === 'AC')) {
      add('AC', firstInt(compact.match(/^(\d+)/)?.[1]));
    }
    if (/^[+-]\d+PROFICIENCYBONUS/.test(compact) && !fields.some((field) => field.name === 'Proficiency Bonus')) {
      add('Proficiency Bonus', firstInt(compact.match(/^([+-]\d+)/)?.[1]));
    }
    const total = compact.match(/TOTAL:([+-]?\d+(?:d\d+)?)/);
    if (total) totals.push(total[1]);
  }
  totals = totals.filter((value) => /^\d+$/.test(value));
  if (totals.length) {
    add('HPMax', totals[0]);
    add('HPCurrent', totals[0]);
    if (totals.length > 1) add('TempHP', totals[1]);
  }

  // Saving throws and skills use a filled/empty circular glyph in the leading column.
  const saveKeyByName: Record<string, AbilityKey> = {
    strength: 'str',
    dexterity: 'dex',
    constitution: 'con',
    intelligence: 'int',
    wisdom: 'wis',
    charisma: 'cha',
  };
  const skillsByNorm = new Map(SKILLS.map((skill) => [norm(skill.name), skill]));
  const savesSeen = new Set<string>();
  const skillsSeen = new Set<string>();
  for (const row of page1Rows) {
    for (const token of row.tokens) {
      const saveMatch = clean(token.text).match(/^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Save$/i);
      if (saveMatch) {
        const key = saveKeyByName[saveMatch[1].toLowerCase()];
        if (!key || savesSeen.has(key)) continue;
        const bonusToken = row.tokens
          .filter((candidate) => /^[+-]\d{1,2}$/.test(clean(candidate.text)) && candidate.x < token.x && candidate.x > 200)
          .sort((a, b) => b.x - a.x)[0];
        if (!bonusToken) continue;
        savesSeen.add(key);
        add(`ST ${SAVE_FIELD_NAMES[key]}`, Number(bonusToken.text));
        const glyph = row.tokens.find((candidate) => (candidate.text === DC_FILLED || candidate.text === DC_EMPTY) && candidate.x < bonusToken.x);
        if (glyph) add(`${SAVE_FIELD_ABBR[key]}Prof`, glyph.text === DC_FILLED ? 'true' : 'false');
        continue;
      }
      const skillName = clean(token.text).replace(/\s*\(\d+\)\s*$/, '');
      const skill = skillsByNorm.get(norm(skillName));
      if (skill && token.x > 400) {
        if (skillsSeen.has(skill.id)) continue;
        const bonusToken = row.tokens
          .filter((candidate) => /^[+-]\d{1,2}$/.test(clean(candidate.text)) && candidate.x < token.x && candidate.x > 380)
          .sort((a, b) => b.x - a.x)[0];
        if (!bonusToken) continue;
        skillsSeen.add(skill.id);
        add(`Skill ${skill.name}`, Number(bonusToken.text));
        const glyph = row.tokens.find((candidate) => (candidate.text === DC_FILLED || candidate.text === DC_EMPTY) && candidate.x > 380 && candidate.x < bonusToken.x);
        if (glyph) add(`${skill.name} Prof`, glyph.text === DC_FILLED ? 'true' : 'false');
        const passiveMatch = rowText(row).match(/\((\d{1,2})\)/);
        if (skill.id === 'perception' && passiveMatch) add('Passive Perception', Number(passiveMatch[1]));
      }
    }
  }

  // Weapons and tools are the glyph rows in the lower right of page 1.
  const weaponNames: string[] = [];
  const toolNames: string[] = [];
  for (const row of page1Rows) {
    if (row.y < 570) continue;
    const glyph = row.tokens.find((token) => (token.text === DC_FILLED || token.text === DC_EMPTY) && token.x > 400 && token.x < 435);
    const item = row.tokens.find((token) => token.x > 435 && /[A-Za-z]/.test(token.text));
    if (!glyph || !item) continue;
    if (row.y < 675) weaponNames.push(clean(item.text));
    else if (row.y < 760) toolNames.push(clean(item.text));
  }
  if (weaponNames.length) add('Weapons', weaponNames.join(', '));
  if (toolNames.length) add('Tools', toolNames.join(', '));

  // Languages are the top-left glyph list on page 2.
  const languageNames: string[] = [];
  for (const glyph of pageTokens(2).filter((token) => (token.text === DC_FILLED || token.text === DC_EMPTY) && token.x < 50 && token.y < 140)) {
    const item = pageTokens(2).find(
      (token) => token.x > 50 && token.x < 200 && Math.abs(token.y - glyph.y) < 6 && /^[A-Za-z][A-Za-z' -]+$/.test(clean(token.text)),
    );
    if (item) languageNames.push(clean(item.text));
  }
  if (languageNames.length) add('Languages', languageNames.join(', '));

  // Actions: attack and bonus action cards in the left column of page 2.
  const actionRows = layoutRows(pageTokens(2).filter((token) => token.x < 215));
  const actionHeadings = actionRows.filter((row) => {
    const compact = rowCompact(row);
    return compact === 'ATTACK' || compact === 'BONUSACTION';
  });
  actionHeadings.forEach((heading, headingIndex) => {
    const nextY = actionHeadings[headingIndex + 1]?.y ?? Number.POSITIVE_INFINITY;
    const cardRows = actionRows.filter((row) => row.y > heading.y && row.y < nextY);
    const nameTokens = cardRows
      .filter((row) => row.y < heading.y + 65)
      .flatMap((row) => row.tokens)
      .filter((token) => token.x >= 55 && /[A-Za-z]/.test(token.text) && !/^(On hit|Rolling|EVENT)$/i.test(clean(token.text)) && !/^D\d+$/i.test(clean(token.text)));
    const actionName = clean(nameTokens.map((token) => clean(token.text)).join(' '));
    if (!actionName) return;
    const bonusToken = cardRows.flatMap((row) => row.tokens).find((token) => /^[+-]\d{1,2}$/.test(clean(token.text)) && token.x < 60);
    const onHitRow = cardRows.find((row) => row.tokens.some((token) => /^On hit$/i.test(clean(token.text))));
    let damage = '';
    let damageType = '';
    for (const row of cardRows) {
      const textValue = row.tokens.map((token) => clean(token.text)).join(' ');
      const match = textValue.match(
        /(\d*d\d+|\d+)\s*(?:([+-])\s*(\d+))?\s+(bludgeoning|piercing|slashing|fire|cold|acid|thunder|lightning|poison|psychic|radiant|necrotic|force)/i,
      );
      if (!match) continue;
      let dice = match[1];
      if (/^d/i.test(dice)) dice = `1${dice}`;
      damage = `${dice}${match[2] ? `${match[2]}${match[3]}` : ''}`;
      damageType = match[4].toLowerCase();
      break;
    }
    const description = clean(
      cardRows
        .filter((row) => (!onHitRow || row.y < onHitRow.y) && row.tokens.some((token) => token.x < 60 && /^[A-Za-z]/.test(clean(token.text))))
        .map((row) => rowText(row))
        .join(' '),
    );
    const index = headingIndex + 1;
    const isBonus = rowCompact(heading) === 'BONUSACTION';
    add(index === 1 ? 'Wpn Name' : `Wpn Name ${index}`, actionName);
    add(`Wpn${index} AtkBonus`, bonusToken?.text);
    add(`Wpn${index} Damage`, damage ? `${damage} ${damageType}` : '');
    add(`Wpn Notes ${index}`, description || 'On hit');
    add(`Wpn${index} Category`, isBonus ? 'bonus' : 'attack');
    add(`Wpn${index} Type`, isBonus ? 'Bonus Action (imported)' : 'Attack (imported)');
  });

  // Features: right column of page 2 plus Martial Arts on pages 3 and 4.
  const featureDefs: { name: string; description: string }[] = [];
  const rightRows = layoutRows(pageTokens(2).filter((token) => token.x >= 400));
  const rightHeadings = rightRows
    .map((row) => {
      const compact = rowCompact(row);
      if (compact === 'SHELTEROFTHEFAITHFUL') return { name: 'Shelter of the Faithful', y: row.y };
      if (compact === 'UNARMOREDDEFENSE') return { name: 'Unarmored Defense', y: row.y };
      return null;
    })
    .filter((entry): entry is { name: string; y: number } => !!entry);
  rightHeadings.forEach((heading, index) => {
    const nextY = rightHeadings[index + 1]?.y ?? Number.POSITIVE_INFINITY;
    const description = clean(
      rightRows
        .filter((row) => row.y > heading.y && row.y < nextY)
        .map((row) => rowText(row))
        .join(' '),
    ).replace(/\s+\./g, '.');
    if (description) featureDefs.push({ name: heading.name, description });
  });
  const page3Rows = pageRows(3);
  const martialHeading = page3Rows.find((row) => rowCompact(row) === 'MARTIALARTS');
  if (martialHeading) {
    const parts = page3Rows.filter((row) => row.y > martialHeading.y).map((row) => rowText(row));
    parts.push(...layoutRows(pageTokens(4).filter((token) => token.x < 300 && token.y < 50)).map((row) => rowText(row)));
    const description = clean(parts.join(' '));
    if (description) featureDefs.unshift({ name: 'Martial Arts', description });
  }
  if (featureDefs.length) {
    const blocks = ['=== CLASS FEATURES ==='];
    for (const feature of featureDefs) {
      blocks.push(`* ${feature.name} • DiceCloud`, feature.description);
    }
    add('FeaturesTraits1', blocks.join('\n'));
  }

  // Inventory and coins: item names stay readable in the plain page text.
  if (rawText) {
    const inventoryStart = rawText.lastIndexOf('INVENTORY');
    const spellsStart = inventoryStart >= 0 ? rawText.indexOf('SPELLS', inventoryStart) : -1;
    if (inventoryStart >= 0) {
      const inventoryText = rawText.slice(inventoryStart, spellsStart > inventoryStart ? spellsStart : undefined);
      const inventoryLines = inventoryText
        .replace(/\r/g, '')
        .split('\n')
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      const excludedHeadings = new Set(['INVENTORY', 'EQUIPPED', 'CARRIED', 'MAGIC ITEM ATTUNEMENT', 'POSSESSIONS', 'COINS']);
      const isHeading = (line: string) => /^[0-9A-Z][A-Z0-9 ,'()\-]+$/.test(line) && /[A-Z]{2}/.test(line);
      const entries: { heading: string; lines: string[] }[] = [];
      let current: { heading: string; lines: string[] } | null = null;
      for (const line of inventoryLines) {
        if (isHeading(line)) {
          if (current) entries.push(current);
          current = excludedHeadings.has(line) ? null : { heading: line, lines: [] };
        } else if (current) {
          current.lines.push(line);
        }
      }
      if (current) entries.push(current);
      let eqIndex = 0;
      for (const entry of entries) {
        const coinMatch = entry.heading.match(/^(\d+)\s+(PLATINUM|GOLD|ELECTRUM|SILVER|COPPER)\s+PIECES$/);
        if (coinMatch) {
          const coinKey: Record<string, string> = { PLATINUM: 'PP', GOLD: 'GP', ELECTRUM: 'EP', SILVER: 'SP', COPPER: 'CP' };
          add(coinKey[coinMatch[2]], coinMatch[1]);
          continue;
        }
        let heading = entry.heading;
        let quantity = 1;
        const quantityMatch = heading.match(/^(\d+)\s+(?:DAYS OF\s+)?(.+)$/);
        if (quantityMatch) {
          quantity = Math.max(1, Number(quantityMatch[1]));
          heading = quantityMatch[2];
        }
        const itemName = titleCaseWords(heading);
        if (itemName.length < 2 || itemName.length > 80) continue;
        const meta = entry.lines.join('\n');
        const costMatch = meta.match(/(\d+(?:\.\d+)?)\s*(gp|sp|cp|pp|ep)\b/i);
        const weightMatch = meta.match(/(\d+(?:\.\d+)?)\s*lb\b/i);
        const totalWeight = weightMatch ? Number(weightMatch[1]) : 0;
        add(`Eq Name${eqIndex}`, itemName);
        add(`Eq Qty${eqIndex}`, quantity);
        add(`Eq Weight${eqIndex}`, totalWeight);
        if (costMatch) add(`Eq Cost${eqIndex}`, `${costMatch[1]} ${costMatch[2].toLowerCase()}`);
        eqIndex += 1;
      }
    }
  }

  const reader = makeAcroReader(fields);
  reader.kind = 'text';
  return mapWithReader(reader);
}

function reviewValue(key: string, c: Character): string {
  switch (key) {
    case 'name':
      return c.name;
    case 'class_line':
      return c.class_line || '—';
    case 'species':
      return c.species || '—';
    case 'gender':
      return c.gender || '—';
    case 'background':
      return [c.background.background, c.background.alignment].filter(Boolean).join(' · ') || '—';
    case 'level_xp':
      return `Level ${c.level} · ${c.xp} XP`;
    case 'abilities':
      return ABILITIES.map((a) => `${a.key.toUpperCase()} ${c.ability_scores[a.key]}`).join(' · ');
    case 'hp':
      return `${c.current_hp} / ${c.max_hp}${c.temp_hp ? ` (+${c.temp_hp} temp)` : ''}`;
    case 'ac':
      return String(c.ac);
    case 'initiative':
      return `${abilityModifier(c.ability_scores.dex) + c.initiative_bonus >= 0 ? '+' : ''}${abilityModifier(c.ability_scores.dex) + c.initiative_bonus}`;
    case 'speed':
      return `${c.speed} ft.`;
    case 'proficiency_bonus':
      return `+${c.proficiency_bonus}`;
    case 'saving_throws':
      return ABILITY_KEYS.filter((k) => c.saving_throws[k].proficient || c.saving_throws[k].bonusOverride != null)
        .map((k) => k.toUpperCase())
        .join(', ') || 'None found';
    case 'skills': {
      const overrides = SKILLS.filter((s) => c.skills[s.id].bonusOverride != null).length;
      const prof = SKILLS.filter((s) => c.skills[s.id].proficient).length;
      return `${prof} proficient${overrides ? ` · ${overrides} numeric bonus${overrides === 1 ? '' : 'es'}` : ''}`;
    }
    case 'senses': {
      const p = (['perception', 'investigation', 'insight'] as const)
        .map((k) => `${k[0].toUpperCase()}${k.slice(1)} ${c.senses.passiveOverrides[k] ?? 'auto'}`)
        .join(' · ');
      return c.senses.extras ? `${p} · ${c.senses.extras}` : p;
    }
    case 'proficiencies':
      return Object.values(c.proficiencies).filter(Boolean).join(' · ') || '—';
    case 'defenses':
      return Object.values(c.defenses).filter((v) => v && v !== '—').join(' · ') || '—';
    case 'actions':
      return `${c.actions.length} item${c.actions.length === 1 ? '' : 's'}`;
    case 'spells':
      return `${c.spells.items.length} spell${c.spells.items.length === 1 ? '' : 's'}`;
    case 'inventory':
      return `${c.inventory.items.length} item${c.inventory.items.length === 1 ? '' : 's'}`;
    case 'features':
      return `${c.features.length} feature${c.features.length === 1 ? '' : 's'}`;
    case 'notes':
      return `${c.notes.length} note${c.notes.length === 1 ? '' : 's'}`;
    case 'extras':
      return c.extras.allies || c.extras.organizations || c.extras.contacts || c.extras.enemies || c.extras.other
        ? 'Some details found'
        : '—';
    default:
      return '';
  }
}

/** Map interactive PDF form fields into the sheet schema. */
export function mapAcroFields(fields: AcroField[]): ImportResult {
  if (isCharacterCraftFields(fields)) return mapWithReader(makeAcroReader(makeCharacterCraftFields(fields)));
  return mapWithReader(makeAcroReader(fields));
}

/** Map raw text from a flattened PDF into the sheet schema. */
export function mapPdfText(text: string): ImportResult {
  return mapWithReader(makeTextReader(text));
}
