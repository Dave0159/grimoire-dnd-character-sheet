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
  const charactersPolicy = sql.slice(sql.indexOf('create policy "Owners manage own characters"'), sql.indexOf('-- Shared spell library'));
  assert.ok(charactersPolicy.length > 0, 'the characters owner policy should be present');
  assert.equal((charactersPolicy.match(/create policy/gi) ?? []).length, 1, 'only the owner policy should exist on public.characters');
  assert.doesNotMatch(charactersPolicy, /to anon/i);
});

test('spell library is readable by everyone, writable only as homebrew by its owner, and seeds stay locked', () => {
  assert.match(sql, /create table if not exists public\.spell_library/i);
  assert.match(sql, /alter table public\.spell_library enable row level security/i);
  assert.match(sql, /grant select on table public\.spell_library to anon, authenticated;/i);
  assert.match(sql, /grant insert, update, delete on table public\.spell_library to authenticated;/i);
  assert.doesNotMatch(sql, /grant [^;]*insert[^;]* on table public\.spell_library to anon/i);
  for (const policy of ['Users add their own homebrew spells', 'Users edit their own homebrew spells', 'Users delete their own homebrew spells']) {
    const start = sql.indexOf(`create policy "${policy}"`);
    assert.ok(start >= 0, `${policy} should exist`);
    const body = sql.slice(start, sql.indexOf(';', start));
    assert.match(body, /to authenticated/i);
    assert.match(body, /auth\.uid\(\) = owner_id/i);
    assert.match(body, /homebrew = true/i);
    assert.match(body, /seed_key is null/i);
  }
  const selectStart = sql.indexOf('create policy "Anyone can read the shared spell library"');
  const selectPolicy = sql.slice(selectStart, sql.indexOf(';', selectStart));
  assert.match(selectPolicy, /for select\s+to anon, authenticated\s+using \(true\)/i);
});

test('characters store a ruleset column that defaults to 2024 and only allows 2024 or 2014', () => {
  assert.match(sql, /ruleset text not null default '2024' check \(ruleset in \('2024', '2014'\)\)/i);
  assert.match(sql, /alter table public\.characters add column if not exists ruleset text not null default '2024';/i);
  assert.match(sql, /add constraint characters_ruleset_check check \(ruleset in \('2024', '2014'\)\)/i);
});

test('characters store a bounded avatar_base64 data URL column with a migration for existing projects', () => {
  assert.match(
    sql,
    /avatar_base64 text constraint characters_avatar_base64_check check \(\s*avatar_base64 is null\s*or \(char_length\(avatar_base64\) <= 140000 and avatar_base64 like 'data:image\/%'\)\s*\)/i,
  );
  assert.match(sql, /alter table public\.characters add column if not exists avatar_base64 text;/i);
  assert.match(sql, /add constraint characters_avatar_base64_check check/i);
  assert.match(sql, /char_length\(avatar_base64\) <= 140000/i);
  assert.match(sql, /avatar_base64 like 'data:image\/%'/i);
});

test('builder columns migrate additively with bounded checks and owner-only access', () => {
  for (const column of ['ruleset_source text', 'character_details jsonb not null', 'builder_state jsonb', 'ability_method text', 'currency jsonb not null', 'is_complete boolean not null default false']) {
    assert.ok(sql.includes(`add column if not exists ${column}`), `migration adds ${column}`);
  }
  assert.match(sql, /characters_ruleset_source_check check \(\s*ruleset_source is null or ruleset_source in \('PHB 2024', 'PHB 2014', 'Custom'\)/i);
  assert.match(sql, /characters_ability_method_check check \(\s*ability_method is null or ability_method in \('standard-array', 'manual', 'point-buy'\)/i);
  assert.match(sql, /characters_builder_state_size_check check \(\s*builder_state is null or pg_column_size\(builder_state\) <= 200000/i);
  assert.match(sql, /characters_currency_check check \(jsonb_typeof\(currency\) = 'object'\)/i);
  // No new policies are added for the builder columns: the single owner policy still governs the table.
  assert.equal((sql.match(/create policy/gi) ?? []).length, 5);
  assert.doesNotMatch(sql, /create policy[^;]*(builder_state|character_details|ability_method|is_complete|\bcurrency\b)/i);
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
