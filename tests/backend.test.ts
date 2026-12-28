import test from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}

// Demo-mode backend reads window.localStorage. Tests run in their own process.
const storage = new MemoryStorage();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: storage,
  location: { origin: 'http://localhost:3000' },
};

import {
  applyBackup,
  createCharacter,
  deleteCharacter,
  getCharacter,
  getCurrentUser,
  getSharedCharacter,
  isDemoMode,
  listCharacters,
  parseBackupJson,
  setShare,
  signIn,
  signOut,
  updateCharacter,
  updateHp,
  updateSharedHp,
} from '../src/lib/backend';
import { sampleCharacter } from '../src/lib/sample';

test('demo backend: auth, CRUD, HP clamp, share RPC rules, and backup helpers', async (t) => {
  if (!isDemoMode()) {
    t.skip('Supabase env vars are set, so demo mode is not active in this environment.');
    return;
  }

  // Auth validation and demo sign in/out.
  await assert.rejects(() => signIn('not-an-email', 'secret1'), /valid email/i);
  await assert.rejects(() => signIn('demo@example.com', '123'), /at least 6/i);
  const auth = await signIn('Demo@Example.com', 'secret1');
  assert.equal(auth.user?.email, 'demo@example.com');
  assert.equal((await getCurrentUser())?.id, 'demo-owner');

  // Create blank + sample. createCharacter always issues a fresh id and starts unshared.
  assert.deepEqual(await listCharacters(), []);
  const blank = await createCharacter({});
  assert.equal(blank.name, 'Unnamed Adventurer');
  assert.equal(blank.owner_id, 'demo-owner');
  assert.equal(blank.share_enabled, false);
  assert.equal(blank.level, 1);

  const input = sampleCharacter();
  const sample = await createCharacter(input);
  assert.equal(sample.name, 'Zuldrak Jötunheim');
  assert.notEqual(sample.id, input.id);
  assert.equal(sample.owner_id, 'demo-owner');
  assert.equal(sample.share_enabled, false);
  assert.equal((await listCharacters()).length, 2);

  // Update the sheet and read it back.
  const updated = await updateCharacter(sample.id, { ...sample, name: 'Zuldrak the Bold', current_hp: 20, temp_hp: 5 });
  assert.equal(updated.name, 'Zuldrak the Bold');
  assert.equal(updated.subtitle, 'male Goliath Barbarian 3 / Warlock 1');
  assert.equal((await getCharacter(sample.id))?.current_hp, 20);

  // Owner HP updates are clamped in demo mode too.
  const afterHeal = await updateHp(sample.id, 999, -5);
  assert.equal(afterHeal.current_hp, 39);
  assert.equal(afterHeal.temp_hp, 0);
  const afterDamage = await updateHp(sample.id, 10, 6);
  assert.equal(afterDamage.current_hp, 10);
  assert.equal(afterDamage.temp_hp, 6);

  // Share is off by default, so the token yields nothing.
  const originalToken = sample.share_token;
  assert.equal(await getSharedCharacter(originalToken), null);
  assert.equal(await getSharedCharacter('00000000-0000-4000-8000-000000000000'), null);
  assert.equal(await getSharedCharacter('not-a-uuid'), null);
  await assert.rejects(() => updateSharedHp(originalToken, 1, 1), /no longer active/i);

  // Turn sharing on: the public copy omits owner_id and share_token.
  const enabled = await setShare(sample.id, originalToken, true, false);
  assert.equal(enabled.share_enabled, true);
  assert.equal(enabled.share_token, originalToken);
  const shared = await getSharedCharacter(originalToken);
  assert.ok(shared);
  assert.equal(shared?.owner_id, undefined);
  assert.equal(shared?.share_token, '');
  assert.equal(shared?.name, 'Zuldrak the Bold');
  assert.equal(shared?.features.length, 10);

  // Public HP update clamps values and touches only HP fields.
  const sharedHp = await updateSharedHp(originalToken, 999, -4);
  assert.equal(sharedHp.current_hp, 39);
  assert.equal(sharedHp.temp_hp, 0);
  const afterShared = await getSharedCharacter(originalToken);
  assert.equal(afterShared?.current_hp, 39);
  assert.equal(afterShared?.temp_hp, 0);
  assert.equal(afterShared?.name, 'Zuldrak the Bold', 'viewer HP edits must not change other fields');
  assert.equal(afterShared?.actions.length, 4);
  assert.equal(afterShared?.spells.pact.used, 0);
  const clampedLow = await updateSharedHp(originalToken, -12, 7);
  assert.equal(clampedLow.current_hp, 0);
  assert.equal(clampedLow.temp_hp, 7);

  // Regenerating a link invalidates the old token.
  const regenerated = await setShare(sample.id, originalToken, true, true);
  assert.notEqual(regenerated.share_token, originalToken);
  assert.equal(await getSharedCharacter(originalToken), null);
  assert.ok(await getSharedCharacter(regenerated.share_token));
  await assert.rejects(() => updateSharedHp(originalToken, 5, 5), /no longer active/i);

  // Turning sharing off invalidates the current token too.
  const disabled = await setShare(sample.id, regenerated.share_token, false, false);
  assert.equal(disabled.share_enabled, false);
  assert.equal(await getSharedCharacter(regenerated.share_token), null);
  await assert.rejects(() => updateSharedHp(regenerated.share_token, 5, 5), /no longer active/i);

  // Backup parsing and application keep identity/share settings from the open sheet.
  const backup = parseBackupJson(JSON.stringify({ name: 'Backup Hero', level: 7, owner_id: 'attacker', share_enabled: true, share_token: originalToken }));
  assert.equal(backup.name, 'Backup Hero');
  assert.equal(backup.owner_id, undefined);
  assert.equal(backup.share_enabled, false);
  assert.notEqual(backup.share_token, originalToken);
  assert.equal(backup.level, 7);
  assert.throws(() => parseBackupJson('{nope'), /not valid JSON/i);
  assert.throws(() => parseBackupJson('[]'), /must be an object/i);
  assert.throws(() => parseBackupJson('{"level": 3}'), /missing a character name/i);

  const current = (await getCharacter(sample.id))!;
  const merged = applyBackup(current, backup);
  assert.equal(merged.id, current.id);
  assert.equal(merged.owner_id, 'demo-owner');
  assert.equal(merged.share_token, current.share_token);
  assert.equal(merged.share_enabled, current.share_enabled);
  assert.equal(merged.created_at, current.created_at);
  assert.equal(merged.name, 'Backup Hero');
  assert.equal(merged.level, 7);

  // Delete and sign out.
  await deleteCharacter(sample.id);
  assert.equal(await getCharacter(sample.id), null);
  assert.equal((await listCharacters()).length, 1);
  await signOut();
  assert.equal(await getCurrentUser(), null);
});
