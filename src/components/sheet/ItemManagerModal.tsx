'use client';

import { BookOpenText, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { ITEM_LABELS, type ItemKind } from '@/lib/items';
import { EmptyHint } from './SheetBits';
import { ModalShell } from './ModalShell';

export interface ManagerRow {
  id: string;
  name: string;
  meta: string;
}

interface Props {
  kind: ItemKind;
  rows: ManagerRow[];
  onClose: () => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  /** Spells and inventory: open the dual 2024 / 2014 SRD compendium browser. */
  onBrowse?: () => void;
}

export function ItemManagerModal({ kind, rows, onClose, onAdd, onEdit, onDelete, onBrowse }: Props) {
  const labels = ITEM_LABELS[kind];
  const title = `Manage ${labels.plural.charAt(0).toUpperCase()}${labels.plural.slice(1)}`;

  return (
    <ModalShell eyebrow="Owner tools" title={title} icon={<Settings2 className="h-4 w-4" aria-hidden="true" />} onClose={onClose} maxWidth="md">
      {rows.length === 0 ? (
        <EmptyHint>Nothing here yet. Add your first {labels.singular} below.</EmptyHint>
      ) : (
        <ul className="divide-y divide-crimson/10 rounded-lg border border-crimson/12">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-2 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-ink">{row.name}</p>
                {row.meta ? <p className="mt-0.5 break-words text-[11px] text-ink/45">{row.meta}</p> : null}
              </div>
              <button type="button" className="icon-btn" onClick={() => onEdit(row.id)} aria-label={`Edit ${row.name}`} title="Edit">
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-btn text-crimson-dark hover:bg-crimson hover:text-white"
                onClick={() => onDelete(row.id)}
                aria-label={`Delete ${row.name}`}
                title="Delete"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
          Close
        </button>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={onAdd} className={onBrowse ? 'btn btn-outline min-h-10' : 'btn btn-crimson min-h-10'}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {onBrowse ? 'Create Custom' : labels.add}
          </button>
          {onBrowse ? (
            <button type="button" onClick={onBrowse} className="btn btn-crimson min-h-10">
              <BookOpenText className="h-4 w-4" aria-hidden="true" />
              Browse Compendium
            </button>
          ) : null}
        </div>
      </div>
    </ModalShell>
  );
}
