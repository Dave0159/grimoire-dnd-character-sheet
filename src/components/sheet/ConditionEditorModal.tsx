'use client';

import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import type { ActiveCondition } from '@/lib/types';
import { ModalShell } from './ModalShell';

interface Props {
  condition: ActiveCondition;
  onClose: () => void;
  onSave: (name: string, description: string, effectsText: string) => void;
}

export function ConditionEditorModal({ condition, onClose, onSave }: Props) {
  const [name, setName] = useState(condition.name);
  const [description, setDescription] = useState(condition.description ?? '');
  const [effectsText, setEffectsText] = useState((condition.effects ?? []).join('\n'));
  const [error, setError] = useState('');

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Condition name is required.');
      return;
    }
    onSave(name, description, effectsText);
  }

  return (
    <ModalShell eyebrow="Owner tools · Custom condition" title={`Edit ${condition.name}`} icon={<Pencil className="h-4 w-4" aria-hidden="true" />} onClose={onClose} maxWidth="md">
      <form onSubmit={submit} noValidate>
        {error ? (
          <p role="alert" className="mb-3 rounded-md border border-crimson/25 bg-crimson-soft px-3 py-2 text-sm text-crimson-ink">
            {error}
          </p>
        ) : null}
        <div className="space-y-3">
          <div>
            <label htmlFor="edit-cond-name" className="sheet-label mb-1 block">Name</label>
            <input
              id="edit-cond-name"
              type="text"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              className="field min-h-10 text-sm"
              placeholder="Condition name"
            />
          </div>
          <div>
            <label htmlFor="edit-cond-desc" className="sheet-label mb-1 block">Short summary</label>
            <input
              id="edit-cond-desc"
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="field min-h-10 text-sm"
              placeholder="One-line reminder shown in the conditions card"
            />
          </div>
          <div>
            <label htmlFor="edit-cond-effects" className="sheet-label mb-1 block">Effects · one per line</label>
            <textarea
              id="edit-cond-effects"
              rows={5}
              value={effectsText}
              onChange={(event) => setEffectsText(event.target.value)}
              className="field min-h-28 resize-y text-sm leading-relaxed"
              placeholder="e.g. Attacks against you have Advantage.&#10;You have Disadvantage on Dexterity saving throws."
            />
            <p className="mt-1 text-[11px] leading-relaxed text-ink/45">Custom conditions do not add automatic A/D badges. They appear as a chip and in this drawer.</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2 border-t border-crimson/10 pt-4">
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10">
            <X className="h-4 w-4" aria-hidden="true" />
            Cancel
          </button>
          <button type="submit" className="btn btn-crimson min-h-10">
            <Check className="h-4 w-4" aria-hidden="true" />
            Save Condition
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
