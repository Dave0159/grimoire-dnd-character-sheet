import test from 'node:test';
import assert from 'node:assert/strict';
import {
  actionFromInventoryItem,
  entryToActionItem,
  entryToInventoryItem,
  entryToSpell,
  normalizeCondition,
  normalizeEquipment,
  normalizeMagicItem,
  normalizeSpell,
} from '../src/lib/compendium';
import {
  conditionEffects,
  conditionSummary,
  remindersFromConditions,
  setExhaustionLevel,
  toggleCompendiumCondition,
} from '../src/lib/conditions';
import { normalizeCharacter } from '../src/lib/dnd';

const FIREBALL_2014 = {
  index: 'fireball',
  name: 'Fireball',
  desc: [
    'A bright streak flashes from your pointing finger to a point you choose within range and then blossoms with a low roar into an explosion of flame.',
    'The fire spreads around corners.',
  ],
  higher_level: ['When you cast this spell using a spell slot of 4th level or higher, the damage increases by 1d6 for each slot level above 3rd.'],
  range: '150 feet',
  components: ['V', 'S', 'M'],
  material: 'A tiny ball of bat guano and sulfur.',
  ritual: false,
  duration: 'Instantaneous',
  concentration: false,
  casting_time: '1 action',
  level: 3,
  damage: [
    {
      damage_type: { index: 'fire', name: 'Fire' },
      damage_at_slot_level: { '3': '8d6', '4': '9d6', '5': '10d6' },
    },
  ],
  dc: { dc_type: { index: 'dex', name: 'DEX' }, dc_success: 'half' },
  school: { index: 'evocation', name: 'Evocation' },
  classes: [
    { index: 'sorcerer', name: 'Sorcerer' },
    { index: 'wizard', name: 'Wizard' },
  ],
  url: '/api/2014/spells/fireball',
};

const FIRE_BOLT_2024 = {
  index: 'fire-bolt',
  name: 'Fire Bolt',
  attack_type: 'ranged',
  casting_time: 'Action',
  classes: [
    { index: 'sorcerer', name: 'Sorcerer' },
    { index: 'wizard', name: 'Wizard' },
  ],
  components: ['V', 'S'],
  concentration: false,
  damage: {
    damage_type: { index: 'fire', name: 'Fire' },
    damage_at_character_level: { '1': '1d10', '5': '2d10', '11': '3d10', '17': '4d10' },
  },
  description: 'You hurl a mote of fire at a creature or an object within range. Make a ranged spell attack against the target.',
  duration: 'Instantaneous',
  level: 0,
  range: '120 feet',
  ritual: false,
  school: { index: 'evocation', name: 'Evocation' },
  url: '/api/2024/spells/fire-bolt',
};

const LONGSWORD_2024 = {
  index: 'longsword',
  name: 'Longsword',
  equipment_categories: [
    { index: 'martial-melee-weapons', name: 'Martial Melee Weapons' },
    { index: 'weapons', name: 'Weapons' },
  ],
  cost: { quantity: 15, unit: 'gp' },
  damage: { damage_dice: '1d8', damage_type: { index: 'slashing', name: 'Slashing' } },
  range: { normal: 5 },
  weight: 3,
  properties: [{ index: 'versatile', name: 'Versatile' }],
  mastery: { index: 'sap', name: 'Sap' },
  two_handed_damage: { damage_dice: '1d10', damage_type: { index: 'slashing', name: 'Slashing' } },
  url: '/api/2024/equipment/longsword',
};

const DAGGER_2014 = {
  index: 'dagger',
  name: 'Dagger',
  equipment_category: { index: 'weapon', name: 'Weapon' },
  weapon_category: 'Simple',
  weapon_range: 'Melee',
  category_range: 'Simple Melee',
  cost: { quantity: 2, unit: 'gp' },
  damage: { damage_dice: '1d4', damage_type: { index: 'piercing', name: 'Piercing' } },
  range: { normal: 5 },
  throw_range: { normal: 20, long: 60 },
  weight: 1,
  properties: [{ index: 'finesse', name: 'Finesse' }, { index: 'light', name: 'Light' }, { index: 'thrown', name: 'Thrown' }],
};

