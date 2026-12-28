'use client';

import { useEffect, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { ABILITIES, abilityModifier, asInt, clamp, formatMod } from '@/lib/dnd';
import type { Character } from '@/lib/types';

interface Props {
  character: Character;
  readOnly: boolean;
  onHeal: (amount: number) => void;
  onDamage: (amount: number) => void;
  onSetTemp: (temp: number) => void;
  onToggleInspiration: () => void;
}

export function TopStatStrip({ character, readOnly, onHeal, onDamage, onSetTemp, onToggleInspiration }: Props) {
  const [amount, setAmount] = useState('1');
  const [tempDraft, setTempDraft] = useState(String(character.temp_hp));
  const damageAmount = Math.trunc(Number(amount));

  useEffect(() => {
    setTempDraft(String(character.temp_hp));
  }, [character.temp_hp]);

  const hpPercent = character.max_hp > 0 ? clamp(Math.round((character.current_hp / character.max_hp) * 100), 0, 100) : 0;
  const hpColor = hpPercent <= 25 ? 'bg-crimson' : hpPercent <= 50 ? 'bg-amber-500' : 'bg-emerald-600';

  function commitTemp() {
    const next = Math.max(0, asInt(tempDraft, character.temp_hp));
    setTempDraft(String(next));
    if (next !== character.temp_hp) onSetTemp(next);
  }

  function submit(kind: 'heal' | 'damage') {
    if (!Number.isFinite(damageAmount) || damageAmount < 1) return;
    if (kind === 'heal') onHeal(damageAmount);
    else onDamage(damageAmount);
  }

  return (
    <section aria-label="Ability scores, proficiency, speed, Heroic Inspiration, and Hit Points" className="grid grid-cols-2 gap-2 sm:grid-cols-6 xl:grid-cols-12">
      {ABILITIES.map((ability) => {
        const score = character.ability_scores[ability.key];
        const mod = abilityModifier(score);
        return (
          <div
            key={ability.key}
            className="ornate ornate-sm col-span-1 h-full"
            role="group"
            aria-label={`${ability.label} ${score}, modifier ${formatMod(mod)}`}
            title={ability.label}
          >
            <div className="ornate-inner flex h-full flex-col items-center justify-center px-1.5 py-2.5 text-center">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink/65">{ability.key.toUpperCase()}</span>
              <span className="mt-1.5 text-2xl font-extrabold leading-none tracking-tight text-ink">{formatMod(mod)}</span>
              <span className="mt-2 inline-flex min-w-10 items-center justify-center rounded-full border border-crimson/35 bg-crimson-soft px-2.5 py-0.5 text-sm font-extrabold leading-5 text-ink">
                {score}
              </span>
            </div>
          </div>
        );
      })}

      <div className="ornate ornate-sm col-span-1 h-full" role="group" aria-label={`Proficiency Bonus ${formatMod(character.proficiency_bonus)}`}>
        <div className="ornate-inner flex h-full flex-col items-center justify-center px-1.5 py-2.5 text-center">
          <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-ink/65">Proficiency</span>
          <span className="mt-1.5 text-2xl font-extrabold leading-none text-ink">+{character.proficiency_bonus}</span>
          <span className="mt-2 text-[9px] font-bold uppercase tracking-[0.16em] text-ink/50">Bonus</span>
        </div>
      </div>

      <div className="ornate ornate-sm col-span-1 h-full" role="group" aria-label={`Walking Speed ${character.speed} feet`}>
        <div className="ornate-inner flex h-full flex-col items-center justify-center px-1.5 py-2.5 text-center">
          <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-ink/65">Walking</span>
          <span className="mt-1.5 whitespace-nowrap text-xl font-extrabold leading-none text-ink">
            {character.speed} <span className="text-xs font-bold">ft.</span>
          </span>
          <span className="mt-2 text-[9px] font-bold uppercase tracking-[0.16em] text-ink/50">Speed</span>
        </div>
      </div>

      <div className="ornate ornate-sm col-span-1 h-full">
        <div className="ornate-inner flex h-full flex-col items-center justify-center px-1.5 py-2 text-center">
          <button
            type="button"
            onClick={onToggleInspiration}
            disabled={readOnly}
            aria-pressed={character.heroic_inspiration}
            aria-label={`Heroic Inspiration: ${character.heroic_inspiration ? 'active' : 'inactive'}${readOnly ? ', view only' : '. Activate to toggle'}`}
            title={readOnly ? 'Only the owner can change Heroic Inspiration.' : 'Toggle Heroic Inspiration'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed ${
              character.heroic_inspiration
                ? 'border-crimson bg-crimson text-white shadow-sm'
                : 'border-crimson/30 bg-white text-crimson-dark hover:bg-crimson-soft disabled:opacity-70'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" fill={character.heroic_inspiration ? 'currentColor' : 'none'} />
          </button>
          <span className="mt-1 text-[9px] font-extrabold uppercase leading-tight tracking-[0.12em] text-ink/65">Heroic</span>
          <span className="text-[9px] font-bold uppercase leading-tight tracking-[0.12em] text-ink/50">Inspiration</span>
        </div>
      </div>

      <div className="ornate ornate-sm col-span-2 h-full sm:col-span-3 xl:col-span-3">
        <div className="ornate-inner flex h-full flex-col justify-center px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Heal or damage Hit Points">
              <button
                type="button"
                onClick={() => submit('heal')}
                disabled={!Number.isFinite(damageAmount) || damageAmount < 1}
                className="btn btn-outline btn-sm min-h-8 border-emerald-700/30 px-2.5 text-emerald-800 hover:border-emerald-700 hover:bg-emerald-50"
              >
                Heal
              </button>
              <label htmlFor="hp-amount" className="sr-only">
                Hit Point amount
              </label>
              <input
                id="hp-amount"
                type="number"
                min={0}
                max={999}
                step={1}
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="h-8 w-14 rounded-md border border-stone-300 bg-white px-1 text-center text-sm font-bold text-ink focus:border-crimson focus:outline-none focus:ring-2 focus:ring-crimson/20"
              />
              <button
                type="button"
                onClick={() => submit('damage')}
                disabled={!Number.isFinite(damageAmount) || damageAmount < 1}
                className="btn btn-crimson btn-sm min-h-8 px-2.5"
              >
                Damage
              </button>
            </div>

            <div className="flex items-baseline gap-1.5" aria-live="polite" aria-atomic="true">
              <Heart
                className={`mr-0.5 h-4 w-4 self-center ${character.current_hp === 0 ? 'text-crimson' : 'text-crimson-dark'}`}
                aria-hidden="true"
                fill={character.current_hp === 0 ? 'currentColor' : 'none'}
              />
              <span className="text-2xl font-extrabold leading-none tracking-tight text-ink tabular-nums">{character.current_hp}</span>
              <span className="text-lg font-bold leading-none text-stone-400">/</span>
              <span className="text-lg font-bold leading-none text-ink/65 tabular-nums">{character.max_hp}</span>
              <span className="ml-1 text-[9px] font-bold uppercase tracking-[0.12em] text-ink/45">Current / Max</span>
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="temp-hp" className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/50">
                Temp
              </label>
              <input
                id="temp-hp"
                type="number"
                min={0}
                max={999}
                step={1}
                inputMode="numeric"
                value={tempDraft}
                onChange={(event) => setTempDraft(event.target.value)}
                onBlur={commitTemp}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
                className="h-8 w-12 rounded-md border border-stone-300 bg-white px-1 text-center text-sm font-bold text-ink focus:border-crimson focus:outline-none focus:ring-2 focus:ring-crimson/20"
              />
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-crimson/10"
              role="progressbar"
              aria-label="Hit Points remaining"
              aria-valuemin={0}
              aria-valuemax={character.max_hp}
              aria-valuenow={character.current_hp}
            >
              <div className={`h-full rounded-full transition-[width] duration-300 ${hpColor}`} style={{ width: `${hpPercent}%` }} />
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/45">Hit Points</span>
          </div>
        </div>
      </div>
    </section>
  );
}
