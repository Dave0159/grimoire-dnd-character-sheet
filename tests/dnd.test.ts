import test from 'node:test';
import assert from 'node:assert/strict';
import {
  abilityModifier,
  applyDamage,
  applyHeal,
  armorClassFor,
  armorStatsFor,
  backupCharacter,
  blankCharacter,
  characterSubtitle,
  formatMod,
  initiativeTotal,
  levelFromXp,
  longRest,
  normalizeCharacter,
  passiveScore,
  proficiencyBonus,
  sampleAccount,
  sanitizeHp,
  saveTotal,
  shortRest,
  skillTotal,
  spellStats,
  syncArmorClass,
  xpProgress,
} from './helpers';

test('ability modifiers follow the 5e table', () => {
  assert.equal(abilityModifier(1), -5);
  assert.equal(abilityModifier(8), -1);
  assert.equal(abilityModifier(10), 0);
  assert.equal(abilityModifier(11), 0);
  assert.equal(abilityModifier(12), 1);
  assert.equal(abilityModifier(18), 4);
  assert.equal(abilityModifier(30), 10);
  assert.equal(formatMod(3), '+3');
  assert.equal(formatMod(0), '+0');
  assert.equal(formatMod(-2), '-2');
});

test('proficiency bonus scales with level and clamps outside 1–20', () => {
  assert.equal(proficiencyBonus(1), 2);
  assert.equal(proficiencyBonus(4), 2);
  assert.equal(proficiencyBonus(5), 3);
  assert.equal(proficiencyBonus(9), 4);
  assert.equal(proficiencyBonus(13), 5);
  assert.equal(proficiencyBonus(17), 6);
  assert.equal(proficiencyBonus(20), 6);
  assert.equal(proficiencyBonus(0), 2);
  assert.equal(proficiencyBonus(99), 6);
});

test('XP thresholds resolve levels and progress', () => {
  assert.equal(levelFromXp(0), 1);
  assert.equal(levelFromXp(299), 1);
  assert.equal(levelFromXp(300), 2);
  assert.equal(levelFromXp(2700), 4);
  assert.equal(levelFromXp(6499), 4);
  assert.equal(levelFromXp(6500), 5);
  assert.equal(levelFromXp(355000), 20);
  const progress = xpProgress({ xp: 3500, level: 4 });
  assert.equal(progress.floor, 2700);
  assert.equal(progress.ceiling, 6500);
  assert.equal(progress.nextLevel, 5);
  assert.equal(progress.percent, 21);
  assert.equal(progress.toNext, 3000);
  const maxed = xpProgress({ xp: 500000, level: 20 });
  assert.equal(maxed.percent, 100);
  assert.equal(maxed.nextLevel, 20);
});

test('sample character has the expected Level 4 Goliath stats', () => {
  const c = sampleAccount();
  assert.equal(c.name, 'Zuldrak Jötunheim');
  assert.equal(c.level, 4);
  assert.equal(c.subtitle, 'male Goliath Barbarian 3 / Warlock 1');
  assert.equal(c.ability_scores.str, 15);
  assert.equal(c.proficiency_bonus, 2);
  assert.equal(c.ac, 15);
  assert.equal(c.speed, 35);
  assert.equal(initiativeTotal(c), 1);
  assert.equal(c.current_hp, 39);
  assert.equal(c.max_hp, 39);
  assert.equal(c.actions.length, 4);
  assert.equal(c.spells.items.length, 5);
  assert.equal(c.features.length, 10);

  // Saves: STR/CON proficient, DEX has Danger Sense (A), rest are raw modifiers.
  assert.equal(saveTotal(c, 'str'), 4);
  assert.equal(saveTotal(c, 'dex'), 1);
  assert.equal(saveTotal(c, 'con'), 4);
  assert.equal(saveTotal(c, 'int'), 0);
  assert.equal(saveTotal(c, 'wis'), 0);
  assert.equal(saveTotal(c, 'cha'), 2);
  assert.equal(c.saving_throws.dex.ad, 'A');

  // Skills: three proficient skills, everything else is ability modifier only.
  assert.equal(skillTotal(c, 'athletics'), 4);
  assert.equal(skillTotal(c, 'animal-handling'), 2);
  assert.equal(skillTotal(c, 'intimidation'), 4);
  assert.equal(skillTotal(c, 'acrobatics'), 1);
  assert.equal(skillTotal(c, 'arcana'), 0);
  assert.equal(skillTotal(c, 'stealth'), 1);
  assert.equal(passiveScore(c, 'perception'), 10);
  assert.equal(passiveScore(c, 'investigation'), 10);
  assert.equal(passiveScore(c, 'insight'), 10);

  // Warlock spell stats use Charisma.
  const stats = spellStats(c);
  assert.equal(stats.ability, 'cha');
  assert.equal(stats.modifier, 2);
  assert.equal(stats.attack, 4);
  assert.equal(stats.dc, 12);
});

