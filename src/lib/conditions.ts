import { clamp, uid } from './dnd';
import type { ActiveCondition, CompendiumEntry, ConditionDefinition, Reminder } from './types';

/**
 * Rules text is based on the D&D 5e (2024) SRD 5.2 conditions.
 * Each reminder is a display hint only; the full rule stays in the drawer.
 */
export const BUILTIN_CONDITIONS: ConditionDefinition[] = [
  {
    id: 'blinded',
    name: 'Blinded',
    summary: 'You can’t see. Your attacks have Disadvantage; attacks against you have Advantage.',
    effects: [
      "Can't See. You can't see and automatically fail any ability check that requires sight.",
      'Attacks Affected. Attack rolls against you have Advantage, and your attack rolls have Disadvantage.',
    ],
    reminders: [{ condition: 'Blinded', scope: 'attack', mode: 'D', reason: 'Blinded: your attack rolls have Disadvantage.' }],
  },
  {
    id: 'charmed',
    name: 'Charmed',
    summary: 'You can’t attack the charmer. The charmer has Advantage on social checks against you.',
    effects: [
      "Can't Harm the Charmer. You can't attack the charmer or target the charmer with damaging abilities or magical effects.",
      'Social Advantage. The charmer has Advantage on any ability check to interact socially with you.',
    ],
    reminders: [],
  },
  {
    id: 'deafened',
    name: 'Deafened',
    summary: 'You can’t hear and fail ability checks that require hearing.',
    effects: ["Can't Hear. You can't hear and automatically fail any ability check that requires hearing."],
    reminders: [],
  },
  {
    id: 'exhaustion',
    name: 'Exhaustion',
    summary: '−2 to all D20 Tests and −5 ft. Speed per level. Level 6 is death.',
    effects: [
      'Exhaustion Levels. This condition is cumulative. Each time you receive it, you gain 1 Exhaustion level. You die if your Exhaustion level is 6.',
      'D20 Tests Affected. When you make a D20 Test, the roll is reduced by 2 times your Exhaustion level.',
      'Speed Reduced. Your Speed is reduced by 5 feet times your Exhaustion level.',
      'Removing Exhaustion Levels. Finishing a Long Rest removes 1 of your Exhaustion levels. When your Exhaustion level reaches 0, the condition ends.',
    ],
    reminders: [],
    exhaustion: true,
  },
  {
    id: 'frightened',
    name: 'Frightened',
    summary: 'Disadvantage on checks and attacks while the source of fear is in sight. You can’t move closer to it.',
    effects: [
      'Ability Checks and Attacks Affected. You have Disadvantage on ability checks and attack rolls while the source of fear is within line of sight.',
      "Can't Approach. You can't willingly move closer to the source of your fear.",
    ],
    reminders: [
      { condition: 'Frightened', scope: 'skill', mode: 'D', reason: 'Frightened: Disadvantage on ability checks while the source of fear is in sight.' },
      { condition: 'Frightened', scope: 'attack', mode: 'D', reason: 'Frightened: Disadvantage on attack rolls while the source of fear is in sight.' },
    ],
  },
  {
    id: 'grappled',
    name: 'Grappled',
    summary: 'Speed 0. Disadvantage on attacks against anyone other than the grappler.',
    effects: [
      "Speed 0. Your Speed is 0 and can't increase.",
      'Attacks Affected. You have Disadvantage on attack rolls against any target other than the grappler.',
      'Movable. The grappler can drag or carry you when it moves, but every foot of movement costs it 1 extra foot unless you are Tiny or two or more sizes smaller.',
    ],
    reminders: [
      { condition: 'Grappled', scope: 'attack', mode: 'D', reason: 'Grappled: Disadvantage on attacks against any target other than the grappler.' },
    ],
  },
  {
    id: 'incapacitated',
    name: 'Incapacitated',
    summary: 'No action, Bonus Action, or Reaction. Concentration broken. You can’t speak.',
    effects: [
      "Inactive. You can't take any action, Bonus Action, or Reaction.",
      'No Concentration. Your Concentration is broken.',
      "Speechless. You can't speak.",
      "Surprised. If you're Incapacitated when you roll Initiative, you have Disadvantage on the roll.",
    ],
    reminders: [
      { condition: 'Incapacitated', scope: 'initiative', mode: 'D', reason: 'Incapacitated: Disadvantage on Initiative if you have the condition when you roll.' },
    ],
  },
  {
    id: 'invisible',
    name: 'Invisible',
    summary: 'Attacks against you have Disadvantage; your attacks have Advantage.',
    effects: [
      "Surprise. If you're Invisible when you roll Initiative, you have Advantage on the roll.",
      "Concealed. You aren't affected by any effect that requires its target to be seen unless the effect's creator can somehow see you. Any equipment you are wearing or carrying is also concealed.",
      'Attacks Affected. Attack rolls against you have Disadvantage, and your attack rolls have Advantage. If a creature can somehow see you, you don’t gain this benefit against that creature.',
    ],
    reminders: [
      { condition: 'Invisible', scope: 'attack', mode: 'A', reason: 'Invisible: your attack rolls have Advantage unless the target can see you.' },
      { condition: 'Invisible', scope: 'initiative', mode: 'A', reason: 'Invisible: Advantage on Initiative if you are Invisible when you roll.' },
    ],
  },
  {
    id: 'paralyzed',
    name: 'Paralyzed',
    summary: 'Incapacitated. You fail STR and DEX saves. Nearby attacks against you are critical hits.',
    effects: [
      'Incapacitated. You have the Incapacitated condition.',
      "Speed 0. Your Speed is 0 and can't increase.",
      'Saving Throws Affected. You automatically fail Strength and Dexterity saving throws.',
      'Attacks Affected. Attack rolls against you have Advantage.',
      'Automatic Critical Hits. Any attack roll that hits you is a Critical Hit if the attacker is within 5 feet of you.',
    ],
    reminders: [
      { condition: 'Paralyzed', scope: 'save', target: 'str', mode: 'FAIL', reason: 'Paralyzed: you automatically fail Strength saving throws.' },
      { condition: 'Paralyzed', scope: 'save', target: 'dex', mode: 'FAIL', reason: 'Paralyzed: you automatically fail Dexterity saving throws.' },
    ],
  },
  {
    id: 'petrified',
    name: 'Petrified',
    summary: 'Turned to stone. Incapacitated. You fail STR and DEX saves. Resistance to all damage.',
    effects: [
      'Turned to Inanimate Substance. You are transformed, along with any nonmagical objects you are wearing and carrying, into a solid inanimate substance (usually stone). Your weight increases by a factor of ten, and you cease aging.',
      'Incapacitated. You have the Incapacitated condition.',
      "Speed 0. Your Speed is 0 and can't increase.",
      'Attacks Affected. Attack rolls against you have Advantage.',
      'Saving Throws Affected. You automatically fail Strength and Dexterity saving throws.',
      'Resist Damage. You have Resistance to all damage.',
      'Poison Immunity. You have Immunity to the Poisoned condition.',
    ],
    reminders: [
      { condition: 'Petrified', scope: 'save', target: 'str', mode: 'FAIL', reason: 'Petrified: you automatically fail Strength saving throws.' },
      { condition: 'Petrified', scope: 'save', target: 'dex', mode: 'FAIL', reason: 'Petrified: you automatically fail Dexterity saving throws.' },
    ],
  },
  {
    id: 'poisoned',
    name: 'Poisoned',
    summary: 'Disadvantage on attack rolls and ability checks.',
    effects: ['Ability Checks and Attacks Affected. You have Disadvantage on attack rolls and ability checks.'],
    reminders: [
      { condition: 'Poisoned', scope: 'skill', mode: 'D', reason: 'Poisoned: Disadvantage on ability checks.' },
      { condition: 'Poisoned', scope: 'attack', mode: 'D', reason: 'Poisoned: Disadvantage on attack rolls.' },
    ],
  },
  {
    id: 'prone',
    name: 'Prone',
    summary: 'Disadvantage on attack rolls. Attacks within 5 feet have Advantage against you.',
    effects: [
      'Restricted Movement. Your only movement options are to crawl or to spend an amount of movement equal to half your Speed (round down) to right yourself and thereby end the condition. If your Speed is 0, you can’t right yourself.',
      'Attacks Affected. You have Disadvantage on attack rolls. An attack roll against you has Advantage if the attacker is within 5 feet of you. Otherwise, that attack roll has Disadvantage.',
    ],
    reminders: [
      { condition: 'Prone', scope: 'attack', mode: 'D', reason: 'Prone: your attack rolls have Disadvantage.' },
    ],
  },
  {
    id: 'restrained',
    name: 'Restrained',
    summary: 'Speed 0. Disadvantage on DEX saves and attack rolls. Attacks against you have Advantage.',
    effects: [
      "Speed 0. Your Speed is 0 and can't increase.",
      'Attacks Affected. Attack rolls against you have Advantage, and your attack rolls have Disadvantage.',
      'Saving Throws Affected. You have Disadvantage on Dexterity saving throws.',
    ],
    reminders: [
      { condition: 'Restrained', scope: 'save', target: 'dex', mode: 'D', reason: 'Restrained: Disadvantage on Dexterity saving throws.' },
      { condition: 'Restrained', scope: 'attack', mode: 'D', reason: 'Restrained: your attack rolls have Disadvantage.' },
    ],
  },
  {
    id: 'stunned',
    name: 'Stunned',
    summary: 'Incapacitated. You fail STR and DEX saves. Attacks against you have Advantage.',
    effects: [
      'Incapacitated. You have the Incapacitated condition.',
      'Saving Throws Affected. You automatically fail Strength and Dexterity saving throws.',
      'Attacks Affected. Attack rolls against you have Advantage.',
    ],
    reminders: [
      { condition: 'Stunned', scope: 'save', target: 'str', mode: 'FAIL', reason: 'Stunned: you automatically fail Strength saving throws.' },
      { condition: 'Stunned', scope: 'save', target: 'dex', mode: 'FAIL', reason: 'Stunned: you automatically fail Dexterity saving throws.' },
    ],
  },
  {
    id: 'unconscious',
    name: 'Unconscious',
    summary: 'Incapacitated and Prone. You fail STR and DEX saves. Nearby attacks against you are critical hits.',
    effects: [
      'Inert. You have the Incapacitated and Prone conditions, and you drop whatever you’re holding. When this condition ends, you remain Prone.',
      "Speed 0. Your Speed is 0 and can't increase.",
      'Attacks Affected. Attack rolls against you have Advantage.',
      'Saving Throws Affected. You automatically fail Strength and Dexterity saving throws.',
      'Automatic Critical Hits. Any attack roll that hits you is a Critical Hit if the attacker is within 5 feet of you.',
      'Unaware. You’re unaware of your surroundings.',
    ],
    reminders: [
      { condition: 'Unconscious', scope: 'save', target: 'str', mode: 'FAIL', reason: 'Unconscious: you automatically fail Strength saving throws.' },
      { condition: 'Unconscious', scope: 'save', target: 'dex', mode: 'FAIL', reason: 'Unconscious: you automatically fail Dexterity saving throws.' },
    ],
  },
];

