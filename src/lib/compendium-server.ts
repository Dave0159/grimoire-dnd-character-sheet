import {
  normalizeCondition,
  normalizeEquipment,
  normalizeMagicItem,
  normalizeSpell,
  type MasteryMap,
} from './compendium';
import type { CompendiumEntry, CompendiumKind, Mastery, Ruleset } from './types';

/**
 * Server-side loader for the free D&D 5e API (no API key).
 * 2014 = SRD 5.1, 2024 = SRD 5.2. Every request is cached twice:
 * in Node memory for the life of the server and in Next's fetch data cache
 * for 24 hours. Loading a full list needs one API call per entry, so the
 * loader limits parallel requests and retries HTTP 429 / 5xx with backoff.
 */

const API_BASE = 'https://www.dnd5eapi.co/api';
export const COMPENDIUM_REVALIDATE_SECONDS = 86400;
const CACHE_TTL_MS = COMPENDIUM_REVALIDATE_SECONDS * 1000;
const CONCURRENCY = 8;
const MAX_ATTEMPTS = 5;

interface CacheSlot {
  at: number;
  entries: CompendiumEntry[];
}

interface FetchCache {
  entries: Map<string, CacheSlot>;
  detail: Map<string, CompendiumEntry>;
  mastery: Map<string, MasteryMap>;
  inflight: Map<string, Promise<LoadResult>>;
}

interface LoadResult {
  entries: CompendiumEntry[];
  complete: boolean;
}

const globalStore = globalThis as unknown as { __grimoireCompendiumCache?: FetchCache };
const store: FetchCache = (globalStore.__grimoireCompendiumCache ??= {
  entries: new Map(),
  detail: new Map(),
  mastery: new Map(),
  inflight: new Map(),
});

type ApiList = { results?: { index: string; name?: string; level?: number }[] };

type ApiOutcome<T> =
  | { type: 'ok'; data: T }
  | { type: 'final' }
  | { type: 'retry'; after: number | null };

// Shared request gate so parallel datasets cannot burst the free API.
const gate = { active: 0, queue: [] as (() => void)[] };

async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  if (gate.active >= CONCURRENCY) {
    await new Promise<void>((resolve) => gate.queue.push(resolve));
  } else {
    gate.active += 1;
  }
  try {
    return await task();
  } finally {
    const next = gate.queue.shift();
    if (next) next();
    else gate.active -= 1;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiGet<T>(path: string): Promise<T | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const outcome = await withSlot<ApiOutcome<T>>(async () => {
      try {
        // The first try uses Next's 24 hour data cache. Retries bypass it so a
        // cached error response can never stick.
        const init: RequestInit & { next?: { revalidate: number } } =
          attempt === 0
            ? { next: { revalidate: COMPENDIUM_REVALIDATE_SECONDS }, signal: AbortSignal.timeout(15000) }
            : { cache: 'no-store', signal: AbortSignal.timeout(15000) };
        const response = await fetch(`${API_BASE}${path}`, init);
        if (response.ok) return { type: 'ok', data: (await response.json()) as T };
        const status = response.status;
        const retryAfter = Number(response.headers.get('retry-after'));
        await response.text().catch(() => '');
        if (status === 429 || status >= 500) {
          return {
            type: 'retry',
            after: Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 30) * 1000 : null,
          };
        }
        return { type: 'final' };
      } catch {
        return { type: 'retry', after: null };
      }
    });

    if (outcome.type === 'ok') return outcome.data;
    if (outcome.type === 'final') return null;
    const backoff = outcome.after ?? Math.min(8000, 500 * 2 ** attempt);
    await sleep(backoff + Math.floor(Math.random() * 250));
  }
  return null;
}

async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function run(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, Math.max(1, items.length)) }, () => run()));
  return results;
}

