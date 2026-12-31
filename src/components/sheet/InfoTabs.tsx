'use client';

import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { backgroundGrantsFor } from '@/lib/backgroundGrants';
import { uid } from '@/lib/dnd';
import { CREATURE_CATEGORY_LABELS } from '@/lib/items';
import type { Background, CreatureCategory, ExtraCreature, Note } from '@/lib/types';
import { EmptyHint } from './SheetBits';
import type { TabProps } from './tabTypes';

type InfoTabProps = Pick<TabProps, 'character' | 'readOnly' | 'onChange'>;
type NoteTextField = 'allies' | 'organizations' | 'contacts' | 'enemies' | 'other';

function DisplayText({ value, className = '' }: { value: string; className?: string }) {
  if (!value.trim()) return <span className="italic text-ink/35">Not set</span>;
  return <span className={`whitespace-pre-line ${className}`}>{value}</span>;
}

function Toolbar({ label, editing, onEdit }: { label: string; editing: boolean; onEdit: () => void }) {
  if (editing) return null;
  return (
    <div className="mb-3 flex justify-end">
      <button type="button" onClick={onEdit} className="btn btn-outline btn-sm min-h-8 px-2.5">
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </button>
    </div>
  );
}

function FormActions({ onCancel, busyLabel = 'Save Changes' }: { onCancel: () => void; busyLabel?: string }) {
  return (
    <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-crimson/10 pt-3">
      <button type="button" onClick={onCancel} className="btn btn-ghost min-h-9">
        <X className="h-3.5 w-3.5" aria-hidden="true" />
        Cancel
      </button>
      <button type="submit" className="btn btn-crimson min-h-9">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        {busyLabel}
      </button>
    </div>
  );
}

const SHORT_BACKGROUND: { key: keyof Background; label: string }[] = [
  { key: 'background', label: 'Background' },
  { key: 'species', label: 'Species' },
  { key: 'originFeat', label: 'Origin Feat' },
  { key: 'alignment', label: 'Alignment' },
  { key: 'size', label: 'Size' },
  { key: 'age', label: 'Age' },
  { key: 'height', label: 'Height' },
  { key: 'weight', label: 'Weight' },
  { key: 'faith', label: 'Faith' },
];

const LONG_BACKGROUND: { key: keyof Background; label: string }[] = [
  { key: 'appearance', label: 'Appearance' },
  { key: 'personality', label: 'Personality Traits' },
  { key: 'ideals', label: 'Ideals' },
  { key: 'bonds', label: 'Bonds' },
  { key: 'flaws', label: 'Flaws' },
  { key: 'backstory', label: 'Backstory' },
];

