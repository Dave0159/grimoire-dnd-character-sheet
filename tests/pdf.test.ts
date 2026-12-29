import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePdfBytes } from '../src/lib/pdf-server';
import { mapAcroFields, mapPdfText, parseActionsText, parseFeaturesText, parseInventoryText, parseSpellsText } from '../src/lib/pdf';
import { POST } from '../src/app/api/import-pdf/route';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) => readFile(path.join(__dirname, 'fixtures', name));

test('filled AcroForm PDF maps every review area', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('acroform.pdf')));
  assert.equal(result.source, 'acroform');
  const c = result.draft;

  assert.equal(c.name, 'Veyra Stonebrow');
  assert.equal(c.gender, 'female');
  assert.equal(c.species, 'Half-Orc');
  assert.equal(c.class_line, 'Fighter 5');
  assert.equal(c.background.species, 'Half-Orc');
  assert.equal(c.level, 5);
  assert.equal(c.xp, 6500);
  assert.equal(c.xp_next, 14000);
  assert.equal(c.proficiency_bonus, 3);
  assert.equal(c.ac, 18);
  assert.equal(c.speed, 30);
  assert.equal(c.initiative_bonus, 0, 'Initiative 2 minus DEX +2 is a 0 misc bonus');
  assert.deepEqual(c.ability_scores, { str: 18, dex: 14, con: 16, int: 10, wis: 12, cha: 8 });

  assert.equal(c.max_hp, 52);
  assert.equal(c.current_hp, 44);
  assert.equal(c.temp_hp, 4);

  assert.equal(c.saving_throws.str.proficient, true);
  assert.equal(c.saving_throws.dex.proficient, false);
  assert.equal(c.saving_throws.con.proficient, true);
  assert.equal(c.saving_throws.int.proficient, false);
  assert.equal(c.saving_throws.wis.proficient, false);
  assert.equal(c.saving_throws.cha.proficient, false);

  assert.equal(c.skills.acrobatics.proficient, true);
  assert.equal(c.skills.athletics.proficient, true);
  assert.equal(c.skills.athletics.expertise, true);
  assert.equal(c.skills.intimidation.proficient, true);
  assert.equal(c.skills.perception.proficient, false);

  assert.equal(c.senses.passiveOverrides.perception, 12);
  assert.equal(c.senses.extras, 'Darkvision 60 ft.');
  assert.equal(c.proficiencies.armor, 'All Armor, Shields');
  assert.equal(c.proficiencies.weapons, 'Simple and Martial Weapons');
  assert.equal(c.proficiencies.tools, "Smith's Tools");
  assert.equal(c.proficiencies.languages, 'Common, Orc');
  assert.equal(c.defenses.resistances, 'Fire');

  assert.equal(c.actions.length, 3);
  assert.deepEqual(
    c.actions.map((action) => action.name),
    ['Greataxe', 'Handaxe', 'Eldritch Blast'],
  );
  assert.equal(c.actions[0].attackBonus, 8);
  assert.equal(c.actions[0].range, '5 ft.');
  assert.equal(c.actions[0].damage, '1d12+4');
  assert.equal(c.actions[0].damageType, 'Slashing');
  assert.equal(c.actions[0].notes, 'Heavy');
  assert.equal(c.actions[1].range, '20/60 ft.');
  assert.equal(c.actions[2].damageType, 'Force');
  assert.equal(c.actions[2].notes, 'Agonizing Blast');

  assert.equal(c.spells.items.length, 4);
  assert.deepEqual(
    c.spells.items.map((spell) => `${spell.level}:${spell.name}`),
    ['0:Fire Bolt', '0:Prestidigitation', '1:Hex', '1:Shield'],
  );
  assert.match(c.spells.items[0].description, /ranged spell attack/);

  assert.equal(c.inventory.items.length, 3);
  assert.equal(c.inventory.items[0].name, 'Greataxe');
  assert.equal(c.inventory.items[0].quantity, 1);
  assert.equal(c.inventory.items[0].weight, 7);
  assert.equal(c.inventory.items[0].cost, '30 gp');
  assert.equal(c.inventory.items[0].category, 'equipment', 'weapons are grouped as equipment');
  assert.equal(c.inventory.items[1].name, "Explorer's Pack");
  assert.equal(c.inventory.items[1].category, 'backpack');
  assert.equal(c.inventory.items[1].weight, 55);
  assert.equal(c.inventory.items[1].cost, '10 gp');
  assert.equal(c.inventory.items[2].name, 'Rope');
  assert.equal(c.inventory.items[2].category, 'backpack');
  assert.equal(c.inventory.items[2].quantity, 2);
  assert.equal(c.inventory.items[2].weight, 5);

  assert.equal(c.features.length, 2);
  assert.equal(c.features[0].name, 'Second Wind');
  assert.match(c.features[0].description, /Bonus Action/);
  assert.equal(c.features[0].category, 'class');

  assert.equal(c.notes.length, 1);
  assert.match(c.notes[0].body, /Keep an eye on the pass/);
  assert.match(c.notes[0].body, /Remember to rage first/);
  assert.equal(c.background.background, 'Soldier');
  assert.equal(c.background.alignment, 'Lawful Good');
  assert.equal(c.background.originFeat, 'Savage Attacker');
  assert.match(c.background.backstory, /Raised in the mountain hold/);
  assert.match(c.extras.allies, /Stonebrow clan/);

  assert.equal(result.fields.length, 23);
  assert.deepEqual(result.fields.filter((field) => field.status !== 'ok'), [], 'all review areas should be Found in the filled fixture');
  assert.equal(result.extractedCount, 23);
  assert.equal(result.warnings.length, 0);

  // Sanity-check computed values against the imported sheet.
  assert.equal(c.subtitle, 'female Half-Orc Fighter 5');
});

