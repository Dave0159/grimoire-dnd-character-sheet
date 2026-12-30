-- D&D 5e (2024) Digital Character Sheet — Supabase schema
-- Run this once in the Supabase SQL Editor for a new or existing project.
-- It creates the owner-only character table, the shared spell library, RLS policies,
-- and the two public share RPCs. After this file, run supabase/seed-spells.sql to add
-- the PHB 2024 spell list.

create extension if not exists pgcrypto;

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  share_token uuid not null unique default gen_random_uuid(),
  share_enabled boolean not null default false,
  name text not null,
  subtitle text not null default '',
  gender text not null default '',
  species text not null default '',
  class_line text not null default '',
  portrait_url text,
  -- Uploaded portrait: only the cropped, compressed data URL is stored (never the raw file).
  -- The character limit keeps the row small; the app also drops quality until it fits.
  avatar_base64 text constraint characters_avatar_base64_check check (
    avatar_base64 is null
    or (char_length(avatar_base64) <= 140000 and avatar_base64 like 'data:image/%')
  ),
  level int not null default 1 check (level between 1 and 20),
  xp int not null default 0 check (xp >= 0),
  xp_next int not null default 300 check (xp_next >= 0),
  current_hp int not null default 10 check (current_hp >= 0),
  max_hp int not null default 10 check (max_hp >= 0),
  temp_hp int not null default 0 check (temp_hp >= 0),
  ac int not null default 10,
  speed int not null default 30,
  initiative_bonus int not null default 0,
  proficiency_bonus int not null default 2,
  heroic_inspiration boolean not null default false,
  ruleset text not null default '2024' check (ruleset in ('2024', '2014')),
  ability_scores jsonb not null default '{"str":10,"dex":10,"con":10,"int":10,"wis":10,"cha":10}'::jsonb,
  saving_throws jsonb not null default '{}'::jsonb,
  skills jsonb not null default '{}'::jsonb,
  senses jsonb not null default '{}'::jsonb,
  proficiencies jsonb not null default '{}'::jsonb,
  defenses jsonb not null default '{"resistances":"","immunities":"","vulnerabilities":""}'::jsonb,
  conditions jsonb not null default '[]'::jsonb,
  actions jsonb not null default '[]'::jsonb,
  spells jsonb not null default '{}'::jsonb,
  inventory jsonb not null default '{}'::jsonb,
  features jsonb not null default '[]'::jsonb,
  background jsonb not null default '{}'::jsonb,
  notes jsonb not null default '[]'::jsonb,
  extras jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Existing projects: add the ruleset column when it is missing.
alter table public.characters add column if not exists ruleset text not null default '2024';
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'characters_ruleset_check'
      and conrelid = 'public.characters'::regclass
  ) then
    alter table public.characters
      add constraint characters_ruleset_check check (ruleset in ('2024', '2014'));
  end if;
end;
$$;

-- Existing projects: add the uploaded portrait column and its size limit.
-- Owners write it through the normal owner-only UPDATE policy. Share visitors cannot
-- change it: update_shared_hp only sets current_hp, temp_hp, and updated_at.
-- get_shared_character returns every column except owner_id and share_token, so the
-- portrait is included in shared reads automatically. No extra policy is needed.
alter table public.characters add column if not exists avatar_base64 text;
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'characters_avatar_base64_check'
      and conrelid = 'public.characters'::regclass
  ) then
    alter table public.characters
      add constraint characters_avatar_base64_check check (
        avatar_base64 is null
        or (char_length(avatar_base64) <= 140000 and avatar_base64 like 'data:image/%')
      );
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Character Builder Wizard columns (draft, details, completion)
-- Only the owner can write these: the owner-only policy below still covers them, and
-- update_shared_hp still changes only current_hp, temp_hp, and updated_at.
-- get_shared_character returns every column except owner_id and share_token, so shared
-- reads include these fields automatically. No extra policy or grant is needed.
-- ---------------------------------------------------------------------------
alter table public.characters add column if not exists ruleset_source text;
alter table public.characters add column if not exists character_details jsonb not null default '{}'::jsonb;
alter table public.characters add column if not exists builder_state jsonb;
alter table public.characters add column if not exists ability_method text;
alter table public.characters add column if not exists currency jsonb not null default '{"cp":0,"sp":0,"ep":0,"gp":0,"pp":0}'::jsonb;
alter table public.characters add column if not exists is_complete boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'characters_ruleset_source_check'
      and conrelid = 'public.characters'::regclass
  ) then
    alter table public.characters
      add constraint characters_ruleset_source_check check (
        ruleset_source is null or ruleset_source in ('PHB 2024', 'PHB 2014', 'Custom')
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'characters_ability_method_check'
      and conrelid = 'public.characters'::regclass
  ) then
    alter table public.characters
      add constraint characters_ability_method_check check (
        ability_method is null or ability_method in ('standard-array', 'manual', 'point-buy')
      );
  end if;

  -- Keep the wizard draft small (a 320x320 portrait data URL plus around 150 KB of JSON).
  if not exists (
    select 1 from pg_constraint
    where conname = 'characters_builder_state_size_check'
      and conrelid = 'public.characters'::regclass
  ) then
    alter table public.characters
      add constraint characters_builder_state_size_check check (
        builder_state is null or pg_column_size(builder_state) <= 200000
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'characters_currency_check'
      and conrelid = 'public.characters'::regclass
  ) then
    alter table public.characters
      add constraint characters_currency_check check (jsonb_typeof(currency) = 'object');
  end if;
