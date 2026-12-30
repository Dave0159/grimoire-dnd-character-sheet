'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Dices, Trash2, X } from 'lucide-react';
import { asInt, clamp, formatMod } from '@/lib/dnd';
import {
  DICE_COUNT_MAX,
  DICE_COUNT_MIN,
  DICE_MODIFIER_MAX,
  DICE_MODIFIER_MIN,
  DICE_TYPES,
  clearDiceHistory,
  formatD100Pair,
  loadDiceHistory,
  pushDiceHistory,
  rollDice,
  saveDiceHistory,
  type DiceRoll,
  type DiceType,
} from '@/lib/dice';

const ROLL_ANIMATION_MS = 900;
const TICKER_MS = 60;

/** Simple inline SVG silhouettes; no icon library or WebGL needed. */
const DIE_SHAPES: Record<DiceType, string> = {
  d4: '16,3 29,27 3,27',
  d6: '5,5 27,5 27,27 5,27',
  d8: '16,2 29,16 16,30 3,16',
  d10: '16,2 27,13 16,30 5,13',
  d12: '16,3 28,11 24,25 8,25 4,11',
  d20: '16,2 28,9 28,23 16,30 4,23 4,9',
  d100: '16,2 28,9 28,23 16,30 4,23 4,9',
};

function DieIcon({ type, className = '', style }: { type: DiceType; className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      style={style}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    >
      {type === 'd100' ? (
        <>
          <polygon points="11,4 21,4 26,11 21,18 11,18 6,11" fill="currentColor" fillOpacity="0.12" />
          <polygon points="13,14 23,14 28,21 23,28 13,28 8,21" fill="currentColor" fillOpacity="0.28" />
        </>
      ) : (
        <polygon points={DIE_SHAPES[type]} fill="currentColor" fillOpacity="0.14" />
      )}
    </svg>
  );
}

type Phase = 'idle' | 'rolling' | 'done';

/**
 * Compact floating dice drawer. Rolls stay on this device in localStorage and
 * never touch Supabase, so the sheet network stays light. Works in shared view.
 * Pass `scope` (the character id) so every character sheet keeps its own history.
 */
