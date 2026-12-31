'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronLeft, ChevronRight, Dices, Loader2, Plus, Settings2 } from 'lucide-react';
import { Portrait } from '@/components/Portrait';
import { PortraitCropModal } from '@/components/PortraitCropModal';
import { PrintSheet } from '@/components/sheet/PrintSheet';
import type { BackgroundOption, ClassOption, SpeciesOption } from '@/data/dnd/types';
import { getCharacter, getCurrentUser, updateCharacter } from '@/lib/backend';
import { validatePortraitFile } from '@/lib/portrait';
import { exportCharacterPdf } from '@/lib/print';
import { clamp } from '@/lib/dnd';
import {
  blankCoins,
  buildCharacterFromDraft,
  choiceKey,
  classTotalLevel,
  draftFromCharacter,
  draftIssues,
  expandedRulesEnabled,
  isCoreFeat,
  loadDraftCatalog,
  recommendedEquipmentCoins,
  spellGrantSpecs,
  stepComplete,
  type BuilderCatalog,
  type BuilderIssues,
} from '@/lib/builder/logic';
import {
  BUILDER_STEPS,
  type BuilderDraft,
  type BuilderSettings,
  type BuilderStepId,
  type ChoiceOwner,
  type ClassPackChoice,
  type DraftDetails,
} from '@/lib/builder/types';
import type { Character, Coins, InventoryItem, Spell } from '@/lib/types';
import { StepAbilities } from './builder/StepAbilities';
import { StepBackground } from './builder/StepBackground';
import { StepClass } from './builder/StepClass';
import { StepEquipment } from './builder/StepEquipment';
import { StepNext } from './builder/StepNext';
import { StepSpecies } from './builder/StepSpecies';
import { BuilderSettingsModal } from './builder/SettingsModal';
import { EMPTY_CATALOG } from '@/lib/builder/logic';

type Owner = ChoiceOwner;
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function stripChoicePrefix(choices: BuilderDraft['choices'], prefix: string): BuilderDraft['choices'] {
  return Object.fromEntries(Object.entries(choices).filter(([key]) => !key.startsWith(prefix)));
}

/**
 * Six-step Character Builder Wizard (owner only).
 *
 * The draft is saved to the character row (`builder_state`) with a short debounce, so a
 * refresh or an accidental tab close never loses progress. "View Character Sheet" maps the
 * draft onto the real sheet in one place (`buildCharacterFromDraft`) and opens the sheet.
 */
