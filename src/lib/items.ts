import { uid } from './dnd';
import type { ActionItem, CreatureCategory, Feature, InventoryItem, Spell } from './types';

export type ItemKind = 'action' | 'spell' | 'inventory' | 'feature';
export type AnyItem = ActionItem | Spell | InventoryItem | Feature;

export function blankItem(kind: ItemKind): AnyItem {
  if (kind === 'action') {
    return {
      id: uid(),
      name: '',
      category: 'action',
      type: '',
      attackBonus: null,
      bonusOverride: null,
      range: '',
      hitDc: null,
      damage: '',
      damageType: '',
      notes: '',
      description: '',
      properties: [],
      mastery: null,
      source: '',
      tags: [],
      equipped: true,
      uses: null,
    } satisfies ActionItem;
  }
  if (kind === 'spell') {
    return {
      id: uid(),
      name: '',
      level: 0,
      school: '',
      castingTime: '1 action',
      range: '',
      components: '',
      duration: '',
      concentration: false,
      ritual: false,
      roll: null,
      attackBonus: null,
      saveDc: null,
      damage: '',
      damageType: '',
      description: '',
      source: '',
      tags: [],
      freeCast: false,
    } satisfies Spell;
  }
  if (kind === 'inventory') {
    return {
      id: uid(),
      name: '',
      category: 'equipment',
      description: '',
      quantity: 1,
      weight: 0,
      cost: '',
      equipped: false,
      attuned: false,
      notes: '',
      properties: [],
      source: '',
      tags: [],
    } satisfies InventoryItem;
  }
  return {
    id: uid(),
    name: '',
    category: 'class',
    source: '',
    description: '',
    uses: null,
    tags: [],
  } satisfies Feature;
}

export const ITEM_LABELS: Record<ItemKind, { singular: string; plural: string; manage: string; add: string }> = {
  action: { singular: 'action', plural: 'actions', manage: 'Manage Custom', add: 'Add action' },
  spell: { singular: 'spell', plural: 'spells', manage: 'Manage Spells', add: 'Add spell' },
  inventory: { singular: 'item', plural: 'inventory items', manage: 'Manage Inventory', add: 'Add item' },
  feature: { singular: 'feature', plural: 'features', manage: 'Manage Features', add: 'Add feature' },
};

export const ACTION_CATEGORY_LABELS: Record<ActionItem['category'], string> = {
  attack: 'Attack',
  action: 'Action',
  bonus: 'Bonus Action',
  reaction: 'Reaction',
  other: 'Other',
  limited: 'Limited Use',
};

export const INVENTORY_CATEGORY_LABELS: Record<InventoryItem['category'], string> = {
  equipment: 'Equipment',
  backpack: 'Backpack',
  attunement: 'Attunement',
  other: 'Other Possessions',
};

export const FEATURE_CATEGORY_LABELS: Record<Feature['category'], string> = {
  class: 'Class Feature',
  species: 'Species Trait',
  feat: 'Feat',
};

export const CREATURE_CATEGORY_LABELS: Record<CreatureCategory, string> = {
  mount: 'Mount',
  familiar: 'Familiar',
  companion: 'Animal Companion',
  'wild-shape': 'Wild Shape',
  summon: 'Summon',
  sidekick: 'Sidekick',
  vehicle: 'Vehicle',
  other: 'Other',
};
