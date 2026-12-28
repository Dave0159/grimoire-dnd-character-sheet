import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/supabase';
import { MAX_PDF_BYTES, parsePdfBytes } from '@/lib/pdf-server';
import { normalizeLibraryEntry } from '@/lib/spell-library';
import type { SpellLibraryEntry } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 30;

async function isAuthorized(request: Request): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const auth = request.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  const supabase = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  return !error && !!data.user;
}

/** Homebrew spells (and seeded PHB rows) stored in Supabase, read with the public key. */
async function remoteLibrary(): Promise<SpellLibraryEntry[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !isSupabaseConfigured()) return [];
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase.from('spell_library').select('*');
    if (error || !data) return [];
    return data
      .map((row) => {
        const record = row as Record<string, unknown>;
        const data = record.data && typeof record.data === 'object' ? (record.data as Record<string, unknown>) : {};
        return normalizeLibraryEntry({
          ...data,
          id: record.id,
          seed_key: record.seed_key,
          name: record.name,
          level: record.level,
          school: record.school,
          classes: record.classes,
          homebrew: record.homebrew,
          owner_id: record.owner_id,
          source: record.source,
        });
      })
      .filter((entry): entry is SpellLibraryEntry => !!entry);
  } catch {
    // The import still works with the built-in PHB list if the library cannot be read.
    return [];
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAuthorized(request))) {
      return NextResponse.json({ error: 'Sign in before importing a character sheet.' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return NextResponse.json({ error: 'Send the PDF as multipart/form-data with a "file" field.' }, { status: 415 });
    }

    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No PDF file was uploaded.' }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only .pdf files are supported.' }, { status: 415 });
    }
    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json({ error: 'PDF is larger than the 10 MB limit.' }, { status: 413 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: 'The PDF file is empty.' }, { status: 400 });
    }

    const result = await parsePdfBytes(new Uint8Array(await file.arrayBuffer()), await remoteLibrary());
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not import this PDF.';
    const status = /larger than 10 MB/i.test(message) ? 413 : /Could not read|No AcroForm|No readable/i.test(message) ? 422 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