const CHAIN_MAIL_2024 = {
  index: 'chain-mail',
  name: 'Chain Mail',
  equipment_categories: [
    { index: 'armor', name: 'Armor' },
    { index: 'heavy-armor', name: 'Heavy Armor' },
  ],
  armor_class: { base: 16, dex_bonus: false, max_bonus: 0 },
  cost: { quantity: 75, unit: 'gp' },
  stealth_disadvantage: true,
  str_minimum: 13,
  weight: 55,
};

const POTION_2024 = {
  index: 'potion-of-healing',
  name: 'Potion of Healing',
  equipment_categories: [{ index: 'adventuring-gear', name: 'Adventuring Gear' }],
  cost: { quantity: 50, unit: 'gp' },
  description: ['This potion is a magic item. The creature that drinks the magical red fluid regains 2d4 + 2 Hit Points.'],
  weight: 0.5,
};

const WEAPON_1_2024 = {
  index: 'weapon-1',
  name: 'Weapon +1',
  equipment_category: { index: 'weapons', name: 'Weapons' },
  rarity: { name: 'Uncommon' },
  attunement: false,
  desc: ['Weapon (Any Simple or Martial)', 'You have a +1 bonus to attack rolls and damage rolls made with this magic weapon.'],
};

const BAG_2014 = {
  index: 'bag-of-holding',
  name: 'Bag of Holding',
  equipment_category: { index: 'wondrous-items', name: 'Wondrous Items' },
  rarity: { name: 'Uncommon' },
  desc: ['Wondrous item, uncommon', 'This bag has an interior space considerably larger than its outside dimensions.'],
};

const RING_2014 = {
  index: 'ring-of-protection',
  name: 'Ring of Protection',
  equipment_category: { index: 'rings', name: 'Rings' },
  rarity: { name: 'Rare' },
  desc: ['Ring, rare (requires attunement)', 'You gain a +1 bonus to AC and saving throws while wearing this ring.'],
};

const BLINDED_2024 = {
  index: 'blinded',
  name: 'Blinded',
  description:
    "While you have the Blinded condition, you experience the following effects.\n**Can't See.** You can't see and automatically fail any ability check that requires sight.\n**Attacks Affected.** Attack rolls against you have Advantage, and your attack rolls have Disadvantage.",
};

const BLINDED_2014 = {
  index: 'blinded',
  name: 'Blinded',
  desc: [
    "- A blinded creature can't see and automatically fails any ability check that requires sight.",
    "- Attack rolls against the creature have advantage, and the creature's attack rolls have disadvantage.",
  ],
};

test('2014 and 2024 spells normalize into one shape tagged with the ruleset', () => {
  const fireball = normalizeSpell(FIREBALL_2014, '2014');
  assert.ok(fireball);
  assert.equal(fireball.key, '2014:spells:fireball');
  assert.equal(fireball.ruleset, '2014');
  assert.equal(fireball.source, 'SRD 5.1 (2014)');
  assert.equal(fireball.level, 3);
  assert.equal(fireball.school, 'Evocation');
  assert.equal(fireball.castingTime, '1 action');
  assert.equal(fireball.components, 'V, S, M (A tiny ball of bat guano and sulfur)');
  assert.equal(fireball.damage, '8d6');
  assert.equal(fireball.damageType, 'fire');
  assert.equal(fireball.roll, 'save');
  assert.deepEqual(fireball.classes, ['Sorcerer', 'Wizard']);
  assert.match(fireball.higherLevels ?? '', /1d6/);
  assert.match(fireball.description, /bright streak/);

  const fireBolt = normalizeSpell(FIRE_BOLT_2024, '2024');
  assert.ok(fireBolt);
  assert.equal(fireBolt.key, '2024:spells:fire-bolt');
  assert.equal(fireBolt.ruleset, '2024');
  assert.equal(fireBolt.source, 'SRD 5.2 (2024)');
  assert.equal(fireBolt.level, 0);
  assert.equal(fireBolt.castingTime, '1 action');
  assert.equal(fireBolt.components, 'V, S');
  assert.equal(fireBolt.damage, '1d10');
  assert.equal(fireBolt.damageType, 'fire');
  assert.equal(fireBolt.roll, 'attack');
  assert.equal(normalizeSpell({ name: 'No index' }, '2024'), null);
});

