'use client';

import { useEffect, useState } from 'react';
import type { BackgroundOption, ClassOption, EquipmentPack, SpeciesOption } from '@/data/dnd/types';

export interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: string;
}

/** Small fetch hook for the local /api/dnd endpoints: loading, error, and AbortController. */
export function useCatalogFetch<T>(url: string | null): FetchState<T> {
  const [state, setState] = useState<FetchState<T>>({ data: null, loading: !!url, error: '' });

  useEffect(() => {
    if (!url) {
      setState({ data: null, loading: false, error: '' });
      return;
    }
    const controller = new AbortController();
    setState({ data: null, loading: true, error: '' });
    fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
        if (!response.ok) throw new Error(body?.error || `Request failed (${response.status}).`);
        return body as T;
      })
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: '' });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: error instanceof Error ? error.message : 'Could not load data.' });
      });
    return () => controller.abort();
  }, [url]);

  return state;
}

/** Wait until typing pauses before sending a search request. */
export function useDebouncedValue<T>(value: T, delay = 200): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export interface ListResult<T> {
  entries: T[];
  loading: boolean;
  error: string;
}

function listParams(ruleset: string, q: string): string {
  const params = new URLSearchParams({ ruleset });
  if (q.trim()) params.set('q', q.trim());
  return params.toString();
}

export function useSpeciesList(ruleset: string, q: string): ListResult<SpeciesOption> {
  const query = useDebouncedValue(q.trim(), 200);
  const state = useCatalogFetch<{ entries: SpeciesOption[] }>(`/api/dnd/species?${listParams(ruleset, query)}`);
  return { entries: state.data?.entries ?? [], loading: state.loading, error: state.error };
}

export function useBackgroundList(ruleset: string, q: string): ListResult<BackgroundOption> {
  const query = useDebouncedValue(q.trim(), 200);
  const state = useCatalogFetch<{ entries: BackgroundOption[] }>(`/api/dnd/backgrounds?${listParams(ruleset, query)}`);
  return { entries: state.data?.entries ?? [], loading: state.loading, error: state.error };
}

export function useClassList(ruleset: string, q: string): ListResult<ClassOption> {
  const query = useDebouncedValue(q.trim(), 200);
  const state = useCatalogFetch<{ entries: ClassOption[] }>(`/api/dnd/classes?${listParams(ruleset, query)}`);
  return { entries: state.data?.entries ?? [], loading: state.loading, error: state.error };
}

export interface EquipmentResult {
  packs: EquipmentPack[];
  className: string;
  loading: boolean;
  error: string;
}

export function useClassEquipment(classSlug: string | null, ruleset: string): EquipmentResult {
  const params = classSlug ? new URLSearchParams({ classSlug, ruleset }).toString() : '';
  const state = useCatalogFetch<{ packs: EquipmentPack[]; className: string }>(classSlug ? `/api/dnd/equipment?${params}` : null);
  return { packs: state.data?.packs ?? [], className: state.data?.className ?? '', loading: state.loading, error: state.error };
}
