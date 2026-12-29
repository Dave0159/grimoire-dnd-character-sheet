import { NextResponse } from 'next/server';
import { buildCompendium, buildCompendiumEntry, COMPENDIUM_REVALIDATE_SECONDS } from '@/lib/compendium-server';
import type { CompendiumKind, Ruleset } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const RULESETS: Ruleset[] = ['2024', '2014'];
const KINDS: CompendiumKind[] = ['spells', 'equipment', 'magic-items', 'conditions'];
const CACHE_HEADER = `public, s-maxage=${COMPENDIUM_REVALIDATE_SECONDS}, stale-while-revalidate=3600`;

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/**
 * GET /api/compendium?ruleset=2024&kind=spells
 * GET /api/compendium?ruleset=2014&kind=equipment&id=longsword
 *
 * Proxies the free D&D 5e API and caches normalized SRD 5.1 / SRD 5.2 data.
 * No API key is needed.
 */
export async function GET(request: Request) {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return badRequest('Invalid request URL.');
  }

  const ruleset = url.searchParams.get('ruleset');
  const kind = url.searchParams.get('kind');
  if (!ruleset || !RULESETS.includes(ruleset as Ruleset)) {
    return badRequest('ruleset must be 2024 or 2014.');
  }
  if (!kind || !KINDS.includes(kind as CompendiumKind)) {
    return badRequest('kind must be spells, equipment, magic-items, or conditions.');
  }
  const safeRuleset = ruleset as Ruleset;
  const safeKind = kind as CompendiumKind;
  const id = url.searchParams.get('id');

  try {
    if (id) {
      if (!/^[a-z0-9-]+$/i.test(id)) return badRequest('Invalid compendium id.');
      const entry = await buildCompendiumEntry(safeRuleset, safeKind, id.toLowerCase());
      if (!entry) return NextResponse.json({ error: 'Compendium entry not found.' }, { status: 404 });
      return NextResponse.json(
        { ruleset: safeRuleset, kind: safeKind, entry },
        { headers: { 'Cache-Control': CACHE_HEADER } },
      );
    }

    const entries = await buildCompendium(safeRuleset, safeKind);
    if (entries.length === 0) {
      return NextResponse.json(
        { error: 'The SRD compendium is unavailable right now. Try again shortly.' },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { ruleset: safeRuleset, kind: safeKind, count: entries.length, entries },
      { headers: { 'Cache-Control': CACHE_HEADER } },
    );
  } catch {
    return NextResponse.json(
      { error: 'The SRD compendium is unavailable right now. Try again shortly.' },
      { status: 502 },
    );
  }
}