test('2024 equipment normalizes weapons with mastery, armor with AC, and gear', () => {
  const masteryMap = { sap: { name: 'Sap', description: 'If you hit, the target has Disadvantage on its next attack roll.' } };
  const longsword = normalizeEquipment(LONGSWORD_2024, '2024', masteryMap);
  assert.ok(longsword);
  assert.equal(longsword.category, 'weapon');
  assert.equal(longsword.subtype, 'Martial Melee');
  assert.equal(longsword.damageDice, '1d8');
  assert.equal(longsword.damageType, 'slashing');
  assert.equal(longsword.damageDiceTwoHanded, '1d10');
  assert.equal(longsword.rangeNormal, 5);
  assert.equal(longsword.cost, '15 gp');
  assert.equal(longsword.weight, 3);
  assert.deepEqual(longsword.properties, ['Versatile']);
  assert.deepEqual(longsword.mastery, masteryMap.sap);
  assert.equal(longsword.source, 'SRD 5.2 (2024)');

  const chainMail = normalizeEquipment(CHAIN_MAIL_2024, '2024');
  assert.ok(chainMail);
  assert.equal(chainMail.category, 'armor');
  assert.equal(chainMail.subtype, 'Heavy Armor');
  assert.equal(chainMail.acBase, 16);
  assert.equal(chainMail.acDexBonus, false);
  assert.equal(chainMail.strMinimum, 13);
  assert.equal(chainMail.stealthDisadvantage, true);

  const potion = normalizeEquipment(POTION_2024, '2024');
  assert.ok(potion);
  assert.equal(potion.category, 'gear');
  assert.equal(potion.subtype, 'Adventuring Gear');
  assert.equal(potion.cost, '50 gp');
  assert.match(potion.description, /2d4 \+ 2/);
});

test('2014 equipment normalizes thrown weapon range and ignores 2024 mastery', () => {
  const dagger = normalizeEquipment(DAGGER_2014, '2014', { sap: { name: 'Sap', description: 'x' } });
  assert.ok(dagger);
  assert.equal(dagger.category, 'weapon');
  assert.equal(dagger.subtype, 'Simple Melee');
  assert.equal(dagger.rangeNormal, 20);
  assert.equal(dagger.rangeLong, 60);
  assert.equal(dagger.cost, '2 gp');
  assert.deepEqual(dagger.properties, ['Finesse', 'Light', 'Thrown']);
  assert.equal(dagger.mastery, null);
  assert.equal(dagger.source, 'SRD 5.1 (2014)');
});

test('magic items capture rarity, attunement, subtype, and bonus', () => {
  const weapon = normalizeMagicItem(WEAPON_1_2024, '2024');
  assert.ok(weapon);
  assert.equal(weapon.category, 'magic-item');
  assert.equal(weapon.subtype, 'Weapons');
  assert.equal(weapon.rarity, 'Uncommon');
  assert.equal(weapon.attunement, false);
  assert.equal(weapon.magicBonus, 1);
  assert.equal(weapon.ruleset, '2024');

  const bag = normalizeMagicItem(BAG_2014, '2014');
  assert.ok(bag);
  assert.equal(bag.attunement, false);
  assert.equal(bag.rarity, 'Uncommon');
  assert.equal(bag.subtype, 'Wondrous Items');

  const ring = normalizeMagicItem(RING_2014, '2014');
  assert.ok(ring);
  assert.equal(ring.attunement, true);
  assert.equal(ring.magicBonus, 1);
});

