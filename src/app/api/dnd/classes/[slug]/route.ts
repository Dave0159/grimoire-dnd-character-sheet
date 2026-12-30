import { catalogError, catalogJson, isValidSlug, parseRulesetFilter } from '@/lib/dnd/api';
import { getClassBySlug } from '@/lib/dnd/catalogService';

export const runtime = 'nodejs';

/**
 * GET /api/dnd/classes/[slug]?ruleset=2014|2024
 * Returns one class with its level 1 and higher-level features.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) return catalogError('Invalid class slug.');

  const url = new URL(request.url);
  const ruleset = parseRulesetFilter(url.searchParams.get('ruleset'));
  if (!ruleset) return catalogError('ruleset must be all, 2014, or 2024.');

  try {
    const entry = await getClassBySlug(slug, ruleset);
    if (!entry) return catalogError('Class not found.', 404);
    return catalogJson({ ruleset: entry.ruleset, entry });
  } catch {
    return catalogError('Could not load that class.', 500);
  }
}