test('flattened PDF falls back to text and marks estimated fields for review', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('flattened.pdf')));
  assert.equal(result.source, 'text');
  const c = result.draft;

  assert.equal(c.name, 'Veyra Stonebrow');
  assert.equal(c.gender, 'female');
  assert.equal(c.species, 'Half-Orc');
  assert.equal(c.class_line, 'Fighter 5');
  assert.equal(c.level, 5);
  assert.equal(c.xp, 6500);
  assert.equal(c.xp_next, 14000);
  assert.deepEqual(c.ability_scores, { str: 18, dex: 14, con: 16, int: 10, wis: 12, cha: 8 });
  assert.equal(c.max_hp, 52);
  assert.equal(c.current_hp, 44);
  assert.equal(c.ac, 18);
  assert.equal(c.speed, 30);
  assert.equal(c.initiative_bonus, 0);
  assert.equal(c.proficiency_bonus, 3);

  assert.equal(c.senses.passiveOverrides.perception, 12);
  assert.equal(c.senses.passiveOverrides.investigation, 10);
  assert.equal(c.senses.extras, 'Darkvision 60 ft.');
  assert.equal(c.proficiencies.armor, 'All Armor, Shields');
  assert.equal(c.proficiencies.weapons, 'Simple and Martial Weapons');
  assert.equal(c.proficiencies.tools, 'Smiths Tools');
  assert.equal(c.proficiencies.languages, 'Common, Orc');
  assert.equal(c.defenses.resistances, 'Fire');

  assert.deepEqual(c.actions.map((action) => action.name), ['Greataxe', 'Handaxe']);
  assert.equal(c.actions[0].attackBonus, 8);
  assert.equal(c.actions[0].damage, '1d12+4');
  assert.equal(c.actions[1].range, '20/60 ft.');

  assert.deepEqual(c.spells.items.map((spell) => `${spell.level}:${spell.name}`), ['0:Fire Bolt', '1:Hex']);
  assert.deepEqual(c.inventory.items.map((item) => `${item.name} x${item.quantity}`), ['Greataxe x1', 'Rope x2']);
  assert.deepEqual(c.inventory.items.map((item) => item.category), ['equipment', 'backpack']);
  assert.equal(c.inventory.items[0].weight, 7);
  assert.equal(c.inventory.items[0].cost, '30 gp');
  assert.equal(c.inventory.items[1].weight, 5);

  assert.equal(c.features.length, 1);
  assert.equal(c.features[0].name, 'Second Wind');
  assert.equal(c.background.background, 'Soldier');
  assert.equal(c.background.alignment, 'Lawful Good');
  assert.match(c.background.backstory, /Raised in the mountain hold/);
  assert.match(c.background.backstory, /Trained as a shield guard/);
  assert.match(c.notes[0].body, /Keep an eye on the pass/);

  assert.equal(result.fields.find((field) => field.key === 'name')?.status, 'uncertain');
  assert.equal(result.fields.find((field) => field.key === 'actions')?.status, 'uncertain');
  assert.equal(result.fields.find((field) => field.key === 'saving_throws')?.status, 'missing');
  assert.equal(result.fields.find((field) => field.key === 'skills')?.status, 'missing');
  assert.ok(result.warnings.some((warning) => /No filled AcroForm fields/i.test(warning)));
});