test('skill and save overrides, expertise, and passive overrides are honored', () => {
  const c = sampleAccount();
  c.skills.stealth = { proficient: false, expertise: true, bonusOverride: null };
  assert.equal(skillTotal(c, 'stealth'), 1 + 2 * 2);
  c.skills.athletics = { proficient: true, bonusOverride: 9 };
  assert.equal(skillTotal(c, 'athletics'), 9);
  c.saving_throws.wis = { proficient: true, bonusOverride: 7 };
  assert.equal(saveTotal(c, 'wis'), 7);
  c.senses.passiveOverrides.perception = 17;
  assert.equal(passiveScore(c, 'perception'), 17);
});

test('HP damage spends temp HP first and HP stays in bounds', () => {
  assert.deepEqual(applyDamage(20, 5, 3), { current_hp: 20, temp_hp: 2 });
  assert.deepEqual(applyDamage(20, 5, 5), { current_hp: 20, temp_hp: 0 });
  assert.deepEqual(applyDamage(20, 5, 8), { current_hp: 17, temp_hp: 0 });
  assert.deepEqual(applyDamage(3, 0, 99), { current_hp: 0, temp_hp: 0 });
  assert.deepEqual(applyDamage(10, 2, -4), { current_hp: 10, temp_hp: 2 });
  assert.equal(applyHeal(10, 20, 4), 14);
  assert.equal(applyHeal(19, 20, 50), 20);
  assert.equal(applyHeal(0, 20, 1), 1);
  assert.equal(applyHeal(20, 20, 5), 20);
  assert.deepEqual(sanitizeHp(999, 30, -5), { current_hp: 30, max_hp: 30, temp_hp: 0 });
  assert.deepEqual(sanitizeHp(-3, 30, 8), { current_hp: 0, max_hp: 30, temp_hp: 8 });
});

test('short rest restores pact slots and short-rest uses only', () => {
  const c = sampleAccount();
  c.spells.pact.used = 1;
  c.spells.slots = [{ level: 1, max: 2, used: 2 }];
  c.features = [
    { id: 'short', name: 'Short Feature', category: 'class', source: '', description: '', uses: { max: 2, used: 2, recharge: 'short' }, tags: [] },
    { id: 'long', name: 'Long Feature', category: 'class', source: '', description: '', uses: { max: 3, used: 2, recharge: 'long' }, tags: [] },
  ];
  c.actions[0].uses = { max: 1, used: 1, recharge: 'short' };
  c.actions[1].uses = { max: 1, used: 1, recharge: 'long' };
  c.current_hp = 10;
  const rested = shortRest(c);
  assert.equal(rested.spells.pact.used, 0);
  assert.equal(rested.spells.slots[0].used, 2, 'regular slots do not return on a short rest');
  assert.equal(rested.features[0].uses?.used, 0);
  assert.equal(rested.features[1].uses?.used, 2);
  assert.equal(rested.actions[0].uses?.used, 0);
  assert.equal(rested.actions[1].uses?.used, 1);
  assert.equal(rested.current_hp, 10);
});

test('long rest restores HP, slots, uses, and reduces exhaustion by one', () => {
  const c = sampleAccount();
  c.current_hp = 4;
  c.temp_hp = 7;
  c.conditions = [
    { id: 'exhaustion', conditionId: 'exhaustion', name: 'Exhaustion', level: 3 },
    { id: 'poisoned', conditionId: 'poisoned', name: 'Poisoned' },
  ];
  c.spells.pact.used = 1;
  c.spells.slots = [{ level: 1, max: 2, used: 2 }];
  c.features[0].uses = { max: 3, used: 3, recharge: 'long' };
  c.actions[0].uses = { max: 2, used: 2, recharge: 'long' };
  const rested = longRest(c);
  assert.equal(rested.current_hp, 39);
  assert.equal(rested.temp_hp, 0);
  assert.equal(rested.spells.pact.used, 0);
  assert.equal(rested.spells.slots[0].used, 0);
  assert.equal(rested.features[0].uses?.used, 0);
  assert.equal(rested.actions[0].uses?.used, 0);
  const exhaustion = rested.conditions.find((condition) => condition.conditionId === 'exhaustion');
  assert.equal(exhaustion?.level, 2);
  assert.ok(rested.conditions.some((condition) => condition.id === 'poisoned'));

  c.conditions = [{ id: 'exhaustion', conditionId: 'exhaustion', name: 'Exhaustion', level: 1 }];
  assert.equal(longRest(c).conditions.length, 0);
});

