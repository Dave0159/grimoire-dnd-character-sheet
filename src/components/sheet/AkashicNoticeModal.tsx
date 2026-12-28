'use client';

import { Check, Sparkles } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface Props {
  /** Main line, e.g. "Spell disimpan pada Akashic Record." */
  message: string;
  spellName: string;
  version?: string;
  /** Optional second line, e.g. that the spell was also added to the sheet. */
  note?: string;
  onClose: () => void;
}

/** Pop-up confirmation shown after a homebrew spell is saved to the Akashic Record. */
export function AkashicNoticeModal({ message, spellName, version, note, onClose }: Props) {
  return (
    <ModalShell
      eyebrow="Akashic Record"
      title="Tersimpan"
      icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
      onClose={onClose}
      maxWidth="md"
    >
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-crimson/30 bg-crimson-soft text-crimson-dark" aria-hidden="true">
          <Check className="h-7 w-7" />
        </span>
        <p role="status" className="mt-3 font-display text-lg font-semibold leading-snug text-ink">
          {message}
        </p>
        <p className="mt-1.5 break-words text-sm text-ink/60">
          {spellName}
          {version ? ` · v${version}` : ''}
        </p>
        {note ? <p className="mt-2 text-[12px] leading-relaxed text-ink/50">{note}</p> : null}
        <div className="mt-5">
          <button type="button" onClick={onClose} className="btn btn-crimson min-h-10 w-full sm:w-auto sm:px-8" autoFocus>
            OK
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
