'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Dices,
  FileText,
  FileUp,
  Info,
  LoaderCircle,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  createCharacter,
  getAccessToken,
  getCurrentUser,
} from '@/lib/backend';
import {
  ABILITIES,
  SKILLS,
  XP_THRESHOLDS,
  asInt,
  clamp,
  formatMod,
  normalizeCharacter,
  passiveScore,
  proficiencyBonus,
  saveTotal,
  uid,
} from '@/lib/dnd';
import type { AbilityKey, Character, ImportResult, ReviewField } from '@/lib/types';

const MAX_PDF_BYTES = 10 * 1024 * 1024;

type SectionKey = 'actions' | 'spells' | 'inventory' | 'features' | 'extras';
type SectionText = Record<SectionKey, string>;

function statusLabel(status: ReviewField['status']): string {
  if (status === 'ok') return 'Found';
  if (status === 'uncertain') return 'Needs check';
  return 'Missing';
}

function StatusPill({ status }: { status: ReviewField['status'] }) {
  const cls =
    status === 'ok'
      ? 'border-emerald-700/25 bg-emerald-50 text-emerald-800'
      : status === 'uncertain'
        ? 'border-amber-600/35 bg-amber-50 text-amber-800'
        : 'border-crimson/35 bg-crimson-soft text-crimson-dark';
  return <span className={`chip ${cls}`}>{statusLabel(status)}</span>;
}

function GroupTitle({ title, status, hint }: { title: string; status?: ReviewField['status']; hint?: string }) {
  return (
    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="section-title">{title}</h3>
        {hint ? <p className="mt-0.5 text-[11px] leading-relaxed text-ink/45">{hint}</p> : null}
      </div>
      {status ? <StatusPill status={status} /> : null}
    </div>
  );
}

function sectionOf(result: ImportResult, key: string): ReviewField | undefined {
  return result.fields.find((field) => field.key === key);
}