export function findBuiltin(id: string | undefined): ConditionDefinition | undefined {
  return BUILTIN_CONDITIONS.find((c) => c.id === id);
}

export function exhaustionEffects(level: number): string[] {
  const safe = clamp(level, 1, 6);
  return [
    `Exhaustion Level ${safe}. You have ${safe} Exhaustion ${safe === 1 ? 'level' : 'levels'}. You die if your Exhaustion level reaches 6.`,
    `D20 Tests Affected. When you make a D20 Test, the roll is reduced by ${2 * safe}.`,
    `Speed Reduced. Your Speed is reduced by ${5 * safe} feet.`,
    'Removing Exhaustion Levels. Finishing a Long Rest removes 1 of your Exhaustion levels. When your Exhaustion level reaches 0, the condition ends.',
  ];
}

export function conditionEffects(active: ActiveCondition): string[] {
  // 2014 Exhaustion uses the cached SRD 5.1 text. The 2024 version scales per level.
  if (active.conditionId === 'exhaustion' && active.ruleset !== '2014') return exhaustionEffects(active.level ?? 1);
  if (active.effects?.length) return active.effects;
  if (active.custom) return active.description ? [active.description] : [];
  return findBuiltin(active.conditionId ?? active.id)?.effects ?? [];
}

export function conditionSummary(active: ActiveCondition): string {
  if (active.conditionId === 'exhaustion' && active.ruleset !== '2014') {
    const level = clamp(active.level ?? 1, 1, 6);
    return `Level ${level}: −${2 * level} to D20 Tests and −${5 * level} ft. Speed.`;
  }
  if (active.description?.trim()) return active.description;
  if (active.custom) return 'Custom condition.';
  return findBuiltin(active.conditionId ?? active.id)?.summary ?? '';
}