async function loadMasteryMap(ruleset: Ruleset): Promise<MasteryMap> {
  if (ruleset !== '2024') return {};
  const cached = store.mastery.get(ruleset);
  if (cached) return cached;
  const list = await apiGet<ApiList>('/2024/weapon-mastery-properties');
  const results = list?.results ?? [];
  if (results.length === 0) return {};
  const pairs = await mapLimit(results, 4, async (item) => {
    const detail = await apiGet<{ index?: string; name?: string; description?: string }>(
      `/2024/weapon-mastery-properties/${item.index}`,
    );
    const mastery: Mastery = {
      name: detail?.name ?? item.name ?? item.index,
      description: detail?.description ?? '',
    };
    return [item.index, mastery] as const;
  });
  const map: MasteryMap = Object.fromEntries(pairs);
  store.mastery.set(ruleset, map);
  return map;
}

function normalizeDetail(
  raw: Record<string, unknown>,
  ruleset: Ruleset,
  kind: CompendiumKind,
  masteryMap: MasteryMap,
): CompendiumEntry | null {
  if (kind === 'spells') return normalizeSpell(raw, ruleset);
  if (kind === 'equipment') return normalizeEquipment(raw, ruleset, masteryMap);
  if (kind === 'magic-items') return normalizeMagicItem(raw, ruleset);
  return normalizeCondition(raw, ruleset);
}

async function fetchFromApi(ruleset: Ruleset, kind: CompendiumKind): Promise<LoadResult> {
  const list = await apiGet<ApiList>(`/${ruleset}/${kind}`);
  const results = list?.results ?? [];
  if (results.length === 0) return { entries: [], complete: false };
  const masteryMap = kind === 'equipment' ? await loadMasteryMap(ruleset) : {};
  let missing = 0;
  let stored = 0;

  const entries = await mapLimit(results, CONCURRENCY, async (item) => {
    const detailKey = `${ruleset}:${kind}:${item.index}`;
    const cached = store.detail.get(detailKey);
    if (cached) {
      stored += 1;
      return cached;
    }
    const detail = await apiGet<Record<string, unknown>>(`/${ruleset}/${kind}/${item.index}`);
    if (!detail) {
      missing += 1;
      return null;
    }
    const raw = { ...detail, index: detail.index ?? item.index, name: detail.name ?? item.name };
    const entry = normalizeDetail(raw, ruleset, kind, masteryMap);
    if (entry) {
      store.detail.set(detailKey, entry);
      stored += 1;
    } else {
      missing += 1;
    }
    return entry;
  });

  const sorted = entries
    .filter((entry): entry is CompendiumEntry => !!entry)
    .sort((a, b) => a.name.localeCompare(b.name) || b.ruleset.localeCompare(a.ruleset));
  return { entries: sorted, complete: missing === 0 && stored > 0 };
}

/** Full normalized list for one ruleset and kind. Cached for 24 hours. */
export async function buildCompendium(ruleset: Ruleset, kind: CompendiumKind): Promise<CompendiumEntry[]> {
  const key = `${ruleset}:${kind}`;
  const cached = store.entries.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.entries;

  let pending = store.inflight.get(key);
  if (!pending) {
    pending = fetchFromApi(ruleset, kind).finally(() => store.inflight.delete(key));
    store.inflight.set(key, pending);
  }
  const result = await pending;

  if (result.complete && result.entries.length > 0) {
    store.entries.set(key, { at: Date.now(), entries: result.entries });
    return result.entries;
  }
  // Partial or failed load: prefer the last complete copy, else serve what we have.
  if (cached && cached.entries.length >= result.entries.length) return cached.entries;
  return result.entries;
}

/** One normalized entry by index (used by the optional `id` query). */
export async function buildCompendiumEntry(
  ruleset: Ruleset,
  kind: CompendiumKind,
  index: string,
): Promise<CompendiumEntry | null> {
  const detailKey = `${ruleset}:${kind}:${index}`;
  const cached = store.detail.get(detailKey);
  if (cached) return cached;
  const detail = await apiGet<Record<string, unknown>>(`/${ruleset}/${kind}/${index}`);
  if (!detail) return null;
  const masteryMap = kind === 'equipment' ? await loadMasteryMap(ruleset) : {};
  const entry = normalizeDetail(detail, ruleset, kind, masteryMap);
  if (entry) store.detail.set(detailKey, entry);
  return entry;
}
