import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_CLASS_SLUGS,
  getBackgrounds,
  getBackgroundBySlug,
  getClasses,
  getClassBySlug,
  getEquipmentByClass,
  getSpecies,
  getSpeciesBySlug,
} from '../src/lib/dnd/catalogService';
import { assetSrc, CLASS_ASSETS, expectedAssetPath, SPECIES_ASSETS } from '../src/data/dnd/assets';
import { CLASSES_2024 } from '../src/data/dnd/classes/phb2024';
import { CLASSES_2014 } from '../src/data/dnd/classes/phb2014';
import { BACKGROUNDS_2024, customBackground } from '../src/data/dnd/backgrounds/phb2024';
import { BACKGROUNDS_2014 } from '../src/data/dnd/backgrounds/phb2014';
import { SPECIES_2024 } from '../src/data/dnd/species/phb2024';
import { XGE_FEATS_2014, XGE_FEATS_2024 } from '../src/data/dnd/feats/xge';
import { PHB_FEATS_2014, PHB_FEATS_2024 } from '../src/data/dnd/feats/phb';
import {
  abilityBreakdown,
  availableClassFeatures,
  availableFeats,
  backgroundAbilityBonuses,
  backgroundTraits,
  blankDraft,
  buildCharacterFromDraft,
  choiceIsComplete,
  classTotalLevel,
  draftFromCharacter,
  draftInventoryItems,
  draftIssues,
  expandedRulesEnabled,
  featKey,
  filterExpandedTrait,
  firstIncompleteStep,
  isDraftComplete,
  loadDraftCatalog,
  normalizeDraft,
  pointBuyCost,
  pointBuyRemaining,
  recommendedEquipmentCoins,
  roll4d6DropLowest,
  selectedFeats,
  speciesAbilityBonuses,
  spellGrantSpecs,
  usesFromText,
} from '../src/lib/builder/logic';
import { spellEntryForName, spellFromLibrary, spellPickerEntries } from '../src/lib/builder/spells';
import { normalizeLibraryList } from '../src/lib/spell-library';
import phbSpellsJson from '../src/data/phb-spells.json';
import xgeSpellsJson from '../src/data/xge-spells.json';
import { backgroundGrantsFor } from '../src/lib/backgroundGrants';
import { armorClassFor, blankCharacter, normalizeCharacter, syncArmorClass } from '../src/lib/dnd';
import type { BuilderDraft } from '../src/lib/builder/types';
import type { AbilityKey } from '../src/lib/types';

const NOW = new Date('2026-01-02T03:04:05.000Z');
const SPECIES_2024_DWARF = SPECIES_2024.find((entry) => entry.slug === 'dwarf')!;
const SOLDIER_2024 = BACKGROUNDS_2024.find((entry) => entry.slug === 'soldier')!;

function sequence(values: number[]): (maxExclusive: number) => number {
  let index = 0;
  return (maxExclusive) => {
    const value = values[index % values.length];
    index += 1;
    return value % maxExclusive;
  };
}

function completeDwarfFighter2024(): BuilderDraft {
  const draft = blankDraft('2024');
  draft.name = 'Brom Ironfist';
  draft.speciesSlug = 'dwarf';
  draft.backgroundSlug = 'soldier';
  draft.classSlug = 'fighter';
  draft.choices = {
    'species:languages': ['Elvish', 'Giant'],
    'class:skill-proficiencies': ['athletics', 'perception'],
    'class:fighting-style': ['Defense'],
    'class:weapon-mastery': ['Greatsword', 'Flail', 'Longsword'],
  };
  draft.backgroundAsiMode = '+2/+1';
  draft.backgroundAsiPlus2 = 'str';
  draft.backgroundAsiPlus1 = ['con'];
  draft.abilityMethod = 'point-buy';
  draft.abilityBase = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
  draft.classLevel = 1;
  draft.details.alignment = 'Lawful Good';
  draft.details.lifestyle = 'Modest';
  draft.details.eyes = 'Hazel';
  draft.details.skin = 'Weathered';
  draft.details.hair = 'Black';
  draft.details.personality = 'Stubborn but loyal.';
  draft.details.notes = 'Owes a debt to the temple.';
  draft.details.allies = 'Order of the Silver Anvil';
  draft.avatarBase64 = 'data:image/webp;base64,AAAA';
  draft.equipment.classPack = 'A';
  draft.equipment.backgroundMode = 'equipment';
  draft.equipment.otherPossessions = 'A cracked holy symbol from home.';
  // Fighter pack A 4 GP + Soldier background 14 GP.
  draft.equipment.coins = { cp: 0, sp: 0, ep: 0, gp: 18, pp: 0 };
  return draft;
}

function completeHillDwarfCleric2014(): BuilderDraft {
  const draft = blankDraft('2014');
  draft.name = 'Hilda Stoneheart';
  draft.speciesSlug = 'dwarf';
  draft.backgroundSlug = 'acolyte';
  draft.classSlug = 'cleric';
  draft.choices = {
    'species:subrace': ['Hill Dwarf'],
    'species:tool-proficiency': ["Smith's Tools"],
    'background:skill-proficiencies': ['insight', 'religion'],
    'background:languages': ['Elvish', 'Giant'],
    'class:skill-proficiencies': ['history', 'medicine'],
    'class:divine-domain': ['Life'],
  };
  draft.classLevel = 1;
  draft.abilityArray = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
  draft.equipment.classPack = 'A';
  // Cleric pack A 15 GP + Acolyte 15 GP.
  draft.equipment.coins = { cp: 0, sp: 0, ep: 0, gp: 30, pp: 0 };
  return draft;
}

/* -------------------------------------------------------------------------- */
/* Catalog service + data integrity                                           */
/* -------------------------------------------------------------------------- */

test('catalog service serves both rulesets from the local dataset', async () => {
  const species2024 = await getSpecies({ ruleset: '2024' });
  const species2014 = await getSpecies({ ruleset: '2014' });
  assert.equal(species2024.length, 10);
  assert.equal(species2014.length, 9);
  assert.equal((await getSpecies({ ruleset: 'all' })).length, 19);
  assert.deepEqual(
    species2024.map((entry) => entry.slug),
    ['aasimar', 'dragonborn', 'dwarf', 'elf', 'gnome', 'goliath', 'halfling', 'human', 'orc', 'tiefling'],
  );
  assert.equal((await getSpecies({ ruleset: 'all', q: 'DRAGON' })).length, 2);
  assert.equal((await getSpecies({ ruleset: '2014', q: 'elf' })).every((entry) => entry.ruleset === '2014'), true);
  assert.equal((await getSpeciesBySlug('dwarf', '2014'))?.ruleset, '2014');
  assert.equal((await getSpeciesBySlug('aasimar', '2014')), null);
  assert.equal(await getSpeciesBySlug('not-a-species', 'all'), null);

  const classes2024 = await getClasses({ ruleset: '2024' });
  const classes2014 = await getClasses({ ruleset: '2014' });
  assert.deepEqual(classes2024.map((entry) => entry.slug).sort(), [...CORE_CLASS_SLUGS, 'pugilist'].sort());
  assert.deepEqual(classes2014.map((entry) => entry.slug).sort(), [...CORE_CLASS_SLUGS].sort());
  assert.equal((await getClassBySlug('wizard', '2024'))?.hitDie, 6);
  assert.equal((await getClassBySlug('wizard', '2014'))?.ruleset, '2014');
  assert.equal(await getClassBySlug('artificer', 'all'), null);

  const backgrounds2024 = await getBackgrounds({ ruleset: '2024' });
  const backgrounds2014 = await getBackgrounds({ ruleset: '2014' });
  assert.equal(backgrounds2024.filter((entry) => !entry.custom).length, 16);
  assert.equal(backgrounds2014.filter((entry) => !entry.custom).length, 13);
  assert.equal(backgrounds2024.some((entry) => entry.slug === 'custom' && entry.ruleset === '2024'), true);
  assert.equal(backgrounds2014.some((entry) => entry.slug === 'custom' && entry.ruleset === '2014'), true);
  // Custom Background sits at the end of each edition.
  assert.equal((await getBackgrounds({ ruleset: '2024' })).at(-1)?.custom, true);
  assert.equal((await getBackgroundBySlug('custom', '2014'))?.custom, true);
  assert.equal((await getBackgroundBySlug('sage', '2014'))?.name, 'Sage');
  assert.equal((await getBackgrounds({ ruleset: 'all', q: 'sage' })).length, 2);
});

test('class catalog data is well formed for every entry', () => {
  for (const klass of [...CLASSES_2024, ...CLASSES_2014]) {
    assert.ok(klass.tagline.length > 0, `${klass.slug} ${klass.ruleset} tagline`);
    assert.ok(klass.hitDie >= 6 && klass.hitDie <= 12, `${klass.slug} hit die`);
    assert.ok(klass.savingThrows.length === 2, `${klass.slug} saving throws`);
    assert.ok(klass.features.some((feature) => (feature.level ?? 1) === 1), `${klass.slug} ${klass.ruleset} has level 1 features`);
    const skills = klass.features.find((feature) => feature.id === 'skill-proficiencies');
    assert.ok(skills?.choice && skills.choice.required && (skills.choice.count ?? 0) >= 2, `${klass.slug} ${klass.ruleset} skill choice`);
    for (const feature of klass.features) {
      assert.ok(feature.id && feature.name && feature.description, `${klass.slug} ${feature.id}`);
      if (feature.choice) {
        assert.ok((feature.choice.options ?? []).length > 0, `${klass.slug} ${feature.id} choice needs options`);
        if (feature.choice.kind === 'multi') assert.ok((feature.choice.count ?? 0) >= 1, `${klass.slug} ${feature.id} count`);
      }
    }
  }
  // PHB 2014 classes have no Weapon Mastery feature; PHB 2024 martial classes do.
  assert.equal(CLASSES_2014.some((klass) => klass.features.some((feature) => feature.id === 'weapon-mastery')), false);
  assert.equal(CLASSES_2024.find((klass) => klass.slug === 'fighter')?.features.some((feature) => feature.id === 'weapon-mastery'), true);
});

test('background catalog data is well formed for every entry', () => {
  for (const background of [...BACKGROUNDS_2024, ...BACKGROUNDS_2014]) {
    assert.ok(background.summary.length > 0);
    if (background.ruleset === '2024') {
      assert.equal(background.abilityScores?.length, 3, `${background.slug} has three ability options`);
      assert.ok(background.originFeat?.name, `${background.slug} origin feat`);
      assert.equal(background.skills?.length, 2, `${background.slug} fixed skills`);
      assert.ok(background.toolProficiency, `${background.slug} tool`);
      assert.equal(background.goldAlternative, 50, `${background.slug} gold alternative`);
      assert.ok((background.equipment ?? []).length > 0, `${background.slug} gear`);
    } else {
      assert.equal(background.skillChoices?.count, 2, `${background.slug} skill choices`);
      assert.ok(background.feature?.name, `${background.slug} feature`);
    }
  }
  const custom = customBackground('2024');
  assert.equal(custom.custom, true);
  assert.equal(custom.abilityScores?.length, 6);
  assert.equal(custom.skillChoices?.count, 2);
  assert.equal(backgroundTraits(custom).some((trait) => trait.id === 'tool-proficiencies'), true);
});

test('starting equipment endpoint data returns (A) gear and (B) gold for every core class', async () => {
  for (const ruleset of ['2014', '2024'] as const) {
    for (const slug of CORE_CLASS_SLUGS) {
      const result = await getEquipmentByClass(slug, ruleset);
      assert.ok(result, `${ruleset} ${slug} equipment`);
      assert.equal(result?.packs.length, 2, `${ruleset} ${slug} pack count`);
      const [packA, packB] = result!.packs;
      assert.equal(packA.id, 'A');
      assert.equal(packA.goldOnly, undefined);
      assert.ok(packA.items.length >= 2, `${ruleset} ${slug} pack A items`);
      assert.ok(packA.label.length > 10, `${ruleset} ${slug} pack A label`);
      assert.equal(packB.id, 'B');
      assert.equal(packB.goldOnly, true);
      assert.ok((packB.gold ?? 0) > 0, `${ruleset} ${slug} pack B gold`);
    }
  }
  const barbarian = await getEquipmentByClass('barbarian', '2024');
  assert.equal(barbarian?.packs[0].label, 'Greataxe, 4 Handaxes, Explorer\u2019s Pack, and 15 GP');
  assert.equal(barbarian?.packs[0].gold, 15);
  assert.equal(barbarian?.packs[1].label, '75 GP');
  assert.equal(await getEquipmentByClass('not-a-class', '2024'), null);
});

