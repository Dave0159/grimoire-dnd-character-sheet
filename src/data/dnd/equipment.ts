/**
 * Base equipment table and starting-equipment packs for every core class.
 * Both rulesets use the (A) gear / (B) starting-gold layout so the wizard can show
 * the same radio buttons in 2014 and 2024.
 *
 * Weights are in pounds. Weapon stats follow the SRD 5.2 (2024) entries; 2014 sheets can
 * still use them because the fields are identical.
 */
import type { ClassEquipment, EquipmentItem, EquipmentItemGrant, EquipmentKind, EquipmentPack, Ruleset } from './types';

type Row = [name: string, kind: EquipmentKind, weight: number, extra?: Partial<EquipmentItem>];

function table(rows: Row[]): Record<string, EquipmentItem> {
  return Object.fromEntries(
    rows.map(([name, kind, weight, extra]) => [name, { name, kind, weight, quantity: 1, ...extra } as EquipmentItem]),
  );
}

/** Common items, weapons, armor, and packs. Starting equipment refers to these by name. */
export const BASE_EQUIPMENT: Record<string, EquipmentItem> = table([
  // Simple melee weapons
  ['Club', 'weapon', 2, { damage: '1d4', damageType: 'Bludgeoning', properties: ['Light', 'Slow'], mastery: 'Slow' }],
  ['Dagger', 'weapon', 1, { damage: '1d4', damageType: 'Piercing', range: '20/60 ft.', properties: ['Finesse', 'Light', 'Thrown'], mastery: 'Nick' }],
  ['Greatclub', 'weapon', 10, { damage: '1d8', damageType: 'Bludgeoning', properties: ['Two-Handed'], mastery: 'Push' }],
  ['Handaxe', 'weapon', 2, { damage: '1d6', damageType: 'Slashing', range: '20/60 ft.', properties: ['Light', 'Thrown'], mastery: 'Vex' }],
  ['Javelin', 'weapon', 2, { damage: '1d6', damageType: 'Piercing', range: '30/120 ft.', properties: ['Thrown'], mastery: 'Slow' }],
  ['Light Hammer', 'weapon', 2, { damage: '1d4', damageType: 'Bludgeoning', range: '20/60 ft.', properties: ['Light', 'Thrown'], mastery: 'Nick' }],
  ['Mace', 'weapon', 4, { damage: '1d6', damageType: 'Bludgeoning', properties: ['Sap'], mastery: 'Sap' }],
  ['Quarterstaff', 'weapon', 4, { damage: '1d6', damageType: 'Bludgeoning', properties: ['Versatile (1d8)'], mastery: 'Topple' }],
  ['Sickle', 'weapon', 2, { damage: '1d4', damageType: 'Slashing', properties: ['Light'], mastery: 'Nick' }],
  ['Spear', 'weapon', 3, { damage: '1d6', damageType: 'Piercing', range: '20/60 ft.', properties: ['Thrown', 'Versatile (1d8)'], mastery: 'Sap' }],
  // Simple ranged weapons
  ['Dart', 'weapon', 0.25, { damage: '1d4', damageType: 'Piercing', range: '20/60 ft.', properties: ['Finesse', 'Thrown'], mastery: 'Vex' }],
  ['Light Crossbow', 'weapon', 5, { damage: '1d8', damageType: 'Piercing', range: '80/320 ft.', properties: ['Ammunition', 'Loading', 'Two-Handed'], mastery: 'Slow' }],
  ['Shortbow', 'weapon', 2, { damage: '1d6', damageType: 'Piercing', range: '80/320 ft.', properties: ['Ammunition', 'Two-Handed'], mastery: 'Vex' }],
  ['Sling', 'weapon', 0, { damage: '1d4', damageType: 'Bludgeoning', range: '30/120 ft.', properties: ['Ammunition'], mastery: 'Slow' }],
  // Martial melee weapons
  ['Battleaxe', 'weapon', 4, { damage: '1d8', damageType: 'Slashing', properties: ['Versatile (1d10)'], mastery: 'Topple' }],
  ['Flail', 'weapon', 2, { damage: '1d8', damageType: 'Bludgeoning', properties: ['Sap'], mastery: 'Sap' }],
  ['Glaive', 'weapon', 6, { damage: '1d10', damageType: 'Slashing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'Graze' }],
  ['Greataxe', 'weapon', 7, { damage: '1d12', damageType: 'Slashing', properties: ['Heavy', 'Two-Handed'], mastery: 'Cleave' }],
  ['Greatsword', 'weapon', 6, { damage: '2d6', damageType: 'Slashing', properties: ['Heavy', 'Two-Handed'], mastery: 'Graze' }],
  ['Halberd', 'weapon', 6, { damage: '1d10', damageType: 'Slashing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'Cleave' }],
  ['Lance', 'weapon', 6, { damage: '1d10', damageType: 'Piercing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'Topple' }],
  ['Longsword', 'weapon', 3, { damage: '1d8', damageType: 'Slashing', properties: ['Versatile (1d10)'], mastery: 'Sap' }],
  ['Maul', 'weapon', 10, { damage: '2d6', damageType: 'Bludgeoning', properties: ['Heavy', 'Two-Handed'], mastery: 'Topple' }],
  ['Morningstar', 'weapon', 4, { damage: '1d8', damageType: 'Piercing', properties: ['Sap'], mastery: 'Sap' }],
  ['Pike', 'weapon', 18, { damage: '1d10', damageType: 'Piercing', properties: ['Heavy', 'Reach', 'Two-Handed'], mastery: 'Push' }],
  ['Rapier', 'weapon', 2, { damage: '1d8', damageType: 'Piercing', properties: ['Finesse'], mastery: 'Vex' }],
  ['Scimitar', 'weapon', 3, { damage: '1d6', damageType: 'Slashing', properties: ['Finesse', 'Light'], mastery: 'Nick' }],
  ['Shortsword', 'weapon', 2, { damage: '1d6', damageType: 'Piercing', properties: ['Finesse', 'Light'], mastery: 'Vex' }],
  ['Trident', 'weapon', 4, { damage: '1d8', damageType: 'Piercing', range: '20/60 ft.', properties: ['Thrown', 'Versatile (1d10)'], mastery: 'Topple' }],
  ['Warhammer', 'weapon', 5, { damage: '1d8', damageType: 'Bludgeoning', properties: ['Versatile (1d10)'], mastery: 'Push' }],
  ['War Pick', 'weapon', 2, { damage: '1d8', damageType: 'Piercing', properties: ['Versatile (1d10)'], mastery: 'Sap' }],
  ['Whip', 'weapon', 2, { damage: '1d4', damageType: 'Slashing', properties: ['Finesse', 'Reach'], mastery: 'Slow' }],
  // Martial ranged weapons
  ['Hand Crossbow', 'weapon', 3, { damage: '1d6', damageType: 'Piercing', range: '30/120 ft.', properties: ['Ammunition', 'Light', 'Loading'], mastery: 'Vex' }],
  ['Heavy Crossbow', 'weapon', 18, { damage: '1d10', damageType: 'Piercing', range: '100/400 ft.', properties: ['Ammunition', 'Heavy', 'Loading', 'Two-Handed'], mastery: 'Push' }],
  ['Longbow', 'weapon', 2, { damage: '1d8', damageType: 'Piercing', range: '150/600 ft.', properties: ['Ammunition', 'Heavy', 'Two-Handed'], mastery: 'Slow' }],
  // Ammunition
  ['Arrows (20)', 'ammo', 1, { properties: ['Ammunition'] }],
  ['Bolts (20)', 'ammo', 1.5, { properties: ['Ammunition'] }],
  ['Quiver', 'gear', 1],
  // Armor and shields
  ['Leather Armor', 'armor', 13, { ac: 11, acDex: true }],
  ['Studded Leather Armor', 'armor', 13, { ac: 12, acDex: true }],
  ['Hide Armor', 'armor', 12, { ac: 12, acDex: true, acMaxDex: 2 }],
  ['Chain Shirt', 'armor', 20, { ac: 13, acDex: true, acMaxDex: 2 }],
  ['Scale Mail', 'armor', 45, { ac: 14, acDex: true, acMaxDex: 2, properties: ['Stealth Disadvantage'] }],
  ['Breastplate', 'armor', 20, { ac: 14, acDex: true, acMaxDex: 2 }],
  ['Half Plate Armor', 'armor', 40, { ac: 15, acDex: true, acMaxDex: 2, properties: ['Stealth Disadvantage'] }],
  ['Ring Mail', 'armor', 40, { ac: 14, acDex: false, properties: ['Stealth Disadvantage'] }],
  ['Chain Mail', 'armor', 55, { ac: 16, acDex: false, properties: ['Stealth Disadvantage', 'Strength 13'] }],
  ['Splint Armor', 'armor', 60, { ac: 17, acDex: false, properties: ['Stealth Disadvantage', 'Strength 15'] }],
  ['Plate Armor', 'armor', 65, { ac: 18, acDex: false, properties: ['Stealth Disadvantage', 'Strength 15'] }],
  ['Shield', 'shield', 6, { ac: 2, properties: ['Shield'] }],
  // Pugilist weapons (The Pugilist Class, third party)
  ['Brass Knuckles', 'weapon', 1, { damage: '1d4', damageType: 'Bludgeoning', properties: ['Light'], mastery: 'Push' }],
  ['Hand Claws', 'weapon', 2, { damage: '1d4', damageType: 'Slashing', properties: ['Finesse', 'Light'], mastery: 'Vex' }],
  ['Punch Knife', 'weapon', 3, { damage: '1d4', damageType: 'Piercing', mastery: 'Sap' }],
  // Packs (kept as one inventory item; the description lists the contents)
  ['Explorer\u2019s Pack', 'pack', 55, { description: 'Backpack, bedroll, mess kit, tinderbox, 10 torches, 10 days of Rations, waterskin, and 50 feet of rope.' }],
  ['Dungeoneer\u2019s Pack', 'pack', 61.5, { description: 'Backpack, crowbar, hammer, 10 pitons, 10 torches, tinderbox, 10 days of Rations, waterskin, and 50 feet of rope.' }],
  ['Priest\u2019s Pack', 'pack', 29, { description: 'Backpack, blanket, 10 candles, tinderbox, alms box, 2 blocks of incense, censer, vestments, 2 days of Rations, and waterskin.' }],
  ['Scholar\u2019s Pack', 'pack', 22, { description: 'Backpack, book of lore, ink bottle, ink pen, 10 sheets of parchment, little bag of sand, and small knife.' }],
  ['Burglar\u2019s Pack', 'pack', 42, { description: 'Backpack, ball bearings, string, bell, 5 candles, crowbar, hammer, 10 pitons, hooded lantern, 2 oil flasks, 5 days of Rations, tinderbox, waterskin, and 50 feet of rope.' }],
  ['Diplomat\u2019s Pack', 'pack', 39, { description: 'Chest, 2 cases for maps and scrolls, fine clothes, ink bottle, ink pen, lamp, 2 oil flasks, 5 sheets of paper, vial of perfume, sealing wax, and soap.' }],
  ['Entertainer\u2019s Pack', 'pack', 38, { description: 'Backpack, bedroll, costume, 5 candles, 5 days of Rations, waterskin, and a Disguise Kit.' }],
  // Tools, focuses, and other gear
  ["Calligrapher's Supplies", 'tool', 5],
  ["Thieves' Tools", 'tool', 1],
  ['Herbalism Kit', 'tool', 3],
  ['Disguise Kit', 'tool', 3],
  ['Holy Symbol', 'focus', 1, { description: 'A holy symbol of your faith, held or worn.' }],
  ['Druidic Focus', 'focus', 1, { description: 'A sprig of mistletoe, a wooden staff, or a yew wand.' }],
  ['Arcane Focus (Crystal)', 'focus', 1],
  ['Arcane Focus (Orb)', 'focus', 3],
  ['Arcane Focus (Quarterstaff)', 'focus', 4],
  ['Spellbook', 'gear', 3, { description: 'A leather-bound book of spells with 100 blank pages.' }],
  ['Robe', 'gear', 4],
  ['Lute', 'gear', 2],
  ['Book', 'gear', 5],
  ['Fine Clothes', 'gear', 6],
  ['Traveler\u2019s Clothes', 'gear', 4],
  ['Common Clothes', 'gear', 3],
  ['Costume', 'gear', 4],
  ['Bedroll', 'gear', 7],
  ['Mess Kit', 'gear', 1],
  ['Tinderbox', 'gear', 1],
  ['Torch', 'gear', 1],
  ['Rations (1 day)', 'gear', 2],
  ['Waterskin', 'gear', 5],
  ['Hempen Rope (50 feet)', 'gear', 10],
  ['Hooded Lantern', 'gear', 2],
  ['Oil (flask)', 'gear', 1],
  ['Pouch', 'gear', 1],
  ['Ink Bottle', 'gear', 0],
  ['Ink Pen', 'gear', 0],
  ['Parchment (5 sheets)', 'gear', 0],
  ['Crowbar', 'gear', 5],
  ['Hammer', 'gear', 3],
  ['Pitons (10)', 'gear', 5],
  ['Healer\u2019s Kit', 'gear', 3],
  ['Tent', 'gear', 20],
  ['Blanket', 'gear', 3],
  ['Carpenter\u2019s Tools', 'tool', 6],
  ['Artisan\u2019s Tools', 'tool', 5],
  ['Gaming Set', 'gear', 0],
  ['Musical Instrument', 'gear', 2, { description: 'A musical instrument of your choice (for example a lute, flute, or drum).' }],
  ['Mirror', 'gear', 0.5],
  ['Perfume', 'gear', 0],
  ['Iron Pot', 'gear', 10],
  ['Shovel', 'gear', 5],
  ['Manacles', 'gear', 6],
  ['Lamp', 'gear', 1],
]);

/** Look up the base version of an item; unknown names get safe defaults. */
export function resolveEquipmentItem(grant: EquipmentItemGrant): EquipmentItem {
  const base = BASE_EQUIPMENT[grant.name];
  const quantity = Math.max(1, Math.trunc(grant.quantity ?? 1));
  if (!base) {
    return { ...grant, quantity, weight: Math.max(0, Number(grant.weight) || 0), kind: grant.kind ?? 'gear' };
  }
  return { ...base, ...grant, quantity, weight: Math.max(0, Number(grant.weight ?? base.weight) || 0), kind: grant.kind ?? base.kind };
}

/** Names offered by the "Add Items" picker, sorted for display. */
export function baseEquipmentNames(): string[] {
  return Object.keys(BASE_EQUIPMENT).sort((a, b) => a.localeCompare(b));
}

/* -------------------------------------------------------------------------- */
/* Class starting equipment                                                   */
/* -------------------------------------------------------------------------- */

const g = (name: string, quantity = 1): EquipmentItemGrant => ({ name, quantity });

function pack(id: 'A' | 'B', label: string, gold: number, items: EquipmentItemGrant[] = []): EquipmentPack {
  return items.length === 0
    ? { id, label, items: [], gold, goldOnly: true }
    : { id, label, items, gold };
}

export const CLASS_EQUIPMENT: Record<Ruleset, Record<string, EquipmentPack[]>> = {
  '2024': {
    barbarian: [
      pack('A', 'Greataxe, 4 Handaxes, Explorer\u2019s Pack, and 15 GP', 15, [
        g('Greataxe'), g('Handaxe', 4), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '75 GP', 75),
    ],
    bard: [
      pack('A', 'Leather Armor, 2 Daggers, Lute, Entertainer\u2019s Pack, and 19 GP', 19, [
        g('Leather Armor'), g('Dagger', 2), g('Lute'), g('Entertainer\u2019s Pack'),
      ]),
      pack('B', '90 GP', 90),
    ],
    cleric: [
      pack('A', 'Chain Shirt, Shield, Mace, Holy Symbol, Priest\u2019s Pack, and 7 GP', 7, [
        g('Chain Shirt'), g('Shield'), g('Mace'), g('Holy Symbol'), g('Priest\u2019s Pack'),
      ]),
      pack('B', '110 GP', 110),
    ],
    druid: [
      pack('A', 'Leather Armor, Shield, Sickle, Druidic Focus, Explorer\u2019s Pack, Herbalism Kit, and 9 GP', 9, [
        g('Leather Armor'), g('Shield'), g('Sickle'), g('Druidic Focus'), g('Explorer\u2019s Pack'), g('Herbalism Kit'),
      ]),
      pack('B', '50 GP', 50),
    ],
    fighter: [
      pack('A', 'Chain Mail, Greatsword, Flail, 8 Javelins, Dungeoneer\u2019s Pack, and 4 GP', 4, [
        g('Chain Mail'), g('Greatsword'), g('Flail'), g('Javelin', 8), g('Dungeoneer\u2019s Pack'),
      ]),
      pack('B', '155 GP', 155),
    ],
    monk: [
      pack('A', 'Spear, 5 Daggers, Calligrapher\u2019s Supplies, Explorer\u2019s Pack, and 11 GP', 11, [
        g('Spear'), g('Dagger', 5), g("Calligrapher's Supplies"), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '50 GP', 50),
    ],
    paladin: [
      pack('A', 'Chain Mail, Shield, Longsword, 6 Javelins, Holy Symbol, Priest\u2019s Pack, and 9 GP', 9, [
        g('Chain Mail'), g('Shield'), g('Longsword'), g('Javelin', 6), g('Holy Symbol'), g('Priest\u2019s Pack'),
      ]),
      pack('B', '150 GP', 150),
    ],
    ranger: [
      pack('A', 'Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Druidic Focus, Explorer\u2019s Pack, and 7 GP', 7, [
        g('Studded Leather Armor'), g('Scimitar'), g('Shortsword'), g('Longbow'), g('Arrows (20)'), g('Quiver'), g('Druidic Focus'), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '150 GP', 150),
    ],
    rogue: [
      pack('A', 'Leather Armor, 2 Daggers, Shortsword, Shortbow, 20 Arrows, Quiver, Thieves\u2019 Tools, Burglar\u2019s Pack, and 8 GP', 8, [
        g('Leather Armor'), g('Dagger', 2), g('Shortsword'), g('Shortbow'), g('Arrows (20)'), g('Quiver'), g("Thieves' Tools"), g('Burglar\u2019s Pack'),
      ]),
      pack('B', '100 GP', 100),
    ],
    sorcerer: [
      pack('A', 'Spear, 2 Daggers, Arcane Focus (Crystal), Dungeoneer\u2019s Pack, and 28 GP', 28, [
        g('Spear'), g('Dagger', 2), g('Arcane Focus (Crystal)'), g('Dungeoneer\u2019s Pack'),
      ]),
      pack('B', '50 GP', 50),
    ],
    warlock: [
      pack('A', 'Leather Armor, Sickle, 2 Daggers, Arcane Focus (Orb), Book, Scholar\u2019s Pack, and 12 GP', 12, [
        g('Leather Armor'), g('Sickle'), g('Dagger', 2), g('Arcane Focus (Orb)'), g('Book'), g('Scholar\u2019s Pack'),
      ]),
      pack('B', '100 GP', 100),
    ],
    wizard: [
      pack('A', '2 Daggers, Arcane Focus (Quarterstaff), Robe, Spellbook, Scholar\u2019s Pack, and 5 GP', 5, [
        g('Dagger', 2), g('Arcane Focus (Quarterstaff)'), g('Robe'), g('Spellbook'), g('Scholar\u2019s Pack'),
      ]),
      pack('B', '55 GP', 55),
    ],
    pugilist: [
      pack('A', 'Club, Handaxe, Gaming Set, Dungeoneer\u2019s Pack, and 31 GP', 31, [
        g('Club'), g('Handaxe'), g('Gaming Set'), g('Dungeoneer\u2019s Pack'),
      ]),
      pack('B', '50 GP', 50),
    ],
  },
  '2014': {
    barbarian: [
      pack('A', 'Greataxe, 4 Handaxes, Explorer\u2019s Pack, and 15 GP', 15, [
        g('Greataxe'), g('Handaxe', 4), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '75 GP', 75),
    ],
    bard: [
      pack('A', 'Leather Armor, Dagger, Lute, Entertainer\u2019s Pack, and 15 GP', 15, [
        g('Leather Armor'), g('Dagger'), g('Lute'), g('Entertainer\u2019s Pack'),
      ]),
      pack('B', '90 GP', 90),
    ],
    cleric: [
      pack('A', 'Scale Mail, Shield, Mace, Holy Symbol, Priest\u2019s Pack, and 15 GP', 15, [
        g('Scale Mail'), g('Shield'), g('Mace'), g('Holy Symbol'), g('Priest\u2019s Pack'),
      ]),
      pack('B', '120 GP', 120),
    ],
    druid: [
      pack('A', 'Leather Armor, Shield, Scimitar, Druidic Focus, Explorer\u2019s Pack, and 10 GP', 10, [
        g('Leather Armor'), g('Shield'), g('Scimitar'), g('Druidic Focus'), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '50 GP', 50),
    ],
    fighter: [
      pack('A', 'Chain Mail, Longsword, Shield, Light Crossbow, 20 Bolts, Dungeoneer\u2019s Pack, and 10 GP', 10, [
        g('Chain Mail'), g('Longsword'), g('Shield'), g('Light Crossbow'), g('Bolts (20)'), g('Dungeoneer\u2019s Pack'),
      ]),
      pack('B', '150 GP', 150),
    ],
    monk: [
      pack('A', 'Shortsword, 10 Darts, Explorer\u2019s Pack, and 5 GP', 5, [
        g('Shortsword'), g('Dart', 10), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '50 GP', 50),
    ],
    paladin: [
      pack('A', 'Chain Mail, Longsword, Shield, Holy Symbol, Priest\u2019s Pack, and 10 GP', 10, [
        g('Chain Mail'), g('Longsword'), g('Shield'), g('Holy Symbol'), g('Priest\u2019s Pack'),
      ]),
      pack('B', '150 GP', 150),
    ],
    ranger: [
      pack('A', 'Scale Mail, Shortsword, Shortbow, 20 Arrows, Quiver, Explorer\u2019s Pack, and 10 GP', 10, [
        g('Scale Mail'), g('Shortsword'), g('Shortbow'), g('Arrows (20)'), g('Quiver'), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '125 GP', 125),
    ],
    rogue: [
      pack('A', 'Leather Armor, Shortsword, Shortbow, 20 Arrows, Quiver, Thieves\u2019 Tools, Burglar\u2019s Pack, and 10 GP', 10, [
        g('Leather Armor'), g('Shortsword'), g('Shortbow'), g('Arrows (20)'), g('Quiver'), g("Thieves' Tools"), g('Burglar\u2019s Pack'),
      ]),
      pack('B', '100 GP', 100),
    ],
    sorcerer: [
      pack('A', 'Spear, 2 Daggers, Arcane Focus (Crystal), Explorer\u2019s Pack, and 15 GP', 15, [
        g('Spear'), g('Dagger', 2), g('Arcane Focus (Crystal)'), g('Explorer\u2019s Pack'),
      ]),
      pack('B', '75 GP', 75),
    ],
    warlock: [
      pack('A', 'Leather Armor, Sickle, 2 Daggers, Arcane Focus (Orb), Scholar\u2019s Pack, and 10 GP', 10, [
        g('Leather Armor'), g('Sickle'), g('Dagger', 2), g('Arcane Focus (Orb)'), g('Scholar\u2019s Pack'),
      ]),
      pack('B', '100 GP', 100),
    ],
    wizard: [
      pack('A', 'Quarterstaff, Arcane Focus (Crystal), Spellbook, Scholar\u2019s Pack, and 10 GP', 10, [
        g('Quarterstaff'), g('Arcane Focus (Crystal)'), g('Spellbook'), g('Scholar\u2019s Pack'),
      ]),
      pack('B', '75 GP', 75),
    ],
  },
};

/** Starting packs for one class and ruleset. Returns an empty list for unknown classes. */
export function equipmentForClass(ruleset: Ruleset, classSlug: string, className = ''): ClassEquipment {
  const packs = CLASS_EQUIPMENT[ruleset]?.[classSlug] ?? [];
  return { ruleset, classSlug, className, packs };
}
