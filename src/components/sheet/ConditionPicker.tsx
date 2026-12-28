'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { BUILTIN_CONDITIONS, conditionSummary } from '@/lib/conditions';
import type { ActiveCondition, Character } from '@/lib/types';

interface Props {
  character: Character;
  style: React.CSSProperties;
  onClose: () => void;
  onToggle: (id: string) => void;
  onSetExhaustion: (level: number) => void;
  onAddCustom: (name: string, description: string, effectsText: string) => boolean;
  onRemoveCustom: (id: string) => void;
  onEditCustom: (id: string) => void;
}

export function ConditionPicker({ character, style, onClose, onToggle, onSetExhaustion, onAddCustom, onRemoveCustom, onEditCustom }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [effectsText, setEffectsText] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
    // Mount-only: the popover is mounted per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeBuiltin = (id: string): ActiveCondition | undefined =>
    character.conditions.find((condition) => condition.conditionId === id || condition.id === id);
  const customActive = character.conditions.filter((condition) => condition.custom);
  const exhaustion = activeBuiltin('exhaustion');

  function submitCustom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    if (onAddCustom(name, description, effectsText)) {
      setName('');
      setDescription('');
      setEffectsText('');
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Add active conditions"
      className="ornate ornate-sm fixed z-40 max-h-[80vh] animate-pop-in"
      style={style}
    >
      <div className="ornate-inner thin-scrollbar max-h-[80vh] overflow-y-auto p-3.5" style={{ maxHeight: style.maxHeight }}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="section-title">Conditions</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold leading-tight text-ink">Add Active Conditions</h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="icon-btn -mr-1 -mt-1 h-8 w-8" aria-label="Close condition picker">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-ink/50">
          Toggle a 2024 condition. Active conditions add roll reminders to your saves, skills, and attacks.
        </p>

        <ul className="mt-3 space-y-1">
          {BUILTIN_CONDITIONS.map((definition) => {
            const active = activeBuiltin(definition.id);
            if (definition.exhaustion) {
              const level = exhaustion?.level ?? 1;
              return (
                <li key={definition.id} className={`rounded-md border px-2.5 py-2 ${exhaustion ? 'border-crimson/30 bg-crimson-soft/60' : 'border-transparent'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink">
                        Exhaustion {exhaustion ? <span className="font-extrabold text-crimson-dark">· Level {level}</span> : null}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-ink/50">{definition.summary}</p>
                    </div>
                    {exhaustion ? (
                      <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label="Adjust Exhaustion level">
                        <button
                          type="button"
                          onClick={() => onSetExhaustion(level - 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-crimson/25 bg-white text-crimson-dark hover:bg-crimson-soft"
                          aria-label={level <= 1 ? 'Remove Exhaustion' : 'Decrease Exhaustion level'}
                          title={level <= 1 ? 'Remove Exhaustion' : 'Decrease level'}
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-extrabold tabular-nums text-ink">{level}</span>
                        <button
                          type="button"
                          onClick={() => onSetExhaustion(level + 1)}
                          disabled={level >= 6}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-crimson/25 bg-white text-crimson-dark hover:bg-crimson-soft disabled:cursor-not-allowed disabled:opacity-35"
                          aria-label="Increase Exhaustion level"
                          title={level >= 6 ? 'Level 6 is the maximum' : 'Increase level'}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => onToggle(definition.id)} className="btn btn-outline btn-sm min-h-8 shrink-0 px-2">
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        Add
                      </button>
                    )}
                  </div>
                </li>
              );
            }

            return (
              <li key={definition.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!active}
                  onClick={() => onToggle(definition.id)}
                  className={`flex min-h-11 w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                    active ? 'border-crimson/30 bg-crimson-soft/70 hover:bg-crimson-soft' : 'border-transparent hover:border-crimson/15 hover:bg-crimson-soft/30'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-2 border-crimson ${
                      active ? 'bg-crimson text-white' : 'bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {active ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-snug text-ink">{definition.name}</span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-ink/50">{definition.summary}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 border-t border-crimson/12 pt-3">
          <p className="section-title">Custom Conditions</p>
          {customActive.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {customActive.map((condition) => (
                <li key={condition.id} className="flex items-start gap-1.5 rounded-md border border-crimson/20 bg-crimson-soft/50 px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[13px] font-semibold text-ink">{condition.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-ink/50">{conditionSummary(condition)}</p>
                  </div>
                  <button type="button" className="icon-btn h-8 w-8" onClick={() => onEditCustom(condition.id)} aria-label={`Edit custom condition ${condition.name}`} title="Edit">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn h-8 w-8 text-crimson-dark hover:bg-crimson hover:text-white"
                    onClick={() => onRemoveCustom(condition.id)}
                    aria-label={`Remove custom condition ${condition.name}`}
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <form onSubmit={submitCustom} className="mt-2.5 space-y-2 rounded-lg border border-crimson/12 bg-[#fbf6ec] p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink/50">New custom condition</p>
            <div>
              <label htmlFor="custom-cond-name" className="sr-only">Custom condition name</label>
              <input
                id="custom-cond-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Name (e.g. Marked by the Seer)"
                maxLength={60}
                className="field field-sm min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="custom-cond-desc" className="sr-only">Short description</label>
              <input
                id="custom-cond-desc"
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Short summary (optional)"
                className="field field-sm min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="custom-cond-effects" className="sr-only">Rules effects, one per line</label>
              <textarea
                id="custom-cond-effects"
                rows={2}
                value={effectsText}
                onChange={(event) => setEffectsText(event.target.value)}
                placeholder="Effects, one per line (optional)"
                className="field min-h-16 resize-y text-sm leading-relaxed"
              />
            </div>
            <button type="submit" disabled={!name.trim()} className="btn btn-crimson btn-sm min-h-9 w-full">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Custom Condition
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