test('asset manifest exposes no image paths until files exist, but keeps expected paths', () => {
  assert.equal(SPECIES_ASSETS.dragonborn.portrait, null);
  assert.equal(SPECIES_ASSETS.dragonborn.logo, null);
  assert.equal(SPECIES_ASSETS.dragonborn.expectedPortraitPath, '/images/species/dragonborn.webp');
  assert.equal(SPECIES_ASSETS.dragonborn.expectedLogoPath, '/images/species/logos/dragonborn.webp');
  assert.equal(CLASS_ASSETS.barbarian.logo, null);
  assert.equal(CLASS_ASSETS.barbarian.expectedLogoPath, '/images/classes/barbarian.webp');
  for (const slug of ['aasimar', 'dwarf', 'human', 'tiefling']) assert.ok(SPECIES_ASSETS[slug], `species asset ${slug}`);
  for (const slug of CORE_CLASS_SLUGS) assert.ok(CLASS_ASSETS[slug], `class asset ${slug}`);
  assert.equal(assetSrc('species-portrait', 'dragonborn'), null);
  assert.equal(assetSrc('species-logo', 'dwarf'), null);
  assert.equal(assetSrc('class-logo', 'wizard'), null);
  assert.equal(assetSrc('class-logo', 'unknown'), null);
  assert.equal(expectedAssetPath('species-portrait', 'elf'), '/images/species/elf.webp');
});

/* -------------------------------------------------------------------------- */
/* Abilities                                                                  */
/* -------------------------------------------------------------------------- */

test('point buy uses the standard cost table and a 27 point budget', () => {
  const expected: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
  for (const [score, cost] of Object.entries(expected)) assert.equal(pointBuyCost(Number(score)), cost);
  assert.equal(pointBuyCost(7), null);
  assert.equal(pointBuyCost(16), null);
  assert.equal(pointBuyCost(12.5), null);
  assert.equal(pointBuyRemaining({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 }), 0);
  assert.equal(pointBuyRemaining({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }), 0);
  assert.equal(pointBuyRemaining({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }), 27);
  assert.equal(pointBuyRemaining({ str: 15, dex: 15, con: 15, int: 15, wis: 8, cha: 8 }), -9);
});

test('ability breakdown applies 2024 background increases (+2/+1 and +1/+1/+1)', () => {
  const acolyte = BACKGROUNDS_2024.find((entry) => entry.slug === 'acolyte')!;
  const species = null;
  const draft = blankDraft('2024');
  draft.abilityMethod = 'point-buy';
  draft.abilityBase = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
  draft.backgroundAsiMode = '+2/+1';
  draft.backgroundAsiPlus2 = 'int';
  draft.backgroundAsiPlus1 = ['wis'];

  const rows = abilityBreakdown(draft, species, acolyte);
  assert.equal(rows.str.total, 15);
  assert.equal(rows.int.total, 12);
  assert.equal(rows.wis.total, 13);
  assert.equal(rows.wis.modifier, 1);
  assert.equal(rows.cha.modifier, -1);

  draft.backgroundAsiMode = '+1/+1/+1';
  const even = abilityBreakdown(draft, species, acolyte);
  assert.equal(even.int.total, 11);
  assert.equal(even.wis.total, 13);
  assert.equal(even.cha.total, 9);
  assert.equal(even.str.total, 15);

  // +1 cannot reuse the +2 ability.
  draft.backgroundAsiMode = '+2/+1';
  draft.backgroundAsiPlus2 = 'int';
  draft.backgroundAsiPlus1 = ['int'];
  assert.deepEqual(backgroundAbilityBonuses(draft, acolyte), { int: 2 });

  // An ability outside the background list is ignored.
  draft.backgroundAsiPlus2 = 'str';
  draft.backgroundAsiPlus1 = ['wis'];
  assert.deepEqual(backgroundAbilityBonuses(draft, acolyte), { wis: 1 });

  // 2014 backgrounds never grant ability increases.
  const sage = BACKGROUNDS_2014.find((entry) => entry.slug === 'sage')!;
  draft.backgroundAsiPlus2 = 'int';
  assert.deepEqual(backgroundAbilityBonuses(draft, sage), {});
});

test('ability breakdown applies 2014 species increases including subrace and Half-Elf picks', () => {
  const hillDwarf = blankDraft('2014');
  hillDwarf.speciesSlug = 'dwarf';
  hillDwarf.choices = { 'species:subrace': ['Hill Dwarf'] };
  // Resolve synchronously through the catalog module loaded above.
  return getSpeciesBySlug('dwarf', '2014').then((species) => {
    const bonus = speciesAbilityBonuses(hillDwarf, species);
    assert.deepEqual(bonus, { con: 2, wis: 1 });
    const mountain = { ...hillDwarf, choices: { 'species:subrace': ['Mountain Dwarf'] } };
    assert.deepEqual(speciesAbilityBonuses(mountain, species), { con: 2, str: 2 });

    return getSpeciesBySlug('half-elf', '2014').then((halfElf) => {
      const draft = blankDraft('2014');
      draft.choices = { 'species:ability-score-increase': ['dex', 'wis'] };
      assert.deepEqual(speciesAbilityBonuses(draft, halfElf), { cha: 2, dex: 1, wis: 1 });
      draft.choices = { 'species:ability-score-increase': ['dex', 'dex'] };
      assert.deepEqual(speciesAbilityBonuses(draft, halfElf), { cha: 2, dex: 2 });

      return getSpeciesBySlug('human', '2014').then((human) => {
        const humanDraft = blankDraft('2014');
        assert.deepEqual(speciesAbilityBonuses(humanDraft, human), { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 });
        // 2024 species have no fixed ability scores.
        return getSpeciesBySlug('dwarf', '2024').then((dwarf2024) => {
          const draft2024 = blankDraft('2024');
          assert.deepEqual(speciesAbilityBonuses(draft2024, dwarf2024), {});
        });
      });
    });
  });
});