export default function ImportPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [draft, setDraft] = useState<Character | null>(null);
  const [sectionText, setSectionText] = useState<SectionText | null>(null);
  const [notesText, setNotesText] = useState('');
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const user = await getCurrentUser();
        if (!active) return;
        if (!user) {
          router.replace('/login?next=%2Fimport');
          return;
        }
        setAuthChecked(true);
      } catch {
        if (active) router.replace('/login?next=%2Fimport');
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  function resetImport() {
    setResult(null);
    setDraft(null);
    setSectionText(null);
    setNotesText('');
    setFileName('');
    setError('');
    setSaveError('');
    setUploading(false);
  }

  async function extractPdf(file: File) {
    setError('');
    setSaveError('');
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Only PDF files can be imported. Choose a .pdf character sheet.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('That PDF is larger than 10 MB. Compress it or export a smaller copy, then try again.');
      return;
    }
    if (file.size === 0) {
      setError('That PDF file is empty.');
      return;
    }

    resetImport();
    setFileName(file.name);
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const token = await getAccessToken();
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await fetch('/api/import-pdf', { method: 'POST', body, headers });
      const payload = (await response.json().catch(() => null)) as (ImportResult & { error?: string }) | null;
      if (!response.ok || !payload || payload.error) {
        throw new Error(payload?.error || 'Could not read this PDF. Try an interactive sheet, or enter the character manually.');
      }
      const imported = payload;
      setResult(imported);
      setDraft(imported.draft);
      setNotesText(imported.draft.notes[0]?.body ?? '');
      setSectionText({
        actions: JSON.stringify(imported.draft.actions, null, 2),
        spells: JSON.stringify(imported.draft.spells, null, 2),
        inventory: JSON.stringify(imported.draft.inventory, null, 2),
        features: JSON.stringify(imported.draft.features, null, 2),
        extras: JSON.stringify(imported.draft.extras, null, 2),
      });
      window.setTimeout(() => document.getElementById('review-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import this PDF.');
    } finally {
      setUploading(false);
    }
  }

  function pickFile(file: File | null | undefined) {
    if (!file) return;
    void extractPdf(file);
  }

  function update(patch: Partial<Character>) {
    setDraft((previous) => (previous ? { ...previous, ...patch } : previous));
  }

  function updateBackground(patch: Partial<Character['background']>) {
    setDraft((previous) => (previous ? { ...previous, background: { ...previous.background, ...patch } } : previous));
  }

  function updateAbility(key: AbilityKey, value: string) {
    setDraft((previous) =>
      previous ? { ...previous, ability_scores: { ...previous.ability_scores, [key]: clamp(asInt(value, 10), 1, 40) } } : previous,
    );
  }

  function updateLevel(value: string) {
    const level = clamp(asInt(value, 1), 1, 20);
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            level,
            proficiency_bonus: proficiencyBonus(level),
            xp_next: level >= 20 ? XP_THRESHOLDS[19] : XP_THRESHOLDS[level] ?? previous.xp_next,
          }
        : previous,
    );
  }

  function updateSave(key: AbilityKey, patch: Partial<Character['saving_throws'][AbilityKey]>) {
    setDraft((previous) =>
      previous
        ? { ...previous, saving_throws: { ...previous.saving_throws, [key]: { ...previous.saving_throws[key], ...patch } } }
        : previous,
    );
  }

  function updateSkill(id: (typeof SKILLS)[number]['id'], patch: { proficient?: boolean; expertise?: boolean; bonusOverride?: number | null }) {
    setDraft((previous) =>
      previous
        ? { ...previous, skills: { ...previous.skills, [id]: { ...previous.skills[id], ...patch } } }
        : previous,
    );
  }

  function updatePassive(key: 'perception' | 'investigation' | 'insight', value: string) {
    setDraft((previous) => {
      if (!previous) return previous;
      const next = { ...previous.senses.passiveOverrides };
      if (value === '') delete next[key];
      else next[key] = clamp(asInt(value, 10), 1, 40);
      return { ...previous, senses: { ...previous.senses, passiveOverrides: next } };
    });
  }

  async function saveCharacter() {
    if (!result || !draft || !sectionText) return;
    setSaveError('');
    if (!draft.name.trim()) {
      setSaveError('Character name is required. Enter a name in the Identity section.');
      return;
    }

    let actions: unknown;
    let spells: unknown;
    let inventory: unknown;
    let features: unknown;
    let extras: unknown;
    try {
      actions = JSON.parse(sectionText.actions);
      if (!Array.isArray(actions)) throw new Error('must be a JSON array');
    } catch (err) {
      setSaveError(`Actions JSON is invalid: ${err instanceof Error ? err.message : 'check the brackets and quotes.'}`);
      return;
    }
    try {
      spells = JSON.parse(sectionText.spells);
      if (!spells || typeof spells !== 'object' || !Array.isArray((spells as { items?: unknown }).items)) throw new Error('must be an object with an "items" array');
    } catch (err) {
      setSaveError(`Spells JSON is invalid: ${err instanceof Error ? err.message : 'check the brackets and quotes.'}`);
      return;
    }
    try {
      inventory = JSON.parse(sectionText.inventory);
      if (!inventory || typeof inventory !== 'object' || !Array.isArray((inventory as { items?: unknown }).items)) throw new Error('must be an object with an "items" array');
    } catch (err) {
      setSaveError(`Inventory JSON is invalid: ${err instanceof Error ? err.message : 'check the brackets and quotes.'}`);
      return;
    }
    try {
      features = JSON.parse(sectionText.features);
      if (!Array.isArray(features)) throw new Error('must be a JSON array');
    } catch (err) {
      setSaveError(`Features JSON is invalid: ${err instanceof Error ? err.message : 'check the brackets and quotes.'}`);
      return;
    }
    try {
      extras = JSON.parse(sectionText.extras);
      if (!extras || typeof extras !== 'object' || Array.isArray(extras)) throw new Error('must be a JSON object');
    } catch (err) {
      setSaveError(`Extras JSON is invalid: ${err instanceof Error ? err.message : 'check the brackets and quotes.'}`);
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const notes = notesText.trim()
        ? [{ id: result.draft.notes[0]?.id ?? uid(), title: 'Imported notes', body: notesText.trim(), updated_at: now }]
        : [];
      const level = clamp(asInt(draft.level, 1), 1, 20);
      const finalCharacter = normalizeCharacter({
        ...draft,
        name: draft.name.trim(),
        level,
        xp_next: level >= 20 ? XP_THRESHOLDS[19] : XP_THRESHOLDS[level] ?? draft.xp_next,
        conditions: [],
        actions,
        spells,
        inventory,
        features,
        extras,
        notes,
        owner_id: undefined,
        share_token: uid(),
        share_enabled: false,
        subtitle: '',
      });
      const saved = await createCharacter(finalCharacter);
      router.push(`/characters/${saved.id}`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the imported character.');
      setSaving(false);
    }
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-ink/65" role="status" aria-live="polite">
          <Dices className="h-8 w-8 animate-pulse text-crimson" aria-hidden="true" />
          <p className="text-sm font-medium">Checking your account…</p>
        </div>
      </div>
    );
  }

  const statusOf = (key: string): ReviewField['status'] => sectionOf(result ?? ({ fields: [] } as unknown as ImportResult), key)?.status ?? 'ok';
  const highlight = (key: string): string => {
    const status = statusOf(key);
    if (status === 'missing') return '!border-crimson/60 !bg-red-50/50';
    if (status === 'uncertain') return '!border-amber-500/70 !bg-amber-50/50';
    return '';
  };
  const attention = result ? result.fields.filter((field) => field.status !== 'ok') : [];

  return (
    <div className="min-h-screen">
      <header className="bg-charcoal text-stone-100 shadow-lg shadow-black/15">
        <div className="mx-auto flex min-h-16 max-w-[1100px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Back to dashboard">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-crimson-dark">
              <Dices className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-base font-semibold tracking-[0.2em] text-white">GRIMOIRE</span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">PDF import</span>
            </span>
          </Link>
          <Link href="/dashboard" className="btn btn-dark min-h-10 px-3 text-[10px]">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-crimson-dark">Upload PDF character sheet</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">Bring your paper sheet to life</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink/65 sm:text-base">
            Drop a PDF here. Grimoire reads filled AcroForm fields first, including D&D Beyond and Character Craft
            5.5e sheets. For Shard Tabletop, Roll20, and DiceCloud exports, it reads the PDF text instead. You review
            and fix everything before it is saved.
          </p>
        </div>

        <section className="ornate mt-7" aria-label="Upload PDF">
          <div className="ornate-inner p-4 sm:p-6">
            <div
              onDragEnter={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setDragActive(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                pickFile(event.dataTransfer.files?.[0]);
              }}
              className={`rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors sm:px-8 sm:py-10 ${
                dragActive ? 'border-crimson bg-crimson-soft/70' : 'border-crimson/30 bg-[#fbf6ec]'
              }`}
            >
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-crimson-soft text-crimson-dark">
                {uploading ? <LoaderCircle className="h-7 w-7 animate-spin" aria-hidden="true" /> : <FileUp className="h-7 w-7" aria-hidden="true" />}
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">
                {uploading ? `Reading ${fileName || 'your PDF'}…` : 'Drag and drop your PDF here'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink/55">
                PDF only · maximum 10 MB · interactive fields work best. Image-only scans need a manual sheet.
              </p>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className="btn btn-crimson mt-5 min-h-11"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                {uploading ? 'Reading PDF…' : result ? 'Choose Another PDF' : 'Choose PDF'}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  pickFile(file);
                }}
              />
              {result ? (
                <div className="mt-4">
                  <button type="button" onClick={resetImport} className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-crimson-dark underline-offset-2 hover:underline">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear this import and start over
                  </button>
                </div>
              ) : null}
            </div>

            {error ? (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-crimson/25 bg-crimson-soft px-3.5 py-3 text-sm text-crimson-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}
          </div>
        </section>

        {result && draft && sectionText ? (
          <section className="ornate mt-6" aria-labelledby="review-heading">
            <div className="ornate-inner p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-crimson/12 pb-4">
                <div>
                  <p className="section-title">Review &amp; Fix</p>
                  <h2 id="review-heading" className="mt-1 scroll-mt-6 font-display text-2xl font-semibold text-ink sm:text-3xl">
                    Check the imported sheet
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink/60">
                    <strong className="font-semibold text-ink">{fileName}</strong> ·{' '}
                    {result.source === 'acroform' ? 'Read from filled PDF form fields' : 'Estimated from PDF text'} ·{' '}
                    {result.extractedCount} of {result.fields.length} areas found
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`chip ${result.source === 'acroform' ? 'border-emerald-700/25 bg-emerald-50 text-emerald-800' : 'border-amber-600/35 bg-amber-50 text-amber-800'}`}>
                    {result.source === 'acroform' ? 'AcroForm' : 'Text fallback'}
                  </span>
                </div>
              </div>

              {result.warnings.length > 0 ? (
                <div className="mt-4 space-y-1.5 rounded-lg border border-amber-600/25 bg-amber-50/80 px-3.5 py-3">
                  {result.warnings.map((warning) => (
                    <p key={warning} className="flex items-start gap-2 text-sm leading-relaxed text-amber-900">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{warning}</span>
                    </p>
                  ))}
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-ink/55">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" /> Found — check it</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" /> Needs check — estimated from text</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-crimson" aria-hidden="true" /> Missing — default used</span>
              </div>
              {attention.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Fields that need attention">
                  {attention.map((field) => (
                    <span key={field.key} className={`chip ${field.status === 'missing' ? 'border-crimson/30 bg-crimson-soft text-crimson-dark' : 'border-amber-600/30 bg-amber-50 text-amber-800'}`}>
                      {field.label} · {statusLabel(field.status)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Every review area was found. Check the values before saving.
                </p>
              )}

              <form
                className="mt-6 space-y-7"
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveCharacter();
                }}
                noValidate
              >
                {/* Identity */}
                <fieldset>
                  <GroupTitle title="Identity" status={statusOf('name') === 'missing' || statusOf('class_line') === 'missing' || statusOf('species') === 'missing' || statusOf('gender') === 'missing' ? 'missing' : statusOf('name') === 'uncertain' || statusOf('class_line') === 'uncertain' || statusOf('species') === 'uncertain' || statusOf('gender') === 'uncertain' ? 'uncertain' : 'ok'} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="import-name" className="sheet-label mb-1 block">Character name</label>
                      <input id="import-name" type="text" value={draft.name} onChange={(event) => update({ name: event.target.value })} className={`field min-h-10 text-sm ${highlight('name')}`} />
                    </div>
                    <div>
                      <label htmlFor="import-gender" className="sheet-label mb-1 block">Gender</label>
                      <input id="import-gender" type="text" value={draft.gender} onChange={(event) => update({ gender: event.target.value })} className={`field min-h-10 text-sm ${highlight('gender')}`} />
                    </div>
                    <div>
                      <label htmlFor="import-species" className="sheet-label mb-1 block">Species</label>
                      <input id="import-species" type="text" value={draft.species} onChange={(event) => update({ species: event.target.value, background: { ...draft.background, species: event.target.value } })} className={`field min-h-10 text-sm ${highlight('species')}`} />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="import-class" className="sheet-label mb-1 block">Class &amp; level line</label>
                      <input id="import-class" type="text" value={draft.class_line} onChange={(event) => update({ class_line: event.target.value })} placeholder="e.g. Barbarian 3 / Warlock 1" className={`field min-h-10 text-sm ${highlight('class_line')}`} />
                    </div>
                    <div>
                      <label htmlFor="import-background" className="sheet-label mb-1 block">Background</label>
                      <input id="import-background" type="text" value={draft.background.background} onChange={(event) => updateBackground({ background: event.target.value })} className={`field min-h-10 text-sm ${highlight('background')}`} />
                    </div>
                    <div>
                      <label htmlFor="import-alignment" className="sheet-label mb-1 block">Alignment</label>
                      <input id="import-alignment" type="text" value={draft.background.alignment} onChange={(event) => updateBackground({ alignment: event.target.value })} className={`field min-h-10 text-sm ${highlight('background')}`} />
                    </div>
                    <div>
                      <label htmlFor="import-origin-feat" className="sheet-label mb-1 block">Origin feat</label>
                      <input id="import-origin-feat" type="text" value={draft.background.originFeat} onChange={(event) => updateBackground({ originFeat: event.target.value })} className={`field min-h-10 text-sm ${highlight('background')}`} />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label htmlFor="import-backstory" className="sheet-label mb-1 block">Backstory</label>
                      <textarea id="import-backstory" rows={3} value={draft.background.backstory} onChange={(event) => updateBackground({ backstory: event.target.value })} className={`field min-h-20 resize-y text-sm leading-relaxed ${highlight('background')}`} />
                    </div>
                  </div>
                </fieldset>

                {/* Core stats */}
                <fieldset>
                  <h3 className="section-title mb-2.5">Core Stats</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {[
                      { id: 'import-level', label: 'Level', value: draft.level, key: 'level_xp', onChange: updateLevel, min: 1, max: 20 },
                      { id: 'import-xp', label: 'XP', value: draft.xp, key: 'level_xp', onChange: (value: string) => update({ xp: Math.max(0, asInt(value, 0)) }), min: 0 },
                      { id: 'import-pb', label: 'Prof. Bonus', value: draft.proficiency_bonus, key: 'proficiency_bonus', onChange: (value: string) => update({ proficiency_bonus: clamp(asInt(value, 2), 0, 9) }), min: 0, max: 9 },
                      { id: 'import-ac', label: 'Armor Class', value: draft.ac, key: 'ac', onChange: (value: string) => update({ ac: clamp(asInt(value, 10), 0, 60) }), min: 0, max: 60 },
                      { id: 'import-speed', label: 'Speed (ft.)', value: draft.speed, key: 'speed', onChange: (value: string) => update({ speed: Math.max(0, asInt(value, 30)) }), min: 0 },
                      { id: 'import-init', label: 'Initiative misc.', value: draft.initiative_bonus, key: 'initiative', onChange: (value: string) => update({ initiative_bonus: asInt(value, 0) }) },
                    ].map((field) => (
                      <div key={field.id}>
                        <label htmlFor={field.id} className="sheet-label mb-1 block">{field.label}</label>
                        <input
                          id={field.id}
                          type="number"
                          min={field.min}
                          max={field.max}
                          value={field.value}
                          onChange={(event) => field.onChange(event.target.value)}
                          className={`field min-h-10 text-sm ${highlight(field.key)}`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { id: 'import-maxhp', label: 'Max HP', value: draft.max_hp, onChange: (value: string) => update({ max_hp: Math.max(0, asInt(value, 10)), current_hp: clamp(draft.current_hp, 0, Math.max(0, asInt(value, 10))) }), min: 0 },
                      { id: 'import-currenthp', label: 'Current HP', value: draft.current_hp, onChange: (value: string) => update({ current_hp: clamp(asInt(value, 0), 0, draft.max_hp) }), min: 0, max: draft.max_hp },
                      { id: 'import-temphp', label: 'Temp HP', value: draft.temp_hp, onChange: (value: string) => update({ temp_hp: Math.max(0, asInt(value, 0)) }), min: 0 },
                    ].map((field) => (
                      <div key={field.id}>
                        <label htmlFor={field.id} className="sheet-label mb-1 block">{field.label}</label>
                        <input
                          id={field.id}
                          type="number"
                          min={field.min}
                          max={field.max}
                          value={field.value}
                          onChange={(event) => field.onChange(event.target.value)}
                          className={`field min-h-10 text-sm ${highlight('hp')}`}
                        />
                      </div>
                    ))}
                    <div className="rounded-md border border-crimson/12 bg-[#fbf6ec] px-3 py-2">
                      <p className="sheet-label">Initiative total</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {formatMod(Math.floor((draft.ability_scores.dex - 10) / 2) + draft.initiative_bonus)}
                        <span className="block text-[10px] font-normal text-ink/45">DEX modifier + misc. bonus</span>
                      </p>
                    </div>
                  </div>
                </fieldset>

                {/* Abilities */}
                <fieldset>
                  <GroupTitle title="Ability Scores" status={statusOf('abilities')} />
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {ABILITIES.map((ability) => (
                      <div key={ability.key}>
                        <label htmlFor={`import-ability-${ability.key}`} className="sheet-label mb-1 block">{ability.label}</label>
                        <input
                          id={`import-ability-${ability.key}`}
                          type="number"
                          min={1}
                          max={40}
                          value={draft.ability_scores[ability.key]}
                          onChange={(event) => updateAbility(ability.key, event.target.value)}
                          className={`field min-h-10 text-sm ${highlight('abilities')}`}
                        />
                        <p className="mt-1 text-center text-[10px] font-semibold text-ink/45">
                          {formatMod(Math.floor((draft.ability_scores[ability.key] - 10) / 2))} modifier
                        </p>
                      </div>
                    ))}
                  </div>
                </fieldset>

                {/* Saves and skills */}
                <fieldset>
                  <GroupTitle title="Saving Throws" status={statusOf('saving_throws')} hint="Tick proficiency and fix any bonus override from the PDF." />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ABILITIES.map((ability) => {
                      const entry = draft.saving_throws[ability.key];
                      return (
                        <div key={ability.key} className="flex flex-wrap items-center gap-2 rounded-md border border-crimson/10 bg-white px-2.5 py-2">
                          <label className="flex min-h-8 min-w-[112px] cursor-pointer items-center gap-2 text-xs font-bold text-ink">
                            <input
                              type="checkbox"
                              checked={entry.proficient}
                              onChange={(event) => updateSave(ability.key, { proficient: event.target.checked, bonusOverride: null })}
                              className="h-4 w-4 accent-[#b22222]"
                            />
                            {ability.label}
                          </label>
                          <span className="text-xs font-extrabold tabular-nums text-crimson-dark">{formatMod(saveTotal(draft, ability.key))}</span>
                          <label className="ml-auto flex items-center gap-1 text-[10px] text-ink/45">
                            Override
                            <input
                              type="number"
                              value={entry.bonusOverride ?? ''}
                              onChange={(event) => updateSave(ability.key, { bonusOverride: event.target.value === '' ? null : asInt(event.target.value, 0) })}
                              aria-label={`${ability.label} saving throw bonus override`}
                              placeholder="Auto"
                              className={`h-8 w-16 rounded-md border border-stone-300 bg-white px-1 text-center text-xs font-semibold text-ink ${highlight('saving_throws')}`}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset>
                  <GroupTitle title="Skills" status={statusOf('skills')} hint="Set proficiency, expertise, or a numeric bonus override. Ability modifiers and Proficiency Bonus fill in the rest." />
                  <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                    {SKILLS.map((skill) => {
                      const entry = draft.skills[skill.id];
                      const level = entry.expertise ? 'expertise' : entry.proficient ? 'proficient' : 'none';
                      return (
                        <div key={skill.id} className="grid grid-cols-[minmax(0,1fr)_100px_70px] items-center gap-1.5">
                          <label htmlFor={`import-skill-${skill.id}`} className="truncate text-xs font-medium text-ink" title={`${skill.name} (${skill.ability.toUpperCase()})`}>
                            {skill.name} <span className="text-[9px] font-bold text-ink/40">{skill.ability.toUpperCase()}</span>
                          </label>
                          <select
                            id={`import-skill-${skill.id}`}
                            value={level}
                            onChange={(event) => {
                              const value = event.target.value;
                              updateSkill(skill.id, {
                                proficient: value !== 'none',
                                expertise: value === 'expertise',
                                bonusOverride: null,
                              });
                            }}
                            className={`h-9 rounded-md border border-stone-300 bg-white px-1.5 text-[11px] font-medium text-ink ${highlight('skills')}`}
                          >
                            <option value="none">None</option>
                            <option value="proficient">Proficient</option>
                            <option value="expertise">Expertise</option>
                          </select>
                          <input
                            type="number"
                            value={entry.bonusOverride ?? ''}
                            onChange={(event) => updateSkill(skill.id, { bonusOverride: event.target.value === '' ? null : asInt(event.target.value, 0) })}
                            aria-label={`${skill.name} bonus override`}
                            placeholder="Auto"
                            className={`h-9 w-full rounded-md border border-stone-300 bg-white px-1 text-center text-xs font-semibold text-ink ${highlight('skills')}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Senses and proficiencies */}
                <fieldset>
                  <GroupTitle title="Senses" status={statusOf('senses')} hint="Leave a passive blank to calculate it from the skill bonus." />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        ['perception', 'Passive Perception'],
                        ['investigation', 'Passive Investigation'],
                        ['insight', 'Passive Insight'],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label htmlFor={`import-passive-${key}`} className="sheet-label mb-1 block">{label}</label>
                        <input
                          id={`import-passive-${key}`}
                          type="number"
                          min={1}
                          max={40}
                          value={draft.senses.passiveOverrides[key] ?? ''}
                          onChange={(event) => updatePassive(key, event.target.value)}
                          placeholder={`Auto (${passiveScore({ ...draft, senses: { ...draft.senses, passiveOverrides: {} } }, key)})`}
                          className={`field min-h-10 text-sm ${highlight('senses')}`}
                        />
                      </div>
                    ))}
                    <div>
                      <label htmlFor="import-sense-extras" className="sheet-label mb-1 block">Additional senses</label>
                      <input
                        id="import-sense-extras"
                        type="text"
                        value={draft.senses.extras}
                        onChange={(event) => update({ senses: { ...draft.senses, extras: event.target.value } })}
                        placeholder="Darkvision 60 ft."
                        className={`field min-h-10 text-sm ${highlight('senses')}`}
                      />
                    </div>
                  </div>
                </fieldset>

                <fieldset>
                  <GroupTitle title="Proficiencies & Defenses" status={statusOf('proficiencies') === 'missing' && statusOf('defenses') === 'missing' ? 'missing' : statusOf('proficiencies') === 'uncertain' || statusOf('defenses') === 'uncertain' ? 'uncertain' : 'ok'} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(Object.keys(draft.proficiencies) as (keyof Character['proficiencies'])[]).map((key) => (
                      <div key={key}>
                        <label htmlFor={`import-prof-${key}`} className="sheet-label mb-1 block">{key}</label>
                        <input
                          id={`import-prof-${key}`}
                          type="text"
                          value={draft.proficiencies[key]}
                          onChange={(event) => update({ proficiencies: { ...draft.proficiencies, [key]: event.target.value } })}
                          className={`field min-h-10 text-sm ${highlight('proficiencies')}`}
                        />
                      </div>
                    ))}
                    {(Object.keys(draft.defenses) as (keyof Character['defenses'])[]).map((key) => (
                      <div key={key}>
                        <label htmlFor={`import-def-${key}`} className="sheet-label mb-1 block">{key}</label>
                        <input
                          id={`import-def-${key}`}
                          type="text"
                          value={draft.defenses[key]}
                          onChange={(event) => update({ defenses: { ...draft.defenses, [key]: event.target.value } })}
                          placeholder="e.g. Fire, Cold — or leave blank"
                          className={`field min-h-10 text-sm ${highlight('defenses')}`}
                        />
                      </div>
                    ))}
                  </div>
                </fieldset>

                {/* Imported sheet sections */}
                <fieldset>
                  <h3 className="section-title">Imported Sheet Sections</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink/45">
                    Open a section to fix or remove imported entries. These fields use the same JSON shape as the sheet and JSON backup, so brackets and quotes must stay valid.
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {(
                      [
                        { key: 'actions', label: 'Actions & attacks', count: draft.actions.length },
                        { key: 'spells', label: 'Spells', count: draft.spells.items.length },
                        { key: 'inventory', label: 'Inventory', count: draft.inventory.items.length },
                        { key: 'features', label: 'Features & traits', count: draft.features.length },
                        { key: 'extras', label: 'Notes & Extras (allies, contacts, enemies, creatures)', count: [draft.extras.allies, draft.extras.organizations, draft.extras.contacts, draft.extras.enemies, draft.extras.other].filter((value) => value.trim()).length + draft.extras.creatures.length },
                      ] as const
                    ).map((section) => (
                      <details key={section.key} className="rounded-lg border border-crimson/12 bg-[#fbf6ec] px-3 py-2.5" open={section.key === 'actions' && section.count === 0}>
                        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-sm font-semibold text-ink">
                          <span>
                            {section.label} <span className="font-normal text-ink/45">· {section.count} {section.count === 1 ? 'entry' : 'entries'}</span>
                          </span>
                          <StatusPill status={statusOf(section.key)} />
                        </summary>
                        <label htmlFor={`import-json-${section.key}`} className="sr-only">{section.label} JSON</label>
                        <textarea
                          id={`import-json-${section.key}`}
                          rows={section.key === 'actions' || section.key === 'spells' ? 8 : 5}
                          spellCheck={false}
                          value={sectionText[section.key]}
                          onChange={(event) => setSectionText((previous) => (previous ? { ...previous, [section.key]: event.target.value } : previous))}
                          className={`field mt-2.5 resize-y font-mono text-[11px] leading-relaxed ${highlight(section.key)}`}
                        />
                      </details>
                    ))}

                    <div className="rounded-lg border border-crimson/12 bg-[#fbf6ec] px-3 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="import-notes" className="text-sm font-semibold text-ink">Notes</label>
                        <StatusPill status={statusOf('notes')} />
                      </div>
                      <textarea
                        id="import-notes"
                        rows={4}
                        value={notesText}
                        onChange={(event) => setNotesText(event.target.value)}
                        placeholder="No notes were found. You can write some now or add them later on the sheet."
                        className={`field mt-2.5 min-h-24 resize-y text-sm leading-relaxed ${highlight('notes')}`}
                      />
                      <p className="mt-1 text-[10px] text-ink/40">Saved as one note titled “Imported notes”. Leave blank to save no notes.</p>
                    </div>
                  </div>
                </fieldset>

                {saveError ? (
                  <div role="alert" className="flex items-start gap-2 rounded-lg border border-crimson/25 bg-crimson-soft px-3.5 py-3 text-sm text-crimson-ink">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{saveError}</span>
                  </div>
                ) : null}

                <div className="flex flex-col-reverse gap-2 border-t border-crimson/12 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <Link href="/dashboard" className="btn btn-ghost min-h-11 justify-center">
                    Cancel
                  </Link>
                  <button type="submit" disabled={saving} className="btn btn-crimson min-h-11 px-5">
                    {saving ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                    {saving ? 'Saving Character…' : 'Save Character'}
                  </button>
                </div>
              </form>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
