import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
  clear() {
    this.map.clear();
  }
}

const storage = new MemoryStorage();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: storage,
  location: { origin: 'http://localhost:3000' },
};

import phbSpellsJson from '../src/data/phb-spells.json';
import xgeSpellsJson from '../src/data/xge-spells.json';
import {
  castingTimeText,
  characterClasses,
  componentsText,
  conditionEffectText,
  durationText,
  enrichImportedSpells,
  findLibraryEntry,
  modifierText,
  normalizeLibraryEntry,
  normalizeLibraryList,
  rangeText,
  scalingText,
  toCharacterSpell,
} from '../src/lib/spell-library';
import { parsePdfBytes } from '../src/lib/pdf-server';
import {
  createHomebrewSpell,
  deleteHomebrewSpell,
  isDemoMode,
  listSpellLibrary,
  updateHomebrewSpell,
} from '../src/lib/backend';
import type { Spell, SpellLibraryEntry } from '../src/lib/types';

const root = path.resolve(__dirname, '..');
const phbLibrary = normalizeLibraryList(phbSpellsJson);
const builtinLibrary = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);

function lightningSmite(): SpellLibraryEntry {
  const entry = normalizeLibraryEntry({
    id: 'hb-lightning-smite',
    name: 'Lightning Smite',
    version: '1',
    level: 1,
    school: 'Evocation',
    castingTimeValue: 1,
    castingTimeUnit: 'bonus action',
    components: { v: true, s: false, m: false },
    rangeType: 'self',
    durationType: 'concentration',
    durationValue: 1,
    durationUnit: 'minute',
    description: 'The next time you hit a creature with a weapon attack, it takes 2d6 Lightning damage and must succeed on a Constitution saving throw or have the Stunned condition until the end of its next turn.',
    higherLevelScaling: true,
    higherLevelScalingType: 'spell-slot',
    classes: ['Paladin'],
    modifiers: [
      {
        id: 'm1',
        type: 'Damage',
        subtype: 'Lightning',
        diceCount: 2,
        dieType: 'd6',
        fixedValue: 0,
        usePrimaryStat: false,
        durationValue: 1,
        durationUnit: 'minute',
        details: 'Triggered on the next weapon hit.',
      },
    ],
    higherLevels: [
      {
        id: 's1',
        scalingLevelValue: 1,
        modifierId: 'm1',
        scaleEffect: 'Add Dice',
        diceCount: 1,
        dieType: 'd6',
        fixedValue: 0,
        details: 'One extra d6 for each slot level above 1.',
      },
    ],
    conditions: [
      {
        id: 'c1',
        hide: false,
        effect: 'apply',
        condition: 'Stunned',
        durationValue: 1,
        durationUnit: 'round',
        details: 'The target repeats the save at the end of its next turn.',
      },
    ],
    homebrew: true,
  });
  assert.ok(entry);
  return entry;
}

test('built-in PHB 2024 spell list covers all spellcasting classes and levels 0-9', () => {
  assert.ok(phbLibrary.length >= 300, `expected the full SRD 2024 list, got ${phbLibrary.length}`);
  const classes = new Set(phbLibrary.flatMap((entry) => entry.classes));
  for (const name of ['Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard']) {
    assert.ok(classes.has(name), `${name} should have spells`);
  }
  assert.ok(phbLibrary.some((entry) => entry.level === 0 && entry.name === 'Fire Bolt'));
  assert.ok(phbLibrary.some((entry) => entry.level === 1 && entry.name === 'Cure Wounds'));
  assert.ok(phbLibrary.some((entry) => entry.level === 9));
  assert.ok(phbLibrary.every((entry) => entry.classes.length > 0), 'every PHB spell belongs to at least one class');
  assert.ok(phbLibrary.every((entry) => entry.source.includes('PHB 2024')));
  assert.ok(phbLibrary.every((entry) => !entry.homebrew));

  const fireBolt = phbLibrary.find((entry) => entry.name === 'Fire Bolt')!;
  assert.equal(fireBolt.level, 0);
  assert.equal(fireBolt.school, 'Evocation');
  assert.deepEqual(fireBolt.classes, ['Sorcerer', 'Wizard']);
  assert.equal(fireBolt.roll, 'attack');
  assert.match(fireBolt.description, /Fire damage/);
  assert.match(fireBolt.description, /Cantrip Upgrade/);

  const cureWounds = phbLibrary.find((entry) => entry.name === 'Cure Wounds')!;
  assert.match(componentsText(cureWounds), /^V, S$/);
  assert.equal(rangeText(cureWounds), 'Touch');
  assert.equal(castingTimeText(cureWounds), '1 action');
  assert.equal(durationText(cureWounds), 'Instantaneous');

  const count = phbLibrary.length;
  const seedSql = readFileSync(path.join(root, 'supabase/seed-spells.sql'), 'utf8');
  assert.equal((seedSql.match(/insert into public\.spell_library/g) ?? []).length, Math.ceil(count / 20), 'seed SQL should cover every PHB spell');
  assert.match(seedSql, /on conflict \(seed_key\) do update/i);
  assert.ok((seedSql.match(/\$seed\$/g) ?? []).length >= count * 2, 'each seed row should carry its JSON payload');
});

