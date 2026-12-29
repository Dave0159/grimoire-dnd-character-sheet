'use client';

import type { CompendiumEntry, CompendiumKind, Ruleset } from './types';

const pendingRequests = new Map<string, Promise<CompendiumEntry[]>>();

/** Fetch a normalized compendium list from /api/compendium. Results stay in memory for the session. */
export function fetchCompendium(ruleset: Ruleset, kind: CompendiumKind): Promise<CompendiumEntry[]> {
  const key = `${ruleset}:${kind}`;
  const cached = pendingRequests.get(key);
  if (cached) return cached;

  const request = fetch(`/api/compendium?ruleset=${ruleset}&kind=${kind}`)
    .then(async (response) => {
      const payload = (await response.json().catch(() => ({}))) as { entries?: CompendiumEntry[]; error?: string };
      if (!response.ok || !Array.isArray(payload.entries)) {
        throw new Error(payload.error || 'Could not load the SRD compendium.');
      }
      return payload.entries;
    })
    .catch((error: unknown) => {
      pendingRequests.delete(key);
      throw error;
    });

  pendingRequests.set(key, request);
  return request;
}