test('standard array, other modifiers, and non-zero override scores feed the final total', () => {
  const draft = blankDraft('2024');
  // The Standard Array starts unassigned: no ability gets a value before the player picks one.
  assert.deepEqual(draft.abilityArray, { str: null, dex: null, con: null, int: null, wis: null, cha: null });
  assert.deepEqual(draft.abilityOverride, { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, 'Override starts at 0');
  assert.equal(abilityBreakdown(draft, null, null).str.total, null, 'unassigned abilities have no total');
  draft.abilityArray = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
  draft.abilityOther = { str: 1, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  draft.abilityOverride = { str: 0, dex: 0, con: 18, int: 0, wis: 0, cha: 3 };
  const rows = abilityBreakdown(draft, null, null);
  assert.equal(rows.str.override, 0, '0 means no override: the computed total is used');
  assert.equal(rows.str.total, 16);
  assert.equal(rows.str.modifier, 3);
  assert.equal(rows.con.total, 18);
  assert.equal(rows.con.base, 13);
  assert.equal(rows.cha.total, 3);
  assert.equal(rows.cha.modifier, -4);
});

test('roll 4d6 drop lowest removes one lowest die and uses the random source', () => {
  // 4d6 faces are 0..5, so +1 gives 1..6: [3, 6, 2, 5] -> drop 2 -> 14.
  assert.equal(roll4d6DropLowest(sequence([2, 5, 1, 4])), 14);
  assert.equal(roll4d6DropLowest(sequence([0, 0, 0, 0])), 3);
  assert.equal(roll4d6DropLowest(sequence([5, 5, 5, 5])), 18);
  assert.equal(roll4d6DropLowest(sequence([5, 5, 2, 1])), 15);
});

/* -------------------------------------------------------------------------- */
/* Validation                                                                 */
/* -------------------------------------------------------------------------- */

test('a blank draft lists missing required items in the right steps', () => {
  const draft = blankDraft('2024');
  const issues = draftIssues(draft, { species: null, background: null, klass: null, equipment: null });
  assert.equal(issues.species.length, 1);
  assert.match(issues.species[0], /Choose a species/i);
  assert.ok(issues.background.some((issue) => /character name/i.test(issue)));
  assert.ok(issues.background.some((issue) => /Choose a background/i.test(issue)));
  assert.equal(issues.class.length, 1);
  assert.equal(issues.abilities.length, 0, 'the default standard array is already valid');
  assert.equal(issues.equipment.length, 1);
  assert.equal(firstIncompleteStep(issues), 'species');
  assert.equal(isDraftComplete(issues), false);
});

test('choice completeness requires the full count and flags missing picks by step', () => {
  const draft = completeDwarfFighter2024();
  const catalog = {
    species: SPECIES_2024_DWARF,
    background: SOLDIER_2024,
    klass: CLASSES_2024.find((entry) => entry.slug === 'fighter')!,
    equipment: null,
  };
  const clean = draftIssues(draft, catalog);
  assert.deepEqual(clean.species, []);
  assert.deepEqual(clean.background, []);
  assert.deepEqual(clean.class, []);
  assert.deepEqual(clean.abilities, []);
  assert.deepEqual(clean.equipment, []);
  assert.equal(isDraftComplete(clean), true);
  assert.equal(firstIncompleteStep(clean), null);

  // Two languages are required for a 2024 species.
  draft.choices['species:languages'] = ['Elvish'];
  const languageChoice = catalog.species.traits.find((trait) => trait.id === 'languages')?.choice;
  assert.equal(choiceIsComplete(languageChoice, ['Elvish']), false);
  assert.equal(choiceIsComplete(languageChoice, ['Elvish', 'Giant']), true);
  assert.equal(choiceIsComplete(languageChoice, ['Elvish', 'Giant', 'Orc']), true);
  assert.equal(draftIssues(draft, catalog).species.length, 1);
  draft.choices['species:languages'] = ['Elvish', 'Elvish'];
  assert.equal(draftIssues(draft, catalog).species.length, 1, 'duplicate picks do not count twice');
  draft.choices['species:languages'] = ['Elvish', 'Giant'];

  // Weapon Mastery needs all three picks.
  draft.choices['class:weapon-mastery'] = ['Greatsword'];
  assert.match(draftIssues(draft, catalog).class.join(' '), /Weapon Mastery: pick 2 more/i);
  draft.choices['class:weapon-mastery'] = ['Greatsword', 'Flail', 'Longsword'];

  // +1 cannot repeat the +2 ability.
  draft.backgroundAsiPlus2 = 'str';
  draft.backgroundAsiPlus1 = ['str'];
  assert.match(draftIssues(draft, catalog).background.join(' '), /\+1 ability/i);
  draft.backgroundAsiPlus1 = ['con'];

  // Character name is required.
  draft.name = '   ';
  assert.match(draftIssues(draft, catalog).background.join(' '), /character name/i);
});

test('draftIssues validates each ability method', () => {
  const draft = completeDwarfFighter2024();
  const base = {
    species: SPECIES_2024_DWARF,
    background: BACKGROUNDS_2024.find((entry) => entry.slug === 'acolyte')!,
    klass: CLASSES_2024.find((entry) => entry.slug === 'fighter')!,
    equipment: null,
  };
  // Point buy cannot spend more than 27 points; unspent points are allowed.
  draft.abilityBase = { str: 15, dex: 13, con: 14, int: 10, wis: 10, cha: 8 };
  assert.deepEqual(draftIssues(draft, base).abilities, [], 'unspent points do not block the sheet');
  draft.abilityBase = { str: 15, dex: 15, con: 15, int: 15, wis: 8, cha: 8 };
  assert.match(draftIssues(draft, base).abilities.join(' '), /at most 27 points/i);
  draft.abilityBase = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
  assert.deepEqual(draftIssues(draft, base).abilities, []);
  draft.abilityBase = { ...draft.abilityBase, str: 16 };
  assert.match(draftIssues(draft, base).abilities.join(' '), /between 8 and 15/i);

  // Manual scores must stay 1..20.
  draft.abilityMethod = 'manual';
  draft.abilityBase = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
  assert.deepEqual(draftIssues(draft, base).abilities, []);
  draft.abilityBase = { ...draft.abilityBase, cha: 21 };
  assert.match(draftIssues(draft, base).abilities.join(' '), /between 1 and 20/i);

  // Standard Array allows unassigned values, but no value may be used twice.
  draft.abilityMethod = 'standard-array';
  assert.deepEqual(draftIssues(draft, base).abilities, []);
  draft.abilityArray = { str: null, dex: null, con: null, int: null, wis: null, cha: null };
  assert.deepEqual(draftIssues(draft, base).abilities, [], 'unassigned standard array does not block the sheet');
  draft.abilityArray = { str: 15, dex: 15, con: 13, int: 12, wis: 10, cha: 8 };
  assert.match(draftIssues(draft, base).abilities.join(' '), /Standard Array/i);
});

/* -------------------------------------------------------------------------- */
/* Draft normalization + mapping                                              */
/* -------------------------------------------------------------------------- */

test('normalizeDraft falls back safely and draftFromCharacter resumes saved state', async () => {
  const safe = normalizeDraft(null);
  assert.equal(safe.ruleset, '2024');
  assert.equal(safe.step, 0);
  assert.equal(safe.equipment.classPack, null);
  assert.deepEqual(safe.choices, {});

  const cleaned = normalizeDraft({
    version: 2,
    ruleset: '2014',
    step: 99,
    classLevel: 50,
    name: 'X'.repeat(500),
    abilityMethod: 'point-buy',
    abilityBase: { str: 99, dex: 'abc', con: 14 },
    abilityOverride: { con: 25, cha: '' },
    builderUnknown: true,
    choices: { 'class:skills': ['a', 7, 'b'] },
    avatarBase64: 'https://example.com/x.png',
    equipment: { classPack: 'Z', items: [{ name: 'Rope', quantity: 2, weight: 10 }, { name: '' }] },
  });
  assert.equal(cleaned.ruleset, '2014');
  assert.equal(cleaned.step, 5);
  assert.equal(cleaned.classLevel, 20);
  assert.equal(cleaned.name.length, 120);
  assert.equal(cleaned.abilityBase.str, 20);
  assert.equal(cleaned.abilityBase.dex, 14);
  assert.equal(cleaned.abilityBase.con, 14);
  assert.deepEqual(cleaned.abilityOverride, { str: 0, dex: 0, con: 25, int: 0, wis: 0, cha: 0 });
  const legacy = normalizeDraft({ version: 1, abilityOverride: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } });
  assert.deepEqual(
    legacy.abilityOverride,
    { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    'old auto-filled overrides are cleared once',
  );
  assert.equal(cleaned.avatarBase64, null);
  assert.equal(cleaned.equipment.classPack, null);
  assert.equal(cleaned.equipment.items.length, 1);
  assert.equal(cleaned.equipment.items[0].quantity, 2);
  assert.deepEqual(cleaned.choices['class:skills'], ['a', '7', 'b']);

  const character = blankCharacter();
  character.name = 'Old Name';
  character.id = 'fixed-id';
  const draft = await draftFromCharacter(character);
  assert.equal(draft.name, 'Old Name');
  character.name = 'Unnamed Adventurer';
  assert.equal((await draftFromCharacter(character)).name, '', 'the default placeholder name is not copied');

  character.builder_state = { ...completeDwarfFighter2024(), step: 3 };
  const resumed = await draftFromCharacter(character);
  assert.equal(resumed.name, 'Brom Ironfist');
  assert.equal(resumed.step, 3);
  assert.equal(resumed.choices['class:weapon-mastery'].length, 3);
});

test('2024 draft maps to a complete Dwarf Fighter sheet through one door', async () => {
  const draft = completeDwarfFighter2024();
  const [species, background, klass, equipment] = await Promise.all([
    getSpeciesBySlug('dwarf', '2024'),
    getBackgroundBySlug('soldier', '2024'),
    getClassBySlug('fighter', '2024'),
    getEquipmentByClass('fighter', '2024'),
  ]);
  const catalog = { species, background, klass, equipment };
  const issues = draftIssues(draft, catalog);
  assert.deepEqual(issues.species, []);
  assert.deepEqual(issues.background, []);
  assert.deepEqual(issues.class, []);
  assert.deepEqual(issues.abilities, []);
  assert.deepEqual(issues.equipment, []);
  assert.equal(isDraftComplete(issues), true);

  const base = blankCharacter();
  base.id = 'keep-id';
  base.share_token = 'keep-token';
  base.share_enabled = true;
  base.created_at = '2020-01-01T00:00:00.000Z';
  const character = buildCharacterFromDraft(base, draft, catalog, NOW);

  assert.equal(character.id, 'keep-id');
  assert.equal(character.share_token, 'keep-token');
  assert.equal(character.share_enabled, true);
  assert.equal(character.created_at, '2020-01-01T00:00:00.000Z');
  assert.equal(character.updated_at, NOW.toISOString());
  assert.equal(character.name, 'Brom Ironfist');
  assert.equal(character.species, 'Dwarf');
  assert.equal(character.class_line, 'Fighter 1');
  assert.equal(character.level, 1);
  assert.equal(character.proficiency_bonus, 2);
  assert.equal(character.ruleset, '2024');
  assert.equal(character.ruleset_source, 'PHB 2024');
  assert.equal(character.ability_method, 'point-buy');
  assert.equal(character.is_complete, true);
  assert.equal(character.builder_state?.name, 'Brom Ironfist');
  assert.equal(character.avatar_base64, 'data:image/webp;base64,AAAA');
  assert.equal(character.subtitle, 'Dwarf Fighter 1');

  // Abilities: point buy + background +2 STR / +1 CON.
  assert.deepEqual(character.ability_scores, { str: 17, dex: 13, con: 15, int: 10, wis: 12, cha: 8 });
  // Saves: Fighter = STR, CON.
  assert.equal(character.saving_throws.str.proficient, true);
  assert.equal(character.saving_throws.con.proficient, true);
  assert.equal(character.saving_throws.dex.proficient, false);
  // Skills: Soldier (Athletics, Intimidation) + Fighter picks (Athletics, Perception) collapse to three.
  const proficient = Object.entries(character.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort();
  assert.deepEqual(proficient, ['athletics', 'intimidation', 'perception']);

  // HP = d10 + CON 2 + Dwarven Toughness 1 at level 1.
  assert.equal(character.max_hp, 13);
  assert.equal(character.current_hp, 13);
  // New characters start with no armor worn: AC = 10 + DEX (+1), not Chain Mail yet.
  assert.equal(character.ac, 11);
  assert.equal(character.speed, 30);
  assert.deepEqual(character.character_details, { lifestyle: 'Modest', eyes: 'Hazel', skin: 'Weathered', hair: 'Black' });
  assert.deepEqual(character.proficiencies, {
    armor: 'Light Armor, Medium Armor, Heavy Armor, Shields',
    weapons: 'Simple Weapons, Martial Weapons',
    tools: 'Gaming Set',
    languages: 'Common, Elvish, Giant',
  });
  assert.equal(character.spells.ability, 'cha');
  assert.equal(character.spells.className, 'Fighter');

  // Inventory: Fighter pack A (5 rows) + Soldier gear (7 rows); coins 4 + 14 GP.
  assert.equal(character.inventory.items.length, 12);
  const names = character.inventory.items.map((item) => item.name);
  for (const expectedName of ['Chain Mail', 'Greatsword', 'Flail', 'Javelin', 'Dungeoneer\u2019s Pack', 'Spear', 'Shortbow', 'Arrows (20)', 'Gaming Set', 'Healer\u2019s Kit', 'Quiver', 'Traveler\u2019s Clothes']) {
    assert.ok(names.includes(expectedName), `inventory has ${expectedName}`);
  }
  assert.equal(character.inventory.items.find((item) => item.name === 'Javelin')?.quantity, 8);
  const chainMail = character.inventory.items.find((item) => item.name === 'Chain Mail')!;
  assert.equal(chainMail.category, 'equipment');
  assert.equal(chainMail.equipped, false, 'armor starts unworn');
  assert.equal(chainMail.armorKind, 'armor');
  assert.equal(chainMail.acBase, 16);
  assert.equal(character.inventory.items.find((item) => item.name === 'Greatsword')?.equipped, true, 'weapons stay equipped');
  // Equipping Chain Mail on the sheet raises AC to 17: Chain Mail 16 (no DEX) + Defense fighting style +1.
  const wearingMail = {
    ...character,
    inventory: {
      ...character.inventory,
      items: character.inventory.items.map((item) => (item.id === chainMail.id ? { ...item, equipped: true } : item)),
    },
  };
  assert.equal(armorClassFor(wearingMail), 17);
  assert.equal(syncArmorClass(wearingMail, character).ac, 17);
  assert.equal(character.inventory.items.find((item) => item.name === 'Quiver')?.category, 'backpack');
  assert.deepEqual(character.inventory.coins, { cp: 0, sp: 0, ep: 0, gp: 18, pp: 0 });
  assert.deepEqual(character.currency, character.inventory.coins);

  // Actions: one per weapon with damage, using STR (DEX for the Shortbow) and the proficiency bonus.
  const actionNames = character.actions.map((action) => action.name);
  assert.deepEqual(actionNames, ['Greatsword', 'Flail', 'Javelin', 'Spear', 'Shortbow']);
  const greatsword = character.actions.find((action) => action.name === 'Greatsword')!;
  assert.equal(greatsword.damage, '2d6+3');
  assert.equal(greatsword.damageType, 'Slashing');
  assert.equal(greatsword.attackBonus, 5);
  assert.equal(greatsword.mastery?.name, 'Graze');
  assert.equal(greatsword.category, 'attack');
  const javelin = character.actions.find((action) => action.name === 'Javelin')!;
  assert.equal(javelin.damage, '1d6+3');
  assert.equal(javelin.range, '30/120 ft.');
  const shortbow = character.actions.find((action) => action.name === 'Shortbow')!;
  assert.equal(shortbow.attackBonus, 3, 'DEX +1 and proficiency +2');
  assert.equal(shortbow.damage, '1d6+1');
  assert.equal(shortbow.type, 'Ranged Weapon');

  // Features: species traits + origin feat + Fighter level 1 features.
  const featureNames = character.features.map((feature) => feature.name);
  for (const expectedName of ['Dwarven Resilience', 'Dwarven Toughness', 'Stonecunning', 'Savage Attacker', 'Fighting Style', 'Second Wind', 'Weapon Mastery']) {
    assert.ok(featureNames.includes(expectedName), `feature ${expectedName}`);
  }
  assert.equal(featureNames.includes('Action Surge'), false, 'level 2 feature is not included at level 1');
  assert.equal(featureNames.includes('Danger Sense'), false);
  const mastery = character.features.find((feature) => feature.name === 'Weapon Mastery')!;
  assert.match(mastery.description, /Greatsword, Flail, Longsword/);
  assert.equal(character.features.find((feature) => feature.category === 'feat')?.name, 'Savage Attacker');

  // Background, details, extras, notes.
  assert.equal(character.background.background, 'Soldier');
  assert.equal(character.background.species, 'Dwarf');
  assert.equal(character.background.originFeat, 'Savage Attacker');
  assert.equal(character.background.alignment, 'Lawful Good');
  assert.equal(character.background.size, 'Medium');
  assert.equal(character.background.appearance, 'Eyes: Hazel · Skin: Weathered · Hair: Black');
  assert.equal(character.background.personality, 'Stubborn but loyal.');
  assert.equal(character.extras.allies, 'Order of the Silver Anvil');
  assert.equal(character.extras.other, 'A cracked holy symbol from home.');
  assert.equal(character.notes.length, 1);
  assert.equal(character.notes[0].body, 'Owes a debt to the temple.');

  // The saved sheet survives the normalizer (database round trip).
  const roundTripped = normalizeCharacter(JSON.parse(JSON.stringify(character)));
  assert.equal(roundTripped.is_complete, true);
  assert.equal(roundTripped.ruleset_source, 'PHB 2024');
  assert.equal(roundTripped.ability_method, 'point-buy');
  assert.deepEqual(roundTripped.currency, character.currency);
  assert.equal(roundTripped.builder_state?.classSlug, 'fighter');
  assert.deepEqual(roundTripped.character_details, character.character_details);
});

test('2014 draft maps Hill Dwarf Cleric with subrace, fixed ASI, armor, and 2014 feature text', async () => {
  const draft = completeHillDwarfCleric2014();
  const [species, background, klass, equipment] = await Promise.all([
    getSpeciesBySlug('dwarf', '2014'),
    getBackgroundBySlug('acolyte', '2014'),
    getClassBySlug('cleric', '2014'),
    getEquipmentByClass('cleric', '2014'),
  ]);
  const catalog = { species, background, klass, equipment };
  const issues = draftIssues(draft, catalog);
  assert.deepEqual(issues.species, []);
  assert.deepEqual(issues.background, []);
  assert.deepEqual(issues.class, []);
  assert.deepEqual(issues.equipment, []);

  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(character.ruleset, '2014');
  assert.equal(character.ruleset_source, 'PHB 2014');
  assert.equal(character.class_line, 'Cleric 1');
  assert.equal(character.subtitle, 'Dwarf Cleric 1');

  // Standard array (STR 15, DEX 14, CON 13, INT 12, WIS 10, CHA 8) + Dwarf CON +2 + Hill Dwarf WIS +1.
  assert.deepEqual(character.ability_scores, { str: 15, dex: 14, con: 15, int: 12, wis: 11, cha: 8 });
  // HP = d8 + CON 2 + Hill Dwarf toughness 1.
  assert.equal(character.max_hp, 11);
  assert.equal(character.current_hp, 11);
  // No armor worn at build time: AC = 10 + DEX (+2).
  assert.equal(character.ac, 12);
  assert.equal(character.speed, 25);
  assert.equal(character.senses.extras, 'Darkvision 60 ft.');
  assert.equal(character.saving_throws.wis.proficient, true);
  assert.equal(character.saving_throws.cha.proficient, true);

  const proficient = Object.entries(character.skills).filter(([, entry]) => entry.proficient).map(([id]) => id).sort();
  assert.deepEqual(proficient, ['history', 'insight', 'medicine', 'religion']);
  assert.equal(character.proficiencies.tools, "Smith's Tools");
  assert.equal(character.proficiencies.languages, 'Common, Dwarvish, Elvish, Giant');
  assert.equal(character.proficiencies.armor, 'Light Armor, Medium Armor, Shields');
  assert.equal(character.defenses.resistances, 'Poison');
  assert.equal(character.inventory.coins.gp, 30, 'Cleric pack 15 GP + Acolyte 15 GP');

  const names = character.inventory.items.map((item) => item.name);
  for (const expectedName of ['Scale Mail', 'Shield', 'Mace', 'Priest\u2019s Pack', 'Robe', 'Common Clothes']) {
    assert.ok(names.includes(expectedName), `inventory has ${expectedName}`);
  }
  const mace = character.actions.find((action) => action.name === 'Mace')!;
  assert.equal(mace.attackBonus, 4, 'STR +2 and proficiency +2');
  assert.equal(mace.damage, '1d6+2');
  assert.equal(mace.mastery, null, '2014 sheets do not use Weapon Mastery');

  const featureNames = character.features.map((feature) => feature.name);
  assert.ok(featureNames.includes('Subrace'));
  assert.ok(featureNames.includes('Divine Domain'));
  assert.equal(featureNames.includes('Weapon Mastery'), false);
  assert.equal(featureNames.includes('Channel Divinity'), false, 'level 2 feature is folded away at level 1');
  const domain = character.features.find((feature) => feature.name === 'Divine Domain')!;
  assert.match(domain.description, /Chosen Divine Domain: Life Domain\./);
  assert.equal(character.background.background, 'Acolyte');
  assert.equal(character.background.originFeat, '', '2014 backgrounds have a feature, not an origin feat');
  assert.equal(character.features.some((feature) => feature.name === 'Shelter of the Faithful'), true);

  // Raising the level unlocks higher features and more Hit Points.
  draft.classLevel = 2;
  const leveled = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(leveled.class_line, 'Cleric 2');
  assert.equal(leveled.level, 2);
  assert.equal(leveled.proficiency_bonus, 2);
  assert.equal(leveled.max_hp, 19, '11 + average d8 (5) + CON 2 + Dwarven Toughness 1');
  assert.equal(leveled.features.some((feature) => feature.name === 'Channel Divinity'), true);
  assert.equal(leveled.features.some((feature) => feature.name === 'Destroy Undead'), false);

  draft.classLevel = 5;
  const veteran = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(veteran.proficiency_bonus, 3);
  assert.equal(veteran.features.some((feature) => feature.name === 'Destroy Undead'), true);
});

test('custom background, gold choices, Clear All, and manual items map correctly', async () => {
  const draft = blankDraft('2024');
  draft.name = 'Nyx';
  draft.speciesSlug = 'human';
  draft.backgroundSlug = 'custom';
  draft.classSlug = 'rogue';
  draft.choices = {
    'species:languages': ['Elvish', 'Orc'],
    'species:skillful': ['stealth'],
    'species:versatile': ['Lucky'],
    'background:skill-proficiencies': ['acrobatics', 'deception'],
    'background:tool-proficiencies': ['Disguise Kit'],
    'class:skill-proficiencies': ['investigation', 'perception', 'sleight-of-hand', 'stealth'],
    'class:weapon-mastery': ['Dagger', 'Shortsword'],
    'class:expertise': ['Sleight of Hand', 'Stealth'],
    'class:subclass': ['Thief'],
  };
  draft.backgroundAsiMode = '+1/+1/+1';
  draft.backgroundCustom = {
    name: 'Airship Mechanic',
    originFeatName: 'Skilled',
    originFeatDescription: 'Gain proficiency in three skills or tools.',
    featureName: '',
    featureDescription: '',
    tool: 'Tinker\u2019s Tools',
    equipmentText: 'Goggles and a wrench',
  };
  draft.abilityMethod = 'manual';
  draft.abilityBase = { str: 8, dex: 15, con: 12, int: 13, wis: 10, cha: 14 };
  draft.classLevel = 3;
  draft.equipment.classPack = 'B';
  draft.equipment.backgroundMode = 'gold';
  draft.equipment.coins = { cp: 0, sp: 0, ep: 0, gp: 150, pp: 0 };
  draft.equipment.items = [{ id: 'manual-1', name: 'Thieves\u2019 Tools', category: 'equipment', description: '', quantity: 1, weight: 1, cost: '', equipped: true, attuned: false, notes: '', properties: ['Finesse'], source: 'Added manually', tags: ['Weapon'], damage: '1d4', damageType: 'Piercing', range: '20/60 ft.' }];
  draft.equipment.otherPossessions = 'A brass compass.';

  const [species, background, klass, equipment] = await Promise.all([
    getSpeciesBySlug('human', '2024'),
    getBackgroundBySlug('custom', '2024'),
    getClassBySlug('rogue', '2024'),
    getEquipmentByClass('rogue', '2024'),
  ]);
  const catalog = { species, background, klass, equipment };
  const issues = draftIssues(draft, catalog);
  assert.deepEqual(issues.background, [], 'custom background name and ASI choices satisfy step 2');
  assert.deepEqual(issues.class, [], 'rogue subclass is level 3 and has its own choice');

  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(character.ruleset_source, 'Custom');
  assert.equal(character.background.background, 'Airship Mechanic');
  assert.equal(character.background.originFeat, 'Skilled');
  // +1 to three abilities chosen by the custom background (all six are available): STR, DEX, CON.
  assert.deepEqual(character.ability_scores, { str: 9, dex: 16, con: 13, int: 13, wis: 10, cha: 14 });
  assert.equal(character.features.some((feature) => feature.name === 'Skilled'), true);
  assert.equal(character.features.some((feature) => feature.name === 'Lucky'), true, 'Human Versatile origin feat becomes a feature');
  assert.equal(character.proficiencies.tools, 'Thieves\u2019 Tools, Disguise Kit, Tinker\u2019s Tools');
  assert.equal(character.skills.stealth.proficient, true);
  assert.equal(character.skills.acrobatics.proficient, true);
  assert.equal(character.skills.deception.proficient, true);
  assert.equal(character.skills.investigation.proficient, true);

  // Manual mode: +1/+1/+1 on STR/DEX/CON, and Rogue pack B is gold only.
  assert.equal(character.inventory.items.length, 1);
  assert.equal(character.inventory.items[0].name, 'Thieves\u2019 Tools');
  assert.deepEqual(character.inventory.coins, { cp: 0, sp: 0, ep: 0, gp: 150, pp: 0 });
  assert.equal(character.extras.other, 'A brass compass.');
  // Level 3 Rogue: Sneak Attack is 2d6 in the text, Cunning Action is unlocked, subclass choice is required.
  assert.equal(character.features.some((feature) => feature.name === 'Cunning Action'), true);
  assert.equal(character.features.some((feature) => feature.name === 'Rogue Subclass'), true);
});

test('every PHB 2024 class has its class features up to level 20', () => {
  for (const klass of CLASSES_2024) {
    const ids = klass.features.map((feature) => feature.id);
    assert.equal(new Set(ids).size, ids.length, `${klass.slug} feature ids are unique`);
    const levels = new Set(klass.features.map((feature) => feature.level ?? 1));
    assert.ok(levels.has(1) && levels.has(19) && levels.has(20), `${klass.slug} has level 1, 19, and 20 features`);
    assert.ok(levels.size >= 12, `${klass.slug} covers most levels (${levels.size} levels)`);
    assert.ok(klass.features.every((feature) => (feature.level ?? 1) >= 1 && (feature.level ?? 1) <= 20), `${klass.slug} feature levels stay within 1-20`);
  }
  const epicBoon = (slug: string) => CLASSES_2024.find((klass) => klass.slug === slug)?.features.find((feature) => feature.id === 'epic-boon');
  for (const klass of CLASSES_2024) assert.ok(epicBoon(klass.slug)?.level === 19, `${klass.slug} has Epic Boon at level 19`);
});

test('every PHB 2014 class has its class features up to level 20 and scales with level', async () => {
  for (const klass of CLASSES_2014) {
    const ids = klass.features.map((feature) => feature.id);
    assert.equal(new Set(ids).size, ids.length, `${klass.slug} feature ids are unique`);
    const levels = new Set(klass.features.map((feature) => feature.level ?? 1));
    assert.ok(levels.has(1) && levels.has(19) && levels.has(20), `${klass.slug} has level 1, 19, and 20 features`);
    assert.ok(levels.size >= 12, `${klass.slug} covers most levels (${levels.size} levels)`);
    assert.ok(klass.features.every((feature) => (feature.level ?? 1) >= 1 && (feature.level ?? 1) <= 20), `${klass.slug} feature levels stay within 1-20`);
    for (const trait of klass.features) {
      for (const entry of trait.scaling ?? []) {
        assert.ok(entry.level >= (trait.level ?? 1) && entry.level <= 20, `${klass.slug} ${trait.id} scaling level`);
        assert.ok(entry.description.length > 0, `${klass.slug} ${trait.id} scaling text`);
      }
    }
  }
  // Level scaling: features adjust to the class level at once.
  const barbarian = CLASSES_2014.find((klass) => klass.slug === 'barbarian')!;
  const rageAt = (level: number) => availableClassFeatures(barbarian, level).find((trait) => trait.id === 'rage')!;
  assert.deepEqual(rageAt(1).uses, { max: 2, used: 0, recharge: 'long' });
  assert.match(rageAt(1).description, /\+2/);
  assert.deepEqual(rageAt(17).uses, { max: 6, used: 0, recharge: 'long' });
  assert.match(rageAt(17).description, /\+4/);
  assert.equal(rageAt(20).uses, null);
  assert.equal(availableClassFeatures(barbarian, 19).some((trait) => trait.id === 'primal-champion'), false);
  assert.equal(availableClassFeatures(barbarian, 20).some((trait) => trait.id === 'primal-champion'), true);

  const fighter = CLASSES_2014.find((klass) => klass.slug === 'fighter')!;
  const indomitable = (level: number) => availableClassFeatures(fighter, level).find((trait) => trait.id === 'indomitable')!;
  assert.deepEqual(indomitable(9).uses, { max: 1, used: 0, recharge: 'long' });
  assert.deepEqual(indomitable(17).uses, { max: 3, used: 0, recharge: 'long' });
  const cleric = CLASSES_2014.find((klass) => klass.slug === 'cleric')!;
  const channel = (level: number) => availableClassFeatures(cleric, level).find((trait) => trait.id === 'channel-divinity')!;
  assert.deepEqual(channel(2).uses, { max: 1, used: 0, recharge: 'short' });
  assert.deepEqual(channel(18).uses, { max: 3, used: 0, recharge: 'short' });

  // The 2014 sheet gets level-scaled trackers and the level 20 feature.
  const draft = completeHillDwarfCleric2014();
  draft.classSlug = 'barbarian';
  draft.choices = {
    ...draft.choices,
    'class:skill-proficiencies': ['athletics', 'survival'],
    'class:primal-path': ['Path of the Berserker'],
  };
  draft.classLevel = 20;
  const catalog2014 = await loadDraftCatalog(draft);
  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog2014, NOW);
  assert.equal(character.class_line, 'Barbarian 20');
  const rage = character.features.find((feature) => feature.name === 'Rage')!;
  assert.equal(rage.uses, null);
  assert.ok(character.features.some((feature) => feature.name === 'Primal Champion'), 'level 20 feature is on the sheet');
  assert.equal(character.features.some((feature) => feature.name === 'Fast Movement'), true);
});

test('equipment helpers derive pack items and coins from the current choice', async () => {
  const barbarian = await getEquipmentByClass('barbarian', '2024');
  const acolyte = BACKGROUNDS_2024.find((entry) => entry.slug === 'acolyte')!;
  const draft = blankDraft('2024');
  draft.classSlug = 'barbarian';
  draft.backgroundSlug = 'acolyte';

  draft.equipment.classPack = 'A';
  draft.equipment.backgroundMode = 'equipment';
  assert.deepEqual(recommendedEquipmentCoins(draft, acolyte, barbarian), { cp: 0, sp: 0, ep: 0, gp: 23, pp: 0 });
  assert.equal(draftInventoryItems(draft, acolyte, null, barbarian).length, 8, '3 barbarian pack items + 5 acolyte items');

  draft.equipment.classPack = 'B';
  draft.equipment.backgroundMode = 'gold';
  assert.deepEqual(recommendedEquipmentCoins(draft, acolyte, barbarian), { cp: 0, sp: 0, ep: 0, gp: 125, pp: 0 });
  assert.equal(draftInventoryItems(draft, acolyte, null, barbarian).length, 0, 'gold options add no items');

  draft.equipment.backgroundMode = 'none';
  assert.deepEqual(recommendedEquipmentCoins(draft, acolyte, barbarian), { cp: 0, sp: 0, ep: 0, gp: 75, pp: 0 });
  assert.equal(draftInventoryItems(draft, acolyte, null, barbarian).length, 0, 'Clear All removes background gear too');

  draft.equipment.classPack = 'skip';
  assert.equal(draftInventoryItems(draft, acolyte, null, barbarian).length, 0);
});


test('multiclass: a second class adds levels, HP, and features; the total stays at 20', async () => {
  const draft = completeDwarfFighter2024();
  draft.classLevel = 1;
  draft.classSlug2 = 'cleric';
  draft.classLevel2 = 2;
  draft.choices['class2:skill-proficiencies'] = ['medicine', 'religion'];
  draft.choices['class2:divine-order'] = ['Protector'];

  const catalog = await loadDraftCatalog(draft);
  assert.equal(catalog.klass?.slug, 'fighter');
  assert.equal(catalog.klass2?.slug, 'cleric');
  assert.equal(classTotalLevel(draft), 3);

  const issues = draftIssues(draft, catalog);
  assert.deepEqual(issues.class, [], 'both classes are complete');
  assert.equal(isDraftComplete(issues), true);

  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(character.class_line, 'Fighter 1 / Cleric 2');
  assert.equal(character.level, 3);
  assert.equal(character.subtitle, 'Dwarf Fighter 1 / Cleric 2');
  assert.equal(character.proficiency_bonus, 2);
  // HP: d10 + CON 2 = 12 at level 1, two Cleric levels at 5 + CON 2 each, Dwarven Toughness +1 per level (3).
  assert.equal(character.max_hp, 12 + 7 + 7 + 3);
  assert.equal(character.current_hp, character.max_hp);
  const names = character.features.map((feature) => feature.name);
  assert.ok(names.includes('Second Wind'));
  assert.ok(names.includes('Channel Divinity'));
  assert.equal(names.includes('Action Surge'), false, 'Fighter level 2 is not unlocked by Cleric levels');
  assert.equal(character.spells.className, 'Fighter / Cleric');
  // Saving throws stay with the first class (Fighter: STR, CON).
  assert.equal(character.saving_throws.str.proficient, true);
  assert.equal(character.saving_throws.wis.proficient, false);
  // Uses tracker guessed from the feature text.
  const channel = character.features.find((feature) => feature.name === 'Channel Divinity')!;
  assert.deepEqual(channel.uses, { max: 2, used: 0, recharge: 'long' });

  // The class level cap follows the other class: 15 + 10 is cut down to 20 in total.
  const capped = normalizeDraft({ ...draft, classLevel: 15, classLevel2: 10 });
  assert.equal(capped.classLevel, 15);
  assert.equal(capped.classLevel2, 5);
  assert.equal(classTotalLevel(capped), 20);
  const noSecond = normalizeDraft({ ...draft, classSlug2: null, classLevel: 20, classLevel2: 9 });
  assert.equal(noSecond.classLevel, 20);
  assert.equal(noSecond.classLevel2, 0);
});

test('draftFromCharacter fills a complete draft from a sheet without builder state', async () => {
  const sheet = blankCharacter();
  sheet.name = 'Zuldrak Jötunheim';
  sheet.species = 'Goliath';
  sheet.class_line = 'Barbarian 3 / Warlock 1';
  sheet.background.background = 'Soldier';
  sheet.ability_scores = { str: 17, dex: 13, con: 15, int: 10, wis: 12, cha: 8 };
  sheet.skills.athletics.proficient = true;
  sheet.skills.perception.proficient = true;
  sheet.inventory.items = [
    { ...sheet.inventory.items[0], id: 'kept-item', name: 'Imported Axe', category: 'equipment', source: 'PDF import', tags: ['Weapon'] },
  ];
  sheet.inventory.coins.gp = 12;
  const draft = await draftFromCharacter(sheet);
  assert.equal(draft.speciesSlug, 'goliath');
  assert.equal(draft.speciesRuleset, '2024');
  assert.equal(draft.backgroundSlug, 'soldier');
  assert.equal(draft.classSlug, 'barbarian');
  assert.equal(draft.classLevel, 3);
  assert.equal(draft.classSlug2, 'warlock');
  assert.equal(draft.classLevel2, 1);
  assert.equal(classTotalLevel(draft), 4);
  assert.equal(draft.abilityOverride.str, 0, 'the Override column starts at 0');
  assert.equal(draft.abilityBase.str, 15, 'the sheet score is kept as base, without the +2 background bonus');
  assert.equal(draft.abilityBase.dex, 12, 'and without the +1 background bonus');
  assert.equal(draft.equipment.classPack, 'skip', 'imported gear is not replaced by a new pack');
  assert.equal(draft.equipment.items.some((item) => item.name === 'Imported Axe'), true);
  assert.equal(draft.equipment.coins.gp, 12);
  assert.equal(draft.choices['class:skill-proficiencies'].includes('athletics'), true, 'class skills come from the sheet');

  const catalog = await loadDraftCatalog(draft);
  const rows = abilityBreakdown(draft, catalog.species, catalog.background);
  assert.equal(rows.str.total, 17, 'the computed total matches the sheet without an override');
  assert.deepEqual(draft.abilityOverride, { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
  const issues = draftIssues(draft, catalog);
  assert.deepEqual(issues.species, [], 'species is complete');
  assert.deepEqual(issues.background, [], 'background is complete');
  assert.deepEqual(issues.abilities, [], 'abilities are complete');
  assert.deepEqual(issues.equipment, [], 'equipment is complete');

  // A 2014 sheet label such as "Hill Dwarf" and a class line with a subclass name still resolve.
  const imported = blankCharacter();
  imported.name = 'Imported Hero';
  imported.species = 'Hill Dwarf';
  imported.class_line = 'Fighter 3 (Champion)';
  imported.background.background = 'Soldier';
  imported.ruleset = '2014';
  const importedDraft = await draftFromCharacter(imported);
  assert.equal(importedDraft.speciesSlug, 'dwarf');
  assert.equal(importedDraft.speciesRuleset, '2014');
  assert.deepEqual(importedDraft.choices['species:subrace'], ['Hill Dwarf']);
  assert.equal(importedDraft.classSlug, 'fighter');
  assert.equal(importedDraft.classLevel, 3);
  assert.deepEqual(importedDraft.choices['class:martial-archetype'], ['Champion']);
  const importedCatalog = await loadDraftCatalog(importedDraft);
  const importedRows = abilityBreakdown(importedDraft, importedCatalog.species, importedCatalog.background);
  assert.equal(importedRows.con.total, 10, 'the 2014 species bonus is not added twice');
  assert.equal(importedRows.wis.total, 10);
  assert.equal(importedDraft.abilityOverride.con, 0);
});

test('a brand-new character opens with Override 0 and no copied sheet values', async () => {
  const draft = await draftFromCharacter(blankCharacter());
  assert.deepEqual(draft.abilityOverride, { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
  assert.equal(draft.abilityMethod, 'standard-array');
  assert.equal(draft.abilityBase.str, null);
  assert.equal(draft.equipment.classPack, null, 'the player still picks a starting equipment option');
  assert.equal(draft.equipment.backgroundMode, null);
  // The computed total is used while Override is 0; a non-zero value replaces it.
  draft.abilityArray = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
  assert.equal(abilityBreakdown(draft, null, null).str.total, 15);
  draft.abilityOverride.str = 19;
  assert.equal(abilityBreakdown(draft, null, null).str.total, 19);
});

test('usesFromText reads limited-use trackers from feature text', () => {
  assert.deepEqual(usesFromText('You have 2 uses per Long Rest and regain one on a Short Rest.'), { max: 2, used: 0, recharge: 'long' });
  assert.deepEqual(usesFromText('You have 2 uses of Channel Divinity per Long Rest (regain one on a Short Rest).'), { max: 2, used: 0, recharge: 'long' });
  assert.deepEqual(usesFromText('Once per Short Rest, you can reroll a check.'), { max: 1, used: 0, recharge: 'short' });
  assert.equal(usesFromText('You can do this at will.'), null);
});

test('2024 subclasses: the pick adds concrete subclass features and drops the placeholders', () => {
  const fighter = CLASSES_2024.find((klass) => klass.slug === 'fighter')!;
  const picker = fighter.features.find((trait) => trait.id === 'subclass')!;
  assert.equal(picker.subclassChoice, true);
  assert.equal(picker.level, 3);
  assert.deepEqual(
    picker.choice?.options?.filter((option) => !option.expanded).map((option) => option.value),
    ['Battle Master', 'Champion', 'Eldritch Knight', 'Psi Warrior'],
  );
  for (const klass of CLASSES_2024) {
    const id = klass.slug;
    const option = klass.features.find((trait) => trait.id === 'subclass')!.choice!.options![0].value;
    const active = availableClassFeatures(klass, 20, { [`class:subclass`]: [option] });
    assert.equal(active.some((trait) => trait.id.startsWith('subclass-feature-')), false, `${id} placeholders are replaced`);
    assert.ok(active.some((trait) => trait.subclass === option), `${id} has subclass features`);
  }
  const champion = { 'class:subclass': ['Champion'] };
  assert.equal(availableClassFeatures(fighter, 2, champion).some((trait) => trait.id.startsWith('sub-champion-')), false);
  assert.equal(availableClassFeatures(fighter, 3, champion).some((trait) => trait.id.startsWith('sub-champion-')), true);
  assert.equal(availableClassFeatures(fighter, 3, champion).some((trait) => trait.id.startsWith('sub-battle-master-')), false);
  assert.equal(availableClassFeatures(fighter, 7).some((trait) => trait.id === 'subclass-feature-7'), true, 'no pick keeps the placeholder');
  assert.equal(availableClassFeatures(fighter, 7, champion).some((trait) => trait.id === 'subclass-feature-7'), false);
});

test('2014 additional subclasses: the class pick loads the extra features; core subclasses keep placeholders', async () => {
  const cleric = (await getClassBySlug('cleric', '2014'))!;
  const light = availableClassFeatures(cleric, 20, { 'class:divine-domain': ['Light'] });
  assert.ok(light.filter((trait) => trait.subclass === 'Light').length >= 4, 'Light domain features load');
  assert.equal(light.some((trait) => trait.id === 'subclass-feature-8'), false, 'Light has a real level 8 feature');
  const life = availableClassFeatures(cleric, 20, { 'class:divine-domain': ['Life'] });
  assert.equal(life.some((trait) => trait.id === 'subclass-feature-8'), true, 'Life keeps the core placeholder');
  const wizard = (await getClassBySlug('wizard', '2014'))!;
  const abjurer = availableClassFeatures(wizard, 14, { 'class:arcane-tradition': ['School of Abjuration'] });
  assert.equal(abjurer.filter((trait) => trait.subclass === 'School of Abjuration').length, 5, 'Wizard school features load');
  const draft = completeHillDwarfCleric2014();
  draft.classLevel = 17;
  draft.choices = { ...draft.choices, 'class:divine-domain': ['Light'] };
  const catalog = await loadDraftCatalog(draft);
  const sheet = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(sheet.features.some((feature) => feature.name === 'Corona of Light'), true, 'subclass features reach the sheet');
  assert.equal(sheet.features.some((feature) => feature.name === 'Subclass Feature'), false);
});

test('mixed-edition picks keep their own ruleset and are looked up with it', async () => {
  const draft = completeDwarfFighter2024();
  draft.speciesSlug = 'dwarf';
  draft.speciesRuleset = '2014';
  draft.backgroundSlug = 'acolyte';
  draft.backgroundRuleset = '2014';
  draft.classRuleset = '2024';
  const normalized = normalizeDraft(JSON.parse(JSON.stringify(draft)));
  assert.equal(normalized.speciesRuleset, '2014');
  assert.equal(normalized.backgroundRuleset, '2014');
  assert.equal(normalized.classRuleset, '2024');
  const catalog = await loadDraftCatalog(normalized);
  assert.equal(catalog.species?.ruleset, '2014');
  assert.equal(catalog.background?.ruleset, '2014');
  assert.equal(catalog.klass?.ruleset, '2024');
  assert.equal(catalog.klass2, null);
  assert.equal(normalizeDraft({ speciesRuleset: 'nope', backgroundRuleset: 7 }).speciesRuleset, null);
});

test('Xanathar 2024 subclasses: options are marked expanded and their features load', () => {
  const fighter = CLASSES_2024.find((klass) => klass.slug === 'fighter')!;
  const picker = fighter.features.find((trait) => trait.id === 'subclass')!;
  assert.deepEqual(
    picker.choice!.options!.filter((option) => option.expanded).map((option) => option.value),
    ['Arcane Archer', 'Cavalier', 'Samurai'],
  );
  const arcane = availableClassFeatures(fighter, 7, { 'class:subclass': ['Arcane Archer'] });
  assert.ok(arcane.some((trait) => trait.name === 'Arcane Archer Lore'));
  assert.ok(arcane.some((trait) => trait.name === 'Arcane Shot'));
  assert.ok(arcane.some((trait) => trait.name === 'Magic Arrow & Curving Shot'));
  assert.equal(arcane.some((trait) => trait.id === 'subclass-feature-7'), false, 'no placeholder at level 7');

  let expandedCount = 0;
  for (const klass of CLASSES_2024) {
    const klassPicker = klass.features.find((trait) => trait.id === 'subclass')!;
    const options = klassPicker.choice!.options!;
    const core = new Set(options.filter((option) => !option.expanded).map((option) => option.value));
    for (const option of options.filter((entry) => entry.expanded)) {
      expandedCount += 1;
      assert.equal(core.has(option.value), false, `${klass.slug} does not repeat ${option.value}`);
      assert.ok(
        availableClassFeatures(klass, 20, { 'class:subclass': [option.value] }).some((trait) => trait.subclass === option.value),
        `${klass.slug} ${option.value} has features`,
      );
    }
  }
  assert.equal(expandedCount, 27, 'Xanathar adds 27 subclasses beyond the 48 PHB 2024 subclasses');
});

test('Xanathar 2014 subclasses: all 31 load with their own levels', () => {
  let expandedCount = 0;
  for (const klass of CLASSES_2014) {
    const picker = klass.features.find((trait) => trait.subclassChoice)!;
    for (const option of picker.choice?.options?.filter((entry) => entry.expanded) ?? []) {
      expandedCount += 1;
      assert.ok(
        availableClassFeatures(klass, 20, { [`class:${picker.id}`]: [option.value] }).some((trait) => trait.subclass === option.value),
        `${klass.slug} ${option.value} has features`,
      );
    }
  }
  assert.equal(expandedCount, 31);
  const cleric = CLASSES_2014.find((klass) => klass.slug === 'cleric')!;
  const forge = availableClassFeatures(cleric, 17, { 'class:divine-domain': ['Forge'] });
  assert.ok(forge.some((trait) => trait.name === 'Blessing of the Forge' && trait.level === 1));
  assert.ok(forge.some((trait) => trait.name === 'Saint of Forge and Fire'));
  assert.equal(forge.some((trait) => trait.subclass === 'Light'), false);
  const wizard = CLASSES_2014.find((klass) => klass.slug === 'wizard')!;
  const war = availableClassFeatures(wizard, 14, { 'class:arcane-tradition': ['War Magic'] });
  assert.ok(war.some((trait) => trait.name === 'Arcane Deflection' && trait.level === 2));
  assert.ok(war.some((trait) => trait.name === 'Deflecting Shroud'));
  assert.equal(war.some((trait) => trait.id === 'subclass-feature-14'), false);
});

test('expanded rules setting gates Xanathar options and feats', () => {
  const off = blankDraft('2024');
  assert.equal(expandedRulesEnabled(off.settings, '2024'), false);
  // PHB core feats are always available; Xanathar's Guide feats need Expanded Rules.
  assert.equal(availableFeats('2024', off.settings).length, PHB_FEATS_2024.length);
  assert.equal(availableFeats('2024', off.settings).some((feat) => feat.expanded), false);
  assert.equal(availableFeats('2014', { expanded2024: true, expanded2014: false }).some((feat) => feat.expanded), false);
  off.settings.expanded2024 = true;
  assert.equal(availableFeats('2024', off.settings).length, PHB_FEATS_2024.length + 15);
  assert.equal(availableFeats('2014', off.settings).filter((feat) => feat.expanded).length, 0);
  assert.equal(XGE_FEATS_2024.length, 15);
  assert.equal(XGE_FEATS_2014.length, 15);
  assert.ok(XGE_FEATS_2024.every((feat) => /level 4\+/i.test(feat.prerequisite)));
  // Subclass options are filtered in the UI while the source is off, and kept when on.
  const fighter = CLASSES_2024.find((klass) => klass.slug === 'fighter')!;
  const picker = fighter.features.find((trait) => trait.id === 'subclass')!;
  const hidden = filterExpandedTrait(picker, { expanded2024: false, expanded2014: false }, '2024');
  assert.deepEqual(
    hidden.choice!.options!.map((option) => option.value),
    ['Battle Master', 'Champion', 'Eldritch Knight', 'Psi Warrior'],
  );
  const shown = filterExpandedTrait(picker, { expanded2024: true, expanded2014: false }, '2024');
  assert.equal(shown.choice!.options!.some((option) => option.value === 'Samurai'), true);
  // normalizeDraft keeps the settings and valid feat keys, and defaults them safely.
  const normalized = normalizeDraft({ settings: { expanded2014: true, expanded2024: 'yes' }, feats: ['2014:prodigy', 'bad', '2024:dragon-fear'] });
  assert.deepEqual(normalized.settings, { expanded2024: false, expanded2014: true });
  assert.deepEqual(normalized.feats, ['2014:prodigy', '2024:dragon-fear']);
  assert.deepEqual(normalizeDraft({}).settings, { expanded2024: false, expanded2014: false });
});

test('picked Xanathar feats reach the sheet and round-trip through draftFromCharacter', async () => {
  const draft = completeDwarfFighter2024();
  draft.settings.expanded2024 = true;
  draft.feats = ['2024:squat-nimbleness', '2024:bountiful-luck'];
  const catalog = await loadDraftCatalog(draft);
  const sheet = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  const feat = sheet.features.find((feature) => feature.name === 'Squat Nimbleness');
  assert.ok(feat);
  assert.equal(feat.category, 'feat');
  assert.equal(feat.source, 'XGE 2024');
  assert.match(feat.description, /Prerequisite: Level 4\+, Dwarf or Small Species/);
  assert.ok(sheet.features.some((feature) => feature.name === 'Bountiful Luck'));
  // Turning the source off removes them from the built sheet.
  const off = buildCharacterFromDraft(blankCharacter(), { ...draft, settings: { expanded2024: false, expanded2014: false } }, catalog, NOW);
  assert.equal(off.features.some((feature) => feature.name === 'Squat Nimbleness'), false);

  // A sheet without builder_state keeps its XGE subclass and feat and turns the source on.
  const imported = blankCharacter();
  imported.name = 'Xanathar Hero';
  imported.species = 'Hill Dwarf';
  imported.class_line = 'Fighter 7 (Arcane Archer)';
  imported.background.background = 'Soldier';
  imported.ruleset = '2014';
  imported.features = [
    { id: 'f1', name: 'Dwarven Fortitude', category: 'feat', source: 'XGE 2014', description: 'Imported feat.', tags: [] },
  ];
  const importedDraft = await draftFromCharacter(imported);
  assert.equal(importedDraft.settings.expanded2014, true);
  assert.equal(importedDraft.settings.expanded2024, false);
  assert.deepEqual(importedDraft.choices['class:martial-archetype'], ['Arcane Archer']);
  assert.deepEqual(importedDraft.feats, ['2014:dwarven-fortitude']);
  assert.deepEqual(selectedFeats(importedDraft.feats).map(featKey), ['2014:dwarven-fortitude']);
});

test('PHB feats: Ability Score Improvement applies its ability picks to the total', async () => {
  const draft = completeDwarfFighter2024();
  draft.feats = ['2024:ability-score-improvement'];
  draft.choices['feat:2024:ability-score-improvement'] = ['str', 'str'];
  const catalog = await loadDraftCatalog(draft);
  const rows = abilityBreakdown(draft, catalog.species, catalog.background);
  // STR base 15 + Soldier background +2 + Ability Score Improvement +2 = 19.
  assert.equal(rows.str.feat, 2);
  assert.equal(rows.str.total, 19);
  const sheet = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  const feat = sheet.features.find((feature) => feature.name === 'Ability Score Improvement');
  assert.ok(feat);
  assert.equal(feat.source, 'PHB 2024');
  assert.match(feat.description, /Ability Score Increase: STR \+2/);
  assert.ok(PHB_FEATS_2014.some((entry) => entry.name === 'Resilient'));
});

test('Ability Score Improvement feature offers a feat menu and applies the choice', async () => {
  const draft = completeDwarfFighter2024();
  draft.classLevel = 4;
  const fighter = CLASSES_2024.find((klass) => klass.slug === 'fighter')!;
  const features = availableClassFeatures(fighter, 4, draft.choices, 'class');
  const asi = features.find((trait) => trait.id === 'ability-score-improvement-4');
  assert.ok(asi);
  assert.equal(asi.choice?.id, 'asi-feat');
  assert.ok(asi.choice?.options?.some((option) => option.value === '2024:ability-score-improvement'));
  assert.ok(asi.choice?.options?.some((option) => option.value === '2024:actor'));
  assert.equal(asi.choice?.options?.some((option) => option.value === '2024:defense'), false, 'fighting styles are not ASI picks');

  draft.choices['class:ability-score-improvement-4'] = ['2024:ability-score-improvement'];
  draft.choices['feat:class:ability-score-improvement-4'] = ['str', 'con'];
  const catalog = await loadDraftCatalog(draft);
  const rows = abilityBreakdown(draft, catalog.species, catalog.background);
  // STR 15 + Soldier +2 + feat +1 = 18; CON 14 + Soldier +1 + feat +1 = 16.
  assert.equal(rows.str.feat, 1);
  assert.equal(rows.con.feat, 1);
  assert.equal(rows.str.total, 18);
  assert.equal(rows.con.total, 16);
  const sheet = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  const feat = sheet.features.find(
    (feature) => feature.name === 'Ability Score Improvement' && feature.source === 'PHB 2024',
  );
  assert.ok(feat);
  assert.equal(feat.category, 'feat');
  assert.match(feat.description, /Ability Score Increase: STR \+1, CON \+1/);

  // The 2014 ASI menu includes the direct Ability Score Improvement (+2 or +1/+1) option.
  const wizard2014 = CLASSES_2014.find((klass) => klass.slug === 'wizard')!;
  const asi2014 = availableClassFeatures(wizard2014, 4).find((trait) => trait.id === 'ability-score-improvement-4');
  assert.ok(asi2014?.choice?.options?.some((option) => option.value === '2014:ability-score-improvement'));
});

test('Background tab shows grants and the Extras tab stores a creature list', async () => {
  const draft = completeDwarfFighter2024();
  const catalog = await loadDraftCatalog(draft);
  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);

  const view = backgroundGrantsFor(character);
  assert.ok(view);
  assert.equal(view.name, 'Soldier');
  const value = (label: string) => view.grants.find((grant) => grant.label === label)?.value ?? '';
  assert.equal(value('Ability Increases'), 'STR +2, CON +1');
  assert.equal(value('Skills'), 'Athletics, Intimidation');
  assert.equal(value('Tool'), 'Gaming Set');
  assert.equal(value('Origin Feat'), 'Savage Attacker');
  assert.match(value('Equipment'), /Spear/);
  assert.match(value('Equipment'), /14 GP/);

  character.extras.creatures = [
    {
      id: 'creature-1',
      name: 'Frost Wolf',
      category: 'companion',
      sizeType: 'Large Beast',
      ac: '13',
      hp: '26 (4d10 + 4)',
      speed: '40 ft.',
      cr: '1',
      notes: 'Bite: 1d8 + 2 Piercing.',
    },
  ];
  const roundTripped = normalizeCharacter(JSON.parse(JSON.stringify(character)));
  assert.deepEqual(roundTripped.extras.creatures, character.extras.creatures);
  assert.equal(roundTripped.extras.allies, 'Order of the Silver Anvil');
});

test('Xanathar spell list is in the library for 2024 and 2014', () => {
  const entries = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);
  const names2024 = new Set(entries.filter((entry) => entry.version === '2024').map((entry) => entry.name));
  const names2014 = new Set(entries.filter((entry) => entry.version === '2014').map((entry) => entry.name));
  for (const name of ['Absorb Elements', 'Zephyr Strike', 'Toll the Dead', 'Wall of Sand', 'Investiture of Flame']) {
    assert.ok(names2024.has(name), `2024 list has ${name}`);
    assert.ok(names2014.has(name), `2014 list has ${name}`);
  }
  for (const name of ['Charm Monster', 'Ice Knife', "Dragon's Breath", 'Mind Spike', 'Vitriolic Sphere']) {
    assert.ok(names2014.has(name), `2014 list has ${name}`);
    assert.ok(names2024.has(name), `2024 list has ${name}`);
  }
  assert.equal(entries.filter((entry) => entry.version === '2014').length, 95);
  assert.equal(entries.filter((entry) => entry.version === '2024' && entry.id.startsWith('xge:')).length, 90);
  const xge2014 = entries.find((entry) => entry.id === 'xge:2014_toll-the-dead')!;
  assert.deepEqual(xge2014.classes, ['Cleric', 'Warlock', 'Wizard']);
  assert.equal(xge2014.level, 0);
  assert.equal(xge2014.roll, 'save');
  assert.equal(xge2014.modifiers[0]?.dieType, 'd8');
});

test('Builder spell picks: Sage Magic Initiate (Wizard) offers Wizard spells and fills the sheet', async () => {
  const draft = blankDraft('2024');
  draft.name = 'Zuldrak';
  draft.speciesSlug = 'goliath';
  draft.backgroundSlug = 'sage';
  draft.classSlug = 'fighter';
  draft.classLevel = 1;
  draft.choices = {
    'class:skill-proficiencies': ['athletics', 'perception'],
    'class:fighting-style': ['Defense'],
    'class:weapon-mastery': ['Greatsword', 'Flail', 'Longsword'],
  };
  draft.backgroundAsiMode = '+1/+1/+1';
  draft.abilityMethod = 'point-buy';
  draft.abilityBase = { str: 15, dex: 13, con: 14, int: 10, wis: 12, cha: 8 };
  draft.equipment.classPack = 'A';
  draft.equipment.backgroundMode = 'equipment';
  const catalog = await loadDraftCatalog(draft);
  const specs = spellGrantSpecs(draft, catalog);
  assert.equal(specs.some((spec) => spec.key === 'class:spellcasting'), false, 'Fighter has no class spell list');
  const sageSpec = specs.find((spec) => spec.key === 'background:origin-feat')!;
  assert.ok(sageSpec, 'Sage grants Magic Initiate (Wizard) spells');
  assert.equal(sageSpec.className, 'Wizard');
  assert.equal(sageSpec.cantripCount, 2);
  assert.equal(sageSpec.leveledCount, 1);
  assert.equal(sageSpec.freeCastLeveled, true);

  const library = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);
  const cantrips = spellPickerEntries(library, 'Wizard', '2024', 0);
  const level1 = spellPickerEntries(library, 'Wizard', '2024', 1);
  assert.ok(cantrips.some((entry) => entry.name === 'Fire Bolt'));
  assert.ok(cantrips.some((entry) => entry.name === 'Ray of Frost'));
  assert.ok(cantrips.some((entry) => entry.name === 'Toll the Dead'), 'Xanathar cantrip is offered for 2024');
  assert.ok(cantrips.every((entry) => entry.classes.includes('Wizard')));
  assert.ok(level1.some((entry) => entry.name === 'Shield'));
  assert.ok(level1.some((entry) => entry.name === 'Absorb Elements' && entry.version === '2024'));
  assert.equal(level1.filter((entry) => entry.name === 'Absorb Elements').length, 1, 'one row per spell name');

  const fireBolt = cantrips.find((entry) => entry.name === 'Fire Bolt')!;
  const rayOfFrost = cantrips.find((entry) => entry.name === 'Ray of Frost')!;
  const shield = level1.find((entry) => entry.name === 'Shield')!;
  draft.spellPicks['background:origin-feat'] = [
    spellFromLibrary(fireBolt, sageSpec, '2024'),
    spellFromLibrary(rayOfFrost, sageSpec, '2024'),
    spellFromLibrary(shield, sageSpec, '2024'),
  ];
  // Draft save/load keeps the chosen spells.
  const normalized = normalizeDraft(JSON.parse(JSON.stringify(draft)));
  assert.equal(normalized.spellPicks['background:origin-feat'].length, 3);

  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.deepEqual(character.spells.items.map((spell) => spell.name).sort(), ['Fire Bolt', 'Ray of Frost', 'Shield']);
  const shieldSpell = character.spells.items.find((spell) => spell.name === 'Shield')!;
  assert.equal(shieldSpell.freeCast, true, 'Magic Initiate level 1 spell is cast once per Long Rest free');
  assert.equal(shieldSpell.source, 'Magic Initiate (Wizard)');
  assert.equal(character.spells.items.find((spell) => spell.name === 'Fire Bolt')!.freeCast, false);
  assert.equal(character.spells.ability, 'int', 'spellcasting ability follows the Magic Initiate list');
});

test('Builder spell picks: class Spellcasting and 2014 Magic Initiate choose their class list', async () => {
  const draft = blankDraft('2024');
  draft.name = 'Apprentice';
  draft.speciesSlug = 'human';
  draft.backgroundSlug = 'soldier';
  draft.classSlug = 'wizard';
  draft.classLevel = 1;
  draft.choices = { 'species:versatile': ['Magic Initiate'] };
  const catalog = await loadDraftCatalog(draft);
  const specs = spellGrantSpecs(draft, catalog);
  const wizardSpec = specs.find((spec) => spec.key === 'class:spellcasting')!;
  assert.ok(wizardSpec, 'Wizard Spellcasting offers its spell list');
  assert.equal(wizardSpec.className, 'Wizard');
  assert.equal(wizardSpec.cantripCount, 3);
  assert.equal(wizardSpec.leveledCount, 6);
  assert.equal(wizardSpec.ruleset, '2024');
  const versatileSpec = specs.find((spec) => spec.key === 'species:versatile')!;
  assert.ok(versatileSpec, 'Human Versatile Magic Initiate offers a class choice');
  assert.equal(versatileSpec.className, null);
  assert.deepEqual(versatileSpec.classOptions, ['Cleric', 'Druid', 'Wizard']);

  // 2014 Magic Initiate (general feat) lets the player pick any caster list, and XGE 2014 is used for 2014 picks.
  const draft2014 = blankDraft('2014');
  draft2014.name = 'Old Mage';
  draft2014.speciesSlug = 'human';
  draft2014.backgroundSlug = 'acolyte';
  draft2014.classSlug = 'fighter';
  draft2014.classLevel = 4;
  draft2014.choices = { 'class:ability-score-improvement-4': ['2014:magic-initiate'] };
  const catalog2014 = await loadDraftCatalog(draft2014);
  const spec2014 = spellGrantSpecs(draft2014, catalog2014).find((spec) => spec.key.startsWith('feat:'))!;
  assert.ok(spec2014, 'Magic Initiate picked at Ability Score Improvement offers spell picks');
  assert.equal(spec2014.className, null);
  assert.deepEqual(spec2014.classOptions, ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Warlock', 'Wizard']);
  draft2014.spellClasses[spec2014.key] = 'Wizard';
  const library = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);
  const cantrips2014 = spellPickerEntries(library, 'Wizard', '2014', 0);
  const toll = cantrips2014.find((entry) => entry.name === 'Toll the Dead')!;
  assert.equal(toll.version, '2014', '2014 character gets the XGE 2014 spell');
  const shield2014 = spellPickerEntries(library, 'Wizard', '2014', 1).find((entry) => entry.name === 'Shield')!;
  draft2014.spellPicks[spec2014.key] = [
    spellFromLibrary(toll, spec2014, '2014'),
    spellFromLibrary(shield2014, spec2014, '2014'),
  ];
  const character2014 = buildCharacterFromDraft(blankCharacter(), draft2014, catalog2014, NOW);
  assert.deepEqual(character2014.spells.items.map((spell) => spell.name).sort(), ['Shield', 'Toll the Dead']);
  assert.equal(character2014.spells.items.find((spell) => spell.name === 'Toll the Dead')!.version, '2014');
  assert.equal(character2014.spells.items.find((spell) => spell.name === 'Shield')!.freeCast, true);
});

test('Builder spell progression: pick counts and unlocked spell level follow class level', async () => {
  // 2024 Wizard level 5: 4 cantrips, 14 spellbook spells, level 3 spells unlocked.
  const wizardDraft = blankDraft('2024');
  wizardDraft.classSlug = 'wizard';
  wizardDraft.classLevel = 5;
  const wizardSpec = spellGrantSpecs(wizardDraft, await loadDraftCatalog(wizardDraft)).find(
    (spec) => spec.key === 'class:spellcasting',
  )!;
  assert.ok(wizardSpec);
  assert.equal(wizardSpec.cantripCount, 4);
  assert.equal(wizardSpec.leveledCount, 14);
  assert.equal(wizardSpec.maxLevel, 3);

  // 2014 Bard level 5: known caster, 3 cantrips, 8 spells, level 3 spells unlocked.
  const bardDraft = blankDraft('2014');
  bardDraft.classSlug = 'bard';
  bardDraft.classLevel = 5;
  const bardSpec = spellGrantSpecs(bardDraft, await loadDraftCatalog(bardDraft)).find(
    (spec) => spec.key === 'class:spellcasting',
  )!;
  assert.equal(bardSpec.cantripCount, 3);
  assert.equal(bardSpec.leveledCount, 8);
  assert.equal(bardSpec.maxLevel, 3);

  // 2014 Cleric prepares Wisdom modifier + class level spells.
  const clericDraft = blankDraft('2014');
  clericDraft.classSlug = 'cleric';
  clericDraft.classLevel = 5;
  clericDraft.abilityMethod = 'manual';
  clericDraft.abilityBase = { ...clericDraft.abilityBase, wis: 16 };
  const clericSpec = spellGrantSpecs(clericDraft, await loadDraftCatalog(clericDraft)).find(
    (spec) => spec.key === 'class:spellcasting',
  )!;
  assert.equal(clericSpec.leveledCount, 8);
  assert.equal(clericSpec.maxLevel, 3);
});

test('Builder spell progression: half casters start at level 1 in 2024 and level 2 in 2014', async () => {
  const paladin2024 = blankDraft('2024');
  paladin2024.classSlug = 'paladin';
  paladin2024.classLevel = 1;
  const spec2024 = spellGrantSpecs(paladin2024, await loadDraftCatalog(paladin2024)).find(
    (spec) => spec.key === 'class:spellcasting',
  )!;
  assert.ok(spec2024, '2024 Paladin has spell picks at level 1');
  assert.equal(spec2024.cantripCount, 0);
  assert.equal(spec2024.leveledCount, 2);
  assert.equal(spec2024.maxLevel, 1);

  const paladin2014 = blankDraft('2014');
  paladin2014.classSlug = 'paladin';
  paladin2014.classLevel = 1;
  const catalog = await loadDraftCatalog(paladin2014);
  assert.equal(
    spellGrantSpecs(paladin2014, catalog).some((spec) => spec.key === 'class:spellcasting'),
    false,
    '2014 Paladin gets no spell picks at level 1',
  );

  paladin2014.classLevel = 5;
  paladin2014.abilityMethod = 'manual';
  paladin2014.abilityBase = { ...paladin2014.abilityBase, cha: 16 };
  const spec2014 = spellGrantSpecs(paladin2014, catalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.ok(spec2014, '2014 Paladin has spell picks from level 2');
  assert.equal(spec2014.leveledCount, 5, 'Charisma +3 plus half of Paladin level 5');
  assert.equal(spec2014.maxLevel, 2);
});

test('Builder spell progression: third casters and Warlock unlock higher spell levels', async () => {
  const fighter = blankDraft('2024');
  fighter.classSlug = 'fighter';
  fighter.classLevel = 3;
  const fighterCatalog = await loadDraftCatalog(fighter);
  const picker = fighterCatalog.klass!.features.find((trait) => trait.subclassChoice)!;
  fighter.choices[`class:${picker.id}`] = ['Eldritch Knight'];
  const ek = spellGrantSpecs(fighter, fighterCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.ok(ek, 'Eldritch Knight has spell picks at Fighter level 3');
  assert.equal(ek.className, 'Wizard');
  assert.equal(ek.cantripCount, 2);
  assert.equal(ek.leveledCount, 3);
  assert.equal(ek.maxLevel, 1);

  fighter.classLevel = 7;
  const ek7 = spellGrantSpecs(fighter, fighterCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.equal(ek7.leveledCount, 5);
  assert.equal(ek7.maxLevel, 2);

  fighter.choices[`class:${picker.id}`] = ['Champion'];
  assert.equal(
    spellGrantSpecs(fighter, fighterCatalog).some((spec) => spec.key === 'class:spellcasting'),
    false,
    'A Champion has no spell list',
  );

  // Warlock 2014 level 11: level 6 spells unlock through Mystic Arcanum, one pick each.
  const warlock = blankDraft('2014');
  warlock.classSlug = 'warlock';
  warlock.classLevel = 11;
  const warlockSpec = spellGrantSpecs(warlock, await loadDraftCatalog(warlock)).find(
    (spec) => spec.key === 'class:spellcasting',
  )!;
  assert.equal(warlockSpec.leveledCount, 11);
  assert.equal(warlockSpec.maxLevel, 6);
  assert.deepEqual(warlockSpec.arcanumLevels, [6]);

  warlock.classLevel = 17;
  const warlock17 = spellGrantSpecs(warlock, await loadDraftCatalog(warlock)).find(
    (spec) => spec.key === 'class:spellcasting',
  )!;
  assert.equal(warlock17.maxLevel, 9);
  assert.deepEqual(warlock17.arcanumLevels, [6, 7, 8, 9]);
});

test('Builder spell progression: higher-level picks map to the sheet and out-of-range picks are dropped', async () => {
  const draft = blankDraft('2024');
  draft.name = 'Archmage';
  draft.speciesSlug = 'goliath';
  draft.backgroundSlug = 'soldier';
  draft.classSlug = 'wizard';
  draft.classLevel = 5;
  const catalog = await loadDraftCatalog(draft);
  const library = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);
  const spec = spellGrantSpecs(draft, catalog).find((entry) => entry.key === 'class:spellcasting')!;
  const fireball = spellPickerEntries(library, 'Wizard', '2024', 3).find((entry) => entry.name === 'Fireball')!;
  assert.ok(fireball, 'Level 3 Wizard spells are offered at Wizard level 5');
  assert.ok(
    spellPickerEntries(library, 'Wizard', '2024', 2).length > 0,
    'Level 2 Wizard spells are offered at Wizard level 5',
  );
  const polymorph = spellPickerEntries(library, 'Wizard', '2024', 4).find((entry) => entry.name === 'Polymorph')!;
  assert.ok(polymorph, 'Polymorph exists as a level 4 Wizard spell');
  draft.spellPicks['class:spellcasting'] = [
    spellFromLibrary(fireball, spec, '2024'),
    spellFromLibrary(polymorph, spec, '2024'),
  ];
  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.deepEqual(character.spells.items.map((spell) => spell.name), ['Fireball']);
  assert.equal(character.spells.items[0].level, 3);
});

test('Builder always-prepared subclass spells: domain, oath, patron and origin spells unlock with spell level', async () => {
  // 2024 Cleric: domain spells are always prepared and count apart from the class picks.
  const cleric = blankDraft('2024');
  cleric.classSlug = 'cleric';
  cleric.classLevel = 1;
  const clericCatalog = await loadDraftCatalog(cleric);
  const clericPicker = clericCatalog.klass!.features.find((trait) => trait.subclassChoice)!;
  assert.deepEqual(
    spellGrantSpecs(cleric, clericCatalog).find((spec) => spec.key === 'class:spellcasting')!.alwaysPrepared,
    [],
    'No subclass yet, so no always-prepared spells',
  );

  cleric.classLevel = 3;
  cleric.choices[`class:${clericPicker.id}`] = ['Life Domain'];
  const life3 = spellGrantSpecs(cleric, clericCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.equal(life3.leveledCount, 6, 'Domain spells do not change the class pick count');
  assert.deepEqual(
    life3.alwaysPrepared.map((spell) => spell.name),
    ['Bless', 'Cure Wounds', 'Aid', 'Lesser Restoration'],
    'Life Domain spells of level 1 and 2 at Cleric level 3',
  );
  assert.equal(life3.alwaysPreparedSource, 'Cleric · Life Domain Spells');

  cleric.classLevel = 5;
  const life5 = spellGrantSpecs(cleric, clericCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.deepEqual(
    life5.alwaysPrepared.map((spell) => spell.name),
    ['Bless', 'Cure Wounds', 'Aid', 'Lesser Restoration', 'Mass Healing Word', 'Revivify'],
    'Level 3 domain spells join at Cleric level 5',
  );

  // 2014 Paladin: Oath spells become always prepared when the class reaches their spell level.
  const paladin = blankDraft('2014');
  paladin.classSlug = 'paladin';
  paladin.classLevel = 3;
  const paladinCatalog = await loadDraftCatalog(paladin);
  const oathPicker = paladinCatalog.klass!.features.find((trait) => trait.subclassChoice)!;
  paladin.choices[`class:${oathPicker.id}`] = ['Oath of Vengeance'];
  const oath3 = spellGrantSpecs(paladin, paladinCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.deepEqual(
    oath3.alwaysPrepared.map((spell) => spell.name),
    ['Bane', "Hunter's Mark"],
    'Only level 1 Oath spells at Paladin level 3',
  );

  // 2014 Warlock patrons only expand the spell list: nothing is given for free.
  const archfey = blankDraft('2014');
  archfey.classSlug = 'warlock';
  archfey.classLevel = 3;
  const archfeyCatalog = await loadDraftCatalog(archfey);
  const patronPicker = archfeyCatalog.klass!.features.find((trait) => trait.subclassChoice)!;
  archfey.choices[`class:${patronPicker.id}`] = ['The Archfey'];
  const archfeySpec = spellGrantSpecs(archfey, archfeyCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.deepEqual(archfeySpec.alwaysPrepared, [], '2014 Archfey has an expanded list, not always-prepared spells');

  // 2024 Warlock: patron spells are always prepared.
  const fiend = blankDraft('2024');
  fiend.classSlug = 'warlock';
  fiend.classLevel = 3;
  const fiendCatalog = await loadDraftCatalog(fiend);
  const fiendPicker = fiendCatalog.klass!.features.find((trait) => trait.subclassChoice)!;
  fiend.choices[`class:${fiendPicker.id}`] = ['Fiend Patron'];
  const fiend3 = spellGrantSpecs(fiend, fiendCatalog).find((spec) => spec.key === 'class:spellcasting')!;
  assert.deepEqual(
    fiend3.alwaysPrepared.map((spell) => spell.name),
    ['Burning Hands', 'Command', 'Scorching Ray', 'Suggestion'],
    'Fiend Patron spells of level 1 and 2 at Warlock level 3',
  );
});

test('Builder always-prepared subclass spells map to the sheet without using a pick', async () => {
  const draft = blankDraft('2024');
  draft.name = 'Faithful Healer';
  draft.speciesSlug = 'goliath';
  draft.backgroundSlug = 'soldier';
  draft.classSlug = 'cleric';
  draft.classLevel = 3;
  const catalog = await loadDraftCatalog(draft);
  const picker = catalog.klass!.features.find((trait) => trait.subclassChoice)!;
  draft.choices[`class:${picker.id}`] = ['Life Domain'];
  const spec = spellGrantSpecs(draft, catalog).find((entry) => entry.key === 'class:spellcasting')!;
  const library = normalizeLibraryList([...phbSpellsJson, ...xgeSpellsJson]);

  // Same steps as the spell picker: resolve the always-prepared spells against the library.
  const autoSpells = spec.alwaysPrepared.map((item) => {
    const entry = spellEntryForName(library, item.name, item.level, 'Cleric', '2024')!;
    assert.ok(entry, `${item.name} is in the spell library`);
    return {
      ...spellFromLibrary(entry, { ...spec, source: spec.alwaysPreparedSource!, freeCastLeveled: false }, '2024'),
      id: `always:${item.name}`,
      alwaysPrepared: true,
    };
  });
  const cantrips = spellPickerEntries(library, 'Cleric', '2024', 0).slice(0, spec.cantripCount);
  const level1 = spellPickerEntries(library, 'Cleric', '2024', 1);
  const level2 = spellPickerEntries(library, 'Cleric', '2024', 2);
  const autoNames = new Set(autoSpells.map((spell) => spell.name.toLowerCase()));
  const manualLeveled = [...level1, ...level2]
    .filter((entry) => !autoNames.has(entry.name.toLowerCase()))
    .slice(0, 7)
    .map((entry) => spellFromLibrary(entry, spec, '2024'));
  assert.equal(manualLeveled.length, 7, 'One more leveled spell than the Cleric level 3 limit of 6');
  draft.spellPicks['class:spellcasting'] = [
    ...autoSpells,
    ...cantrips.map((entry) => spellFromLibrary(entry, spec, '2024')),
    ...manualLeveled,
  ];

  // The draft keeps the always-prepared flag through save and load.
  const normalized = normalizeDraft(JSON.parse(JSON.stringify(draft)));
  assert.equal(normalized.spellPicks['class:spellcasting'].filter((spell) => spell.alwaysPrepared).length, 4);

  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  const names = character.spells.items.map((spell) => spell.name);
  for (const name of ['Bless', 'Cure Wounds', 'Aid', 'Lesser Restoration']) {
    assert.ok(names.includes(name), `${name} is always prepared on the sheet`);
  }
  const bless = character.spells.items.find((spell) => spell.name === 'Bless')!;
  assert.equal(bless.alwaysPrepared, true);
  assert.equal(bless.source, 'Cleric · Life Domain Spells');
  assert.equal(bless.freeCast, false);
  assert.equal(
    character.spells.items.filter((spell) => !spell.alwaysPrepared && spell.level > 0).length,
    6,
    'The 7th leveled pick is dropped; always-prepared spells do not use a pick',
  );
  assert.equal(character.spells.items.filter((spell) => !spell.alwaysPrepared && spell.level === 0).length, spec.cantripCount);
});

test('The Pugilist (2024, third party) builds a sheet with subclass features, packs, and Iron Chin AC', async () => {
  const pugilist = await getClassBySlug('pugilist', '2024');
  assert.ok(pugilist);
  assert.equal(pugilist.name, 'Pugilist');
  assert.equal(pugilist.source, 'Pugilist 2024');
  assert.equal(pugilist.hitDie, 10);
  assert.deepEqual(pugilist.primaryAbility, ['str']);
  assert.deepEqual(pugilist.savingThrows, ['str', 'con']);
  assert.equal(await getClassBySlug('pugilist', '2014'), null);
  const picker = pugilist.features.find((trait) => trait.id === 'subclass');
  assert.equal(picker?.subclassChoice, true);
  assert.equal(picker?.level, 3);
  assert.deepEqual(
    picker?.choice?.options?.map((option) => option.value),
    ['Dog and Hound', 'Hand of Dread', 'Piss and Vinegar', 'Street Saint', 'Squared Circle', 'Sweet Science'],
  );
  // Every 2024 class loop test skips optional data; check the Pugilist ladder here.
  const levels = new Set(pugilist.features.map((trait) => trait.level));
  for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
    assert.ok(levels.has(level), `Pugilist has a feature at level ${level}`);
  }
  assert.equal(pugilist.features.find((trait) => trait.id === 'epic-boon')?.level, 19);
  assert.equal(pugilist.features.find((trait) => trait.id === 'subclass-feature-17')?.level, 17);

  // Starting equipment packs.
  const result = await getEquipmentByClass('pugilist', '2024');
  assert.ok(result);
  const packs = result.packs;
  assert.deepEqual(packs.map((pack) => pack.id), ['A', 'B']);
  assert.equal(packs[0].gold, 31);
  assert.equal(packs[0].label, 'Club, Handaxe, Gaming Set, Dungeoneer\u2019s Pack, and 31 GP');
  assert.equal(packs[1].gold, 50);
  assert.equal(packs[1].goldOnly, true);
  const packA = packs[0].items.map((item) => item.name);
  for (const name of ['Club', 'Handaxe', 'Gaming Set', 'Dungeoneer’s Pack']) {
    assert.ok(packA.includes(name), `pack A has ${name}`);
  }

  // Build a level 6 Dwarf Pugilist (Dog and Hound) with the Soldier background.
  const draft = blankDraft('2024');
  draft.name = 'Marla Vane';
  draft.speciesSlug = 'dwarf';
  draft.backgroundSlug = 'soldier';
  draft.classSlug = 'pugilist';
  draft.classLevel = 6;
  draft.abilityMethod = 'manual';
  draft.abilityBase = { str: 16, dex: 12, con: 16, int: 8, wis: 10, cha: 10 };
  draft.backgroundAsiMode = '+2/+1';
  draft.backgroundAsiPlus2 = 'str';
  draft.backgroundAsiPlus1 = ['con'];
  draft.choices = {
    'species:languages': ['Elvish', 'Giant'],
    'class:skill-proficiencies': ['athletics', 'intimidation'],
    'class:subclass': ['Dog and Hound'],
  };
  draft.equipment.classPack = 'A';
  draft.equipment.backgroundMode = 'equipment';
  draft.equipment.coins = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 };

  const [species, background, klass, equipment] = await Promise.all([
    getSpeciesBySlug('dwarf', '2024'),
    getBackgroundBySlug('soldier', '2024'),
    getClassBySlug('pugilist', '2024'),
    getEquipmentByClass('pugilist', '2024'),
  ]);
  const catalog = { species, background, klass, equipment };
  const issues = draftIssues(draft, catalog);
  assert.deepEqual(issues.species, []);
  assert.deepEqual(issues.background, []);
  assert.deepEqual(issues.class, []);
  assert.deepEqual(issues.abilities, []);
  assert.deepEqual(issues.equipment, []);

  const character = buildCharacterFromDraft(blankCharacter(), draft, catalog, NOW);
  assert.equal(character.class_line, 'Pugilist 6');
  assert.equal(character.ruleset_source, 'PHB 2024');
  const names = character.features.map((feature) => feature.name);
  for (const name of ['Fisticuffs', 'Iron Chin', 'Moxie', 'Heavy Hitter', 'Dig Deep', 'Extra Attack', 'Haymaker', 'Moxie-Fueled Fists', 'Brawler’s Best Friend', 'Mutt With Moxie', 'Coordinated Attack']) {
    assert.ok(names.includes(name), `sheet has ${name}`);
  }
  assert.equal(names.includes('Subclass Feature'), false, 'the chosen subclass replaces the placeholders');
  assert.equal(names.includes('One-Two Punch'), false, 'Moxie effects stay in the Moxie text, not as extra features');
  // Moxie tracker: 4 points at level 6, regained on a Short or Long Rest.
  const moxie = character.features.find((feature) => feature.name === 'Moxie');
  assert.equal(moxie?.uses?.max, 4);
  assert.equal(moxie?.uses?.recharge, 'short');

  // Starting gear: armor stays unworn, weapons are ready.
  const armor = character.inventory.items.filter((item) => item.tags.includes('Armor') || item.tags.includes('Shield'));
  assert.equal(armor.every((item) => item.equipped === false), true);
  assert.equal(character.inventory.items.find((item) => item.name === 'Club')?.equipped, true);
  // Iron Chin: STR 16 DEX 12 CON 16, no armor worn -> 12 + 3 = 15.
  assert.equal(character.ac, 15);
  assert.equal(character.ability_scores.con, 17, '16 + 1 from the Soldier background');

  // Equipping armor on the sheet replaces Iron Chin with the armor formula.
  const owned = character.inventory.items.find((item) => item.name === 'Club');
  assert.ok(owned);
  const leather = {
    ...owned,
    id: 'leather-1',
    name: 'Leather Armor',
    tags: ['Armor'],
    armorKind: 'armor' as const,
    acBase: 11,
    acDexBonus: true,
    acMaxBonus: null,
    equipped: false,
  };
  const withLeather = { ...character, inventory: { ...character.inventory, items: [...character.inventory.items, leather] } };
  assert.equal(armorClassFor(withLeather), 15, 'Leather Armor not worn yet: Iron Chin still applies');
  const worn = { ...withLeather, inventory: { ...withLeather.inventory, items: withLeather.inventory.items.map((item) => (item.id === 'leather-1' ? { ...item, equipped: true } : item)) } };
  assert.equal(armorClassFor(worn), 12, 'worn Leather Armor: 11 + DEX (+1)');
  assert.equal(syncArmorClass(worn, withLeather).ac, 12);
});

test('Pugilist subclass features unlock at levels 3, 6, 11, and 17 for all six subclasses', () => {
  const pugilist = CLASSES_2024.find((entry) => entry.slug === 'pugilist');
  assert.ok(pugilist);
  const picker = pugilist.features.find((trait) => trait.id === 'subclass');
  const options = picker?.choice?.options?.map((option) => option.value) ?? [];
  for (const option of options) {
    const draft = blankDraft('2024');
    draft.classSlug = 'pugilist';
    draft.choices = { 'class:subclass': [option] };
    const expected: Record<number, number> = { 3: 2, 6: 1, 11: 1, 17: 1 };
    for (const level of [3, 6, 11, 17]) {
      const features = availableClassFeatures(pugilist, level, draft.choices, 'class');
      const subclassFeatures = features.filter((trait) => trait.subclass === option && trait.level === level);
      assert.equal(subclassFeatures.length, expected[level], `${option} at level ${level}`);
      assert.equal(features.filter((trait) => trait.subclass === option).every((trait) => (trait.level ?? 1) <= level), true);
      assert.equal(features.some((trait) => trait.id === `subclass-feature-${level}`), false, `${option} drops placeholder ${level}`);
    }
  }
});
