import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DICE_HISTORY_LIMIT,
  DICE_SIDES,
  DICE_TYPES,
  cryptoRandomInt,
  formatD100Pair,
  diceHistoryKey,
  DICE_HISTORY_KEY,
  pushDiceHistory,
  rollD100,
  rollDice,
  type DiceType,
  type DiceRoll,
} from '../src/lib/dice';
import { characterPdfTitle } from '../src/lib/print';

/** Deterministic replacement for the crypto source: returns the next scripted value. */
function sequence(values: number[]) {
  let index = 0;
  return (maxExclusive: number): number => {
    const value = values[index % values.length];
    index += 1;
    return value % maxExclusive;
  };
}

test('all seven die types are available', () => {
  assert.deepEqual([...DICE_TYPES], ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100']);
  for (const die of DICE_TYPES) assert.ok(DICE_SIDES[die] >= 4, `${die} has sides`);
});

test('d20 rolls flag Natural 20 and Natural 1 using the die face, not the modified total', () => {
  const crit = rollDice('d20', 1, 0, () => 19);
  assert.deepEqual(crit.values, [20]);
  assert.equal(crit.total, 20);
  assert.equal(crit.natural20, true);
  assert.equal(crit.natural1, false);

  const fail = rollDice('d20', 1, 5, () => 0);
  assert.deepEqual(fail.values, [1]);
  assert.equal(fail.total, 6);
  assert.equal(fail.natural1, true);
  assert.equal(fail.natural20, false);

  const mixed = rollDice('d20', 3, 5, sequence([0, 9, 19]));
  assert.deepEqual(mixed.values, [1, 10, 20]);
  assert.equal(mixed.total, 36);
  assert.equal(mixed.natural20, true);
  assert.equal(mixed.natural1, true);

  const otherDie = rollDice('d6', 1, 0, () => 5);
  assert.deepEqual(otherDie.values, [6]);
  assert.equal(otherDie.natural20, false);
  assert.equal(otherDie.natural1, false);
});

test('die count is clamped to 1-10 and the modifier to -5..+20', () => {
  const low = rollDice('d6', 0, -99, () => 0);
  assert.equal(low.count, 1);
  assert.equal(low.modifier, -5);
  assert.deepEqual(low.values, [1]);
  assert.equal(low.total, -4);

  const high = rollDice('d4', 99, 99, () => 3);
  assert.equal(high.count, 10);
  assert.equal(high.modifier, 20);
  assert.equal(high.values.length, 10);
  assert.equal(high.total, 60);

  const text = rollDice('d8', '3', '4', () => 0);
  assert.equal(text.count, 3);
  assert.equal(text.modifier, 4);
  assert.equal(text.total, 7);
});

test('d100 shows the tens and units dice and treats 00 + 0 as 100', () => {
  assert.deepEqual(rollD100(sequence([0, 0])), { tens: 0, units: 0, total: 100 });
  assert.deepEqual(rollD100(sequence([9, 0])), { tens: 90, units: 0, total: 90 });
  assert.deepEqual(rollD100(sequence([0, 7])), { tens: 0, units: 7, total: 7 });
  assert.deepEqual(rollD100(sequence([8, 5])), { tens: 80, units: 5, total: 85 });
  assert.equal(formatD100Pair({ tens: 80, units: 5 }), '80 + 5');
  assert.equal(formatD100Pair({ tens: 0, units: 0 }), '00 + 0');

  const one = rollDice('d100', 1, 0, sequence([8, 5]));
  assert.deepEqual(one.values, [85]);
  assert.deepEqual(one.details, [{ tens: 80, units: 5, total: 85 }]);
  assert.equal(one.total, 85);
  assert.equal(one.natural20, false);

  const two = rollDice('d100', 2, 0, sequence([0, 0, 9, 9]));
  assert.deepEqual(two.values, [100, 99]);
  assert.equal(two.total, 199);
  assert.equal(two.details.length, 2);
});

test('crypto random integers stay in range for every die size', () => {
  assert.equal(cryptoRandomInt(1), 0);
  for (const die of DICE_TYPES) {
    const sides = DICE_SIDES[die];
    for (let i = 0; i < 200; i += 1) {
      const value = cryptoRandomInt(sides);
      assert.ok(Number.isInteger(value) && value >= 0 && value < sides, `${die} value ${value} in [0, ${sides})`);
    }
  }
  for (let i = 0; i < 200; i += 1) {
    const value = rollDice('d20').values[0];
    assert.ok(value >= 1 && value <= 20);
  }
  for (let i = 0; i < 200; i += 1) {
    const die = rollDice('d100').details[0];
    assert.ok(die.tens >= 0 && die.tens <= 90 && die.tens % 10 === 0);
    assert.ok(die.units >= 0 && die.units <= 9);
    assert.ok(die.total >= 1 && die.total <= 100);
  }
});

test('dice history keeps only the newest 15 rolls', () => {
  let history: DiceRoll[] = [];
  for (let i = 0; i < 20; i += 1) history = pushDiceHistory(history, rollDice('d6', 1, 0, () => i % 6));
  assert.equal(history.length, DICE_HISTORY_LIMIT);
  assert.equal(history.length, 15);
  assert.equal(history[0].values[0], (19 % 6) + 1);
  assert.notEqual(history[0].id, history[1].id);
});

test('PDF export title uses the character name and stays file-safe', () => {
  assert.equal(characterPdfTitle('Aria Stormwind'), 'Aria-Stormwind-Character-Sheet');
  assert.equal(characterPdfTitle('  Aria   Stormwind  '), 'Aria-Stormwind-Character-Sheet');
  assert.equal(characterPdfTitle('Éowyn'), 'Eowyn-Character-Sheet');
  assert.equal(characterPdfTitle('A/B:C*D'), 'ABCD-Character-Sheet');
  assert.equal(characterPdfTitle('???'), 'Character-Character-Sheet');
  assert.equal(characterPdfTitle(''), 'Character-Character-Sheet');
});

test('dice history key is separate for each character scope', () => {
  assert.equal(diceHistoryKey(), DICE_HISTORY_KEY);
  assert.equal(diceHistoryKey('  '), DICE_HISTORY_KEY);
  assert.equal(diceHistoryKey('char-a'), `${DICE_HISTORY_KEY}:char-a`);
  assert.notEqual(diceHistoryKey('char-a'), diceHistoryKey('char-b'));
});