test('normalizeCharacter fills defaults and clamps unsafe values', () => {
  const c = normalizeCharacter({
    name: '  Test Hero  ',
    level: 99,
    max_hp: 12,
    current_hp: 999,
    ability_scores: { str: 99, dex: 1 },
    skills: { athletics: { proficient: true, expertise: true } },
    notes: [{ title: 'One', body: 'Body' }, { title: '', body: '' }],
    share_enabled: true,
  });
  assert.equal(c.level, 20);
  assert.equal(c.current_hp, 12);
  assert.equal(c.ability_scores.str, 40);
  assert.equal(c.ability_scores.dex, 1);
  assert.equal(c.ability_scores.con, 10);
  assert.equal(c.skills.athletics.proficient, true);
  assert.equal(c.skills.athletics.expertise, true);
  assert.equal(c.notes.length, 1);
  assert.equal(c.share_enabled, true);
  assert.equal(c.skills.perception.proficient, false);
  assert.equal(c.spells.pact.enabled, false);
  assert.ok(c.subtitle.length > 0);
});

test('backupCharacter strips owner/share identity and forces sharing off', () => {
  const c = sampleAccount();
  c.owner_id = 'user-123';
  c.share_enabled = true;
  const backup = backupCharacter(c);
  assert.equal(backup.owner_id, undefined);
  assert.equal(backup.share_enabled, false);
  assert.notEqual(backup.share_token, c.share_token);
  assert.equal(backup.name, c.name);
  assert.equal(backup.actions.length, c.actions.length);
  const subtitle = characterSubtitle({ gender: 'female', species: 'Elf', class_line: 'Wizard 2', level: 2 });
  assert.equal(subtitle, 'female Elf Wizard 2');
  assert.equal(characterSubtitle({ gender: '', species: '', class_line: '', level: 3 }), 'Level 3 Adventurer');
});

test('armor class counts only armor and shields equipped on the sheet', () => {
  const c = blankCharacter();
  c.ability_scores.dex = 18; // +4
  const scaleMail = {
    id: 'armor-1',
    name: 'Scale Mail',
    category: 'equipment' as const,
    description: '',
    quantity: 1,
    weight: 45,
    cost: '',
    equipped: false,
    attuned: false,
    notes: '',
    properties: [],
    source: '',
    tags: ['Armor'],
    armorKind: 'armor' as const,
    acBase: 14,
    acDexBonus: true,
    acMaxBonus: 2,
  };
  const shield = {
    ...scaleMail,
    id: 'shield-1',
    name: 'Shield',
    tags: ['Shield'],
    armorKind: 'shield' as const,
    acBase: 2,
    acDexBonus: false,
    acMaxBonus: null,
  };
  c.inventory = { coins: c.inventory.coins, items: [scaleMail, shield] };

  // Nothing worn: 10 + DEX (+4).
  assert.equal(armorClassFor(c), 14);

  // Only the shield worn: 10 + DEX + 2.
  const shieldOnly = { ...c, inventory: { ...c.inventory, items: [scaleMail, { ...shield, equipped: true }] } };
  assert.equal(armorClassFor(shieldOnly), 16);

  // Both worn: Scale Mail 14 + DEX capped at 2 + Shield 2.
  const worn = { ...c, inventory: { ...c.inventory, items: [{ ...scaleMail, equipped: true }, { ...shield, equipped: true }] } };
  assert.equal(armorClassFor(worn), 18);

  // Equipping gear updates the stored AC; a manual AC edit wins.
  assert.equal(syncArmorClass(worn, c).ac, 18);
  assert.equal(syncArmorClass({ ...c, ac: 20 }, c).ac, 20);

  // Heavy armor ignores DEX.
  const chainMail = { ...scaleMail, id: 'armor-2', name: 'Chain Mail', acBase: 16, acDexBonus: false, acMaxBonus: null, equipped: true };
  const heavy = { ...c, inventory: { ...c.inventory, items: [chainMail] } };
  assert.equal(armorClassFor(heavy), 16);

  // Old saved items without armor fields still resolve from the base equipment table.
  const legacy = { ...c, inventory: { ...c.inventory, items: [{ ...scaleMail, name: 'Chain Mail', equipped: true, armorKind: undefined, acBase: undefined, acDexBonus: undefined, acMaxBonus: undefined }] } };
  assert.equal(armorStatsFor(legacy.inventory.items[0] as never)?.kind, 'armor');
  assert.equal(armorClassFor(legacy), 16);

  // Iron Chin (Pugilist 2024): 12 + CON with no armor and no Shield; blocked by Shield or armor.
  const ironChin = {
    ability_scores: { ...c.ability_scores, con: 16 },
    inventory: { coins: c.inventory.coins, items: [scaleMail] },
    features: [{ name: 'Iron Chin' }],
  };
  assert.equal(armorClassFor(ironChin), 15, '12 + CON (+3) beats 10 + DEX (+4)');
  assert.equal(
    armorClassFor({ ...ironChin, inventory: { ...ironChin.inventory, items: [scaleMail, { ...shield, equipped: true }] } }),
    16,
    'a Shield turns Iron Chin off',
  );
  assert.equal(
    armorClassFor({ ...ironChin, inventory: { ...ironChin.inventory, items: [{ ...scaleMail, equipped: true }] } }),
    16,
    'worn armor turns Iron Chin off (Scale Mail 14 + DEX capped at 2)',
  );
});