test('conditions keep exact 2024 and 2014 rule text', () => {
  const blinded2024 = normalizeCondition(BLINDED_2024, '2024');
  assert.ok(blinded2024);
  assert.equal(blinded2024.conditionId, 'blinded');
  assert.equal(blinded2024.effects?.length, 2);
  assert.match(blinded2024.summary ?? '', /^Can't See\./);
  assert.match(blinded2024.effects?.[1] ?? '', /^Attacks Affected\./);

  const blinded2014 = normalizeCondition(BLINDED_2014, '2014');
  assert.ok(blinded2014);
  assert.equal(blinded2014.effects?.length, 2);
  assert.match(blinded2014.effects?.[0] ?? '', /^A blinded creature can't see/);
  assert.doesNotMatch(blinded2014.effects?.[0] ?? '', /^- /);
  assert.equal(blinded2014.ruleset, '2014');
});

test('converted spells, inventory items, and weapon actions carry the ruleset and stats', () => {
  const fireBolt = entryToSpell(normalizeSpell(FIRE_BOLT_2024, '2024')!);
  assert.equal(fireBolt.name, 'Fire Bolt');
  assert.equal(fireBolt.level, 0);
  assert.equal(fireBolt.castingTime, '1 action');
  assert.equal(fireBolt.damage, '1d10');
  assert.equal(fireBolt.damageType, 'fire');
  assert.equal(fireBolt.roll, 'attack');
  assert.equal(fireBolt.ruleset, '2024');
  assert.equal(fireBolt.source, 'SRD 5.2 (2024)');
  assert.ok(fireBolt.classes?.includes('Wizard'));
  assert.deepEqual(fireBolt.tags, ['SRD']);

  const masteryMap = { sap: { name: 'Sap', description: 'Sap rules.' } };
  const swordEntry = normalizeEquipment(LONGSWORD_2024, '2024', masteryMap)!;
  const item = entryToInventoryItem(swordEntry);
  assert.equal(item.category, 'equipment');
  assert.equal(item.equipped, true);
  assert.equal(item.damage, '1d8');
  assert.equal(item.damageType, 'slashing');
  assert.equal(item.range, '5 ft.');
  assert.equal(item.mastery?.name, 'Sap');
  assert.equal(item.cost, '15 gp');
  assert.equal(item.weight, 3);
  assert.equal(item.ruleset, '2024');
  assert.ok(item.tags.includes('Weapon'));
  assert.ok(item.properties.includes('Versatile'));
  assert.ok(item.properties.includes('Martial Melee'));

  const action = entryToActionItem(swordEntry, item.id);
  assert.ok(action);
  assert.equal(action.category, 'attack');
  assert.equal(action.type, 'Martial Melee Weapon');
  assert.equal(action.damage, '1d8');
  assert.equal(action.damageType, 'slashing');
  assert.equal(action.range, '5 ft.');
  assert.equal(action.mastery?.name, 'Sap');
  assert.equal(action.equipped, true);
  assert.equal(action.custom?.inventoryId, item.id);
  assert.match(action.notes, /Versatile: 1d10/);
  assert.match(action.notes, /Mastery: Sap/);
  assert.equal(action.ruleset, '2024');

  // Non-weapons do not create attack rows.
  assert.equal(entryToActionItem(normalizeEquipment(CHAIN_MAIL_2024, '2024')!), null);
  assert.equal(entryToActionItem(normalizeMagicItem(WEAPON_1_2024, '2024')!), null);

  // Equipping an existing inventory weapon can create its linked attack.
  const linked = actionFromInventoryItem(item);
  assert.ok(linked);
  assert.equal(linked.custom?.inventoryId, item.id);
  assert.equal(linked.damage, '1d8');
  assert.equal(linked.ruleset, '2024');
  const potionItem = entryToInventoryItem(normalizeEquipment(POTION_2024, '2024')!);
  assert.equal(potionItem.category, 'backpack');
  assert.equal(actionFromInventoryItem(potionItem), null);

  // Attuned magic items go to the Attunement group.
  const ringItem = entryToInventoryItem(normalizeMagicItem(RING_2014, '2014')!);
  assert.equal(ringItem.category, 'attunement');
  assert.ok(ringItem.tags.includes('Magic Item'));
  assert.equal(ringItem.ruleset, '2014');
});

test('conditions from the compendium cache edition text and toggle cleanly', () => {
  const blinded2024 = normalizeCondition(BLINDED_2024, '2024')!;
  const blinded2014 = normalizeCondition(BLINDED_2014, '2014')!;

  let active = toggleCompendiumCondition([], blinded2024);
  assert.equal(active.length, 1);
  assert.equal(active[0].conditionId, 'blinded');
  assert.equal(active[0].ruleset, '2024');
  assert.deepEqual(conditionEffects(active[0]), blinded2024.effects);
  assert.equal(conditionSummary(active[0]), blinded2024.summary);

  // Toggling the same condition again removes it.
  active = toggleCompendiumCondition(active, blinded2024);
  assert.equal(active.length, 0);

  // 2014 conditions show SRD 5.1 text and do not get 2024-only roll reminders.
  active = toggleCompendiumCondition([], blinded2014);
  assert.equal(active[0].ruleset, '2014');
  assert.match(conditionEffects(active[0])[0], /^A blinded creature can't see/);
  assert.deepEqual(remindersFromConditions(active), []);

  const poisoned2024 = normalizeCondition(
    {
      index: 'poisoned',
      name: 'Poisoned',
      description:
        'While you have the Poisoned condition, you experience the following effect.\n**Ability Checks and Attacks Affected.** You have Disadvantage on attack rolls and ability checks.',
    },
    '2024',
  )!;
  const poisoned = toggleCompendiumCondition([], poisoned2024);
  assert.ok(remindersFromConditions(poisoned).some((reminder) => reminder.scope === 'attack' && reminder.mode === 'D'));

  // Exhaustion keeps its level controls and metadata.
  const exhaustion2014 = normalizeCondition(
    {
      index: 'exhaustion',
      name: 'Exhaustion',
      desc: ['- Exhaustion goes from 1 to 6. An effect can give a creature one or more levels of exhaustion.'],
    },
    '2014',
  )!;
  let exhausted = toggleCompendiumCondition([], exhaustion2014);
  assert.equal(exhausted[0].level, 1);
  assert.equal(exhausted[0].ruleset, '2014');
  assert.match(conditionEffects(exhausted[0])[0], /Exhaustion goes from 1 to 6/);
  exhausted = setExhaustionLevel(exhausted, 2);
  assert.equal(exhausted[0].level, 2);
  assert.equal(exhausted[0].ruleset, '2014');
  assert.match(conditionEffects(exhausted[0])[0], /Exhaustion goes from 1 to 6/);
  assert.deepEqual(remindersFromConditions(exhausted), []);

  const exhaustion2024 = normalizeCondition(
    {
      index: 'exhaustion',
      name: 'Exhaustion',
      description: 'While you have the Exhaustion condition, you experience the following effects.\n**Exhaustion Levels.** This condition is cumulative.',
    },
    '2024',
  )!;
  let exhausted2024 = toggleCompendiumCondition([], exhaustion2024);
  exhausted2024 = toggleCompendiumCondition(exhausted2024, exhaustion2024);
  assert.equal(exhausted2024[0].level, 2);
  assert.ok(conditionEffects(exhausted2024[0]).some((line) => /reduced by 4/.test(line)));
});

test('characters default to the 2024 ruleset and keep imported ruleset fields', () => {
  assert.equal(normalizeCharacter({}).ruleset, '2024');
  assert.equal(normalizeCharacter({ ruleset: '2014' }).ruleset, '2014');
  assert.equal(normalizeCharacter({ ruleset: '2020' }).ruleset, '2024');

  const character = normalizeCharacter({
    name: 'Rules Test',
    ruleset: '2014',
    spells: {
      items: [
        {
          name: 'Fireball',
          level: 3,
          ruleset: '2014',
          source: 'SRD 5.1 (2014)',
        },
      ],
    },
    inventory: {
      items: [
        {
          name: 'Longsword',
          category: 'equipment',
          equipped: true,
          ruleset: '2024',
          damage: '1d8',
          damageType: 'slashing',
          range: '5 ft.',
          mastery: { name: 'Sap', description: 'Sap rules.' },
          tags: ['Weapon'],
        },
      ],
    },
    actions: [
      {
        name: 'Longsword',
        category: 'attack',
        ruleset: '2024',
        custom: { inventoryId: 'inv-1' },
      },
    ],
    conditions: [
      { id: 'blinded', conditionId: 'blinded', name: 'Blinded', ruleset: '2014', effects: ['A blinded creature can’t see.'] },
    ],
  });
  assert.equal(character.ruleset, '2014');
  assert.equal(character.spells.items[0].ruleset, '2014');
  assert.equal(character.inventory.items[0].ruleset, '2024');
  assert.equal(character.inventory.items[0].damage, '1d8');
  assert.equal(character.inventory.items[0].range, '5 ft.');
  assert.equal(character.inventory.items[0].mastery?.name, 'Sap');
  assert.equal(character.actions[0].ruleset, '2024');
  assert.equal(character.actions[0].custom?.inventoryId, 'inv-1');
  assert.equal(character.conditions[0].ruleset, '2014');
  assert.deepEqual(character.conditions[0].effects, ['A blinded creature can’t see.']);
});
