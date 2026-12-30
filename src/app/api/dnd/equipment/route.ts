import { catalogError, catalogJson, isValidSlug, parseRuleset } from '@/lib/dnd/api';
import { getEquipmentByClass } from '@/lib/dnd/catalogService';

export const runtime = 'nodejs';

/**
 * GET /api/dnd/equipment?classSlug=barbarian&ruleset=2014|2024
 * Returns the (A) gear pack and (B) starting-gold option for one class.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const classSlug = url.searchParams.get('classSlug') ?? '';
  if (!isValidSlug(classSlug)) return catalogError('classSlug is required and must be a valid slug.');
  const ruleset = parseRuleset(url.searchParams.get('ruleset'));
  if (!ruleset) return catalogError('ruleset must be 2014 or 2024.');

  try {
    const entry = await getEquipmentByClass(classSlug, ruleset);
    if (!entry) return catalogError('Class not found for this ruleset.', 404);
    return catalogJson({
      ruleset,
      classSlug,
      className: entry.className,
      count: entry.packs.length,
      packs: entry.packs,
    });
  } catch {
    return catalogError('Could not load starting equipment.', 500);
  }
}