export function DiceRoller({ scope }: { scope?: string } = {}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<DiceType>('d20');
  const [count, setCount] = useState(1);
  const [modifierDraft, setModifierDraft] = useState('0');
  const [phase, setPhase] = useState<Phase>('idle');
  const [ticker, setTicker] = useState<DiceRoll | null>(null);
  const [result, setResult] = useState<DiceRoll | null>(null);
  const [history, setHistory] = useState<DiceRoll[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    setHistory(loadDiceHistory(scope));
    clearTimers();
    setResult(null);
    setTicker(null);
    setPhase('idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) {
      window.clearInterval(id);
      window.clearTimeout(id);
    }
    timers.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const modifier = clamp(asInt(modifierDraft, 0), DICE_MODIFIER_MIN, DICE_MODIFIER_MAX);
  const rolling = phase === 'rolling';

  const startRoll = useCallback(() => {
    clearTimers();
    const rolled = rollDice(type, count, modifier);
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finish = () => {
      clearTimers();
      setTicker(null);
      setResult(rolled);
      setPhase('done');
      setHistory((previous) => {
        const next = pushDiceHistory(previous, rolled);
        saveDiceHistory(next, scope);
        return next;
      });
    };

    if (reduced) {
      finish();
      return;
    }

    setPhase('rolling');
    setResult(null);
    setTicker(rollDice(type, count, modifier));
    const interval = window.setInterval(() => setTicker(rollDice(type, count, modifier)), TICKER_MS);
    timers.current.push(interval);
    timers.current.push(window.setTimeout(finish, ROLL_ANIMATION_MS));
  }, [clearTimers, type, count, modifier, scope]);

  function clearHistory() {
    setHistory([]);
    clearDiceHistory(scope);
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 print:hidden">
      {open ? (
        <section
          id="dice-roller-panel"
          aria-label="Dice roller"
          className="thin-scrollbar max-h-[min(78vh,620px)] w-[min(360px,calc(100vw-2rem))] animate-pop-in overflow-y-auto rounded-lg border border-crimson/25 bg-[#fffdf9] p-3 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-ink">
              <Dices className="h-4 w-4 text-crimson-dark" aria-hidden="true" />
              Dice Roller
            </h2>
            <button type="button" onClick={() => setOpen(false)} className="icon-btn h-8 w-8" aria-label="Close dice roller">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5" role="group" aria-label="Die type">
            <div className="grid grid-cols-7 gap-1">
              {DICE_TYPES.map((die) => (
                <button
                  key={die}
                  type="button"
                  onClick={() => setType(die)}
                  disabled={rolling}
                  aria-pressed={type === die}
                  className={`min-h-8 rounded-md border px-1 text-[10px] font-extrabold uppercase tracking-[0.04em] transition-colors disabled:opacity-50 ${
                    type === die
                      ? 'border-crimson bg-crimson text-white'
                      : 'border-stone-300 bg-white text-ink/65 hover:border-crimson/50 hover:text-crimson-dark'
                  }`}
                >
                  {die}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="dice-count" className="sheet-label mb-1 block">
                Dice
              </label>
              <select
                id="dice-count"
                value={count}
                disabled={rolling}
                onChange={(event) => setCount(clamp(asInt(event.target.value, 1), DICE_COUNT_MIN, DICE_COUNT_MAX))}
                className="field field-sm min-h-9"
              >
                {Array.from({ length: DICE_COUNT_MAX - DICE_COUNT_MIN + 1 }, (_, index) => index + DICE_COUNT_MIN).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dice-modifier" className="sheet-label mb-1 block">
                Modifier
              </label>
              <input
                id="dice-modifier"
                type="number"
                min={DICE_MODIFIER_MIN}
                max={DICE_MODIFIER_MAX}
                step={1}
                inputMode="numeric"
                value={modifierDraft}
                disabled={rolling}
                onChange={(event) => setModifierDraft(event.target.value)}
                onBlur={() => setModifierDraft(String(clamp(asInt(modifierDraft, 0), DICE_MODIFIER_MIN, DICE_MODIFIER_MAX)))}
                className="field field-sm min-h-9"
              />
            </div>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-ink/45">
            Count {DICE_COUNT_MIN}–{DICE_COUNT_MAX}. Modifier {DICE_MODIFIER_MIN} to +{DICE_MODIFIER_MAX}. Rolls use your device’s secure random numbers.
          </p>

          <button type="button" onClick={startRoll} disabled={rolling} className="btn btn-crimson mt-2 min-h-10 w-full">
            <Dices className="h-4 w-4" aria-hidden="true" />
            {rolling ? 'Rolling…' : result ? 'Roll Again' : 'Roll'}
          </button>

          <div
            className={`mt-3 rounded-lg border border-crimson/15 bg-[#fbf6ec] px-3 py-2.5 text-center ${rolling ? 'dice-roll-stage' : ''}`}
            aria-live="polite"
            aria-atomic="true"
          >
            {rolling && ticker ? (
              <>
                <div className="flex flex-wrap items-center justify-center gap-2 text-crimson-dark">
                  {Array.from({ length: count }, (_, index) => (
                    <DieIcon
                      key={index}
                      type={type}
                      className="dice-tumble h-11 w-11 drop-shadow-[0_5px_3px_rgba(92,29,20,0.28)]"
                      style={{ animationDelay: `${(index % 4) * 70}ms`, animationDuration: `${430 + (index % 3) * 90}ms` }}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-3xl font-extrabold leading-none tabular-nums text-ink">{ticker.total}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink/45">Rolling…</p>
              </>
            ) : result ? (
              <div key={result.id} className="dice-pop">
                {result.natural20 || result.natural1 ? (
                  <div className="mb-1.5 flex flex-wrap justify-center gap-1.5">
                    {result.natural20 ? (
                      <span className="chip border-emerald-600/30 bg-emerald-100 text-emerald-800">Natural 20 · Critical!</span>
                    ) : null}
                    {result.natural1 ? (
                      <span className="chip border-crimson/35 bg-crimson text-white">Natural 1 · Critical Fail</span>
                    ) : null}
                  </div>
                ) : null}
                <p
                  className={`text-4xl font-extrabold leading-none tabular-nums ${
                    result.natural20 ? 'text-emerald-700' : result.natural1 ? 'text-crimson' : 'text-ink'
                  }`}
                >
                  {result.total}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center justify-center gap-1 text-[11px] font-semibold text-ink/60">
                  <span className="uppercase tracking-[0.08em] text-crimson-dark">
                    {result.type} × {result.count}
                  </span>
                  {result.values.map((value, index) => (
                    <span
                      key={index}
                      title={result.type === 'd100' && result.details[index] ? `${formatD100Pair(result.details[index])} = ${value}` : undefined}
                      className="inline-flex items-center gap-0.5 rounded border border-stone-300 bg-white px-1.5 py-0.5 font-extrabold tabular-nums text-ink"
                    >
                      {value}
                      {result.type === 'd100' && result.details[index] ? (
                        <span className="font-medium text-ink/45">({formatD100Pair(result.details[index])})</span>
                      ) : null}
                    </span>
                  ))}
                  {result.modifier !== 0 ? <span className="font-extrabold text-ink">{formatMod(result.modifier)}</span> : null}
                </p>
              </div>
            ) : (
              <p className="flex flex-col items-center gap-2 py-3 text-xs text-ink/50">
                <DieIcon type={type} className="h-9 w-9 text-crimson/45" />
                Pick a die and roll.
              </p>
            )}
          </div>

          <div className="mt-3 border-t border-crimson/10 pt-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/55">Recent Rolls</p>
              {history.length > 0 ? (
                <button
                  type="button"
                  onClick={clearHistory}
                  className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.06em] text-crimson-dark hover:text-crimson"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear History
                </button>
              ) : null}
            </div>
            {history.length === 0 ? (
              <p className="mt-1 text-[11px] text-ink/45">No rolls yet. History keeps the last 15 rolls on this device.</p>
            ) : (
              <ul className="thin-scrollbar mt-1 max-h-36 space-y-1 overflow-y-auto pr-1">
                {history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 rounded border border-stone-200 bg-white/70 px-2 py-1 text-[11px]"
                  >
                    <span className="truncate text-ink/60">
                      <strong className="uppercase text-ink/75">
                        {entry.type} × {entry.count}
                      </strong>
                      {entry.modifier !== 0 ? ` ${formatMod(entry.modifier)}` : ''} · {entry.values.join(', ')}
                      {entry.natural20 ? <span className="ml-1 font-bold text-emerald-700">NAT 20</span> : null}
                      {entry.natural1 ? <span className="ml-1 font-bold text-crimson">NAT 1</span> : null}
                    </span>
                    <span className="shrink-0 font-extrabold tabular-nums text-ink">{entry.total}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="dice-roller-panel"
        aria-label={open ? 'Close dice roller' : 'Open dice roller'}
        title="Dice roller"
        className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-crimson text-white shadow-xl ring-2 ring-white/70 transition-transform hover:bg-crimson-dark active:scale-95"
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Dices className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
}
