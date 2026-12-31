'use client';

import Link from 'next/link';
import { Check, FileDown, LayoutDashboard, Loader2, TriangleAlert } from 'lucide-react';
import { ABILITY_METHODS, ABILITY_SHORT, skillName } from '@/data/dnd/options';
import { ABILITY_KEYS, formatMod } from '@/lib/dnd';
import {
  abilityBreakdown,
  backgroundTraits,
  classTotalLevel,
  draftInventoryItems,
  selectedValues,
  stepComplete,
  type BuilderCatalog,
  type BuilderIssues,
} from '@/lib/builder/logic';
import { BUILDER_STEPS, type BuilderDraft, type BuilderStepId } from '@/lib/builder/types';
import { BuilderCard } from './BuilderBits';

interface Props {
  draft: BuilderDraft;
  catalog: BuilderCatalog;
  issues: BuilderIssues;
  finishing: boolean;
  finishError: string;
  onGoTo: (stepIndex: number) => void;
  onFinish: () => void;
  onExport: () => void;
}

function stepSummary(step: BuilderStepId, draft: BuilderDraft, catalog: BuilderCatalog): string {
  const { species, background, klass, klass2 } = catalog;
  if (step === 'species') {
    if (!species) return 'Not chosen';
    const picked = species.traits.filter((trait) => trait.choice && selectedValues(draft, 'species', trait.id).length > 0).length;
    return `${species.name} · PHB ${species.ruleset}${picked ? ` · ${picked} trait choice${picked === 1 ? '' : 's'} set` : ''}`;
  }
  if (step === 'background') {
    if (!background) return draft.name.trim() ? 'Background not chosen' : 'Not chosen';
    const name = background.custom ? draft.backgroundCustom.name.trim() || 'Custom Background' : background.name;
    return `${name} · PHB ${background.ruleset}${draft.details.alignment ? ` · ${draft.details.alignment}` : ''}`;
  }
  if (step === 'class') {
    if (!klass) return 'Not chosen';
    const multiclass = draft.classSlug2 && klass2 ? ` / ${klass2.name} ${draft.classLevel2} (d${klass2.hitDie})` : '';
    return `${klass.name} ${draft.classLevel} (d${klass.hitDie})${multiclass} · character level ${classTotalLevel(draft)} · Hit Die d${klass.hitDie}`;
  }
  if (step === 'abilities') {
    const rows = abilityBreakdown(draft, species, background);
    const method = ABILITY_METHODS.find((entry) => entry.value === draft.abilityMethod)?.label ?? draft.abilityMethod;
    return `${method} · ${ABILITY_KEYS.map((key) => `${ABILITY_SHORT[key]} ${rows[key].total ?? '--'}${rows[key].modifier !== null ? ` (${formatMod(rows[key].modifier)})` : ''}`).join(', ')}`;
  }
  if (step === 'equipment') {
    const items = draftInventoryItems(draft, background, klass, catalog.equipment);
    const packLabel = draft.equipment.classPack === 'A' ? 'Package (A)' : draft.equipment.classPack === 'B' ? 'Starting gold (B)' : draft.equipment.classPack === 'skip' ? 'Skipped' : 'Not chosen';
    return `${packLabel} · ${items.length} item${items.length === 1 ? '' : 's'} · ${draft.equipment.coins.gp} GP`;
  }
  return '';
}

