'use client';

import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { uid } from '@/lib/dnd';
import type { Background, Extras, Note } from '@/lib/types';
import { EmptyHint } from './SheetBits';
import type { TabProps } from './tabTypes';

type InfoTabProps = Pick<TabProps, 'character' | 'readOnly' | 'onChange'>;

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

export function NotesTab({ character, readOnly, onChange }: InfoTabProps) {
  const [editing, setEditing] = useState<{ id: string | null; title: string; body: string } | null>(null);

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
          Notes <span className="ml-1 font-medium normal-case tracking-normal text-ink/45">· {character.notes.length} total</span>
        </p>
        {!readOnly && !editing ? (
          <button type="button" onClick={() => setEditing({ id: null, title: '', body: '' })} className="btn btn-outline btn-sm min-h-8 px-2.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Note
          </button>
        ) : null}
      </div>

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
                  <h3 className="break-words font-display text-base font-semibold leading-snug text-ink">{note.title || 'Untitled note'}</h3>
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
  );
}

const EXTRAS_FIELDS: { key: keyof Extras; label: string; hint: string }[] = [
  { key: 'allies', label: 'Allies', hint: 'People and groups who will help you.' },
  { key: 'organizations', label: 'Organizations', hint: 'Orders, guilds, and factions.' },
  { key: 'contacts', label: 'Contacts', hint: 'People you can call on for information.' },
  { key: 'enemies', label: 'Enemies', hint: 'Rivals and threats that know your name.' },
  { key: 'other', label: 'Other Details', hint: 'Anything else the table should remember.' },
];

export function ExtrasTab({ character, readOnly, onChange }: InfoTabProps) {
  const [draft, setDraft] = useState<Extras | null>(null);
  const extras = character.extras;
  const hasContent = Object.values(extras).some((value) => value.trim());

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    onChange((previous) => ({ ...previous, extras: { ...draft } }), 'Extras saved.');
    setDraft(null);
  }

  if (draft) {
    return (
      <form onSubmit={submit}>
        <p className="section-title">Edit Extras</p>
        <div className="mt-3 space-y-3">
          {EXTRAS_FIELDS.map((field) => (
            <div key={field.key}>
              <label htmlFor={`extra-${field.key}`} className="sheet-label mb-1 block">{field.label}</label>
              <textarea
                id={`extra-${field.key}`}
                rows={field.key === 'other' ? 4 : 2}
                value={draft[field.key]}
                onChange={(event) => setDraft((previous) => (previous ? { ...previous, [field.key]: event.target.value } : previous))}
                placeholder={field.hint}
                className="field min-h-16 resize-y text-sm leading-relaxed"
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
      {!readOnly ? <Toolbar label="Edit Extras" editing={false} onEdit={() => setDraft({ ...extras })} /> : null}
      {!hasContent ? (
        <EmptyHint>{readOnly ? 'No allies, contacts, or other extras are listed on this sheet.' : 'No extras yet. Add allies, contacts, enemies, and other table notes.'}</EmptyHint>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {EXTRAS_FIELDS.map((field) => (
            <section key={field.key} className={`rounded-lg border border-crimson/12 bg-white/75 px-3 py-3 ${field.key === 'other' ? 'sm:col-span-2' : ''}`}>
              <h3 className="section-title">{field.label}</h3>
              <div className="ink-rule mt-1" />
              <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink/75">
                <DisplayText value={extras[field.key]} />
              </p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
