import { NextResponse } from 'next/server';
import type { Ruleset, RulesetFilterValue } from '../../data/dnd/types';

/** Local catalog data changes only on deploy, so one hour of browser/CDN cache is safe. */
export const CATALOG_CACHE_HEADER = 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400';
export const MAX_SEARCH_LENGTH = 80;

/** JSON success/error response with a light cache header (errors are never cached). */
export function catalogJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': status === 200 ? CATALOG_CACHE_HEADER : 'no-store' },
  });
}

export function catalogError(message: string, status = 400): NextResponse {
  return catalogJson({ error: message }, status);
}

/**
 * Read the `ruleset` query value.
 * List routes allow `all | 2014 | 2024` and default to `all` when the value is missing.
 */
export function parseRulesetFilter(value: string | null, allowAll = true): RulesetFilterValue | null {
  if (value === null || value === '') return allowAll ? 'all' : null;
  if (value === '2014' || value === '2024') return value;
  if (allowAll && value === 'all') return 'all';
  return null;
}

/** Strict single ruleset: only `2014` or `2024`. */
export function parseRuleset(value: string | null): Ruleset | null {
  return value === '2014' || value === '2024' ? value : null;
}

export function parseSearch(value: string | null): string {
  return (value ?? '').trim().slice(0, MAX_SEARCH_LENGTH);
}

export function isValidSlug(value: string): boolean {
  return /^[a-z0-9-]{1,64}$/.test(value);
}