test('D&D Beyond widget-only PDF maps filled fields and reads damaged values from appearance streams', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('zuldrak.pdf')));
  assert.equal(result.source, 'acroform');
  const c = result.draft;

  assert.equal(c.name, 'Zuldrak Jötunheimr');
  assert.equal(c.class_line, 'Barbarian 3 / Warlock 1');
  assert.equal(c.species, 'Goliath');
  assert.equal(c.gender, 'male');
  assert.equal(c.background.background, 'Sage');
  assert.equal(c.background.alignment, 'Lawful Neutral');
  assert.equal(c.background.age, '20');
  assert.equal(c.background.size, 'Medium');
  assert.equal(c.background.faith, 'Thor');
  assert.match(c.background.personality, /hearty feasts/);
  assert.equal(c.level, 4);
  assert.equal(c.xp, 900);
  assert.equal(c.xp_next, 6500);
  assert.equal(c.proficiency_bonus, 2);
  assert.deepEqual(c.ability_scores, { str: 15, dex: 12, con: 15, int: 10, wis: 11, cha: 14 });
  assert.equal(c.max_hp, 39);
  assert.equal(c.current_hp, 39, 'no Current HP widget is filled, so current HP starts at max');
  assert.equal(c.temp_hp, 0);
  assert.equal(c.ac, 15);
  assert.equal(c.speed, 35);
  assert.equal(c.initiative_bonus, 0, 'Initiative +1 minus DEX +1 is a 0 misc bonus');

  assert.equal(c.saving_throws.str.proficient, true);
  assert.equal(c.saving_throws.dex.proficient, false);
  assert.equal(c.saving_throws.dex.ad, 'A');
  assert.match(c.saving_throws.dex.note ?? '', /Advantage on DEX/);
  assert.equal(c.saving_throws.con.proficient, true);
  assert.equal(c.saving_throws.int.proficient, false);
  assert.equal(c.saving_throws.wis.proficient, false);
  assert.equal(c.saving_throws.cha.proficient, false);

  assert.deepEqual(
    Object.entries(c.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort(),
    ['animal-handling', 'arcana', 'athletics', 'history', 'intimidation'],
  );
  assert.ok(Object.values(c.skills).every((entry) => entry.bonusOverride == null), 'blank proficiency widgets must not become numeric overrides');
  assert.deepEqual(c.senses.passiveOverrides, { perception: 10, investigation: 10, insight: 10 });
  assert.equal(c.proficiencies.armor, 'Light Armor, Medium Armor, Shields');
  assert.equal(c.proficiencies.weapons, 'Martial Weapons, Simple Weapons');
  assert.equal(c.proficiencies.tools, "Calligrapher's Supplies");
  assert.equal(c.proficiencies.languages, 'Common, Elvish, Giant');

  assert.deepEqual(c.actions.map((action) => action.name), ['Blade of Frost', 'Greataxe', 'Handaxe', 'Handaxe', 'Handaxe', 'Handaxe']);
  assert.equal(c.actions[0].attackBonus, 8);
  assert.equal(c.actions[0].damage, '1d6+6');
  assert.equal(c.actions[0].damageType, 'Piercing');
  assert.equal(c.actions[0].range, '');
  assert.equal(c.actions[0].notes, 'Martial, Finesse, Light, Vex');
  assert.equal(c.actions[2].range, '20/60 ft.');
  assert.equal(c.actions[2].notes, 'Simple, Light, Thrown, Vex');

  assert.deepEqual(
    c.spells.items.map((spell) => `${spell.level}:${spell.name}`),
    ['0:Eldritch Blast', '0:Crackling Cleave', '0:Fire Bolt', '0:Create Bonfire', '1:Lightning wave', '1:Lightning Smite', '1:Earth Tremor'],
  );
  assert.equal(c.spells.ability, 'cha');
  assert.equal(c.spells.items[0].attackBonus, 4);
  assert.equal(c.spells.items[3].saveDc, 12);
  assert.equal(c.spells.items[3].concentration, true);
  assert.equal(c.spells.items[5].castingTime, '1 bonus action');

  assert.equal(c.inventory.items.length, 15);
  assert.equal(c.inventory.coins.gp, 4539);
  assert.equal(c.inventory.coins.sp, 8);
  const torch = c.inventory.items.find((item) => item.name === 'Torch');
  assert.equal(torch?.quantity, 10);
  assert.equal(torch?.weight, 1, 'D&D Beyond stores total stack weight, so split it per item');
  assert.equal(c.inventory.items.find((item) => item.name === 'Rations')?.weight, 2);

  assert.equal(c.features.length, 19);
  assert.ok(c.features.some((feature) => feature.category === 'class' && feature.name === 'Rage'));
  assert.ok(c.features.some((feature) => feature.category === 'species' && feature.name === 'Giant Ancestry'));
  assert.ok(c.features.some((feature) => feature.category === 'feat' && feature.name === 'Magic Initiate (Wizard)'));
  assert.match(c.features.find((feature) => feature.name === 'Rage')?.description ?? '', /Bonus action to enter Rage/);

  assert.match(c.notes[0]?.body ?? '', /impossibly heavy/);
  assert.equal(result.extractedCount, 21);
  assert.deepEqual(result.fields.filter((field) => field.status === 'missing').map((field) => field.key), ['defenses', 'extras']);
  assert.ok(result.fields.filter((field) => field.status !== 'missing').every((field) => field.status === 'ok'), 'filled fields should be marked Found, not Needs check');
});

