-- D&D 5e (2024) Digital Character Sheet — Supabase schema
-- Run this once in the Supabase SQL Editor for a new project.
-- It creates the owner-only table, RLS policies, and the two public share RPCs.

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