test('homebrew Lightning Smite converts to a sheet spell with structured mechanics', () => {
  const entry = lightningSmite();
  const modifier = entry.modifiers[0];
  assert.equal(modifierText(modifier), '2d6 Lightning damage for 1 minute. Triggered on the next weapon hit.');
  assert.equal(scalingText(entry.higherLevels[0], entry.modifiers), 'Damage Lightning: +1d6 per 1 level above the base. One extra d6 for each slot level above 1.');
  assert.equal(conditionEffectText(entry.conditions[0]), 'Apply Stunned for 1 round. The target repeats the save at the end of its next turn.');
  assert.equal(castingTimeText(entry), '1 bonus action');
  assert.equal(componentsText(entry), 'V');
  assert.equal(rangeText(entry), 'Self');
  assert.equal(durationText(entry), 'Concentration, up to 1 minute');

  const spell = toCharacterSpell(entry);
  assert.equal(spell.name, 'Lightning Smite');
  assert.equal(spell.homebrew, true);
  assert.equal(spell.level, 1);
  assert.equal(spell.school, 'Evocation');
  assert.equal(spell.castingTime, '1 bonus action');
  assert.equal(spell.range, 'Self');
  assert.equal(spell.duration, 'Concentration, up to 1 minute');
  assert.equal(spell.damage, '2d6');
  assert.equal(spell.damageType, 'Lightning');
  assert.equal(spell.roll, 'save', 'rules text mentions a saving throw');
  assert.equal(spell.source, 'Homebrew v1');
  assert.deepEqual(spell.tags, ['Homebrew']);
  assert.deepEqual(spell.classes, ['Paladin']);
  assert.equal(spell.libraryId, 'hb-lightning-smite');
  assert.equal(spell.modifiers?.length, 1);
  assert.equal(spell.higherLevels?.length, 1);
  assert.equal(spell.spellConditions?.length, 1);
  assert.equal(spell.freeCast, false);
});

test('library lookup matches names by normalized text, prefers the same level, and fills empty PDF fields only', () => {
  const entry = lightningSmite();
  const library = [...phbLibrary, entry];
  assert.equal(findLibraryEntry(library, '  fire   BOLT ')?.name, 'Fire Bolt');
  assert.equal(findLibraryEntry(library, 'lightning smite', 1)?.homebrew, true);
  assert.equal(findLibraryEntry(library, 'Lightning Smite', 0)?.name, 'Lightning Smite');

  const parsed: Spell[] = [
    {
      id: 'a',
      name: 'Fire Bolt',
      level: 0,
      school: 'Evocation',
      castingTime: '1 action',
      range: '',
      components: '',
      duration: '',
      concentration: false,
      ritual: false,
      roll: 'attack',
      attackBonus: 5,
      saveDc: null,
      damage: '',
      damageType: '',
      description: '',
      source: 'PDF import',
      tags: ['Imported'],
      freeCast: false,
    },
    {
      id: 'b',
      name: 'Lightning Smite',
      level: 1,
      school: 'Homebrew school from PDF',
      castingTime: '1 bonus action',
      range: '',
      components: '',
      duration: '',
      concentration: false,
      ritual: false,
      roll: null,
      attackBonus: null,
      saveDc: null,
      damage: '3d6',
      damageType: '',
      description: 'Custom rules text from the PDF.',
      source: 'PDF import',
      tags: ['Imported'],
      freeCast: false,
    },
    {
      id: 'c',
      name: 'Completely Unknown Spell',
      level: 2,
      school: '',
      castingTime: '',
      range: '',
      components: '',
      duration: '',
      concentration: false,
      ritual: false,
      roll: null,
      attackBonus: null,
      saveDc: null,
      damage: '',
      damageType: '',
      description: '',
      source: 'PDF import',
      tags: ['Imported'],
      freeCast: false,
    },
  ];

  const { spells, matched } = enrichImportedSpells(parsed, library);
  assert.equal(matched, 2);

  // PDF values win, empty values are filled from the PHB entry.
  assert.equal(spells[0].school, 'Evocation');
  assert.equal(spells[0].range, '120 feet');
  assert.equal(spells[0].components, 'V, S');
  assert.equal(spells[0].damage, '1d10');
  assert.equal(spells[0].damageType, 'Fire');
  assert.match(spells[0].description, /ranged spell attack/);
  assert.equal(spells[0].libraryId, findLibraryEntry(library, 'Fire Bolt')?.id);
  assert.equal(spells[0].homebrew, false);

  // Homebrew fields merge with parsed values: parsed damage and description stay.
  assert.equal(spells[1].school, 'Homebrew school from PDF');
  assert.equal(spells[1].damage, '3d6');
  assert.equal(spells[1].description, 'Custom rules text from the PDF.');
  assert.equal(spells[1].damageType, 'Lightning');
  assert.equal(spells[1].roll, 'save');
  assert.equal(spells[1].homebrew, true);
  assert.equal(spells[1].modifiers?.length, 1);
  assert.ok(spells[1].tags.includes('Homebrew'));

  // Unknown spells are untouched.
  assert.deepEqual(spells[2], parsed[2]);
});