test('Shard Tabletop text export maps the sheet, spells, equipment, traits, and features', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('shard-tabletop.pdf')));
  assert.equal(result.source, 'text');
  const c = result.draft;

  assert.equal(c.name, 'Li Shen');
  assert.equal(c.class_line, 'Monk 1');
  assert.equal(c.species, 'Human');
  assert.equal(c.gender, 'male');
  assert.equal(c.background.background, 'Guide');
  assert.equal(c.background.alignment, 'Lawful Good');
  assert.equal(c.background.age, '21');
  assert.equal(c.background.height, '185');
  assert.equal(c.background.weight, '78');
  assert.equal(c.background.size, 'Medium');
  assert.match(c.background.bonds ?? '', /Dietrich Wolfgang/);
  assert.doesNotMatch(c.background.bonds ?? '', /Allies & Organization/, 'allies must not leak into Bonds');
  assert.equal(c.level, 1);
  assert.equal(c.xp, 0);
  assert.equal(c.xp_next, 300);
  assert.equal(c.proficiency_bonus, 2);
  assert.deepEqual(c.ability_scores, { str: 16, dex: 20, con: 17, int: 14, wis: 18, cha: 13 });
  assert.equal(c.max_hp, 11);
  assert.equal(c.current_hp, 11);
  assert.equal(c.temp_hp, 0);
  assert.equal(c.ac, 19);
  assert.equal(c.speed, 30);
  assert.equal(c.initiative_bonus, 0, 'Initiative total is -- (+5), so +5 is only the DEX modifier');

  assert.equal(c.saving_throws.str.proficient, true);
  assert.equal(c.saving_throws.dex.proficient, true);
  assert.equal(c.saving_throws.con.proficient, false);
  assert.equal(c.saving_throws.int.proficient, false);
  assert.equal(c.saving_throws.wis.proficient, false);
  assert.equal(c.saving_throws.cha.proficient, false);
  assert.deepEqual(
    Object.entries(c.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort(),
    ['acrobatics', 'athletics', 'intimidation', 'stealth', 'survival'],
  );
  assert.ok(Object.values(c.skills).every((entry) => entry.bonusOverride == null));
  assert.deepEqual(c.senses.passiveOverrides, { perception: 14, insight: 14, investigation: 12 });
  assert.equal(c.proficiencies.armor, '');
  assert.equal(c.proficiencies.weapons, 'shortsword, simple');
  assert.equal(c.proficiencies.tools, "Cartographer's Tools, Pan Flute");
  assert.equal(c.proficiencies.languages, 'Common, Draconic, Giant');

  assert.deepEqual(c.actions.map((action) => action.name), ['Monk Unarmed Strike', 'Dagger', 'Spear']);
  assert.equal(c.actions[0].attackBonus, 7);
  assert.equal(c.actions[0].damage, '1d4+5');
  assert.equal(c.actions[0].damageType, 'bludgeoning');
  assert.equal(c.actions[1].range, '20/60 ft.');
  assert.equal(c.actions[1].notes, 'finesse, light, thrown');
  assert.equal(c.actions[2].damage, '1d6+5');

  assert.deepEqual(c.spells.items.map((spell) => `${spell.level}:${spell.name}`), ['0:Guidance', '0:Toll the Dead', '1:Bless']);
  assert.equal(c.spells.ability, 'wis');
  assert.equal(c.spells.items[0].school, 'Divination');
  assert.equal(c.spells.items[0].range, 'Touch');
  assert.equal(c.spells.items[0].components, 'V, S');
  assert.equal(c.spells.items[0].concentration, true);
  assert.match(c.spells.items[0].description, /willing creature/);
  assert.equal(c.spells.items[1].saveDc, 14);
  assert.equal(c.spells.items[1].roll, 'save');
  assert.equal(c.spells.items[2].school, 'enchantment');
  assert.equal(c.spells.items[2].components, 'V, S, M (a Holy Symbol worth 5+ GP)');
  assert.match(c.spells.items[2].description, /bless up to three creatures/);

  assert.deepEqual(c.inventory.items.map((item) => `${item.name} x${item.quantity}`), [
    'Dagger x5',
    'Pouch x2',
    "Smith's Tools x1",
    'Spear x1',
    "Traveler's Clothes x1",
  ]);
  assert.deepEqual(c.inventory.coins, { cp: 0, sp: 0, ep: 0, gp: 150, pp: 0 });

  assert.deepEqual(c.features.map((feature) => `${feature.category}:${feature.name}`), [
    'class:Martial Arts',
    'species:Resourceful',
    'species:Versatile',
    'feat:Lucky',
  ]);
  assert.match(c.features[0].description, /unarmed strikes and monk weapons/);
  assert.match(c.features[1].description, /Heroic Inspiration/);
  assert.match(c.features[2].description, /Origin feat/);

  assert.match(c.notes[0]?.body ?? '', /Luck Points/);
  assert.match(c.notes[0]?.body ?? '', /impose Disadvantage/);
  assert.match(c.extras.allies, /Aurinax\(Dragon\) \| Uncle/);
  assert.doesNotMatch(c.extras.allies, /Bonds/);

  assert.equal(result.extractedCount, 22);
  assert.deepEqual(result.fields.filter((field) => field.status === 'missing').map((field) => field.key), ['defenses']);
  assert.ok(result.fields.filter((field) => field.status !== 'missing').every((field) => field.status === 'uncertain'));
  assert.ok(result.warnings.some((warning) => /No filled AcroForm fields/i.test(warning)));
});

