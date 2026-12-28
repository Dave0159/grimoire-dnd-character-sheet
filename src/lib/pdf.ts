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

interface Section {
  aliases: string[];
  level?: number;
}

interface Reader {
  kind: 'acroform' | 'text';
  get: (aliases: string[]) => string | undefined;
  section: (aliases: string[], level?: number, keepSpellHeadings?: boolean) => string | undefined;
  getBool?: (aliases: string[]) => boolean | undefined;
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
      if (value === 'true' || value === 'yes' || value === 'on' || value === '1' || value === 'x') return true;
      if (value === 'false' || value === 'no' || value === 'off' || value === '0' || value === '') return false;
      return undefined;
    },
  };
}

function makeTextReader(rawText: string): Reader {
  const text = rawText.replace(/\r/g, '');
  const get = (aliases: string[]): string | undefined => {
    for (const alias of aliases) {
      const re = new RegExp(`(?:^|\\n)\\s*${escapeRegex(alias)}\\s*[:\\-]\\s*([^\\n]+)`, 'i');
      const match = text.match(re);
      if (match && clean(match[1])) return clean(match[1]);
    }
    return undefined;
  };
  return {
    kind: 'text',
    text,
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
  { key: 'extras', label: 'Allies, contacts & enemies', group: 'Sheet sections' },
];

const SAVE_ALIASES: Record<AbilityKey, { prof: string[]; expertise: string[]; total: string[] }> = {
  str: {
    prof: ['ST Strength Prof', 'Strength Save Prof', 'Saving Throw Strength Proficient', 'Str Save Proficiency', 'Save Prof STR'],
    expertise: ['ST Strength Expertise', 'Strength Save Expertise'],
    total: ['ST Strength', 'Strength Save', 'Strength Saving Throw', 'Save STR'],
  },
  dex: {
    prof: ['ST Dexterity Prof', 'Dexterity Save Prof', 'Saving Throw Dexterity Proficient', 'Dex Save Proficiency', 'Save Prof DEX'],
    expertise: ['ST Dexterity Expertise', 'Dexterity Save Expertise'],
    total: ['ST Dexterity', 'Dexterity Save', 'Dexterity Saving Throw', 'Save DEX'],
  },
  con: {
    prof: ['ST Constitution Prof', 'Constitution Save Prof', 'Saving Throw Constitution Proficient', 'Con Save Proficiency', 'Save Prof CON'],
    expertise: ['ST Constitution Expertise', 'Constitution Save Expertise'],
    total: ['ST Constitution', 'Constitution Save', 'Constitution Saving Throw', 'Save CON'],
  },
  int: {
    prof: ['ST Intelligence Prof', 'Intelligence Save Prof', 'Saving Throw Intelligence Proficient', 'Int Save Proficiency', 'Save Prof INT'],
    expertise: ['ST Intelligence Expertise', 'Intelligence Save Expertise'],
    total: ['ST Intelligence', 'Intelligence Save', 'Intelligence Saving Throw', 'Save INT'],
  },
  wis: {
    prof: ['ST Wisdom Prof', 'Wisdom Save Prof', 'Saving Throw Wisdom Proficient', 'Wis Save Proficiency', 'Save Prof WIS'],
    expertise: ['ST Wisdom Expertise', 'Wisdom Save Expertise'],
    total: ['ST Wisdom', 'Wisdom Save', 'Wisdom Saving Throw', 'Save WIS'],
  },
  cha: {
    prof: ['ST Charisma Prof', 'Charisma Save Prof', 'Saving Throw Charisma Proficient', 'Cha Save Proficiency', 'Save Prof CHA'],
    expertise: ['ST Charisma Expertise', 'Charisma Save Expertise'],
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
    if (source === 'text') {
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
    if (source === 'text') {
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
    if (source === 'text') {
      const match = reader.text.match(new RegExp(`Passive\\s+${label}\\s*[:\\-]?\\s*(\\d{1,2})\\b`, 'i'));
      if (match) passive = Number(match[1]);
    } else {
      passive = firstInt(reader.get([`Passive ${label}`]));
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
  for (const key of ['armor', 'weapons', 'tools', 'languages'] as const) {
    const value = reader.get(profGroups[key]);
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
  draft.actions = parseActionsText(actionText);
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
  draft.spells.items = [...spellMap.values()];
  if (draft.class_line) draft.spells.className = draft.class_line;
  mark('spells', draft.spells.items.length > 0);

  // Inventory
  const inventoryText = reader.section(['Equipment', 'Inventory', 'Treasure', 'Other Possessions', 'Equipment & Treasure']);
  draft.inventory.items = parseInventoryText(inventoryText);
  const coinsRaw = reader.get(['Coins', 'Currency']);
  if (coinsRaw) {
    for (const coin of ['cp', 'sp', 'ep', 'gp', 'pp'] as const) {
      const match = coinsRaw.match(new RegExp(`(\\d+)\\s*${coin}\\b`, 'i'));
      if (match) draft.inventory.coins[coin] = Number(match[1]);
    }
  }
  mark('inventory', draft.inventory.items.length > 0 || !!coinsRaw);

  // Features & traits
  const featureGroups: { aliases: string[]; category: FeatureCategory }[] = [
    { aliases: ['Features & Traits', 'Features and Traits', 'Class Features', 'Features'], category: 'class' },
    { aliases: ['Species Traits', 'Racial Traits', 'Traits'], category: 'species' },
    { aliases: ['Feats', 'Origin Feat Features'], category: 'feat' },
  ];
  const featureMap = new Map<string, Feature>();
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
  if (notesText) {
    draft.notes = [{ id: uid(), title: 'Imported notes', body: notesText, updated_at: now }];
  }
  mark('notes', draft.notes.length > 0);

  // Extras
  let extrasCount = 0;
  const extrasGroups = {
    allies: ['Allies', 'Allies & Organizations', 'Allies and Organizations'],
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
    warnings.push('No filled AcroForm fields were found. Values were estimated from extracted text, so every “Needs check” field should be reviewed.');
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
      return Object.values(c.extras).filter(Boolean).length ? 'Some details found' : '—';
    default:
      return '';
  }
}

/** Map interactive PDF form fields into the sheet schema. */
export function mapAcroFields(fields: AcroField[]): ImportResult {
  return mapWithReader(makeAcroReader(fields));
}

/** Map raw text from a flattened PDF into the sheet schema. */
export function mapPdfText(text: string): ImportResult {
  return mapWithReader(makeTextReader(text));
}