test('PDF import fills zuldrak spells from the PHB list and a shared homebrew spell', async () => {
  const bytes = new Uint8Array(readFileSync(path.join(root, 'tests/fixtures/zuldrak.pdf')));
  const result = await parsePdfBytes(bytes, [lightningSmite()]);
  const spells = result.draft.spells.items;

  const eldritch = spells.find((spell) => spell.name === 'Eldritch Blast');
  assert.ok(eldritch);
  assert.match(eldritch?.description ?? '', /beam of crackling energy/i, 'PHB description should fill the empty DDB export text');
  assert.equal(eldritch?.damage, '1d10');
  assert.equal(eldritch?.damageType, 'Force');
  assert.equal(eldritch?.homebrew, false);

  const smite = spells.find((spell) => spell.name === 'Lightning Smite');
  assert.ok(smite);
  assert.equal(smite?.homebrew, true);
  assert.equal(smite?.description, lightningSmite().description, 'homebrew description should fill in for the custom spell');
  assert.equal(smite?.castingTime, '1 bonus action', 'the PDF value is kept');
  assert.equal(smite?.damage, '2d6');

  // A spell that exists nowhere stays as parsed.
  const custom = spells.find((spell) => spell.name === 'Crackling Cleave');
  assert.ok(custom);
  assert.equal(custom?.libraryId, undefined);
});

test('demo backend stores homebrew spells in the shared library and lets the owner edit or delete them', async (t) => {
  if (!isDemoMode()) {
    t.skip('Supabase env vars are set, so demo mode is not active in this environment.');
    return;
  }
  storage.clear();

  const baseCount = (await listSpellLibrary()).length;
  assert.equal(baseCount, builtinLibrary.length, 'demo library starts with the built-in PHB and XGE lists');

  const created = await createHomebrewSpell(lightningSmite());
  assert.equal(created.homebrew, true);
  assert.equal(created.owner_id, 'demo-owner');
  assert.notEqual(created.id, 'hb-lightning-smite', 'the backend always issues a fresh id');
  assert.equal(created.source, 'Homebrew');

  const afterCreate = await listSpellLibrary();
  assert.equal(afterCreate.length, baseCount + 1);
  assert.equal(afterCreate[0].name, 'Lightning Smite', 'homebrew spells are listed first');
  assert.deepEqual(afterCreate[0].classes, ['Paladin']);

  assert.equal(findLibraryEntry(afterCreate, 'lightning smite')?.id, created.id);

  const updated = await updateHomebrewSpell({ ...created, name: 'Lightning Smite', version: '1.5', description: 'Updated text.' });
  assert.equal(updated.version, '1.5');
  assert.equal(updated.description, 'Updated text.');
  const afterUpdate = await listSpellLibrary();
  assert.equal(afterUpdate.find((entry) => entry.id === created.id)?.version, '1.5');
  assert.equal(afterUpdate.length, baseCount + 1, 'editing must not create a second row');

  await deleteHomebrewSpell(created.id);
  const afterDelete = await listSpellLibrary();
  assert.equal(afterDelete.length, baseCount);
  assert.equal(afterDelete.some((entry) => entry.id === created.id), false);
  assert.equal(characterClasses('Barbarian 3 / Warlock 1').join(','), 'Warlock');
  assert.equal(characterClasses('Monk 1').length, 0);
});