export function conditionDisplayName(active: ActiveCondition): string {
  if (active.conditionId === 'exhaustion') return `Exhaustion ${active.level ?? 1}`;
  return active.name || findBuiltin(active.conditionId ?? active.id)?.name || 'Condition';
}

export function remindersFromConditions(conditions: ActiveCondition[]): Reminder[] {
  const reminders: Reminder[] = [];
  for (const active of conditions) {
    if (active.custom) continue;
    // The reminder rules follow the 2024 ruleset. Do not attach them to 2014 conditions.
    if (active.ruleset === '2014') continue;
    if (active.conditionId === 'exhaustion' || active.id === 'exhaustion') {
      const level = clamp(active.level ?? 1, 1, 6);
      const reason = `Exhaustion level ${level}: −${2 * level} on all D20 Tests.`;
      reminders.push(
        { condition: 'Exhaustion', scope: 'save', mode: 'D', reason },
        { condition: 'Exhaustion', scope: 'skill', mode: 'D', reason },
        { condition: 'Exhaustion', scope: 'attack', mode: 'D', reason },
        { condition: 'Exhaustion', scope: 'initiative', mode: 'D', reason },
      );
      continue;
    }
    const def = findBuiltin(active.conditionId ?? active.id);
    if (def) reminders.push(...def.reminders);
  }
  return reminders;
}

