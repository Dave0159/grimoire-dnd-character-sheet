import { catalogError, catalogJson, isValidSlug, parseRulesetFilter } from '@/lib/dnd/api';
import { getSpeciesBySlug } from '@/lib/dnd/catalogService';

export const runtime = 'nodejs';

/**
 * GET /api/dnd/species/[slug]?ruleset=2014|2024
 * Returns one species with its traits and manual choices.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) return catalogError('Invalid species slug.');

  const url = new URL(request.url);
  const ruleset = parseRulesetFilter(url.searchParams.get('ruleset'));
  if (!ruleset) return catalogError('ruleset must be all, 2014, or 2024.');

  try {
    const entry = await getSpeciesBySlug(slug, ruleset);
    if (!entry) return catalogError('Species not found.', 404);
    return catalogJson({ ruleset: entry.ruleset, entry });
  } catch {
    return catalogError('Could not load that species.', 500);
  }
}