test('Shard Tabletop print maps the action table, weapon rows, tools, and inventory by layout', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('shard-tabletop-ye-xiyan.pdf')));
  assert.equal(result.source, 'text');
  const c = result.draft;

  assert.equal(c.name, 'Ye Xiyan');
  assert.equal(c.species, 'Human');
  assert.equal(c.class_line, 'Monk 3');
  assert.equal(c.level, 3);
  assert.equal(c.speed, 40);
  assert.equal(c.ac, 18);
  assert.equal(c.max_hp, 21);
  assert.deepEqual(
    Object.entries(c.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort(),
    ['acrobatics', 'athletics', 'deception', 'perception', 'stealth'],
  );

  assert.deepEqual(c.actions.map((action) => action.name), [
    'Deflect Missiles',
    'Luck Points: Advantage',
    'Luck Points: Disadvantage',
    'Agile Parry',
    "Kensei's Shot",
    'Flurry of Blows',
    'Patient Defense',
    'Return Fire',
    'Step of the Wind',
    'Brawler',
    'Monk Unarmed Strike',
    'Dagger',
    'Glaive',
    'Hand Crossbow',
    'Longsword',
    'Potion of Healing',
    'Rapier',
  ]);

  const deflect = c.actions.find((action) => action.name === 'Deflect Missiles');
  assert.equal(deflect?.category, 'reaction');
  assert.equal(deflect?.damage, '1d10+8');
  assert.match(deflect?.description ?? '', /use your reaction to deflect/);

  const flurry = c.actions.find((action) => action.name === 'Flurry of Blows');
  assert.equal(flurry?.category, 'bonus');
  assert.match(flurry?.notes ?? '', /2 unarmed attacks after an attack/);
  assert.match(flurry?.description ?? '', /two unarmed strikes as a bonus action/);

  const patient = c.actions.find((action) => action.name === 'Patient Defense');
  assert.match(patient?.description ?? '', /take the Dodge action as a bonus action/);

  const returnFire = c.actions.find((action) => action.name === 'Return Fire');
  assert.equal(returnFire?.category, 'reaction');
  assert.equal(returnFire?.attackBonus, 7);
  assert.equal(returnFire?.damage, '1d4+5');
  assert.equal(returnFire?.range, '20/60 ft.');

  const dagger = c.actions.find((action) => action.name === 'Dagger');
  assert.equal(dagger?.category, 'attack');
  assert.equal(dagger?.attackBonus, 7);
  assert.equal(dagger?.damage, '1d4+5');
  assert.equal(dagger?.damageType, 'piercing');
  assert.equal(dagger?.range, '20/60 ft.');
  assert.equal(dagger?.notes, 'finesse, light, thrown');

  const longsword = c.actions.find((action) => action.name === 'Longsword');
  assert.equal(longsword?.attackBonus, 5);
  assert.equal(longsword?.damage, '1d10+3');
  assert.match(longsword?.notes ?? '', /versatile/);
  assert.match(longsword?.notes ?? '', /Kensei Weapon/);

  const handCrossbow = c.actions.find((action) => action.name === 'Hand Crossbow');
  assert.equal(handCrossbow?.attackBonus, 7);
  assert.equal(handCrossbow?.damage, '1d6+5');
  assert.equal(handCrossbow?.range, '30/120 ft.');

  assert.deepEqual(c.inventory.items.map((item) => `${item.name} x${item.quantity}`), [
    'Arrow x39',
    'Dagger x1',
    "Dungeoneer's Pack x1",
    'Glaive x1',
    'Hand Crossbow x1',
    "Healer's Kit x1",
    'Hempen Rope (50 feet) x1',
    'Longsword x1',
    "Navigator's Tools x1",
    'Potion of Healing x5',
    'Pouch x1',
    'Rapier x1',
    "Traveler's Clothes x1",
  ]);
  for (const name of ['Dagger', 'Glaive', 'Hand Crossbow', 'Longsword', 'Rapier']) {
    assert.equal(c.inventory.items.find((item) => item.name === name)?.category, 'equipment', `${name} is equipment`);
  }
  assert.equal(c.inventory.items.find((item) => item.name === 'Potion of Healing')?.category, 'backpack');
  assert.deepEqual(c.inventory.coins, { cp: 0, sp: 228, ep: 0, gp: 203, pp: 0 });

  assert.deepEqual(c.features.map((feature) => `${feature.category}:${feature.name}`), [
    'class:Martial Arts',
    'species:Resourceful',
    'species:Versatile',
    'feat:Lucky',
  ]);
});