export function remindersFor(reminders: Reminder[], scope: Reminder['scope'], target?: string): Reminder[] {
  return reminders.filter((r) => r.scope === scope && (!target || !r.target || r.target === target));
}

export function addBuiltinCondition(conditions: ActiveCondition[], id: string): ActiveCondition[] {
  const def = findBuiltin(id);
  if (!def) return conditions;
  const existing = conditions.find((c) => c.conditionId === id || c.id === id);
  if (def.exhaustion) {
    if (existing) {
      return conditions.map((c) =>
        c.id === existing.id ? { ...c, level: Math.min(6, (c.level ?? 1) + 1) } : c,
      );
    }
    return [...conditions, { id: 'exhaustion', conditionId: 'exhaustion', name: 'Exhaustion', level: 1 }];
  }
  if (existing) return conditions;
  return [...conditions, { id: def.id, conditionId: def.id, name: def.name }];
}

export function removeCondition(conditions: ActiveCondition[], id: string): ActiveCondition[] {
  return conditions.filter((c) => c.id !== id);
}

export function setExhaustionLevel(conditions: ActiveCondition[], level: number): ActiveCondition[] {
  const safe = clamp(Math.trunc(Number(level) || 0), 0, 6);
  const existing = conditions.find((c) => c.id === 'exhaustion' || c.conditionId === 'exhaustion');
  const without = conditions.filter((c) => c.id !== 'exhaustion' && c.conditionId !== 'exhaustion');
  if (safe === 0) return without;
  return [
    ...without,
    {
      id: 'exhaustion',
      conditionId: 'exhaustion',
      name: 'Exhaustion',
      level: safe,
      ...(existing?.ruleset ? { ruleset: existing.ruleset } : {}),
      ...(existing?.description ? { description: existing.description } : {}),
      ...(existing?.effects?.length ? { effects: existing.effects } : {}),
    },
  ];
}

/** Add or remove an SRD condition from the compendium, keeping its ruleset text cached. */
export function toggleCompendiumCondition(conditions: ActiveCondition[], entry: CompendiumEntry): ActiveCondition[] {
  const id = entry.conditionId || entry.index;
  if (!id) return conditions;
  const existing = conditions.find((c) => c.conditionId === id || c.id === id);
  if (id === 'exhaustion') {
    if (existing) {
      return conditions.map((c) =>
        c === existing
          ? {
              ...c,
              level: Math.min(6, (c.level ?? 1) + 1),
              ruleset: entry.ruleset,
              description: entry.summary ?? c.description ?? '',
              effects: entry.effects?.length ? entry.effects : c.effects,
            }
          : c,
      );
    }
    return [
      ...conditions,
      {
        id: 'exhaustion',
        conditionId: 'exhaustion',
        name: entry.name || 'Exhaustion',
        level: 1,
        ruleset: entry.ruleset,
        description: entry.summary ?? '',
        effects: entry.effects ?? [],
      },
    ];
  }
  if (existing) return conditions.filter((c) => c !== existing);
  return [
    ...conditions,
    {
      id,
      conditionId: id,
      name: entry.name,
      ruleset: entry.ruleset,
      description: entry.summary ?? '',
      effects: entry.effects ?? [],
    },
  ];
}

export function createCustomCondition(name: string, description: string, effectsText = ''): ActiveCondition | null {
  const cleanName = name.trim();
  if (!cleanName) return null;
  const effects = effectsText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return {
    id: `custom:${uid()}`,
    name: cleanName,
    custom: true,
    description: description.trim(),
    effects,
  };
}

/** A/D reminder from manual badges and active conditions. FAIL takes priority over D, then A. */
export function combineBadges(
  manual: 'A' | 'D' | null | undefined,
  conditionReminders: Reminder[],
): { label: 'A' | 'D' | 'FAIL'; title: string } | null {
  if (conditionReminders.some((r) => r.mode === 'FAIL')) {
    const fails = conditionReminders.filter((r) => r.mode === 'FAIL');
    return { label: 'FAIL', title: fails.map((r) => r.reason).join(' ') };
  }
  const all: { label: 'A' | 'D'; title: string }[] = [];
  if (manual) all.push({ label: manual, title: manual === 'A' ? 'Advantage' : 'Disadvantage' });
  for (const r of conditionReminders) {
    if (r.mode === 'A' || r.mode === 'D') all.push({ label: r.mode, title: r.reason });
  }
  const hasD = all.find((b) => b.label === 'D');
  const hasA = all.find((b) => b.label === 'A');
  // Advantage and Disadvantage cancel, so no net badge is shown.
  if (hasD && hasA) return null;
  if (hasD) return hasD;
  if (hasA) return hasA;
  return null;
}
