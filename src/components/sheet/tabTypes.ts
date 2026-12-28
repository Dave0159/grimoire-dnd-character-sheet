import type { Character, DrawerKind, Reminder } from '@/lib/types';
import type { ItemKind } from '@/lib/items';

export interface TabProps {
  character: Character;
  readOnly: boolean;
  reminders: Reminder[];
  onOpen: (kind: DrawerKind, id: string) => void;
  onManage: (kind: ItemKind) => void;
  onChange: (updater: (previous: Character) => Character, successMessage?: string) => void;
  /** Spells tab only: open the shared spell library (PHB + homebrew). */
  onOpenSpellLibrary?: () => void;
  /** Spells tab only: open the homebrew spell form. */
  onCreateHomebrewSpell?: () => void;
}
