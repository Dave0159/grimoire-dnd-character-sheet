import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_CONDITIONS,
  addBuiltinCondition,
  combineBadges,
  conditionDisplayName,
  conditionEffects,
  conditionSummary,
  createCustomCondition,
  findBuiltin,
  remindersFromConditions,
  remindersFor,
  removeCondition,
  setExhaustionLevel,
} from '../src/lib/conditions';

test('the library has all 15 D&D 5e (2024) conditions', () => {
  assert.equal(BUILTIN_CONDITIONS.length, 15);
  assert.deepEqual(
    BUILTIN_CONDITIONS.map((condition) => condition.name),
    ['Blinded', 'Charmed', 'Deafened', 'Exhaustion', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious'],
  );
  for (const condition of BUILTIN_CONDITIONS) {
    assert.ok(condition.summary.length > 10, `${condition.name} needs a summary`);
    assert.ok(condition.effects.length > 0, `${condition.name} needs rules text`);
  }
  assert.equal(findBuiltin('poisoned')?.name, 'Poisoned');
  assert.equal(findBuiltin('nope'), undefined);
});

test('adding and removing built-in conditions (non-stacking except Exhaustion)', () => {
  let active = addBuiltinCondition([], 'poisoned');
  assert.equal(active.length, 1);
  assert.equal(active[0].name, 'Poisoned');
  active = addBuiltinCondition(active, 'poisoned');
  assert.equal(active.length, 1, 'a second Poisoned does not stack');
  active = addBuiltinCondition(active, 'frightened');
  assert.equal(active.length, 2);
  active = removeCondition(active, 'poisoned');
  assert.deepEqual(active.map((condition) => condition.id), ['frightened']);
  assert.deepEqual(addBuiltinCondition([], 'not-a-condition'), []);
});

test('Exhaustion stacks from 1 to 6 and can be removed', () => {
  let active = addBuiltinCondition([], 'exhaustion');
  assert.equal(active[0].level, 1);
  active = addBuiltinCondition(active, 'exhaustion');
  assert.equal(active[0].level, 2);
  assert.equal(conditionDisplayName(active[0]), 'Exhaustion 2');
  assert.match(conditionSummary(active[0]), /Level 2/);
  assert.ok(conditionEffects(active[0]).some((line) => line.includes('reduced by 4')));
  assert.ok(conditionEffects(active[0]).some((line) => line.includes('10 feet')));
  active = setExhaustionLevel(active, 6);
  active = addBuiltinCondition(active, 'exhaustion');
  assert.equal(active[0].level, 6, 'Exhaustion caps at 6');
  active = setExhaustionLevel(active, 3);
  assert.equal(active[0].level, 3);
  assert.equal(setExhaustionLevel(active, 0).length, 0);
  assert.equal(conditionEffects(active[0]).length, 4);
});

test('conditions produce the expected roll reminders', () => {
  const poisoned = remindersFromConditions([{ id: 'poisoned', conditionId: 'poisoned', name: 'Poisoned' }]);
  assert.equal(remindersFor(poisoned, 'attack')[0]?.mode, 'D');
  assert.equal(remindersFor(poisoned, 'skill')[0]?.mode, 'D');
  assert.equal(remindersFor(poisoned, 'save').length, 0);

  const restrained = remindersFromConditions([{ id: 'restrained', conditionId: 'restrained', name: 'Restrained' }]);
  assert.equal(remindersFor(restrained, 'save', 'dex')[0]?.mode, 'D');
  assert.equal(remindersFor(restrained, 'save', 'str').length, 0);
  assert.equal(remindersFor(restrained, 'attack')[0]?.mode, 'D');

  const paralyzed = remindersFromConditions([{ id: 'paralyzed', conditionId: 'paralyzed', name: 'Paralyzed' }]);
  assert.equal(remindersFor(paralyzed, 'save', 'str')[0]?.mode, 'FAIL');
  assert.equal(remindersFor(paralyzed, 'save', 'dex')[0]?.mode, 'FAIL');
  assert.equal(remindersFor(paralyzed, 'save', 'con').length, 0);

  const invisible = remindersFromConditions([{ id: 'invisible', conditionId: 'invisible', name: 'Invisible' }]);
  assert.equal(remindersFor(invisible, 'attack')[0]?.mode, 'A');
  assert.equal(remindersFor(invisible, 'initiative')[0]?.mode, 'A');

  const incapacitated = remindersFromConditions([{ id: 'incapacitated', conditionId: 'incapacitated', name: 'Incapacitated' }]);
  assert.equal(remindersFor(incapacitated, 'initiative')[0]?.mode, 'D');

  const grappled = remindersFromConditions([{ id: 'grappled', conditionId: 'grappled', name: 'Grappled' }]);
  assert.match(remindersFor(grappled, 'attack')[0]?.reason ?? '', /other than the grappler/);

  const exhaustion = remindersFromConditions([{ id: 'exhaustion', conditionId: 'exhaustion', name: 'Exhaustion', level: 2 }]);
  assert.equal(exhaustion.length, 4);
  assert.match(exhaustion[0].reason, /−4/);
  assert.ok(remindersFor(exhaustion, 'save').length > 0);
  assert.ok(remindersFor(exhaustion, 'skill').length > 0);
  assert.ok(remindersFor(exhaustion, 'attack').length > 0);
});

test('Charmed, Deafened, and Petrified have no wrong outgoing-roll reminders', () => {
  const none = remindersFromConditions([
    { id: 'charmed', conditionId: 'charmed', name: 'Charmed' },
    { id: 'deafened', conditionId: 'deafened', name: 'Deafened' },
  ]);
  assert.equal(none.length, 0);
  const petrified = remindersFromConditions([{ id: 'petrified', conditionId: 'petrified', name: 'Petrified' }]);
  assert.equal(petrified.length, 2);
  assert.ok(petrified.every((reminder) => reminder.mode === 'FAIL' && reminder.scope === 'save'));
});

test('custom conditions split effects by line and add no automatic reminders', () => {
  const custom = createCustomCondition('  Marked by the Seer  ', 'A cold whisper follows you.', 'Attack rolls against you have Advantage.\n\nYou can’t hide from the Seer.');
  assert.ok(custom);
  assert.equal(custom?.custom, true);
  assert.match(custom?.id ?? '', /^custom:/);
  assert.equal(custom?.name, 'Marked by the Seer');
  assert.deepEqual(custom?.effects, ['Attack rolls against you have Advantage.', 'You can’t hide from the Seer.']);
  assert.equal(createCustomCondition('   ', 'x'), null);
  assert.deepEqual(conditionEffects(custom!), ['Attack rolls against you have Advantage.', 'You can’t hide from the Seer.']);
  assert.equal(conditionSummary(custom!), 'A cold whisper follows you.');
  assert.deepEqual(remindersFromConditions([custom!]), []);
});

test('manual and condition badges combine correctly', () => {
  assert.equal(combineBadges(null, []), null);
  assert.equal(combineBadges('A', [])?.label, 'A');
  assert.equal(combineBadges('D', [])?.label, 'D');
  const d = remindersFor(remindersFromConditions([{ id: 'poisoned', conditionId: 'poisoned', name: 'Poisoned' }]), 'skill');
  assert.equal(combineBadges(null, d)?.label, 'D');
  assert.equal(combineBadges('A', d), null, 'Advantage and Disadvantage cancel out');
  assert.equal(combineBadges('D', d)?.label, 'D');
  const fail = remindersFor(remindersFromConditions([{ id: 'stunned', conditionId: 'stunned', name: 'Stunned' }]), 'save', 'str');
  assert.equal(combineBadges('A', fail)?.label, 'FAIL');
});