export function BackgroundTab({ character, readOnly, onChange }: InfoTabProps) {
  const [draft, setDraft] = useState<Background | null>(null);
  const bg = character.background;
  const hasContent = Object.values(bg).some((value) => value.trim());
  const grantsView = backgroundGrantsFor(character);

  function startEdit() {
    setDraft({ ...bg });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    onChange((previous) => ({ ...previous, background: { ...draft } }), 'Background saved.');
    setDraft(null);
  }

  if (draft) {
    return (
      <form onSubmit={submit}>
        <p className="section-title">Edit Background</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHORT_BACKGROUND.map((field) => (
            <div key={field.key}>
              <label htmlFor={`bg-${field.key}`} className="sheet-label mb-1 block">{field.label}</label>
              <input
                id={`bg-${field.key}`}
                type="text"
                value={draft[field.key]}
                onChange={(event) => setDraft((previous) => (previous ? { ...previous, [field.key]: event.target.value } : previous))}
                className="field min-h-9 text-sm"
              />
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {LONG_BACKGROUND.map((field) => (
            <div key={field.key}>
              <label htmlFor={`bg-${field.key}`} className="sheet-label mb-1 block">{field.label}</label>
              <textarea
                id={`bg-${field.key}`}
                rows={field.key === 'backstory' ? 5 : 3}
                value={draft[field.key]}
                onChange={(event) => setDraft((previous) => (previous ? { ...previous, [field.key]: event.target.value } : previous))}
                className="field min-h-20 resize-y text-sm leading-relaxed"
              />
            </div>
          ))}
        </div>
        <FormActions onCancel={() => setDraft(null)} />
      </form>
    );
  }

  return (
    <div>
      {!readOnly ? <Toolbar label="Edit Background" editing={false} onEdit={startEdit} /> : null}
      {!hasContent ? (
        <EmptyHint>{readOnly ? 'No background details are listed on this sheet.' : 'No background yet. Use Edit Background to add your character’s history.'}</EmptyHint>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-crimson/12 bg-[#fbf6ec] p-3 sm:grid-cols-3">
            {SHORT_BACKGROUND.map((field) => (
              <div key={field.key}>
                <dt className="sheet-label">{field.label}</dt>
                <dd className="mt-0.5 text-sm leading-snug text-ink/80">
                  <DisplayText value={bg[field.key]} />
                </dd>
              </div>
            ))}
          </dl>

          {grantsView && grantsView.grants.length > 0 ? (
            <section className="mt-4" aria-label="Background grants">
              <h3 className="section-title">Background Grants</h3>
              <div className="ink-rule mt-1" />
              {grantsView.summary ? (
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{grantsView.summary}</p>
              ) : null}
              <dl className="mt-2 divide-y divide-crimson/10 rounded-lg border border-crimson/12 bg-white/75">
                {grantsView.grants.map((grant) => (
                  <div key={grant.label} className="grid grid-cols-1 gap-x-3 gap-y-0.5 px-3 py-2 sm:grid-cols-[150px_minmax(0,1fr)]">
                    <dt className="sheet-label sm:pt-0.5">{grant.label}</dt>
                    <dd className="text-sm leading-snug text-ink/80">
                      {grant.value}
                      {grant.detail ? (
                        <span className="mt-0.5 block text-[11px] leading-relaxed text-ink/50">{grant.detail}</span>
                      ) : null}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <div className="mt-4 space-y-4">
            {LONG_BACKGROUND.map((field) => (
              <section key={field.key}>
                <h3 className="section-title">{field.label}</h3>
                <div className="ink-rule mt-1" />
                <p className="mt-2 text-sm leading-relaxed text-ink/75">
                  <DisplayText value={bg[field.key]} />
                </p>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function formatNoteDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const NOTE_DETAIL_FIELDS: { key: NoteTextField; label: string; hint: string }[] = [
  { key: 'allies', label: 'Allies', hint: 'People and groups who will help you.' },
  { key: 'organizations', label: 'Organizations', hint: 'Orders, guilds, and factions.' },
  { key: 'contacts', label: 'Contacts', hint: 'People you can call on for information.' },
  { key: 'enemies', label: 'Enemies', hint: 'Rivals and threats that know your name.' },
  { key: 'other', label: 'Other Details', hint: 'Anything else the table should remember.' },
];

function noteDetails(character: { extras: Record<NoteTextField, string> }): Record<NoteTextField, string> {
  return {
    allies: character.extras.allies,
    organizations: character.extras.organizations,
    contacts: character.extras.contacts,
    enemies: character.extras.enemies,
    other: character.extras.other,
  };
}

export function NotesTab({ character, readOnly, onChange }: InfoTabProps) {
  const [editing, setEditing] = useState<{ id: string | null; title: string; body: string } | null>(null);
  const [details, setDetails] = useState<Record<NoteTextField, string> | null>(null);
  const extras = noteDetails(character);

  function saveDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details) return;
    onChange((previous) => ({ ...previous, extras: { ...previous.extras, ...details } }), 'Notes details saved.');
    setDetails(null);
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const title = editing.title.trim();
    const body = editing.body.trim();
    if (!title && !body) return;
    const now = new Date().toISOString();
    if (editing.id) {
      onChange(
        (previous) => ({
          ...previous,
          notes: previous.notes.map((note) =>
            note.id === editing.id ? { ...note, title: title || 'Untitled note', body, updated_at: now } : note,
          ),
        }),
        'Note saved.',
      );
    } else {
      const note: Note = { id: uid(), title: title || 'Untitled note', body, updated_at: now };
      onChange((previous) => ({ ...previous, notes: [note, ...previous.notes] }), 'Note added.');
    }
    setEditing(null);
  }

  function remove(note: Note) {
    if (readOnly) return;
    if (!window.confirm(`Delete the note “${note.title || 'Untitled note'}”?`)) return;
    onChange((previous) => ({ ...previous, notes: previous.notes.filter((entry) => entry.id !== note.id) }), 'Note deleted.');
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-crimson-dark">
          Notes <span className="ml-1 font-medium normal-case tracking-normal text-ink/45">· {character.notes.length} {character.notes.length === 1 ? 'note' : 'notes'}</span>
        </p>
        {!readOnly && !editing ? (
          <button type="button" onClick={() => setEditing({ id: null, title: '', body: '' })} className="btn btn-outline btn-sm min-h-8 px-2.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Note
          </button>
        ) : null}
      </div>

      <section aria-label="Notes details">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="section-title">Notes Details</h3>
          {!readOnly && !details ? (
            <button type="button" onClick={() => setDetails({ ...extras })} className="btn btn-outline btn-sm min-h-8 px-2.5">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Notes Details
            </button>
          ) : null}
        </div>
        <div className="ink-rule mt-1" />

        {details ? (
          <form onSubmit={saveDetails} className="mt-3 rounded-lg border border-crimson/15 bg-[#fbf6ec] p-3">
            <div className="space-y-3">
              {NOTE_DETAIL_FIELDS.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`note-detail-${field.key}`} className="sheet-label mb-1 block">{field.label}</label>
                  <textarea
                    id={`note-detail-${field.key}`}
                    rows={field.key === 'other' ? 4 : 2}
                    value={details[field.key]}
                    onChange={(event) => setDetails((previous) => (previous ? { ...previous, [field.key]: event.target.value } : previous))}
                    placeholder={field.hint}
                    className="field min-h-16 resize-y text-sm leading-relaxed"
                  />
                </div>
              ))}
            </div>
            <FormActions onCancel={() => setDetails(null)} busyLabel="Save Details" />
          </form>
        ) : (
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {NOTE_DETAIL_FIELDS.map((field) => (
              <section key={field.key} className={`rounded-lg border border-crimson/12 bg-white/75 px-3 py-3 ${field.key === 'other' ? 'sm:col-span-2' : ''}`}>
                <h4 className="sheet-label">{field.label}</h4>
                <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-ink/75">
                  <DisplayText value={extras[field.key]} />
                </p>
              </section>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Session notes" className="mt-5">
        <h3 className="section-title">Session Notes</h3>
        <div className="ink-rule mt-1" />
        <div className="mt-3">
          {editing ? (
            <form onSubmit={save} className="rounded-lg border border-crimson/15 bg-[#fbf6ec] p-3">
              <p className="section-title">{editing.id ? 'Edit Note' : 'New Note'}</p>
              <div className="mt-3">
                <label htmlFor="note-title" className="sheet-label mb-1 block">Title</label>
                <input
                  id="note-title"
                  type="text"
                  value={editing.title}
                  onChange={(event) => setEditing((previous) => (previous ? { ...previous, title: event.target.value } : previous))}
                  placeholder="e.g. Session 3 clues"
                  className="field min-h-9 text-sm"
                />
              </div>
              <div className="mt-3">
                <label htmlFor="note-body" className="sheet-label mb-1 block">Note</label>
                <textarea
                  id="note-body"
                  rows={6}
                  value={editing.body}
                  onChange={(event) => setEditing((previous) => (previous ? { ...previous, body: event.target.value } : previous))}
                  placeholder="Write what happened, who you met, and what to do next."
                  className="field min-h-28 resize-y text-sm leading-relaxed"
                />
              </div>
              <FormActions onCancel={() => setEditing(null)} busyLabel={editing.id ? 'Save Note' : 'Add Note'} />
            </form>
          ) : character.notes.length === 0 ? (
            <EmptyHint>{readOnly ? 'No notes are listed on this sheet.' : 'No notes yet. Add a session log, a clue list, or a reminder for next game.'}</EmptyHint>
          ) : (
            <div className="space-y-3">
              {character.notes.map((note) => (
                <article key={note.id} className="rounded-lg border border-crimson/12 bg-white/75 px-3 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="break-words font-display text-base font-semibold leading-snug text-ink">{note.title || 'Untitled note'}</h4>
                      <p className="mt-0.5 text-[10px] text-ink/40">Updated {formatNoteDate(note.updated_at)}</p>
                    </div>
                    {!readOnly ? (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          className="icon-btn h-8 w-8"
                          onClick={() => setEditing({ id: note.id, title: note.title, body: note.body })}
                          aria-label={`Edit note ${note.title || 'Untitled note'}`}
                          title="Edit note"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn h-8 w-8 text-crimson-dark hover:bg-crimson hover:text-white"
                          onClick={() => remove(note)}
                          aria-label={`Delete note ${note.title || 'Untitled note'}`}
                          title="Delete note"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink/75">{note.body || <span className="italic text-ink/35">No text</span>}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const CREATURE_CATEGORIES: CreatureCategory[] = ['mount', 'familiar', 'companion', 'wild-shape', 'summon', 'sidekick', 'vehicle', 'other'];

function blankCreature(): ExtraCreature {
  return { id: '', name: '', category: 'companion', sizeType: '', ac: '', hp: '', speed: '', cr: '', notes: '' };
}

export function ExtrasTab({ character, readOnly, onChange }: InfoTabProps) {
  const [editing, setEditing] = useState<{ creature: ExtraCreature; existing: boolean } | null>(null);
  const creatures = character.extras.creatures;

  function startAdd() {
    setEditing({ creature: { ...blankCreature(), id: uid() }, existing: false });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const name = editing.creature.name.trim();
    if (!name) return;
    const creature = { ...editing.creature, name };
    onChange(
      (previous) => {
        const list = previous.extras.creatures;
        const exists = list.some((entry) => entry.id === creature.id);
        return {
          ...previous,
          extras: {
            ...previous.extras,
            creatures: exists ? list.map((entry) => (entry.id === creature.id ? creature : entry)) : [...list, creature],
          },
        };
      },
      editing.existing ? 'Creature saved.' : 'Creature added.',
    );
    setEditing(null);
  }

  function remove(creature: ExtraCreature) {
    if (readOnly) return;
    if (!window.confirm(`Remove the creature “${creature.name}”?`)) return;
    onChange(
      (previous) => ({
        ...previous,
        extras: { ...previous.extras, creatures: previous.extras.creatures.filter((entry) => entry.id !== creature.id) },
      }),
      'Creature removed.',
    );
  }

  function updateCreature(patch: Partial<ExtraCreature>) {
    setEditing((previous) => (previous ? { ...previous, creature: { ...previous.creature, ...patch } } : previous));
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-crimson-dark">
          Extras <span className="ml-1 font-medium normal-case tracking-normal text-ink/45">· {creatures.length} {creatures.length === 1 ? 'creature' : 'creatures'}</span>
        </p>
        {!readOnly && !editing ? (
          <button type="button" onClick={startAdd} className="btn btn-outline btn-sm min-h-8 px-2.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Creature
          </button>
        ) : null}
      </div>

      {editing ? (
        <form onSubmit={submit} className="rounded-lg border border-crimson/15 bg-[#fbf6ec] p-3">
          <p className="section-title">{editing.existing ? 'Edit Creature' : 'Add Creature'}</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="creature-name" className="sheet-label mb-1 block">Name</label>
              <input
                id="creature-name"
                type="text"
                value={editing.creature.name}
                onChange={(event) => updateCreature({ name: event.target.value })}
                placeholder="e.g. Frost Wolf"
                className="field min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="creature-category" className="sheet-label mb-1 block">Category</label>
              <select
                id="creature-category"
                value={editing.creature.category}
                onChange={(event) => updateCreature({ category: event.target.value as CreatureCategory })}
                className="field min-h-9 text-sm"
              >
                {CREATURE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{CREATURE_CATEGORY_LABELS[category]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="creature-size" className="sheet-label mb-1 block">Size and Type</label>
              <input
                id="creature-size"
                type="text"
                value={editing.creature.sizeType}
                onChange={(event) => updateCreature({ sizeType: event.target.value })}
                placeholder="e.g. Large Beast"
                className="field min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="creature-ac" className="sheet-label mb-1 block">Armor Class</label>
              <input
                id="creature-ac"
                type="text"
                value={editing.creature.ac}
                onChange={(event) => updateCreature({ ac: event.target.value })}
                placeholder="e.g. 13 (natural armor)"
                className="field min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="creature-hp" className="sheet-label mb-1 block">Hit Points</label>
              <input
                id="creature-hp"
                type="text"
                value={editing.creature.hp}
                onChange={(event) => updateCreature({ hp: event.target.value })}
                placeholder="e.g. 26 (4d10 + 4)"
                className="field min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="creature-speed" className="sheet-label mb-1 block">Speed</label>
              <input
                id="creature-speed"
                type="text"
                value={editing.creature.speed}
                onChange={(event) => updateCreature({ speed: event.target.value })}
                placeholder="e.g. 40 ft."
                className="field min-h-9 text-sm"
              />
            </div>
            <div>
              <label htmlFor="creature-cr" className="sheet-label mb-1 block">Challenge Rating</label>
              <input
                id="creature-cr"
                type="text"
                value={editing.creature.cr}
                onChange={(event) => updateCreature({ cr: event.target.value })}
                placeholder="e.g. 1/4 (50 XP)"
                className="field min-h-9 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="creature-notes" className="sheet-label mb-1 block">Traits and Actions</label>
              <textarea
                id="creature-notes"
                rows={5}
                value={editing.creature.notes}
                onChange={(event) => updateCreature({ notes: event.target.value })}
                placeholder="Attacks, traits, senses, and other reminders."
                className="field min-h-24 resize-y text-sm leading-relaxed"
              />
            </div>
          </div>
          <FormActions onCancel={() => setEditing(null)} busyLabel={editing.existing ? 'Save Creature' : 'Add Creature'} />
        </form>
      ) : creatures.length === 0 ? (
        <EmptyHint>
          {readOnly
            ? 'No creatures are listed on this sheet.'
            : 'No creatures yet. Add a familiar, mount, animal companion, wild shape, or summon.'}
        </EmptyHint>
      ) : (
        <div className="space-y-3">
          {creatures.map((creature) => {
            const stats = [
              creature.ac ? `AC ${creature.ac}` : '',
              creature.hp ? `HP ${creature.hp}` : '',
              creature.speed ? `Speed ${creature.speed}` : '',
              creature.cr ? `CR ${creature.cr}` : '',
            ].filter(Boolean);
            return (
              <article key={creature.id} className="rounded-lg border border-crimson/12 bg-white/75 px-3 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="chip border-emerald-700/25 bg-emerald-50 text-emerald-800">
                        {CREATURE_CATEGORY_LABELS[creature.category]}
                      </span>
                      {creature.sizeType ? <span className="text-[10px] font-medium text-ink/45">{creature.sizeType}</span> : null}
                    </div>
                    <h3 className="mt-1 break-words font-display text-base font-semibold leading-snug text-ink">{creature.name}</h3>
                  </div>
                  {!readOnly ? (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        className="icon-btn h-8 w-8"
                        onClick={() => setEditing({ creature: { ...creature }, existing: true })}
                        aria-label={`Edit creature ${creature.name}`}
                        title="Edit creature"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn h-8 w-8 text-crimson-dark hover:bg-crimson hover:text-white"
                        onClick={() => remove(creature)}
                        aria-label={`Delete creature ${creature.name}`}
                        title="Delete creature"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
                {stats.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {stats.map((stat) => (
                      <span key={stat} className="rounded border border-crimson/15 bg-[#fbf6ec] px-1.5 py-0.5 text-[10px] font-bold text-ink/70">
                        {stat}
                      </span>
                    ))}
                  </div>
                ) : null}
                {creature.notes ? (
                  <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink/75">{creature.notes}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