test('Character Craft 5.5e AcroForm export maps its generic form fields', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('character-craft.pdf')));
  assert.equal(result.source, 'acroform');
  const c = result.draft;

  assert.equal(c.name, 'Jonggun Park');
  assert.equal(c.species, 'Human');
  assert.equal(c.class_line, 'Pugilist (Ben Huffman) 4');
  assert.equal(c.level, 4);
  assert.equal(c.xp, 0);
  assert.equal(c.proficiency_bonus, 2);
  assert.equal(c.background.background, 'Farmer');
  assert.equal(c.background.alignment, 'True Neutral');
  assert.equal(c.background.size, 'Medium');
  assert.equal(c.background.originFeat, 'Alert');
  assert.deepEqual(c.ability_scores, { str: 21, dex: 15, con: 21, int: 11, wis: 11, cha: 15 });
  assert.equal(c.current_hp, 68);
  assert.equal(c.max_hp, 68);
  assert.equal(c.ac, 12);
  assert.equal(c.speed, 30);
  assert.equal(c.initiative_bonus, 2, 'Initiative +4 minus DEX +2 is a +2 misc bonus');

  assert.deepEqual(Object.entries(c.saving_throws).filter(([, entry]) => entry.proficient).map(([key]) => key).sort(), ['con', 'str']);
  assert.deepEqual(
    Object.entries(c.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort(),
    ['animal-handling', 'athletics', 'intimidation', 'nature'],
  );
  assert.equal(c.senses.passiveOverrides.perception, 10);
  assert.equal(c.proficiencies.armor, 'Light Armor');
  assert.equal(c.proficiencies.weapons, 'Simple Weapons, Improvised Weapons, Whip, Hand Crossbow');
  assert.equal(c.proficiencies.tools, "Carpenter's Tools");
  assert.equal(c.proficiencies.languages, 'Orc, Common');
  assert.equal(c.inventory.coins.gp, 27);
  assert.equal(c.inventory.items.length, 0, 'starting-equipment choices are not imported as owned items');

  assert.ok(c.features.some((feature) => feature.category === 'class' && feature.name === 'Fisticuffs'));
  assert.ok(c.features.some((feature) => feature.category === 'species' && feature.name === 'Resourceful'));
  assert.ok(c.features.some((feature) => feature.category === 'feat' && feature.name === 'Grappler (Strength)'));
  assert.ok(c.features.some((feature) => feature.category === 'feat' && feature.name === 'Alert'));
  assert.ok(!c.features.some((feature) => /^(Starting|Multiclass)\b/.test(feature.name)), 'section headings are not class features');
  assert.match(c.features.find((feature) => feature.name === 'Resourceful')?.description ?? '', /Heroic Inspiration/);
});

test('Roll20 2024 text export maps stats, attacks, spells, inventory, and features', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('roll20.pdf')));
  assert.equal(result.source, 'text');
  const c = result.draft;

  assert.equal(c.name, 'HEIMDLL');
  assert.equal(c.species, 'Goliath');
  assert.equal(c.class_line, 'Paladin 1');
  assert.equal(c.background.background, 'Soldier');
  assert.equal(c.background.alignment, 'Lawful Good');
  assert.equal(c.level, 1);
  assert.equal(c.xp, 0);
  assert.equal(c.proficiency_bonus, 2);
  assert.deepEqual(c.ability_scores, { str: 19, dex: 12, con: 16, int: 13, wis: 15, cha: 14 });
  assert.equal(c.current_hp, 13);
  assert.equal(c.max_hp, 13);
  assert.equal(c.ac, 11);
  assert.equal(c.speed, 35);
  assert.equal(c.initiative_bonus, 0, 'Initiative +1 minus DEX +1 is a 0 misc bonus');

  assert.deepEqual(Object.entries(c.saving_throws).filter(([, entry]) => entry.proficient).map(([key]) => key).sort(), ['cha', 'wis']);
  assert.deepEqual(
    Object.entries(c.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort(),
    ['athletics', 'intimidation', 'persuasion', 'religion'],
  );
  assert.equal(c.senses.passiveOverrides.perception, 12);
  assert.equal(c.proficiencies.armor, 'Light Armor, Medium Armor, Heavy Armor, Shields');
  assert.equal(c.proficiencies.weapons, 'Simple, Martial');
  assert.equal(c.proficiencies.tools, 'Dice Set');
  assert.equal(c.proficiencies.languages, 'Common, Deep Speech, Giant');

  assert.deepEqual(c.actions.map((action) => action.name), ['Throw Holy Water', 'Unarmed Strike']);
  assert.equal(c.actions[0].hitDc, 11);
  assert.equal(c.actions[0].attackBonus, null);
  assert.equal(c.actions[0].damage, '2d8');
  assert.equal(c.actions[0].damageType, 'radiant');
  assert.equal(c.actions[0].range, '20 ft.');
  assert.match(c.actions[0].notes, /throwing a flask of Holy Water/);
  assert.equal(c.actions[1].attackBonus, 6);
  assert.equal(c.actions[1].damage, '5');
  assert.equal(c.actions[1].damageType, 'bludgeoning');
  assert.equal(c.actions[1].range, '5 ft.');
  assert.match(c.actions[1].notes, /unarmed strike/);

  assert.deepEqual(c.spells.items.map((spell) => `${spell.level}:${spell.name}`), ['1:Shield of Faith', '1:Bless']);
  assert.equal(c.spells.ability, 'cha');
  assert.equal(c.spells.items[0].castingTime, 'Bonus Action');
  assert.equal(c.spells.items[0].range, '60 feet');
  assert.equal(c.spells.items[0].components, 'V S M');
  assert.equal(c.spells.items[0].concentration, true);
  assert.match(c.spells.items[0].description, /shimmering field/);
  assert.match(c.spells.items[1].description, /up to three creatures/);

  assert.equal(c.inventory.items.length, 13);
  for (const name of ['Chain Mail', 'Javelin', 'Longsword', 'Shield']) {
    assert.equal(c.inventory.items.find((item) => item.name === name)?.category, 'equipment', `${name} is equipment`);
  }
  assert.equal(c.inventory.items.find((item) => item.name === 'Robe')?.category, 'backpack');
  const javelin = c.inventory.items.find((item) => item.name === 'Javelin');
  assert.equal(javelin?.quantity, 6);
  assert.equal(javelin?.weight, 2, '12 lbs total is 2 lbs per javelin');
  const rations = c.inventory.items.find((item) => item.name === 'Rations');
  assert.equal(rations?.quantity, 7);
  assert.equal(rations?.weight, 2);
  assert.equal(c.inventory.coins.gp, 59);

  assert.equal(c.features.length, 8);
  assert.ok(c.features.some((feature) => feature.category === 'class' && feature.name === 'Lay On Hands'));
  assert.ok(c.features.some((feature) => feature.category === 'species' && feature.name === "Stone's Endurance (Stone Giant Ancestry)"));
  assert.ok(c.features.some((feature) => feature.category === 'feat' && feature.name === 'Savage Attacker'));
  assert.match(c.features.find((feature) => feature.name === 'Lay On Hands')?.description ?? '', /healing power/);
  assert.match(c.background.backstory, /training for war/);
});