export function CharacterBuilder({ characterId }: { characterId: string }) {
  const router = useRouter();
  const [character, setCharacter] = useState<Character | null>(null);
  const [draft, setDraft] = useState<BuilderDraft | null>(null);
  const [catalog, setCatalog] = useState<BuilderCatalog>(EMPTY_CATALOG);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [levelUpFocus, setLevelUpFocus] = useState(false);
  const [portraitFile, setPortraitFile] = useState<File | null>(null);
  const [portraitBusy, setPortraitBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  const characterRef = useRef<Character | null>(null);
  const skipFirstSave = useRef(true);
  const toastTimer = useRef<number | null>(null);
  const portraitInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  // Load the character (owner-only through RLS) and resume any saved draft.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const user = await getCurrentUser();
        if (!active) return;
        if (!user) {
          router.replace('/login');
          return;
        }
        const found = await getCharacter(characterId);
        if (!active) return;
        if (!found) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        const loadedDraft = await draftFromCharacter(found);
        // Manage -> Manage Character & Levels opens this route with ?step=class&levelup=1.
        const params = new URLSearchParams(window.location.search);
        const wantedStep = BUILDER_STEPS.findIndex((step) => step.id === params.get('step'));
        const wantsLevelUp = params.get('levelup') === '1';
        if (wantedStep >= 0) loadedDraft.step = wantedStep;
        else if (wantsLevelUp) loadedDraft.step = BUILDER_STEPS.findIndex((step) => step.id === 'class');
        if (wantsLevelUp) setLevelUpFocus(true);
        const loadedCatalog = await loadDraftCatalog(loadedDraft);
        if (!active) return;
        characterRef.current = found;
        setCharacter(found);
        setDraft(loadedDraft);
        setCatalog(loadedCatalog);
        setLoading(false);
      } catch (error) {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : 'Could not open the builder.');
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [characterId, router]);

  // Keep the resolved catalog entries in sync with the draft selections.
  const selectionKey = draft
    ? `${draft.ruleset}|${draft.speciesRuleset ?? ''}|${draft.speciesSlug ?? ''}|${draft.backgroundRuleset ?? ''}|${draft.backgroundSlug ?? ''}|${draft.classRuleset ?? ''}|${draft.classSlug ?? ''}|${draft.classSlug2 ?? ''}`
    : '';
  useEffect(() => {
    if (!draft) return;
    let active = true;
    loadDraftCatalog(draft)
      .then((next) => {
        if (active) setCatalog(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey]);

  const saveDraft = useCallback(
    async (nextDraft: BuilderDraft) => {
      const base = characterRef.current;
      if (!base) return;
      setSaveState('saving');
      try {
        const saved = await updateCharacter(base.id, {
          ...base,
          name: nextDraft.name.trim() || base.name,
          avatar_base64: nextDraft.avatarBase64,
          ruleset: nextDraft.ruleset,
          builder_state: nextDraft,
        });
        characterRef.current = saved;
        setCharacter(saved);
        setSaveState('saved');
      } catch (error) {
        setSaveState('error');
        notify(error instanceof Error ? error.message : 'Could not save the draft.', 'error');
      }
    },
    [notify],
  );

  // Debounced auto-save of the draft (skips the initial load).
  useEffect(() => {
    if (!draft || !character) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void saveDraft(draft);
    }, 700);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  const patch = useCallback((partial: Partial<BuilderDraft>) => {
    setDraft((previous) => (previous ? { ...previous, ...partial } : previous));
  }, []);

  const patchDetails = useCallback((partial: Partial<DraftDetails>) => {
    setDraft((previous) => (previous ? { ...previous, details: { ...previous.details, ...partial } } : previous));
  }, []);

  const setChoice = useCallback((owner: ChoiceOwner, traitId: string, values: string[]) => {
    setDraft((previous) => {
      if (!previous) return previous;
      const key = choiceKey(owner, traitId);
      const choices = { ...previous.choices };
      const clean = values.filter(Boolean);
      if (clean.length > 0) choices[key] = clean;
      else delete choices[key];
      return { ...previous, choices };
    });
  }, []);

  const setSpellPicks = useCallback((key: string, picks: Spell[]) => {
    setDraft((previous) => {
      if (!previous) return previous;
      const spellPicks = { ...previous.spellPicks };
      if (picks.length > 0) spellPicks[key] = picks;
      else delete spellPicks[key];
      return { ...previous, spellPicks };
    });
  }, []);

  const setSpellClass = useCallback((key: string, className: string) => {
    setDraft((previous) => {
      if (!previous) return previous;
      const spellClasses = { ...previous.spellClasses };
      const clean = className.trim();
      if (clean) spellClasses[key] = clean;
      else delete spellClasses[key];
      const spellPicks = { ...previous.spellPicks };
      // A different spell list makes the old picks invalid.
      if ((previous.spellClasses[key] ?? '') !== clean) delete spellPicks[key];
      return { ...previous, spellClasses, spellPicks };
    });
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Selection handlers (keep rulesets consistent across steps)             */
  /* ---------------------------------------------------------------------- */

  // Picks from different editions can be mixed (for example a 2014 species with a 2024
  // background). Each pick keeps its own ruleset, so choosing one never clears the others.
  function selectSpecies(species: SpeciesOption) {
    setDraft((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        ruleset: species.ruleset,
        speciesSlug: species.slug,
        speciesRuleset: species.ruleset,
        choices: stripChoicePrefix(previous.choices, 'species:'),
      };
    });
  }

  function clearSpecies() {
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            speciesSlug: null,
            speciesRuleset: null,
            choices: stripChoicePrefix(previous.choices, 'species:'),
          }
        : previous,
    );
  }

  function selectBackground(background: BackgroundOption) {
    setDraft((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        ruleset: background.ruleset,
        backgroundSlug: background.slug,
        backgroundRuleset: background.ruleset,
        choices: stripChoicePrefix(previous.choices, 'background:'),
        equipment: {
          ...previous.equipment,
          backgroundMode:
            background.ruleset === '2024' && background.goldAlternative ? 'equipment' : previous.equipment.backgroundMode,
        },
        backgroundAsiPlus2: null,
        backgroundAsiPlus1: [],
      };
    });
  }

  function selectClass(klass: ClassOption) {
    setDraft((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        ruleset: klass.ruleset,
        classSlug: klass.slug,
        classRuleset: klass.ruleset,
        classLevel: 1,
        classSlug2: null,
        classLevel2: 0,
        choices: stripChoicePrefix(stripChoicePrefix(previous.choices, 'class:'), 'class2:'),
        equipment: { ...previous.equipment, classPack: null },
      };
    });
  }

  function clearClass() {
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            classSlug: null,
            classRuleset: null,
            classSlug2: null,
            classLevel2: 0,
            choices: stripChoicePrefix(stripChoicePrefix(previous.choices, 'class:'), 'class2:'),
            equipment: { ...previous.equipment, classPack: null },
          }
        : previous,
    );
  }

  function selectSecondClass(klass: ClassOption) {
    setDraft((previous) => {
      if (!previous || !previous.classSlug || klass.slug === previous.classSlug) return previous;
      const choices = stripChoicePrefix(previous.choices, 'class2:');
      // The first class level is capped at 19 when a second class exists.
      const classLevel = Math.min(previous.classLevel, 19);
      const classLevel2 = Math.max(1, Math.min(1, 20 - classLevel));
      return { ...previous, classLevel, classSlug2: klass.slug, classLevel2, choices };
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Settings and expanded feats (Xanathar's Guide to Everything)           */
  /* ---------------------------------------------------------------------- */

  function updateSettings(partial: Partial<BuilderSettings>) {
    setDraft((previous) => {
      if (!previous) return previous;
      const settings: BuilderSettings = { ...previous.settings, ...partial };
      // A source that is turned off drops its expanded feats; PHB core feats and subclasses stay.
      const feats = previous.feats.filter((key) => {
        if (isCoreFeat(key)) return true;
        const ruleset = key.startsWith('2014:') ? '2014' : '2024';
        return expandedRulesEnabled(settings, ruleset);
      });
      return { ...previous, settings, feats };
    });
  }

  function clearSecondClass() {
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            classSlug2: null,
            classLevel2: 0,
            choices: stripChoicePrefix(previous.choices, 'class2:'),
          }
        : previous,
    );
  }

  function setClassLevel(level: number) {
    setDraft((previous) => {
      if (!previous) return previous;
      const cap = 20 - (previous.classSlug2 ? previous.classLevel2 : 0);
      return { ...previous, classLevel: clamp(level, 1, Math.max(1, cap)) };
    });
  }

  function setSecondClassLevel(level: number) {
    setDraft((previous) => {
      if (!previous || !previous.classSlug2) return previous;
      const cap = 20 - previous.classLevel;
      return { ...previous, classLevel2: clamp(level, 1, Math.max(1, cap)) };
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Equipment handlers                                                     */
  /* ---------------------------------------------------------------------- */

  function setClassPack(choice: ClassPackChoice) {
    setDraft((previous) => {
      if (!previous) return previous;
      const equipment = { ...previous.equipment, classPack: choice };
      const next = { ...previous, equipment };
      equipment.coins = recommendedEquipmentCoins(next, catalog.background, catalog.equipment);
      return next;
    });
  }

  function clearAllEquipment() {
    setDraft((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        equipment: {
          ...previous.equipment,
          classPack: 'skip',
          backgroundMode: 'none',
          items: [],
          otherPossessions: '',
          coins: blankCoins(),
        },
      };
    });
  }

  function addItem(item: InventoryItem) {
    setDraft((previous) =>
      previous ? { ...previous, equipment: { ...previous.equipment, items: [...previous.equipment.items, item] } } : previous,
    );
  }

  function removeItem(id: string) {
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            equipment: { ...previous.equipment, items: previous.equipment.items.filter((item) => item.id !== id) },
          }
        : previous,
    );
  }

  function setOtherPossessions(text: string) {
    setDraft((previous) =>
      previous ? { ...previous, equipment: { ...previous.equipment, otherPossessions: text } } : previous,
    );
  }

  function setCoins(coins: Coins) {
    setDraft((previous) => (previous ? { ...previous, equipment: { ...previous.equipment, coins } } : previous));
  }

  /* ---------------------------------------------------------------------- */
  /* Portrait (reuses the shared crop modal + Base64 encoder)               */
  /* ---------------------------------------------------------------------- */

  function handlePortraitFile(file: File) {
    const problem = validatePortraitFile(file);
    if (problem) {
      notify(problem, 'error');
      return;
    }
    setPortraitBusy(true);
    setPortraitFile(file);
    setPortraitBusy(false);
  }

  async function handlePortraitApply(dataUrl: string) {
    patch({ avatarBase64: dataUrl });
    setPortraitFile(null);
    notify('Portrait updated.');
  }

  /* ---------------------------------------------------------------------- */
  /* Derived values                                                         */
  /* ---------------------------------------------------------------------- */

  const issues: BuilderIssues = useMemo(
    () => (draft ? draftIssues(draft, catalog) : { species: [], background: [], class: [], abilities: [], equipment: [], next: [] }),
    [draft, catalog],
  );

  // Places where the character gains spells and may pick them now.
  const spellSpecs = useMemo(() => (draft ? spellGrantSpecs(draft, catalog) : []), [draft, catalog]);

  // Preview mapped onto a full sheet: used by the PDF export and the HP card.
  const preview = useMemo(() => {
    if (!character || !draft) return null;
    return buildCharacterFromDraft(characterRef.current ?? character, draft, catalog);
  }, [character, draft, catalog]);

  function goTo(index: number) {
    if (!draft) return;
    const next = clamp(index, 0, BUILDER_STEPS.length - 1);
    if (next !== draft.step) patch({ step: next });
  }

  async function handleFinish() {
    if (!draft || !character || !catalog) return;
    const firstBad = BUILDER_STEPS.find((step) => step.id !== 'next' && !stepComplete(issues, step.id));
    if (firstBad) {
      goTo(BUILDER_STEPS.findIndex((step) => step.id === firstBad.id));
      setFinishError('Some required choices are still open. Fix the marked items, then try again.');
      notify('Some required choices are still open.', 'error');
      return;
    }
    setFinishing(true);
    setFinishError('');
    try {
      const built = buildCharacterFromDraft(characterRef.current ?? character, draft, catalog);
      const saved = await updateCharacter(character.id, built);
      characterRef.current = saved;
      router.push(`/characters/${character.id}`);
    } catch (error) {
      setFinishError(error instanceof Error ? error.message : 'Could not save the character.');
      setFinishing(false);
    }
  }

  function handleExport() {
    if (!preview) return;
    exportCharacterPdf(preview.name || 'Character');
  }

  /* ---------------------------------------------------------------------- */
  /* Render                                                                 */
  /* ---------------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-ink/65" role="status" aria-live="polite">
          <Loader2 className="h-8 w-8 animate-spin text-crimson" aria-hidden="true" />
          <p className="text-sm font-medium">Opening the Character Builder…</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="ornate max-w-lg">
          <div className="ornate-inner px-6 py-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-ink">Builder unavailable</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">
              This character does not exist for your account. The Character Builder is only available to the character owner; view-only
              share links cannot open it.
            </p>
            <Link href="/dashboard" className="btn btn-crimson mt-5 min-h-10">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !draft || !character || !preview) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-lg rounded-xl border border-crimson/25 bg-crimson-soft px-5 py-4 text-sm text-crimson-ink" role="alert">
          {loadError || 'Could not open the builder.'}{' '}
          <Link href="/dashboard" className="font-bold underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const stepIndex = clamp(draft.step, 0, BUILDER_STEPS.length - 1);
  const stepDef = BUILDER_STEPS[stepIndex];
  const saveLabel =
    saveState === 'saving'
      ? 'Saving draft…'
      : saveState === 'saved'
        ? 'Draft saved'
        : saveState === 'error'
          ? 'Draft not saved'
          : 'Draft auto-saves';

  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <header className="sticky top-0 z-30 bg-gradient-to-r from-[#232426] via-[#26272a] to-[#1d1e20] text-stone-100 shadow-lg shadow-black/20">
          <div className="mx-auto max-w-[1200px] px-3 sm:px-5">
            <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 py-2">
              <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Grimoire dashboard">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-crimson-dark">
                  <Dices className="h-4 w-4 text-white" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-display text-sm font-semibold tracking-[0.2em] text-white">GRIMOIRE</span>
                  <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">Character Builder</span>
                </span>
              </Link>
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-semibold ${saveState === 'error' ? 'text-red-300' : saveState === 'saved' ? 'text-emerald-300' : 'text-stone-400'}`}
                  aria-live="polite"
                >
                  {saveLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="btn btn-dark min-h-8 px-2.5 text-[10px]"
                  title="Character Preferences: choose which sources the builder may use"
                >
                  <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => void handleFinish()}
                  disabled={finishing}
                  className="btn btn-dark min-h-8 px-2.5 text-[10px]"
                  title="Save the class levels and all other choices to the sheet, then open the sheet"
                >
                  {finishing ? 'Saving…' : 'Save & View Sheet'}
                </button>
              </div>
            </div>
            <nav aria-label="Builder steps" className="no-scrollbar -mx-1 overflow-x-auto pb-0">
              <ol className="flex min-w-max items-stretch gap-1 px-1">
                {BUILDER_STEPS.map((step, index) => {
                  const active = index === stepIndex;
                  const hasIssue = step.id !== 'next' && !stepComplete(issues, step.id as BuilderStepId);
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => goTo(index)}
                        aria-current={active ? 'step' : undefined}
                        className={`relative flex items-center gap-1.5 whitespace-nowrap px-2.5 pb-2.5 pt-1 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                          active ? 'text-white' : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {step.short}
                        {hasIssue ? (
                          <span
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-[10px] font-extrabold leading-none text-white"
                            aria-label={`Step ${index + 1} has open choices`}
                          >
                            !
                          </span>
                        ) : step.id !== 'next' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : null}
                        {active ? <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-crimson" aria-hidden="true" /> : null}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-[1200px] px-3 pb-24 pt-4 sm:px-5">
          {/* Identity header (same on every step) */}
          <section className="mb-4 rounded-xl border border-stone-200 bg-white/90 p-3 shadow-sm sm:p-4" aria-label="Character identity">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="relative shrink-0">
                <Portrait name={draft.name || 'New Adventurer'} src={draft.avatarBase64} size="lg" className="ring-2 ring-crimson/60" />
                <button
                  type="button"
                  onClick={() => portraitInputRef.current?.click()}
                  disabled={portraitBusy}
                  aria-label={draft.avatarBase64 ? 'Change character portrait' : 'Add character portrait'}
                  title="Upload, crop, and save a portrait"
                  className="absolute -bottom-2 -right-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-charcoal text-stone-100 shadow-md transition-colors hover:border-red-300/70 hover:bg-crimson disabled:opacity-60"
                >
                  {portraitBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                </button>
                <input
                  ref={portraitInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) handlePortraitFile(file);
                  }}
                />
              </div>
              <div className="min-w-[180px] flex-1">
                <label htmlFor="builder-character-name" className="sheet-label mb-1 block">
                  Character Name
                </label>
                <input
                  id="builder-character-name"
                  type="text"
                  value={draft.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  placeholder="Unnamed Adventurer"
                  maxLength={120}
                  className="field min-h-11 text-base font-semibold"
                  autoComplete="off"
                />
                <p className="mt-1 text-[11px] text-ink/50">
                  Step {stepIndex + 1} of {BUILDER_STEPS.length} · {stepDef.label}
                  {draft.avatarBase64 ? ' · Portrait ready' : ' · Add a portrait with +'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goTo(stepIndex - 1)}
                  disabled={stepIndex === 0}
                  className="btn btn-outline min-h-11 min-w-11 bg-white px-3"
                  aria-label="Previous step"
                  title="Previous step"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(stepIndex + 1)}
                  disabled={stepIndex === BUILDER_STEPS.length - 1}
                  className="btn btn-crimson min-h-11 min-w-11 px-3"
                  aria-label="Next step"
                  title="Next step"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <div aria-live="polite" className="sr-only">
            {stepDef.short}
          </div>

          {stepIndex === 0 ? (
            <StepSpecies
              draft={draft}
              species={catalog.species}
              onSelect={selectSpecies}
              onClear={clearSpecies}
              onChoice={(traitId, values) => setChoice('species', traitId, values)}
              spellSpecs={spellSpecs.filter((spec) => spec.key === 'species:versatile')}
              onSpellPicks={setSpellPicks}
              onSpellClass={setSpellClass}
            />
          ) : null}
          {stepIndex === 1 ? (
            <StepBackground
              draft={draft}
              background={catalog.background}
              onSelect={selectBackground}
              onChoice={(traitId, values) => setChoice('background', traitId, values)}
              onPatch={patch}
              onDetails={patchDetails}
              spellSpecs={spellSpecs.filter((spec) => spec.key === 'background:origin-feat')}
              onSpellPicks={setSpellPicks}
              onSpellClass={setSpellClass}
            />
          ) : null}
          {stepIndex === 2 ? (
            <StepClass
              draft={draft}
              klass={catalog.klass}
              klass2={catalog.klass2 ?? null}
              maxHp={preview.max_hp}
              hitDice={
                draft.classSlug2 && catalog.klass2
                  ? `${draft.classLevel}d${catalog.klass?.hitDie ?? 8} + ${draft.classLevel2}d${catalog.klass2.hitDie}`
                  : `${draft.classLevel}d${catalog.klass?.hitDie ?? 8}`
              }
              characterLevel={classTotalLevel(draft)}
              levelUpFocus={levelUpFocus}
              onSelect={selectClass}
              onClear={clearClass}
              onSelectSecond={selectSecondClass}
              onClearSecond={clearSecondClass}
              onChoice={(owner, traitId, values) => setChoice(owner, traitId, values)}
              onLevel={setClassLevel}
              onLevel2={setSecondClassLevel}
              onFeatChoice={(key, values) => setChoice('feat', key, values)}
              spellSpecs={spellSpecs.filter((spec) => spec.key.endsWith(':spellcasting') || spec.key.startsWith('feat:'))}
              onSpellPicks={setSpellPicks}
              onSpellClass={setSpellClass}
            />
          ) : null}
          {stepIndex === 3 ? (
            <StepAbilities draft={draft} species={catalog.species} background={catalog.background} onPatch={patch} />
          ) : null}
          {stepIndex === 4 ? (
            <StepEquipment
              draft={draft}
              background={catalog.background}
              klass={catalog.klass}
              equipment={catalog.equipment}
              onPack={setClassPack}
              onClearAll={clearAllEquipment}
              onAddItem={addItem}
              onRemoveItem={removeItem}
              onOtherPossessions={setOtherPossessions}
              onCoins={setCoins}
            />
          ) : null}
          {stepIndex === 5 ? (
            <StepNext
              draft={draft}
              catalog={catalog}
              issues={issues}
              finishing={finishing}
              finishError={finishError}
              onGoTo={goTo}
              onFinish={() => void handleFinish()}
              onExport={handleExport}
            />
          ) : null}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-crimson/10 pt-4">
            <button
              type="button"
              onClick={() => goTo(stepIndex - 1)}
              disabled={stepIndex === 0}
              className="btn btn-outline min-h-10 bg-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/40 sm:block">
              {stepDef.short}
            </span>
            <button
              type="button"
              onClick={() => goTo(stepIndex + 1)}
              disabled={stepIndex === BUILDER_STEPS.length - 1}
              className="btn btn-crimson min-h-10"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </main>
      </div>

      {/* Hidden on screen; @media print shows only this sheet for Export to PDF. */}
      <PrintSheet character={preview} />

      {settingsOpen ? (
        <BuilderSettingsModal settings={draft.settings} onChange={updateSettings} onClose={() => setSettingsOpen(false)} />
      ) : null}

      {portraitFile ? (
        <PortraitCropModal file={portraitFile} onCancel={() => setPortraitFile(null)} onApply={handlePortraitApply} />
      ) : null}

      {toast ? (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          className={`fixed bottom-5 left-1/2 z-[100] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-pop-in rounded-full px-4 py-2.5 text-center text-sm font-medium text-white shadow-xl print:hidden ${
            toast.tone === 'error' ? 'bg-crimson-dark' : 'bg-charcoal'
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
