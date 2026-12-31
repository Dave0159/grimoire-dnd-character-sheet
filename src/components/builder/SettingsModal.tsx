'use client';

import { Check, Settings2 } from 'lucide-react';
import type { BuilderSettings } from '@/lib/builder/types';
import { ModalShell } from '@/components/sheet/ModalShell';

interface Props {
  settings: BuilderSettings;
  onChange: (partial: Partial<BuilderSettings>) => void;
  onClose: () => void;
}

function SourceRow({
  id,
  title,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <li className="flex items-start gap-3 py-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-crimson disabled:opacity-70"
      />
      <label htmlFor={id} className={`min-w-0 flex-1 ${disabled ? 'cursor-default' : 'cursor-pointer'}`}>
        <span className="block text-sm font-bold leading-snug text-ink">
          {title}
          {disabled ? <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/40">Always on</span> : null}
        </span>
        <span className="mt-0.5 block text-[12px] leading-relaxed text-ink/55">{description}</span>
      </label>
    </li>
  );
}

/**
 * Character Preferences, opened from SETTINGS in the builder header.
 * The source checkboxes follow the D&D Beyond layout: Core Rules are always on and the
 * Expanded Rules boxes turn on Xanathar's Guide to Everything subclasses and feats.
 */
export function BuilderSettingsModal({ settings, onChange, onClose }: Props) {
  return (
    <ModalShell
      eyebrow="Character Builder"
      title="Settings"
      icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
      onClose={onClose}
      maxWidth="lg"
    >
      <h3 className="font-display text-lg font-semibold leading-tight text-ink">Character Preferences</h3>
      <p className="mt-1 text-[12px] leading-relaxed text-ink/60">
        You only see character options from the sources enabled here, both in the builder and on your character sheet. Changes save
        with the draft.
      </p>

      <p className="mt-4 text-sm font-bold text-ink">Sources</p>
      <ul className="mt-1 divide-y divide-crimson/10 rounded-lg border border-crimson/12 bg-white px-3 sm:px-4">
        <SourceRow
          id="builder-source-2024-core"
          title="5.5e Core Rules"
          description="Character options from the 5.5e Player’s Handbook (2024): 12 classes, 10 species, 16 backgrounds, 48 subclasses. Also includes The Pugilist Class (third party, 2024): 1 class and 6 subclasses."
          checked
          disabled
        />
        <SourceRow
          id="builder-source-2024-expanded"
          title="5.5e Expanded Rules"
          description="Character options from Xanathar’s Guide to Everything, adapted to 5.5e (2024): 27 subclasses and 15 feats."
          checked={settings.expanded2024}
          onChange={(checked) => onChange({ expanded2024: checked })}
        />
        <SourceRow
          id="builder-source-2014-core"
          title="5e Core Rules"
          description="Character options from the 5e Player’s Handbook (2014): 12 classes, 9 species, 13 backgrounds, 12 core subclasses."
          checked
          disabled
        />
        <SourceRow
          id="builder-source-2014-expanded"
          title="5e Expanded Rules"
          description="Character options from Xanathar’s Guide to Everything for 5e (2014): 31 subclasses and 15 feats."
          checked={settings.expanded2014}
          onChange={(checked) => onChange({ expanded2014: checked })}
        />
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-ink/45">
        Expanded subclasses join the Class step’s subclass list for that edition. Expanded feats appear in the Feats card on the Class
        step. Turning a source off removes its picked feats; a picked subclass stays until you change it.
      </p>

      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-3">
        <button type="button" onClick={onClose} className="btn btn-crimson min-h-10">
          <Check className="h-4 w-4" aria-hidden="true" />
          Done
        </button>
      </div>
    </ModalShell>
  );
}