test('DiceCloud print maps positioned columns, actions, features, inventory, and coins', async () => {
  const result = await parsePdfBytes(new Uint8Array(await fixture('dicecloud.pdf')));
  assert.equal(result.source, 'text');
  const c = result.draft;

  assert.equal(c.name, 'Chen Hu');
  assert.equal(c.gender, 'male');
  assert.equal(c.species, 'Human');
  assert.equal(c.class_line, 'Monk 1');
  assert.equal(c.background.background, 'Acolyte');
  assert.equal(c.background.alignment, 'Lawful Good');
  assert.equal(c.level, 1);
  assert.equal(c.proficiency_bonus, 2);
  assert.deepEqual(c.ability_scores, { str: 15, dex: 16, con: 11, int: 17, wis: 17, cha: 13 });
  assert.equal(c.current_hp, 8);
  assert.equal(c.max_hp, 8);
  assert.equal(c.ac, 16);
  assert.equal(c.speed, 30);
  assert.equal(c.initiative_bonus, 0);

  assert.deepEqual(Object.entries(c.saving_throws).filter(([, entry]) => entry.proficient).map(([key]) => key).sort(), ['dex', 'str']);
  assert.deepEqual(
    Object.entries(c.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort(),
    ['acrobatics', 'athletics', 'insight', 'religion'],
  );
  assert.equal(c.senses.passiveOverrides.perception, 13);
  assert.equal(c.proficiencies.weapons, 'Simple Melee Weapons, Simple Ranged Weapons, Shortsword');
  assert.equal(c.proficiencies.tools, "Brewer's Supplies");
  assert.equal(c.proficiencies.languages, 'Common, Draconic, Dwarvish, Giant');

  assert.deepEqual(c.actions.map((action) => action.name), ['Unarmed Strike/Monk Weapon', '2nd Unarmed Strike']);
  assert.equal(c.actions[0].category, 'attack');
  assert.equal(c.actions[0].attackBonus, 5);
  assert.equal(c.actions[0].damage, '1d4+3');
  assert.equal(c.actions[0].damageType, 'bludgeoning');
  assert.equal(c.actions[1].category, 'bonus');
  assert.equal(c.actions[1].attackBonus, 5);
  assert.match(c.actions[1].notes, /one unarmed strike as a bonus action/);

  assert.deepEqual(c.features.map((feature) => feature.name), ['Martial Arts', 'Shelter of the Faithful', 'Unarmored Defense']);
  assert.match(c.features[0].description, /unarmed strikes and monk weapons/);
  assert.match(c.features[1].description, /religious ceremonies/);
  assert.match(c.features[2].description, /AC equals 16/);

  assert.equal(c.inventory.items.length, 16);
  const dagger = c.inventory.items.find((item) => item.name === 'Dagger');
  assert.equal(dagger?.category, 'equipment');
  assert.equal(dagger?.weight, 1);
  assert.equal(dagger?.cost, '2 gp');
  const torches = c.inventory.items.find((item) => item.name === 'Torches');
  assert.equal(torches?.quantity, 10);
  assert.equal(torches?.weight, 1);
  assert.equal(torches?.cost, '1 sp');
  const darts = c.inventory.items.find((item) => item.name === 'Darts');
  assert.equal(darts?.category, 'equipment');
  assert.equal(darts?.quantity, 10);
  assert.equal(darts?.weight, 0.25);
  assert.equal(c.inventory.items.find((item) => item.name === 'Torches')?.category, 'backpack');
  assert.equal(c.inventory.coins.gp, 15);
  assert.equal(c.spells.items.length, 0);
});

test('empty AcroForm field list gives defaults and marks every area missing', () => {
  const result = mapAcroFields([]);
  assert.equal(result.source, 'acroform');
  assert.equal(result.draft.name, 'Unnamed Adventurer');
  assert.equal(result.draft.level, 1);
  assert.equal(result.fields.length, 23);
  assert.ok(result.fields.every((field) => field.status === 'missing'));
  assert.equal(result.extractedCount, 0);
});

test('text map handles multiline leveled spell headings', () => {
  const result = mapPdfText('Name: Test Mage\nSpells:\nCantrip: Fire Bolt\n2nd-level: Misty Step\n3rd Level Spells:\nFireball');
  assert.equal(result.source, 'text');
  assert.equal(result.draft.name, 'Test Mage');
  const levels = result.draft.spells.items.map((spell) => `${spell.level}:${spell.name}`).sort();
  assert.deepEqual(levels, ['0:Fire Bolt', '2:Misty Step', '3:Fireball']);
});

test('section parsers keep readable entries and skip headings', () => {
  const actions = parseActionsText('Attacks\nShortsword +5 5 ft 1d6+3 Piercing, Finesse\nSecond Wind\nSpells');
  assert.equal(actions.length, 2);
  assert.equal(actions[0].name, 'Shortsword');
  assert.equal(actions[0].notes, 'Finesse');
  assert.equal(actions[1].name, 'Second Wind');
  assert.equal(actions[1].category, 'other');
  assert.equal(actions[1].attackBonus, null);

  const items = parseInventoryText("Backpack x1 (5 lb, 10 gp)\nTorch x5\nRations (2 lb)");
  assert.equal(items.length, 3);
  assert.equal(items[0].quantity, 1);
  assert.equal(items[0].weight, 5);
  assert.equal(items[0].cost, '10 gp');
  assert.equal(items[1].quantity, 5);
  assert.equal(items[2].name, 'Rations');

  const spells = parseSpellsText('Cantrip: Light\nShield — 1st-level abjuration\nShield — duplicate', 1);
  assert.equal(spells.length, 2);
  assert.equal(spells[0].level, 0);
  assert.equal(spells[1].name, 'Shield');
  assert.equal(spells[1].level, 1);

  const features = parseFeaturesText('Darkvision — See in dim light.\nDarkvision — duplicate\nBrave', 'species');
  assert.equal(features.length, 2);
  assert.equal(features[0].category, 'species');
  assert.equal(features[0].description, 'See in dim light.');
});

test('parsePdfBytes rejects empty, oversized, and unreadable input', async () => {
  await assert.rejects(() => parsePdfBytes(new Uint8Array()), /empty/i);
  await assert.rejects(() => parsePdfBytes(new Uint8Array(10 * 1024 * 1024 + 1)), /larger than 10 MB/i);
  await assert.rejects(() => parsePdfBytes(new TextEncoder().encode('not a pdf')), /Could not read this PDF/i);
});

test('POST /api/import-pdf validates uploads and imports the fixture', async () => {
  const url = 'http://localhost/api/import-pdf';

  const okForm = new FormData();
  okForm.append('file', new File([await fixture('acroform.pdf')], 'acroform.pdf', { type: 'application/pdf' }));
  const ok = await POST(new Request(url, { method: 'POST', body: okForm }));
  assert.equal(ok.status, 200);
  const payload = (await ok.json()) as { source: string; draft: { name: string }; fields: unknown[] };
  assert.equal(payload.source, 'acroform');
  assert.equal(payload.draft.name, 'Veyra Stonebrow');
  assert.equal(payload.fields.length, 23);

  const ddbForm = new FormData();
  ddbForm.append('file', new File([await fixture('zuldrak.pdf')], 'zuldrak.pdf', { type: 'application/pdf' }));
  const ddb = await POST(new Request(url, { method: 'POST', body: ddbForm }));
  assert.equal(ddb.status, 200);
  const ddbPayload = (await ddb.json()) as { source: string; extractedCount: number; draft: { name: string } };
  assert.equal(ddbPayload.source, 'acroform');
  assert.equal(ddbPayload.draft.name, 'Zuldrak Jötunheimr');
  assert.equal(ddbPayload.extractedCount, 21);

  const shardForm = new FormData();
  shardForm.append('file', new File([await fixture('shard-tabletop.pdf')], 'Shard Tabletop.pdf', { type: 'application/pdf' }));
  const shard = await POST(new Request(url, { method: 'POST', body: shardForm }));
  assert.equal(shard.status, 200);
  const shardPayload = (await shard.json()) as { source: string; extractedCount: number; draft: { name: string } };
  assert.equal(shardPayload.source, 'text');
  assert.equal(shardPayload.draft.name, 'Li Shen');
  assert.equal(shardPayload.extractedCount, 22);

  const wrongType = new FormData();
  wrongType.append('file', new File(['hello'], 'sheet.txt', { type: 'text/plain' }));
  const wrong = await POST(new Request(url, { method: 'POST', body: wrongType }));
  assert.equal(wrong.status, 415);
  assert.match(((await wrong.json()) as { error: string }).error, /Only \.pdf/);

  const noFile = await POST(new Request(url, { method: 'POST', body: new FormData() }));
  assert.equal(noFile.status, 400);

  const jsonRequest = await POST(new Request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
  assert.equal(jsonRequest.status, 415);

  const bigForm = new FormData();
  bigForm.append('file', new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.pdf', { type: 'application/pdf' }));
  const big = await POST(new Request(url, { method: 'POST', body: bigForm }));
  assert.equal(big.status, 413);
  assert.match(((await big.json()) as { error: string }).error, /10 MB/);
});