end;
$$;

-- Keep updated_at honest even for direct owner updates.
create or replace function public.touch_characters_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists characters_touch_updated_at on public.characters;
create trigger characters_touch_updated_at
  before update on public.characters
  for each row execute function public.touch_characters_updated_at();

-- ---------------------------------------------------------------------------
-- Permissions and Row Level Security
-- ---------------------------------------------------------------------------

alter table public.characters enable row level security;

-- Anonymous visitors get NO direct table privileges. They only get the two RPCs.
revoke all on table public.characters from public;
revoke all on table public.characters from anon;
grant select, insert, update, delete on table public.characters to authenticated;

drop policy if exists "Owners manage own characters" on public.characters;
create policy "Owners manage own characters"
  on public.characters
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- ---------------------------------------------------------------------------
-- Shared spell library: PHB 2024 seeds + user homebrew spells
-- ---------------------------------------------------------------------------

create table if not exists public.spell_library (
  id uuid primary key default gen_random_uuid(),
  seed_key text unique,
  name text not null,
  level int not null default 0 check (level between 0 and 9),
  school text not null default '',
  classes text[] not null default '{}',
  homebrew boolean not null default false,
  owner_id uuid references auth.users(id) on delete cascade,
  source text not null default 'Homebrew',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint spell_library_seed_or_homebrew check (
    (homebrew = true and seed_key is null and owner_id is not null)
    or (homebrew = false and seed_key is not null and owner_id is null)
  )
);

create index if not exists spell_library_name_idx on public.spell_library (lower(name));
create index if not exists spell_library_classes_idx on public.spell_library using gin (classes);

create or replace function public.touch_spell_library_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists spell_library_touch_updated_at on public.spell_library;
create trigger spell_library_touch_updated_at
  before update on public.spell_library
  for each row execute function public.touch_spell_library_updated_at();

alter table public.spell_library enable row level security;

-- Everyone (including signed-out visitors and the PDF import API) can read the library.
-- Only signed-in users can write, and only their own homebrew rows.
revoke all on table public.spell_library from public;
revoke all on table public.spell_library from anon;
grant select on table public.spell_library to anon, authenticated;
grant insert, update, delete on table public.spell_library to authenticated;

drop policy if exists "Anyone can read the shared spell library" on public.spell_library;
create policy "Anyone can read the shared spell library"
  on public.spell_library
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users add their own homebrew spells" on public.spell_library;
create policy "Users add their own homebrew spells"
  on public.spell_library
  for insert
  to authenticated
  with check (auth.uid() = owner_id and homebrew = true and seed_key is null);

drop policy if exists "Users edit their own homebrew spells" on public.spell_library;
create policy "Users edit their own homebrew spells"
  on public.spell_library
  for update
  to authenticated
  using (auth.uid() = owner_id and homebrew = true and seed_key is null)
  with check (auth.uid() = owner_id and homebrew = true and seed_key is null);

drop policy if exists "Users delete their own homebrew spells" on public.spell_library;
create policy "Users delete their own homebrew spells"
  on public.spell_library
  for delete
  to authenticated
  using (auth.uid() = owner_id and homebrew = true and seed_key is null);

revoke all on function public.touch_spell_library_updated_at() from public;

-- ---------------------------------------------------------------------------
-- Public share RPCs (SECURITY DEFINER)
-- ---------------------------------------------------------------------------

-- Returns the shared character only while sharing is enabled.
-- owner_id and share_token are removed from the returned JSON.
create or replace function public.get_shared_character(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select to_jsonb(c) - 'owner_id' - 'share_token'
  from public.characters c
  where c.share_token = p_token
    and c.share_enabled = true;
$$;

-- Updates ONLY current_hp, temp_hp, and updated_at for an active share token.
-- current_hp is clamped to [0, max_hp]; temp_hp is clamped to >= 0.
-- No other column can be changed through this function.
create or replace function public.update_shared_hp(
  p_token uuid,
  p_current_hp int,
  p_temp_hp int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_row record;
begin
  update public.characters c
  set
    current_hp = greatest(0, least(c.max_hp, coalesce(p_current_hp, c.current_hp))),
    temp_hp = greatest(0, coalesce(p_temp_hp, c.temp_hp)),
    updated_at = now()
  where c.share_token = p_token
    and c.share_enabled = true
  returning c.current_hp, c.max_hp, c.temp_hp, c.updated_at
  into updated_row;

  if not found then
    raise exception 'Invalid or disabled share token';
  end if;

  return to_jsonb(updated_row);
end;
$$;

-- RPCs are callable by signed-out visitors and signed-in users.
revoke all on function public.get_shared_character(uuid) from public;
revoke all on function public.update_shared_hp(uuid, int, int) from public;
grant execute on function public.get_shared_character(uuid) to anon, authenticated;
grant execute on function public.update_shared_hp(uuid, int, int) to anon, authenticated;

-- Helper trigger function is not part of the public API.
revoke all on function public.touch_characters_updated_at() from public;

-- Optional: add the table to Supabase Realtime for owner-side table subscriptions.
-- The app primarily uses Broadcast + polling for HP sync, so this is safe to skip.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'characters'
     ) then
    alter publication supabase_realtime add table public.characters;
  end if;
end;
$$;