/** Step 6: completeness summary, save-to-sheet, and PDF export. */
export function StepNext({ draft, catalog, issues, finishing, finishError, onGoTo, onFinish, onExport }: Props) {
  const steps = BUILDER_STEPS.slice(0, 5);
  const incompleteSteps = steps.filter((step) => !stepComplete(issues, step.id));
  const complete = incompleteSteps.length === 0;
  const missingChoices = steps.flatMap((step) =>
    issues[step.id].map((issue) => ({ step, issue })),
  );
  const selectedSkills = backgroundTraits(catalog.background ?? { slug: '', name: '', ruleset: '2024', source: '', summary: '' })
    .filter((trait) => trait.id === 'skill-proficiencies')
    .flatMap((trait) => selectedValues(draft, 'background', trait.id))
    .map((id) => skillName(id));

  return (
    <div className="space-y-3">
      <BuilderCard
        title={complete ? 'Your character is ready' : 'Character Incomplete'}
        subtitle={
          complete
            ? 'Review the summary, then save the sheet or export it to PDF.'
            : 'Some required choices are still open. Use the quick links to jump back, or continue editing.'
        }
      >
        {complete ? (
          <p className="flex items-start gap-2 rounded-lg border border-emerald-300/70 bg-emerald-50 px-3 py-2.5 text-sm leading-relaxed text-emerald-900">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              All required steps are complete. <strong>View Character Sheet</strong> saves the final character to Supabase and opens the main
              sheet.
            </span>
          </p>
        ) : (
          <div role="alert" className="rounded-lg border border-crimson/25 bg-crimson-soft px-3 py-2.5">
            <p className="flex items-center gap-2 text-sm font-bold text-crimson-ink">
              <TriangleAlert className="h-4 w-4" aria-hidden="true" />
              {missingChoices.length} open item{missingChoices.length === 1 ? '' : 's'} in {incompleteSteps.length} step
              {incompleteSteps.length === 1 ? '' : 's'}
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-crimson-ink">
              {incompleteSteps.flatMap((step) => {
                const index = BUILDER_STEPS.findIndex((entry) => entry.id === step.id);
                return issues[step.id].map((issue) => (
                  <li key={`${step.id}-${issue}`} className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{step.label}:</strong> {issue}
                    </span>
                    <button type="button" onClick={() => onGoTo(index)} className="btn btn-outline btn-sm min-h-8 border-crimson/35 bg-white text-crimson-dark">
                      Fix in Step {index + 1}
                    </button>
                  </li>
                ));
              })}
            </ul>
          </div>
        )}

        {finishError ? (
          <p role="alert" className="mt-3 rounded-lg border border-crimson/25 bg-crimson-soft px-3 py-2 text-sm text-crimson-ink">
            {finishError}
          </p>
        ) : null}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={onFinish}
            disabled={finishing || !complete}
            className="btn btn-crimson min-h-11"
            title={complete ? 'Save the final character and open the sheet' : 'Complete the marked choices first'}
          >
            {finishing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
            {finishing ? 'Saving…' : 'View Character Sheet'}
          </button>
          <button type="button" onClick={onExport} disabled={finishing} className="btn btn-outline min-h-11 bg-white">
            <FileDown className="h-4 w-4" aria-hidden="true" />
            Export to PDF
          </button>
          <Link href="/dashboard" className="btn btn-ghost min-h-11">
            View All My Characters
          </Link>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ink/50">
          Export to PDF prints the character as currently drafted (A4 portrait). Your progress is already saved as a draft, so you can leave
          and return at any time.
        </p>
      </BuilderCard>

      <div className="space-y-2">
        {steps.map((step, index) => {
          const ok = stepComplete(issues, step.id);
          return (
            <section
              key={step.id}
              className={`rounded-xl border bg-white px-3 py-3 sm:px-4 ${ok ? 'border-stone-200' : 'border-sky-400 ring-1 ring-sky-200'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                    {step.short}
                    {ok ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-700">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Complete
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-sky-700">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-[12px] font-extrabold leading-none text-white" aria-hidden="true">
                          !
                        </span>
                        Needs attention
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink/65">{stepSummary(step.id, draft, catalog)}</p>
                  {!ok ? (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[12px] leading-relaxed text-sky-800">
                      {issues[step.id].map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <button type="button" onClick={() => onGoTo(index)} className="btn btn-outline btn-sm min-h-8">
                  {ok ? 'Edit' : 'Go to Step'} {index + 1}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {selectedSkills.length > 0 ? (
        <p className="text-[11px] leading-relaxed text-ink/45">
          Background skill picks: {selectedSkills.join(', ')}. Everything is written to the real sheet when you choose View Character Sheet.
        </p>
      ) : null}
    </div>
  );
}
