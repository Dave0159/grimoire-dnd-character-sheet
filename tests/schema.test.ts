import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const sql = readFileSync(path.join(root, 'supabase/schema.sql'), 'utf8');
const envExample = readFileSync(path.join(root, '.env.example'), 'utf8');

test('schema enables RLS and gives owners full access only to their own rows', () => {
  assert.match(sql, /create table if not exists public\.characters/i);
  assert.match(sql, /owner_id uuid not null references auth\.users\(id\) on delete cascade/i);
  assert.match(sql, /alter table public\.characters enable row level security/i);
  assert.match(sql, /create policy "Owners manage own characters"/i);
  assert.match(sql, /for all\s+to authenticated\s+using \(auth\.uid\(\) = owner_id\)\s+with check \(auth\.uid\(\) = owner_id\)/i);
  assert.equal((sql.match(/create policy/gi) ?? []).length, 1, 'only the owner policy should exist');
  const policy = sql.slice(sql.indexOf('create policy'), sql.indexOf('-- Public share RPCs'));
  assert.doesNotMatch(policy, /to anon/i);
});

test('anonymous visitors have no direct table privileges', () => {
  assert.match(sql, /revoke all on table public\.characters from public;/i);
  assert.match(sql, /revoke all on table public\.characters from anon;/i);
  assert.match(sql, /grant select, insert, update, delete on table public\.characters to authenticated;/i);
  assert.doesNotMatch(sql, /grant [^;]* on table public\.characters to anon/i);
  assert.doesNotMatch(sql, /grant [^;]* on table public\.characters to public/i);
});

test('share fetch RPC is SECURITY DEFINER, gated by share_enabled, and hides owner fields', () => {
  const start = sql.indexOf('create or replace function public.get_shared_character');
  const end = sql.indexOf('-- Helper trigger function is not part of the public API.');
  assert.ok(start >= 0 && end > start);
  const body = sql.slice(start, end);
  assert.match(body, /security definer/i);
  assert.match(body, /set search_path = public/i);
  assert.match(body, /from public\.characters c/i);
  assert.match(body, /c\.share_token = p_token/i);
  assert.match(body, /c\.share_enabled = true/i);
  assert.match(body, /to_jsonb\(c\) - 'owner_id'/i);
  assert.match(body, /grant execute on function public\.get_shared_character\(uuid\) to anon, authenticated;/i);
});

test('shared HP RPC updates only HP columns, clamps values, and validates the token', () => {
  const start = sql.indexOf('create or replace function public.update_shared_hp');
  const end = sql.indexOf('-- Helper trigger function is not part of the public API.', start);
  assert.ok(start >= 0 && end > start);
  const body = sql.slice(start, end);

  assert.match(body, /security definer/i);
  assert.match(body, /set search_path = public/i);
  assert.match(body, /p_token uuid,\s+p_current_hp int,\s+p_temp_hp int/i);
  assert.match(body, /where c\.share_token = p_token\s+and c\.share_enabled = true/i);
  assert.match(body, /greatest\(0, least\(c\.max_hp, coalesce\(p_current_hp, c\.current_hp\)\)\)/i);
  assert.match(body, /greatest\(0, coalesce\(p_temp_hp, c\.temp_hp\)\)/i);
  assert.match(body, /if not found then\s+raise exception 'Invalid or disabled share token';/i);
  assert.match(body, /return to_jsonb\(updated_row\);/i);
  assert.match(body, /grant execute on function public\.update_shared_hp\(uuid, int, int\) to anon, authenticated;/i);

  // Inspect only the UPDATE ... SET block: no non-HP column may appear there.
  const setBlock = body.match(/update public\.characters c\s+set([\s\S]*?)\s+where c\.share_token/i)?.[1] ?? '';
  assert.ok(setBlock.length > 0);
  const assignedColumns = [...setBlock.matchAll(/^\s*([a-z_]+)\s*=/gim)].map((match) => match[1]);
  assert.deepEqual(assignedColumns.sort(), ['current_hp', 'temp_hp', 'updated_at']);
  for (const forbidden of ['name', 'max_hp', 'inventory', 'spells', 'actions', 'conditions', 'owner_id', 'share_enabled', 'share_token', 'heroic_inspiration']) {
    assert.doesNotMatch(setBlock, new RegExp(`^\\s*${forbidden}\\s*=`, 'im'), `${forbidden} must not be assignable through update_shared_hp`);
  }
});

test('function execute privileges are revoked from PUBLIC before granting to anon/authenticated', () => {
  assert.match(sql, /revoke all on function public\.get_shared_character\(uuid\) from public;/i);
  assert.match(sql, /revoke all on function public\.update_shared_hp\(uuid, int, int\) from public;/i);
  assert.match(sql, /revoke all on function public\.touch_characters_updated_at\(\) from public;/i);
});

test('.env.example documents the two public Supabase variables', () => {
  assert.match(envExample, /^NEXT_PUBLIC_SUPABASE_URL=/m);
  assert.match(envExample, /^NEXT_PUBLIC_SUPABASE_ANON_KEY=/m);
});
