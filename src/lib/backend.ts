'use client';

import { getSupabaseBrowser, isSupabaseConfigured, siteUrl } from './supabase';
import {
  backupCharacter,
  blankCharacter,
  characterSubtitle,
  clamp,
  normalizeCharacter,
  sanitizeHp,
  uid,
} from './dnd';
import { libraryId, normalizeLibraryEntry, normalizeLibraryList } from './spell-library';
import { safeNextPath } from './redirect';
import type { Character, HpUpdate, SpellLibraryEntry } from './types';

export interface AppUser {
  id: string;
  email: string;
}

export interface AuthResult {
  user: AppUser | null;
  needsConfirmation?: boolean;
  message?: string;
}

const DEMO_USER_KEY = 'grimoire.demo.user.v1';
const DEMO_CHARS_KEY = 'grimoire.demo.characters.v1';
const DEMO_SPELLS_KEY = 'grimoire.demo.spells.v1';
const DEMO_OWNER_ID = 'demo-owner';
const DEMO_USER_LABEL = 'Local demo';

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function errorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message || fallback);
  }
  return fallback;
}

function friendlyDbError(message: string): string {
  if (/invalid or disabled share token/i.test(message)) return 'This share link is no longer active.';
  if (/row-level security/i.test(message)) return 'You do not have permission to change this character.';
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Could not reach Supabase. Check your connection and project settings.';
  if (/relation .*characters.* does not exist/i.test(message)) return 'The characters table is missing. Run supabase/schema.sql in the Supabase SQL editor.';
  if (/relation .*spell_library.* does not exist|could not find the table .*spell_library/i.test(message))
    return 'The spell_library table is missing. Run supabase/schema.sql and supabase/seed-spells.sql in the Supabase SQL editor.';
  return message;
}

// ---------------------------------------------------------------------------
// Demo mode storage (no Supabase keys configured)
// ---------------------------------------------------------------------------

function demoReadUser(): AppUser | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(DEMO_USER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed.email === 'string' ? { id: DEMO_OWNER_ID, email: parsed.email } : null;
  } catch {
    return null;
  }
}

function demoSetUser(email: string): AppUser {
  const user = { id: DEMO_OWNER_ID, email };
  window.localStorage.setItem(DEMO_USER_KEY, JSON.stringify({ email }));
  return user;
}

function demoReadCharacters(): Character[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(DEMO_CHARS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeCharacter({ ...item, owner_id: DEMO_OWNER_ID }));
  } catch {
    return [];
  }
}

function demoWriteCharacters(characters: Character[]): void {
  window.localStorage.setItem(DEMO_CHARS_KEY, JSON.stringify(characters));
}

function demoReplace(mutate: (characters: Character[]) => Character[]): void {
  demoWriteCharacters(mutate(demoReadCharacters()));
}

function publicSharedCopy(character: Character): Character {
  const copy = normalizeCharacter(character);
  delete copy.owner_id;
  copy.share_token = '';
  return copy;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function getCurrentUser(): Promise<AppUser | null> {
  if (isDemoMode()) return demoReadUser();
  const supabase = getSupabaseBrowser();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ? { id: data.user.id, email: data.user.email ?? '' } : null;
}

function toAppUser(user: { id: string; email?: string | null }): AppUser {
  return { id: user.id, email: user.email ?? '' };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Enter a valid email address.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (isDemoMode()) return { user: demoSetUser(cleanEmail) };

  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Sign in failed. Check your email and password.');
  return { user: toAppUser(data.user) };
}

export async function signUp(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Enter a valid email address.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (isDemoMode()) return { user: demoSetUser(cleanEmail) };

  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error) throw new Error(error.message);
  if (!data.session || !data.user) {
    return {
      user: null,
      needsConfirmation: true,
      message: 'Check your email for a confirmation link, then sign in.',
    };
  }
  return { user: toAppUser(data.user) };
}

export async function signOut(): Promise<void> {
  if (isDemoMode()) {
    if (isBrowser()) window.localStorage.removeItem(DEMO_USER_KEY);
    return;
  }
  const supabase = getSupabaseBrowser();
  if (supabase) await supabase.auth.signOut();
}

