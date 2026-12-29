'use client';

import type { Ruleset, RulesetFilter } from '@/lib/types';

/** Tiny 2024 / 2014 badge for compendium results and SRD content on the sheet. */
export function RulesetBadge({
  ruleset,
  tone = 'default',
}: {
  ruleset?: Ruleset;
  tone?: 'default' | 'inverse';
}) {
  if (!ruleset) return null;
  const cls =
    tone === 'inverse'
      ? 'border-white/30 bg-white/20 text-white'
      : ruleset === '2024'
        ? 'border-crimson/30 bg-crimson-soft text-crimson-dark'
        : 'border-stone-300 bg-stone-100 text-ink/65';
  return (
    <span
      className={`chip !px-1.5 !py-0 !text-[8px] !tracking-[0.06em] ${cls}`}
      title={`SRD ${ruleset === '2024' ? '5.2' : '5.1'} · ${ruleset} rules`}
    >
      {ruleset}
    </span>
  );
}

const OPTIONS: { value: RulesetFilter; label: string }[] = [
  { value: '2024', label: '2024' },
  { value: '2014', label: '2014' },
  { value: 'both', label: 'Both' },
];

/** Segmented 2024 | 2014 | Both control. */
export function RulesetToggle({
  value,
  onChange,
  label = 'Ruleset',
  className = '',
}: {
  value: RulesetFilter;
  onChange: (value: RulesetFilter) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex rounded-md border border-crimson/25 bg-[#fbf6ec] p-0.5 ${className}`}
      role="group"
      aria-label={label}
    >
      {OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={`min-h-8 rounded px-3 text-[10px] font-extrabold uppercase tracking-[0.08em] transition-colors ${
              active ? 'bg-crimson text-white shadow-sm' : 'text-ink/55 hover:bg-crimson-soft hover:text-crimson-dark'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
