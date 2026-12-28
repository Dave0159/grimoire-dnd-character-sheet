import type { ReactNode } from 'react';

export interface BadgeInfo {
  label: 'A' | 'D' | 'FAIL';
  title: string;
}

export function ADBadge({ badge, className = '' }: { badge: BadgeInfo | null; className?: string }) {
  if (!badge) return null;
  const text = badge.label === 'FAIL' ? '×' : badge.label;
  const cls = badge.label === 'A' ? 'ad-a' : badge.label === 'D' ? 'ad-d' : 'ad-fail';
  const label = badge.label === 'A' ? 'Advantage' : badge.label === 'D' ? 'Disadvantage' : 'Automatic failure';
  return (
    <span className={`ad-badge ${cls} ${className}`} title={badge.title} aria-label={`${label}: ${badge.title}`}>
      {text}
    </span>
  );
}

const KEYWORDS =
  /(\*\*[^*]+\*\*|\b(?:Advantage|Disadvantage|Resistance|Vulnerability|Immunity|Bonus Action|Reaction|Long Rest|Short Rest|Temporary Hit Points|Proficiency Bonus|Critical Hit|Concentration)\b)/g;
const KEYWORD_TEST =
  /^(\*\*[^*]+\*\*|(?:Advantage|Disadvantage|Resistance|Vulnerability|Immunity|Bonus Action|Reaction|Long Rest|Short Rest|Temporary Hit Points|Proficiency Bonus|Critical Hit|Concentration))$/;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(KEYWORDS).map((part, index) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={`${keyPrefix}-${index}`} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (KEYWORD_TEST.test(part)) {
      return (
        <strong key={`${keyPrefix}-${index}`} className="font-semibold text-ink">
          {part}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-${index}`}>{part}</span>;
  });
}

/** Renders rules text with paragraph breaks and a few bold rules keywords. */
export function RulesText({ text, className = '' }: { text: string; className?: string }) {
  const paragraphs = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return null;
  return (
    <div className={`space-y-2 text-sm leading-relaxed text-ink/75 ${className}`}>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{renderInline(paragraph, `p${index}`)}</p>
      ))}
    </div>
  );
}

export function CardTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="section-title">{children}</h2>
      {right ? <div className="flex items-center gap-1.5">{right}</div> : null}
    </div>
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-dashed border-crimson/20 bg-[#fbf6ec] px-3 py-5 text-center text-sm leading-relaxed text-ink/50">{children}</p>;
}