export async function sendPasswordReset(email: string): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Enter a valid email address.');
  if (isDemoMode()) return 'Demo mode: no email is sent. Enter a new password on the reset screen.';
  const supabase = getSupabaseBrowser()!;
  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset-password`,
  });
  if (error) throw new Error(error.message);
  return 'If that email has an account, a password reset link is on its way.';
}

export async function updatePassword(password: string): Promise<void> {
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (isDemoMode()) return;
  const supabase = getSupabaseBrowser()!;
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}

/** Demo mode only: start a local browser session. No demo email or password exists. */
export function enterDemo(): AppUser {
  if (!isDemoMode()) throw new Error('Demo mode is off. Sign in with your account.');
  return demoSetUser(DEMO_USER_LABEL);
}

export async function signInWithGoogle(next?: string): Promise<void> {
  if (isDemoMode()) {
    demoSetUser(DEMO_USER_LABEL);
    return;
  }
  const redirect = new URL(`${siteUrl()}/auth/callback`);
  redirect.searchParams.set('next', safeNextPath(next, siteUrl()));
  const supabase = getSupabaseBrowser()!;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirect.toString() },
  });
  if (error) throw new Error(error.message);
}

export async function getAccessToken(): Promise<string | null> {
  if (isDemoMode()) return null;
  const supabase = getSupabaseBrowser();
  if (!supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

// ---------------------------------------------------------------------------
// Characters (owner CRUD — protected by Supabase RLS)
// ---------------------------------------------------------------------------

export async function listCharacters(): Promise<Character[]> {
  if (isDemoMode()) {
    return demoReadCharacters().sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.from('characters').select('*').order('updated_at', { ascending: false });
  if (error) throw new Error(friendlyDbError(error.message));
  return (data ?? []).map((row) => normalizeCharacter(row));
}

export async function getCharacter(id: string): Promise<Character | null> {
  if (isDemoMode()) {
    return demoReadCharacters().find((c) => c.id === id) ?? null;
  }
  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.from('characters').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(friendlyDbError(error.message));
  return data ? normalizeCharacter(data) : null;
}

function freshCharacter(input: Partial<Character>): Character {
  const now = new Date().toISOString();
  const c = normalizeCharacter({
    ...input,
    id: uid(),
    share_token: uid(),
    share_enabled: false,
    owner_id: undefined,
    created_at: now,
    updated_at: now,
  });
  c.subtitle = characterSubtitle(c);
  return c;
}

export async function createCharacter(input: Partial<Character> = {}): Promise<Character> {
  const c = freshCharacter({ ...input, name: (input.name || '').trim() || 'Unnamed Adventurer' });
  if (isDemoMode()) {
    const stored: Character = { ...c, owner_id: DEMO_OWNER_ID };
    demoReplace((characters) => [stored, ...characters]);
    return stored;
  }
  const supabase = getSupabaseBrowser()!;
  const user = await getCurrentUser();
  if (!user) throw new Error('You must sign in to create a character.');
  const { data, error } = await supabase
    .from('characters')
    .insert({ ...c, owner_id: user.id })
    .select('*')
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  return normalizeCharacter(data);
}

export async function updateCharacter(id: string, updates: Character): Promise<Character> {
  const now = new Date().toISOString();
  const normalized = normalizeCharacter({ ...updates, id, updated_at: now });
  normalized.subtitle = characterSubtitle(normalized);
  normalized.owner_id = undefined;

  if (isDemoMode()) {
    let saved: Character | null = null;
    demoReplace((characters) =>
      characters.map((existing) => {
        if (existing.id !== id) return existing;
        saved = {
          ...normalized,
          owner_id: DEMO_OWNER_ID,
          share_token: existing.share_token,
          share_enabled: existing.share_enabled,
          created_at: existing.created_at,
        };
        return saved;
      }),
    );
    if (!saved) throw new Error('Character not found.');
    return saved;
  }

  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase
    .from('characters')
    .update({
      ...normalized,
      owner_id: undefined,
      share_token: undefined,
      share_enabled: undefined,
      created_at: undefined,
      updated_at: now,
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  return normalizeCharacter(data);
}

export async function deleteCharacter(id: string): Promise<void> {
  if (isDemoMode()) {
    demoReplace((characters) => characters.filter((c) => c.id !== id));
    return;
  }
  const supabase = getSupabaseBrowser()!;
  const { error } = await supabase.from('characters').delete().eq('id', id);
  if (error) throw new Error(friendlyDbError(error.message));
}

/** Owner HP-only update. Never sends the rest of the sheet. */
export async function updateHp(id: string, currentHp: number, tempHp: number): Promise<HpUpdate> {
  if (isDemoMode()) {
    let saved: HpUpdate | null = null;
    demoReplace((characters) =>
      characters.map((c) => {
        if (c.id !== id) return c;
        const hp = sanitizeHp(currentHp, c.max_hp, tempHp);
        const updated_at = new Date().toISOString();
        saved = { current_hp: hp.current_hp, temp_hp: hp.temp_hp, updated_at };
        return { ...c, current_hp: saved.current_hp, temp_hp: saved.temp_hp, updated_at };
      }),
    );
    if (!saved) throw new Error('Character not found.');
    return saved;
  }
  const supabase = getSupabaseBrowser()!;
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('characters')
    .update({ current_hp: Math.max(0, Math.trunc(currentHp)), temp_hp: Math.max(0, Math.trunc(tempHp)), updated_at: now })
    .eq('id', id)
    .select('current_hp, temp_hp, updated_at')
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  const row = data as { current_hp: number; temp_hp: number; updated_at: string };
  return { current_hp: row.current_hp, temp_hp: row.temp_hp, updated_at: row.updated_at };
}

export async function setShare(
  id: string,
  currentToken: string,
  enabled: boolean,
  regenerate = false,
): Promise<{ share_enabled: boolean; share_token: string }> {
  const token = regenerate ? uid() : currentToken;
  if (isDemoMode()) {
    let saved: { share_enabled: boolean; share_token: string } | null = null;
    demoReplace((characters) =>
      characters.map((c) => {
        if (c.id !== id) return c;
        saved = { share_enabled: enabled, share_token: token };
        return { ...c, share_enabled: enabled, share_token: token, updated_at: new Date().toISOString() };
      }),
    );
    if (!saved) throw new Error('Character not found.');
    return saved;
  }
  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase
    .from('characters')
    .update({ share_enabled: enabled, share_token: token, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('share_enabled, share_token')
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  return data as { share_enabled: boolean; share_token: string };
}

// ---------------------------------------------------------------------------
// Shared spell library (built-in PHB 2024 list + homebrew spells in the database)
// ---------------------------------------------------------------------------

function demoReadSpells(): SpellLibraryEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(DEMO_SPELLS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return normalizeLibraryList(parsed).map((entry) => ({ ...entry, owner_id: entry.owner_id ?? DEMO_OWNER_ID }));
  } catch {
    return [];
  }
}

function demoWriteSpells(spells: SpellLibraryEntry[]): void {
  window.localStorage.setItem(DEMO_SPELLS_KEY, JSON.stringify(spells));
}

async function builtinSpellLibrary(): Promise<SpellLibraryEntry[]> {
  // Loaded on demand so the spell lists stay out of the first page bundle.
  const [phb, xge] = await Promise.all([
    import('../data/phb-spells.json'),
    import('../data/xge-spells.json'),
  ]);
  const data = [...(phb.default as unknown[]), ...(xge.default as unknown[])];
  return normalizeLibraryList(data);
}

function spellRowToEntry(row: Record<string, unknown>): SpellLibraryEntry | null {
  const data = row.data && typeof row.data === 'object' ? (row.data as Record<string, unknown>) : {};
  return normalizeLibraryEntry({
    ...data,
    id: row.id,
    seed_key: row.seed_key,
    name: row.name,
    level: row.level,
    school: row.school,
    classes: row.classes,
    homebrew: row.homebrew,
    owner_id: row.owner_id,
    source: row.source,
    created_at: row.created_at,
    updated_at: row.updated_at,
  });
}

/** All spells available to a character: homebrew from every user plus the PHB 2024 list. */
export async function listSpellLibrary(): Promise<SpellLibraryEntry[]> {
  const builtin = await builtinSpellLibrary();
  if (isDemoMode()) {
    const local = demoReadSpells();
    const localSeeds = new Set(local.map((entry) => entry.seedKey).filter(Boolean));
    return [...local, ...builtin.filter((entry) => !entry.seedKey || !localSeeds.has(entry.seedKey))];
  }
  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.from('spell_library').select('*').order('name');
  if (error) {
    // Without the table (or offline) the built-in PHB list still works. Saving homebrew reports the missing table.
    return builtin;
  }
  const bySeed = new Map<string, SpellLibraryEntry>();
  const custom: SpellLibraryEntry[] = [];
  for (const row of data ?? []) {
    const entry = spellRowToEntry(row as Record<string, unknown>);
    if (!entry) continue;
    if (entry.seedKey) bySeed.set(entry.seedKey, entry);
    else custom.push(entry);
  }
  return [
    ...custom,
    ...builtin.map((entry) => (entry.seedKey && bySeed.has(entry.seedKey) ? bySeed.get(entry.seedKey)! : entry)),
  ];
}

/** Save a new homebrew spell to the shared library. Other users can then browse and add it. */
export async function createHomebrewSpell(input: SpellLibraryEntry): Promise<SpellLibraryEntry> {
  const now = new Date().toISOString();
  let owner = DEMO_OWNER_ID;
  if (!isDemoMode()) {
    const user = await getCurrentUser();
    if (!user) throw new Error('You must sign in to share a homebrew spell.');
    owner = user.id;
  }
  const entry = normalizeLibraryEntry({
    ...input,
    id: libraryId(),
    seedKey: null,
    homebrew: true,
    source: 'Homebrew',
    owner_id: owner,
    created_at: now,
    updated_at: now,
  });
  if (!entry) throw new Error('Spell name is required.');
  if (isDemoMode()) {
    demoWriteSpells([entry, ...demoReadSpells()]);
    return entry;
  }
  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase
    .from('spell_library')
    .insert({
      id: entry.id,
      seed_key: null,
      name: entry.name,
      level: entry.level,
      school: entry.school,
      classes: entry.classes,
      homebrew: true,
      owner_id: owner,
      source: entry.source,
      data: entry,
    })
    .select('*')
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  return spellRowToEntry(data as Record<string, unknown>) ?? entry;
}

/** Edit one of your own homebrew spells. The database policy blocks edits to other users' rows. */
export async function updateHomebrewSpell(input: SpellLibraryEntry): Promise<SpellLibraryEntry> {
  const user = isDemoMode() ? { id: DEMO_OWNER_ID } : await getCurrentUser();
  if (!user) throw new Error('You must sign in to edit a homebrew spell.');
  const now = new Date().toISOString();
  const entry = normalizeLibraryEntry({
    ...input,
    seedKey: null,
    homebrew: true,
    source: 'Homebrew',
    owner_id: user.id,
    updated_at: now,
  });
  if (!entry) throw new Error('Spell name is required.');
  if (isDemoMode()) {
    let saved: SpellLibraryEntry | null = null;
    demoWriteSpells(
      demoReadSpells().map((existing) => {
        if (existing.id !== entry.id) return existing;
        saved = { ...entry, created_at: existing.created_at };
        return saved;
      }),
    );
    if (!saved) throw new Error('You can only edit your own homebrew spells.');
    return saved;
  }
  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase
    .from('spell_library')
    .update({
      name: entry.name,
      level: entry.level,
      school: entry.school,
      classes: entry.classes,
      source: entry.source,
      data: entry,
      updated_at: now,
    })
    .eq('id', entry.id)
    .select('*')
    .maybeSingle();
  if (error) throw new Error(friendlyDbError(error.message));
  if (!data) throw new Error('You can only edit your own homebrew spells.');
  return spellRowToEntry(data as Record<string, unknown>) ?? entry;
}

/** Delete one of your own homebrew spells. Spells already added to sheets are not touched. */
export async function deleteHomebrewSpell(id: string): Promise<void> {
  if (!id) return;
  if (isDemoMode()) {
    demoWriteSpells(demoReadSpells().filter((entry) => entry.id !== id));
    return;
  }
  const supabase = getSupabaseBrowser()!;
  const { error } = await supabase.from('spell_library').delete().eq('id', id);
  if (error) throw new Error(friendlyDbError(error.message));
}

// ---------------------------------------------------------------------------
// Public share RPCs (anon-safe)
// ---------------------------------------------------------------------------

export async function getSharedCharacter(token: string): Promise<Character | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) return null;
  const cleanToken = token.toLowerCase();

  if (isDemoMode()) {
    const found = demoReadCharacters().find((c) => c.share_enabled && c.share_token.toLowerCase() === cleanToken);
    return found ? publicSharedCopy(found) : null;
  }

  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.rpc('get_shared_character', { p_token: cleanToken });
  if (error) throw new Error(friendlyDbError(error.message));
  if (!data || typeof data !== 'object') return null;
  return publicSharedCopy(normalizeCharacter(data));
}

/** Public HP-only update. The database clamps values and changes no other column. */
export async function updateSharedHp(token: string, currentHp: number, tempHp: number): Promise<HpUpdate> {
  const cleanToken = token.toLowerCase();

  if (isDemoMode()) {
    let saved: HpUpdate | null = null;
    demoReplace((characters) =>
      characters.map((c) => {
        if (!c.share_enabled || c.share_token.toLowerCase() !== cleanToken) return c;
        const hp = sanitizeHp(currentHp, c.max_hp, tempHp);
        const updated_at = new Date().toISOString();
        saved = { current_hp: hp.current_hp, temp_hp: hp.temp_hp, updated_at };
        return { ...c, current_hp: saved.current_hp, temp_hp: saved.temp_hp, updated_at };
      }),
    );
    if (!saved) throw new Error('This share link is no longer active.');
    return saved;
  }

  const supabase = getSupabaseBrowser()!;
  const { data, error } = await supabase.rpc('update_shared_hp', {
    p_token: cleanToken,
    p_current_hp: Math.trunc(currentHp),
    p_temp_hp: Math.trunc(tempHp),
  });
  if (error) throw new Error(friendlyDbError(error.message));
  const row = data as { current_hp: number; temp_hp: number; updated_at?: string };
  return { current_hp: clamp(row.current_hp, 0, Number.MAX_SAFE_INTEGER), temp_hp: Math.max(0, row.temp_hp), updated_at: row.updated_at };
}

// ---------------------------------------------------------------------------
// Live HP sync: Supabase Broadcast (cross-device) + polling fallback in the sheet.
// Demo mode uses BroadcastChannel between tabs on the same browser.
// ---------------------------------------------------------------------------

export function subscribeHp(characterId: string, onHp: (hp: HpUpdate) => void): () => void {
  if (!isBrowser() || !characterId) return () => undefined;

  if (isDemoMode()) {
    if (typeof BroadcastChannel === 'undefined') return () => undefined;
    const channel = new BroadcastChannel(`hp:${characterId}`);
    channel.onmessage = (event) => {
      const payload = event.data as HpUpdate | null;
      if (payload && typeof payload.current_hp === 'number' && typeof payload.temp_hp === 'number') onHp(payload);
    };
    return () => channel.close();
  }

  const supabase = getSupabaseBrowser();
  if (!supabase) return () => undefined;
  const channel = supabase.channel(`hp:${characterId}`, { config: { broadcast: { self: false } } });
  channel.on('broadcast', { event: 'hp' }, (message) => {
    const payload = message.payload as HpUpdate | undefined;
    if (payload && typeof payload.current_hp === 'number' && typeof payload.temp_hp === 'number') onHp(payload);
  });
  channel.subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

export function broadcastHp(characterId: string, hp: HpUpdate): void {
  if (!isBrowser() || !characterId) return;
  if (isDemoMode()) {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(`hp:${characterId}`);
      channel.postMessage(hp);
      channel.close();
    }
    return;
  }
  const supabase = getSupabaseBrowser();
  if (!supabase) return;
  const channel = supabase.channel(`hp:${characterId}`, { config: { broadcast: { self: false } } });
  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      void channel.send({ type: 'broadcast', event: 'hp', payload: hp });
      window.setTimeout(() => void supabase.removeChannel(channel), 400);
    }
  });
  window.setTimeout(() => void supabase.removeChannel(channel), 2500);
}

/** Validate a JSON backup before offering to overwrite the open sheet. */
export function parseBackupJson(text: string): Character {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Backup JSON must be an object.');
  const name = (parsed as { name?: unknown }).name;
  if (typeof name !== 'string' || !name.trim()) throw new Error('Backup JSON is missing a character name.');
  return backupCharacter(parsed);
}

/** Apply a backup over the open character, keeping share settings and identity. */
export function applyBackup(current: Character, backup: Character): Character {
  return normalizeCharacter({
    ...backup,
    id: current.id,
    owner_id: current.owner_id,
    share_token: current.share_token,
    share_enabled: current.share_enabled,
    created_at: current.created_at,
    updated_at: new Date().toISOString(),
  });
}

export { blankCharacter };
