'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Coffee,
  Download,
  FileDown,
  LayoutDashboard,
  Moon,
  Settings2,
  Share2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { Portrait } from '@/components/Portrait';
import { XP_THRESHOLDS, asInt, levelFromXp } from '@/lib/dnd';
import type { Character } from '@/lib/types';

interface Props {
  character: Character;
  onClose: () => void;
  /** Manage Character & Levels: go back to the builder on the Class step with level up open. */
  onManageLevels: () => void;
  /** Character Settings: open the full edit form (identity, ruleset, combat, abilities). */
  onOpenSettings: () => void;
  onExperienceSave: (xp: number) => void;
  onShortRest: () => void;
  onLongRest: () => void;
  onShare: () => void;
  onExport: () => void;
  onExportPdf: () => void;
  onImportFile: (file: File) => void;
}

function MenuRow({
  icon,
  label,
  hint,
  onClick,
  tone = 'normal',
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  tone?: 'normal' | 'primary';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
        tone === 'primary'
          ? 'bg-crimson/20 text-white hover:bg-crimson/35'
          : 'text-stone-200 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      <span className={`shrink-0 ${tone === 'primary' ? 'text-red-300' : 'text-stone-400'}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em]">{label}</span>
        {hint ? <span className="mt-0.5 block text-[11px] font-medium leading-snug text-stone-400">{hint}</span> : null}
      </span>
    </button>
  );
}

/**
 * Side menu opened by Manage on the sheet. It mirrors the play menu: character tools,
 * rest actions, sharing, backup, and a quick way back into the Character Builder.
 */
export function ManageDrawer({
  character,
  onClose,
  onManageLevels,
  onOpenSettings,
  onExperienceSave,
  onShortRest,
  onLongRest,
  onShare,
  onExport,
  onExportPdf,
  onImportFile,
}: Props) {
  const [xpOpen, setXpOpen] = useState(false);
  const [xpDraft, setXpDraft] = useState(String(character.xp));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function saveXp() {
    const nextXp = Math.max(0, asInt(xpDraft, character.xp));
    onExperienceSave(nextXp);
    setXpDraft(String(nextXp));
    setXpOpen(false);
  }

  const xpPreviewLevel = levelFromXp(asInt(xpDraft, character.xp));
  const nextXp = xpPreviewLevel >= 20 ? null : XP_THRESHOLDS[xpPreviewLevel];

  return (
    <div className="fixed inset-0 z-[70] print:hidden" role="dialog" aria-modal="true" aria-label="Manage character">
      <button
        type="button"
        aria-label="Close manage menu"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/45"
      />
      <aside className="absolute right-0 top-0 flex h-full w-[min(380px,100vw)] animate-pop-in flex-col overflow-y-auto border-l border-white/10 bg-[#1f2022] text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
            <Settings2 className="h-4 w-4 text-red-300" aria-hidden="true" />
            Manage
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-stone-300 hover:bg-white/10 hover:text-white"
            aria-label="Close manage menu"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
          <Portrait name={character.name} src={character.avatar_base64 ?? character.portrait_url} size="md" className="ring-2 ring-crimson/70" />
          <div className="min-w-0">
            <p className="break-words font-display text-lg font-semibold leading-tight text-white">{character.name}</p>
            <p className="mt-0.5 break-words text-xs text-stone-400">{character.subtitle}</p>
            <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-red-300">
              Level {character.level} · Proficiency +{character.proficiency_bonus}
            </p>
          </div>
        </div>

        <p className="px-4 pb-1 pt-4 text-[10px] font-extrabold uppercase tracking-[0.16em] text-stone-500">My Character</p>
        <nav aria-label="Character tools" className="flex flex-col">
          <MenuRow
            tone="primary"
            icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
            label="Manage Character & Levels"
            hint="Open the Character Builder on the Class step. Raise a class level; new features open and the sheet stats update."
            onClick={onManageLevels}
          />
          <MenuRow
            icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
            label="Manage Experience"
            hint={`${character.xp.toLocaleString()} XP · level ${levelFromXp(character.xp)} from XP`}
            onClick={() => setXpOpen((open) => !open)}
          />
          {xpOpen ? (
            <div className="space-y-2 border-y border-white/10 bg-black/20 px-4 py-3">
              <label htmlFor="manage-xp-quick" className="block text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">
                Experience points
              </label>
              <div className="flex gap-2">
                <input
                  id="manage-xp-quick"
                  type="number"
                  min={0}
                  value={xpDraft}
                  onChange={(event) => setXpDraft(event.target.value)}
                  className="field min-h-9 text-sm"
                />
                <button type="button" onClick={saveXp} className="btn btn-crimson min-h-9 shrink-0 px-3">
                  Save XP
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-400">
                Level from this XP: <strong className="text-stone-100">{xpPreviewLevel}</strong>
                {nextXp !== null ? ` · next level at ${nextXp.toLocaleString()} XP` : ' · maximum level'}. Class levels are set in the
                builder.
              </p>
            </div>
          ) : null}
          <MenuRow
            icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
            label="Character Settings"
            hint="Name, species, ruleset, HP maximum, AC, speed, ability scores"
            onClick={onOpenSettings}
          />
        </nav>

        <p className="px-4 pb-1 pt-4 text-[10px] font-extrabold uppercase tracking-[0.16em] text-stone-500">Play</p>
        <nav aria-label="Play actions" className="flex flex-col pb-4">
          <MenuRow icon={<Coffee className="h-4 w-4" aria-hidden="true" />} label="Short Rest" onClick={onShortRest} />
          <MenuRow icon={<Moon className="h-4 w-4" aria-hidden="true" />} label="Long Rest" onClick={onLongRest} />
          <MenuRow icon={<Share2 className="h-4 w-4" aria-hidden="true" />} label="Share" onClick={onShare} />
          <MenuRow icon={<FileDown className="h-4 w-4" aria-hidden="true" />} label="Export PDF" onClick={onExportPdf} />
          <MenuRow
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
            label="Export JSON Backup"
            onClick={onExport}
          />
          <MenuRow
            icon={<Upload className="h-4 w-4" aria-hidden="true" />}
            label="Import JSON Backup"
            onClick={() => fileRef.current?.click()}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) onImportFile(file);
            }}
          />
        </nav>
        <div className="mt-auto border-t border-white/10 p-3">
          <a href="/dashboard" className="btn btn-dark min-h-10 w-full">
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </a>
        </div>
      </aside>
    </div>
  );
}
