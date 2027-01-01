import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  return (
    /^https:\/\/.+\.supabase\.co\/?$/.test(url) &&
    anonKey.length > 20 &&
    !anonKey.startsWith('your-')
  );
}

let browserClient: SupabaseClient | null = null;

/** Browser client (cookie-backed through @supabase/ssr so middleware can protect routes). */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createBrowserClient(url, anonKey);
  }
  return browserClient;
}

// Production domain used when no explicit site URL is configured. Override with
// NEXT_PUBLIC_SITE_URL for a different domain or local development.
const PRODUCTION_SITE_URL = 'https://grimoire-dnd-character-sheet.vercel.app';

export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    // Keep local development on localhost; everything else uses the production domain.
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
    return PRODUCTION_SITE_URL;
  }
  return process.env.NODE_ENV === 'production' ? PRODUCTION_SITE_URL : 'http://localhost:3000';
}
