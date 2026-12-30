import { catalogError, catalogJson, parseRulesetFilter, parseSearch } from '@/lib/dnd/api';
import { getClasses } from '@/lib/dnd/catalogService';

export const runtime = 'nodejs';

/**
 * GET /api/dnd/classes?ruleset=all|2014|2024&q=fighter
 * Returns the 12 core classes for the selected ruleset.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ruleset = parseRulesetFilter(url.searchParams.get('ruleset'));
  if (!ruleset) return catalogError('ruleset must be all, 2014, or 2024.');
  const q = parseSearch(url.searchParams.get('q'));

  try {
    const entries = await getClasses({ ruleset, q });
    return catalogJson({ ruleset, q, count: entries.length, entries });
  } catch {
    return catalogError('Could not load classes.', 500);
  }
}
