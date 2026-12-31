'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Camera,
  Coffee,
  Dices,
  Download,
  Eye,
  FileDown,
  LayoutDashboard,
  Loader2,
  Moon,
  MoreVertical,
  Settings2,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { DiceRoller } from '@/components/DiceRoller';
import { Portrait } from '@/components/Portrait';
import { PortraitCropModal } from '@/components/PortraitCropModal';
import { ShareModal } from '@/components/ShareModal';
import { CombatStrip } from '@/components/sheet/CombatStrip';
import { CompendiumModal } from '@/components/sheet/CompendiumModal';
import { ConditionEditorModal } from '@/components/sheet/ConditionEditorModal';
import { ConditionPicker } from '@/components/sheet/ConditionPicker';
import { AkashicNoticeModal } from '@/components/sheet/AkashicNoticeModal';
import { DetailDrawer } from '@/components/sheet/DetailDrawer';
import { HomebrewSpellModal } from '@/components/sheet/HomebrewSpellModal';
import { ItemEditorModal } from '@/components/sheet/ItemEditorModal';
import { ItemManagerModal, type ManagerRow } from '@/components/sheet/ItemManagerModal';
import { LeftColumn } from '@/components/sheet/LeftColumn';
import { ManageCharacterModal } from '@/components/sheet/ManageCharacterModal';
import { ManageDrawer } from '@/components/sheet/ManageDrawer';
import { PrintSheet } from '@/components/sheet/PrintSheet';
import { SkillsColumn } from '@/components/sheet/SkillsColumn';
import { SpellLibraryModal } from '@/components/sheet/SpellLibraryModal';
import { TabPanel } from '@/components/sheet/TabPanel';
import { TopStatStrip } from '@/components/sheet/TopStatStrip';
import {
  applyBackup,
  createHomebrewSpell,
  deleteHomebrewSpell,
  getCharacter,
  getCurrentUser,
  getSharedCharacter,
  parseBackupJson,
  subscribeHp,
  updateCharacter,
  updateHomebrewSpell,
  updateHp,
  updateSharedHp,
  broadcastHp,
} from '@/lib/backend';
import { characterClasses, toCharacterSpell } from '@/lib/spell-library';
import {
  createCustomCondition,
  remindersFromConditions,
  removeCondition,
  setExhaustionLevel,
  toggleCompendiumCondition,
} from '@/lib/conditions';
import { COMPENDIUM_ATTRIBUTION, actionFromInventoryItem } from '@/lib/compendium';
import { validatePortraitFile } from '@/lib/portrait';
import { exportCharacterPdf } from '@/lib/print';
import {
  applyDamage,
  applyHeal,
  XP_THRESHOLDS,
  asInt,
  clamp,
  formatMod,
  levelFromXp,
  longRest,
  ordinal,
  proficiencyBonus,
  sanitizeHp,
  shortRest,
  syncArmorClass,
  xpProgress,
} from '@/lib/dnd';
import {
  ACTION_CATEGORY_LABELS,
  FEATURE_CATEGORY_LABELS,
  INVENTORY_CATEGORY_LABELS,
  ITEM_LABELS,
  blankItem,
  type AnyItem,
  type ItemKind,
} from '@/lib/items';
import type {
  AbilityKey,
  ActionItem,
  Character,
  CompendiumEntry,
  ConditionAnchor,
  DrawerData,
  DrawerKind,
  DrawerTarget,
  InventoryItem,
  SheetTab,
  SkillKey,
  Spell,
  SpellLibraryEntry,
} from '@/lib/types';

interface SheetProps {
  mode: 'owner' | 'shared';
  characterId?: string;
  shareToken?: string;
}

interface ItemEditorState {
  kind: ItemKind;
  index: number | null;
  initial: AnyItem;
  isNew: boolean;
}

interface ToastState {
  message: string;
  tone: 'info' | 'error';
}

function nextAd(current: 'A' | 'D' | null | undefined): 'A' | 'D' | null {
  if (!current) return 'A';
  if (current === 'A') return 'D';
  return null;
}

function cloneItem<T>(item: T): T {
  return JSON.parse(JSON.stringify(item)) as T;
}

function itemListFor(kind: ItemKind, character: Character): AnyItem[] {
  if (kind === 'action') return character.actions;
  if (kind === 'spell') return character.spells.items;
  if (kind === 'inventory') return character.inventory.items;
  return character.features;
}

function managerRowsFor(kind: ItemKind, character: Character): ManagerRow[] {
  if (kind === 'action') {
    return character.actions.map((item) => ({
      id: item.id,
      name: item.name,
      meta: [ACTION_CATEGORY_LABELS[item.category], item.type || null, item.damage || null].filter(Boolean).join(' · '),
    }));
  }
  if (kind === 'spell') {
    return character.spells.items.map((item) => ({
      id: item.id,
      name: item.name,
      meta: [item.level === 0 ? 'Cantrip' : `${ordinal(item.level)} level`, item.school || null, item.source || null].filter(Boolean).join(' · '),
    }));
  }
  if (kind === 'inventory') {
    return character.inventory.items.map((item) => ({
      id: item.id,
      name: item.name,
      meta: [INVENTORY_CATEGORY_LABELS[item.category], `Qty ${item.quantity}`, item.weight ? `${item.weight} lb.` : null].filter(Boolean).join(' · '),
    }));
  }
  return character.features.map((item) => ({
    id: item.id,
    name: item.name,
    meta: [FEATURE_CATEGORY_LABELS[item.category], item.source || null].filter(Boolean).join(' · '),
  }));
}

function EmptyScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg ornate">
        <div className="ornate-inner p-6 text-center sm:p-9">{children}</div>
      </div>
    </div>
  );
}

function SheetHeader({
  character,
  readOnly,
  onManage,
  onShare,
  onShortRest,
  onLongRest,
  onExport,
  onExportPdf,
  onImportFile,
  onPortraitFile,
  onRemovePortrait,
  portraitBusy,
}: {
  character: Character;
  readOnly: boolean;
  onManage: () => void;
  onShare: () => void;
  onShortRest: () => void;
  onLongRest: () => void;
  onExport: () => void;
  onExportPdf: () => void;
  onImportFile: (file: File) => void;
  onPortraitFile: (file: File) => void;
  onRemovePortrait: () => void;
  portraitBusy: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const portraitFileRef = useRef<HTMLInputElement>(null);
  const xp = xpProgress(character);
  const maxLevel = xp.level >= 20;

  return (
    <header className="z-30 bg-gradient-to-r from-[#232426] via-[#26272a] to-[#1d1e20] text-stone-100 shadow-lg shadow-black/20 lg:sticky lg:top-0 print:hidden">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-3 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            <Portrait
              name={character.name}
              src={character.avatar_base64 ?? character.portrait_url}
              size="lg"
              className="ring-2 ring-crimson/70"
            />
            {!readOnly ? (
              <div className="absolute -bottom-2 -right-2 flex items-center gap-1 print:hidden">
                <button
                  type="button"
                  onClick={() => portraitFileRef.current?.click()}
                  disabled={portraitBusy}
                  aria-label={character.avatar_base64 ? 'Change portrait image' : 'Upload portrait image'}
                  title={character.avatar_base64 ? 'Change portrait image' : 'Upload portrait image'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-charcoal/95 text-stone-100 shadow-md transition-colors hover:border-red-300/70 hover:bg-crimson disabled:opacity-60"
                >
                  {portraitBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                {character.avatar_base64 ? (
                  <button
                    type="button"
                    onClick={onRemovePortrait}
                    disabled={portraitBusy}
                    aria-label="Remove portrait image"
                    title="Remove portrait image"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-charcoal/95 text-stone-100 shadow-md transition-colors hover:border-red-300/70 hover:bg-crimson disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
            <input
              ref={portraitFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) onPortraitFile(file);
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h1 className="break-words font-display text-2xl font-semibold leading-tight tracking-[0.01em] text-white sm:text-[1.75rem]">
                {character.name}
              </h1>
              {!readOnly ? (
                <button
                  type="button"
                  onClick={onManage}
                  className="inline-flex min-h-8 items-center gap-1 rounded-md border border-white/20 bg-white/[0.07] px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-stone-100 transition-colors hover:border-red-300/70 hover:bg-crimson/30"
                  title="Open the manage menu: levels, experience, settings, rests, share, and backup"
                >
                  <Settings2 className="h-3 w-3" aria-hidden="true" />
                  Manage
                </button>
              ) : (
                <span className="inline-flex min-h-7 items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-emerald-200">
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  View Mode · HP Editable Only
                </span>
              )}
            </div>
            <p className="mt-0.5 break-words text-sm text-stone-300">{character.subtitle}</p>

            <div className="mt-2 flex max-w-[330px] items-center gap-2" aria-label="Experience progress">
              <span className="whitespace-nowrap text-[9px] font-extrabold uppercase tracking-[0.1em] text-stone-200">
                {maxLevel ? 'Lvl 20 · Max' : `Lvl ${xp.level} → Lvl ${xp.nextLevel}`}
              </span>
              <div
                className="h-1.5 min-w-[48px] flex-1 overflow-hidden rounded-full bg-white/15"
                role="progressbar"
                aria-label="Experience progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={xp.percent}
              >
                <div className="h-full rounded-full bg-gradient-to-r from-red-500 to-amber-300 transition-[width] duration-300" style={{ width: `${xp.percent}%` }} />
              </div>
              <span className="whitespace-nowrap text-[9px] font-medium tabular-nums text-stone-400">
                {character.xp.toLocaleString()} / {maxLevel ? 'MAX' : xp.ceiling.toLocaleString()} XP
              </span>
            </div>
          </div>
        </div>

        {!readOnly ? (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2" role="group" aria-label="Sheet actions">
            <button
              type="button"
              onClick={onExportPdf}
              className="btn btn-dark min-h-10 px-2.5 text-[10px]"
              title="Print or save this character sheet as PDF"
              aria-label="Export PDF"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>
            <Link href="/dashboard" className="btn btn-dark min-h-10 px-2.5 text-[10px]">
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <button type="button" onClick={onShare} className="btn btn-dark min-h-10 px-2.5 text-[10px]">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share
            </button>
            <button type="button" onClick={onShortRest} className="btn btn-dark min-h-10 px-2.5 text-[10px]" title="Restore Pact Magic slots and short-rest uses">
              <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Short Rest</span>
              <span className="sm:hidden">Short</span>
            </button>
            <button type="button" onClick={onLongRest} className="btn btn-dark min-h-10 px-2.5 text-[10px]" title="Restore HP, spell slots, and limited uses; reduce Exhaustion by 1">
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Long Rest</span>
              <span className="sm:hidden">Long</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="btn btn-dark min-h-10 min-w-10 px-2.5"
                aria-label="Backup and more actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title="Backup, export, and import"
              >
                <MoreVertical className="h-4 w-4" aria-hidden="true" />
              </button>
              {menuOpen ? (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Close menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    aria-label="Backup actions"
                    className="absolute right-0 top-full z-50 mt-2 w-52 animate-pop-in overflow-hidden rounded-lg border border-crimson/20 bg-[#fffdf9] py-1 text-ink shadow-2xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-medium hover:bg-crimson-soft"
                      onClick={() => {
                        setMenuOpen(false);
                        onExport();
                      }}
                    >
                      <Download className="h-4 w-4 text-crimson-dark" aria-hidden="true" />
                      Export JSON backup
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-medium hover:bg-crimson-soft"
                      onClick={() => {
                        setMenuOpen(false);
                        fileRef.current?.click();
                      }}
                    >
                      <Upload className="h-4 w-4 text-crimson-dark" aria-hidden="true" />
                      Import JSON backup
                    </button>
                  </div>
                </>
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) onImportFile(file);
                }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-stone-400">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Shared sheet · only Hit Points can be changed here
            </p>
            <button
              type="button"
              onClick={onExportPdf}
              className="btn btn-dark min-h-10 px-2.5 text-[10px]"
              title="Print or save this character sheet as PDF"
              aria-label="Export PDF"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export function Sheet({ mode, characterId, shareToken }: SheetProps) {
  const router = useRouter();
  const readOnly = mode === 'shared';
  const [character, setCharacter] = useState<Character | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<SheetTab>('actions');
  const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [conditionPicker, setConditionPicker] = useState<ConditionAnchor | null>(null);
  const [itemManager, setItemManager] = useState<ItemKind | null>(null);
  const [itemEditor, setItemEditor] = useState<ItemEditorState | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [compendiumKind, setCompendiumKind] = useState<'spell' | 'inventory' | null>(null);
  const [forge, setForge] = useState<{ entry: SpellLibraryEntry | null } | null>(null);
  const [libraryVersion, setLibraryVersion] = useState(0);
  const [akashicNotice, setAkashicNotice] = useState<{ message: string; spellName: string; version?: string; note?: string } | null>(null);
  const [conditionEditorId, setConditionEditorId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [portraitFile, setPortraitFile] = useState<File | null>(null);
  const [portraitBusy, setPortraitBusy] = useState(false);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  // Initial load. Owner mode requires a signed-in user; shared mode uses the public RPC.
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setLoadError('');
      try {
        if (mode === 'shared') {
          const shared = shareToken ? await getSharedCharacter(shareToken) : null;
          if (!active) return;
          if (!shared) {
            setCharacter(null);
            setLoadError('This share link is invalid or sharing is turned off. Ask the owner for a fresh link.');
          } else {
            setCharacter(shared);
          }
        } else {
          const user = await getCurrentUser();
          if (!active) return;
          if (!user) {
            router.replace(`/login?next=${encodeURIComponent(`/characters/${characterId ?? ''}`)}`);
            return;
          }
          const loaded = characterId ? await getCharacter(characterId) : null;
          if (!active) return;
          if (!loaded) {
            setCharacter(null);
            setLoadError('Character not found. It may have been deleted, or it belongs to another account.');
          } else {
            setCharacter(loaded);
          }
        }
      } catch (err) {
        if (active) {
          setCharacter(null);
          setLoadError(err instanceof Error ? err.message : 'Could not load this character sheet.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, characterId, shareToken, router]);

  const characterKey = character?.id ?? '';
  const shareEnabled = character?.share_enabled ?? false;

  // Live HP updates from other tabs/devices via Supabase Broadcast (or BroadcastChannel in demo).
  useEffect(() => {
    if (!characterKey) return;
    return subscribeHp(characterKey, (hp) => {
      setCharacter((current) => {
        if (!current || current.id !== characterKey) return current;
        return {
          ...current,
          current_hp: clamp(hp.current_hp, 0, current.max_hp),
          temp_hp: Math.max(0, hp.temp_hp),
          updated_at: hp.updated_at ?? current.updated_at,
        };
      });
    });
  }, [characterKey]);

  // Polling fallback. Viewers poll the share RPC; owners poll only while sharing is on.
  useEffect(() => {
    if (!characterKey) return;
    if (mode === 'owner' && !shareEnabled) return;

    let cancelled = false;
    let inFlight = false;
    async function poll() {
      if (inFlight || cancelled) return;
      inFlight = true;
      try {
        const fresh =
          mode === 'shared' && shareToken ? await getSharedCharacter(shareToken) : await getCharacter(characterKey);
        if (cancelled) return;
        if (!fresh) {
          if (mode === 'shared') {
            setCharacter(null);
            setLoadError('This share link is no longer active. Ask the owner for a new link.');
          }
          return;
        }
        setCharacter((current) => {
          if (!current || current.id !== characterKey) return current;
          const sameHp =
            current.current_hp === fresh.current_hp &&
            current.temp_hp === fresh.temp_hp &&
            (mode === 'owner' || current.max_hp === fresh.max_hp);
          if (sameHp) return current;
          return {
            ...current,
            current_hp: clamp(fresh.current_hp, 0, current.max_hp),
            temp_hp: Math.max(0, fresh.temp_hp),
            max_hp: mode === 'shared' ? Math.max(0, fresh.max_hp) : current.max_hp,
            updated_at: fresh.updated_at ?? current.updated_at,
          };
        });
      } catch {
        // Keep the last good state; the next poll or broadcast will retry.
      } finally {
        inFlight = false;
      }
    }
    const interval = window.setInterval(() => void poll(), 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [mode, characterKey, shareEnabled, shareToken]);

  /**
   * Sheets updates are optimistic. A failed save rolls the UI back to the
   * snapshot it replaced, so a viewer's live HP can never make the sheet lie.
   */
  const onChange = useCallback(
    async (updater: (previous: Character) => Character, successMessage?: string) => {
      if (readOnly || !character) return;
      const previous = character;
      // Worn armor and shields set AC, like D&D Beyond. A manual AC edit still wins.
      const next = syncArmorClass(updater(previous), previous);
      setCharacter(next);
      try {
        await updateCharacter(next.id, next);
        if (successMessage) notify(successMessage);
      } catch (err) {
        setCharacter(previous);
        notify(err instanceof Error ? err.message : 'Could not save that change.', 'error');
      }
    },
    [character, readOnly, notify],
  );

  const applyHpChange = useCallback(
    async (rawCurrent: number, rawTemp: number, options: { heal?: boolean; capCurrent?: boolean } = {}) => {
      if (!character) return;
      const previous = character;
      const hp = sanitizeHp(options.capCurrent ? Math.min(rawCurrent, previous.max_hp) : rawCurrent, previous.max_hp, rawTemp);
      if (hp.current_hp === previous.current_hp && hp.temp_hp === previous.temp_hp) return;
      setCharacter((current) => (current ? { ...current, current_hp: hp.current_hp, temp_hp: hp.temp_hp } : current));
      try {
        const saved =
          readOnly && shareToken
            ? await updateSharedHp(shareToken, hp.current_hp, hp.temp_hp)
            : await updateHp(previous.id, hp.current_hp, hp.temp_hp);
        setCharacter((current) =>
          current ? { ...current, current_hp: saved.current_hp, temp_hp: saved.temp_hp, updated_at: saved.updated_at ?? current.updated_at } : current,
        );
        broadcastHp(previous.id, saved);
      } catch (err) {
        setCharacter(previous);
        const message = err instanceof Error ? err.message : 'Could not update Hit Points.';
        if (readOnly && /no longer active|invalid or disabled/i.test(message)) {
          setCharacter(null);
          setLoadError('This share link is no longer active. Ask the owner for a new link.');
        } else {
          notify(message, 'error');
        }
      }
    },
    [character, readOnly, shareToken, notify],
  );

  const reminders = useMemo(() => remindersFromConditions(character?.conditions ?? []), [character?.conditions]);

  const drawerData = useMemo<DrawerData | null>(() => {
    if (!drawer || !character) return null;
    if (drawer.kind === 'condition') {
      const item = character.conditions.find((condition) => condition.id === drawer.id);
      return item ? { kind: 'condition', item } : null;
    }
    if (drawer.kind === 'action') {
      const item = character.actions.find((entry) => entry.id === drawer.id);
      return item ? { kind: 'action', item } : null;
    }
    if (drawer.kind === 'spell') {
      const item = character.spells.items.find((entry) => entry.id === drawer.id);
      return item ? { kind: 'spell', item } : null;
    }
    if (drawer.kind === 'inventory') {
      const item = character.inventory.items.find((entry) => entry.id === drawer.id);
      return item ? { kind: 'inventory', item } : null;
    }
    const item = character.features.find((entry) => entry.id === drawer.id);
    return item ? { kind: 'feature', item } : null;
  }, [drawer, character]);

  // Close a drawer whose item was removed by another control.
  useEffect(() => {
    if (drawer && character && !drawerData) setDrawer(null);
  }, [drawer, character, drawerData]);

  const conditionBeingEdited = conditionEditorId && character ? character.conditions.find((c) => c.id === conditionEditorId) ?? null : null;

  if (loading) {
    return (
      <EmptyScreen>
        <Dices className="mx-auto h-10 w-10 animate-pulse text-crimson" aria-hidden="true" />
        <p className="mt-4 text-sm font-medium text-ink/65" role="status" aria-live="polite">
          {readOnly ? 'Opening the shared sheet…' : 'Unrolling your character sheet…'}
        </p>
      </EmptyScreen>
    );
  }

  if (!character) {
    return (
      <EmptyScreen>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-crimson-soft text-crimson-dark">
          <Dices className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Sheet unavailable</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink/65" role="alert">
          {loadError || 'This character sheet could not be loaded.'}
        </p>
        <Link href={readOnly ? '/login' : '/dashboard'} className="btn btn-crimson mt-6 min-h-11">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {readOnly ? 'Go to Grimoire' : 'Back to Dashboard'}
        </Link>
      </EmptyScreen>
    );
  }

  function openDrawer(kind: DrawerKind, id: string) {
    setDrawer({ kind, id });
  }

  function openEditorFromDrawer() {
    if (!drawer || !character) return;
    if (drawer.kind === 'condition') {
      const condition = character.conditions.find((entry) => entry.id === drawer.id);
      if (condition?.custom) setConditionEditorId(condition.id);
      return;
    }
    const kind: ItemKind = drawer.kind;
    const list = itemListFor(kind, character);
    const index = list.findIndex((entry) => entry.id === drawer.id);
    if (index < 0) return;
    setItemEditor({ kind, index, initial: cloneItem(list[index]), isNew: false });
  }

  function openManager(kind: ItemKind) {
    setItemManager(kind);
  }

  function addFromManager() {
    if (!itemManager) return;
    const kind = itemManager;
    setItemManager(null);
    setItemEditor({ kind, index: null, initial: blankItem(kind), isNew: true });
  }

  function browseFromManager() {
    if (!itemManager || (itemManager !== 'spell' && itemManager !== 'inventory')) return;
    const kind = itemManager;
    setItemManager(null);
    setCompendiumKind(kind);
  }

  function createCustomFromCompendium() {
    if (!compendiumKind) return;
    const kind = compendiumKind;
    setCompendiumKind(null);
    setItemEditor({ kind, index: null, initial: blankItem(kind), isNew: true });
  }

  function addCompendiumSpell(spell: Spell) {
    if (!character) return;
    setCompendiumKind(null);
    void onChange(
      (previous) => ({ ...previous, spells: { ...previous.spells, items: [...previous.spells.items, spell] } }),
      `${spell.name} added to Spells.`,
    );
    setDrawer({ kind: 'spell', id: spell.id });
  }

  function addCompendiumInventory(item: InventoryItem, action: ActionItem | null) {
    if (!character) return;
    setCompendiumKind(null);
    void onChange(
      (previous) => ({
        ...previous,
        inventory: { ...previous.inventory, items: [...previous.inventory.items, item] },
        actions:
          action && !previous.actions.some((entry) => entry.custom?.inventoryId === item.id)
            ? [...previous.actions, action]
            : previous.actions,
      }),
      action ? `${item.name} added. ${action.name} synced to Actions.` : `${item.name} added to Inventory.`,
    );
    setDrawer({ kind: 'inventory', id: item.id });
  }

  function toggleCompendium(entry: CompendiumEntry) {
    void onChange((previous) => ({
      ...previous,
      conditions: toggleCompendiumCondition(previous.conditions, entry),
    }));
  }

  function editFromManager(id: string) {
    if (!itemManager || !character) return;
    const kind = itemManager;
    const list = itemListFor(kind, character);
    const index = list.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    setItemManager(null);
    setItemEditor({ kind, index, initial: cloneItem(list[index]), isNew: false });
  }

  function saveItem(kind: ItemKind, index: number | null, item: AnyItem) {
    const success = `${ITEM_LABELS[kind].singular.charAt(0).toUpperCase()}${ITEM_LABELS[kind].singular.slice(1)} saved.`;
    void onChange((previous) => {
      if (kind === 'action') {
        const list = previous.actions;
        return { ...previous, actions: index === null ? [...list, item as (typeof list)[number]] : list.map((entry, i) => (i === index ? (item as (typeof list)[number]) : entry)) };
      }
      if (kind === 'spell') {
        const list = previous.spells.items;
        return {
          ...previous,
          spells: {
            ...previous.spells,
            items: index === null ? [...list, item as (typeof list)[number]] : list.map((entry, i) => (i === index ? (item as (typeof list)[number]) : entry)),
          },
        };
      }
      if (kind === 'inventory') {
        const list = previous.inventory.items;
        return {
          ...previous,
          inventory: {
            ...previous.inventory,
            items: index === null ? [...list, item as (typeof list)[number]] : list.map((entry, i) => (i === index ? (item as (typeof list)[number]) : entry)),
          },
        };
      }
      const list = previous.features;
      return { ...previous, features: index === null ? [...list, item as (typeof list)[number]] : list.map((entry, i) => (i === index ? (item as (typeof list)[number]) : entry)) };
    }, success);
    setItemEditor(null);
  }

  function spellAlreadyOnSheet(spell: Pick<Spell, 'name' | 'level' | 'libraryId'>): boolean {
    if (!character) return false;
    return character.spells.items.some(
      (entry) =>
        (spell.libraryId && entry.libraryId === spell.libraryId) ||
        (entry.level === spell.level && entry.name.trim().toLowerCase() === spell.name.trim().toLowerCase()),
    );
  }

  function addSpellFromLibrary(spell: Spell) {
    if (spellAlreadyOnSheet(spell)) {
      notify(`${spell.name} is already on this sheet.`);
      return;
    }
    void onChange(
      (previous) => ({ ...previous, spells: { ...previous.spells, items: [...previous.spells.items, spell] } }),
      `${spell.name} added from the Akashic Record.`,
    );
  }

  async function saveHomebrewSpell(entry: SpellLibraryEntry, addToCharacter: boolean): Promise<void> {
    const editing = !!forge?.entry;
    const saved = editing ? await updateHomebrewSpell(entry) : await createHomebrewSpell(entry);
    setLibraryVersion((version) => version + 1);
    setForge(null);
    let note = '';
    if (addToCharacter) {
      const spell = toCharacterSpell(saved);
      if (spellAlreadyOnSheet(spell)) {
        note = 'Spell ini sudah ada di lembar karakter.';
      } else {
        note = 'Spell juga ditambahkan ke lembar karakter ini.';
        void onChange((previous) => ({ ...previous, spells: { ...previous.spells, items: [...previous.spells.items, spell] } }));
      }
    }
    // A real pop-up instead of the small toast, so the save is hard to miss.
    setAkashicNotice({
      message: editing ? 'Perubahan spell disimpan pada Akashic Record.' : 'Spell disimpan pada Akashic Record.',
      spellName: saved.name,
      version: saved.version,
      note,
    });
  }

  async function removeHomebrewSpell(entry: SpellLibraryEntry): Promise<void> {
    await deleteHomebrewSpell(entry.id);
    setLibraryVersion((version) => version + 1);
    notify(`${entry.name} deleted from the Akashic Record.`);
  }

  function deleteItemFromManager(kind: ItemKind, id: string) {
    const item = itemListFor(kind, character!).find((entry) => entry.id === id);
    void onChange((previous) => {
      if (kind === 'action') return { ...previous, actions: previous.actions.filter((entry) => entry.id !== id) };
      if (kind === 'spell') return { ...previous, spells: { ...previous.spells, items: previous.spells.items.filter((entry) => entry.id !== id) } };
      if (kind === 'inventory') {
        return {
          ...previous,
          actions: previous.actions.filter((entry) => entry.custom?.inventoryId !== id),
          inventory: { ...previous.inventory, items: previous.inventory.items.filter((entry) => entry.id !== id) },
        };
      }
      return { ...previous, features: previous.features.filter((entry) => entry.id !== id) };
    }, `${item?.name ?? 'Item'} deleted.`);
    if (drawer?.id === id) setDrawer(null);
  }

  function deleteFromDrawer() {
    if (!drawer || !character) return;
    if (drawer.kind === 'condition') {
      const condition = character.conditions.find((entry) => entry.id === drawer.id);
      void onChange((previous) => ({ ...previous, conditions: removeCondition(previous.conditions, drawer.id) }), `${condition?.name ?? 'Condition'} removed from active conditions.`);
      setDrawer(null);
      return;
    }
    deleteItemFromManager(drawer.kind, drawer.id);
    setDrawer(null);
  }

  function toggleEquip() {
    if (!drawer || !character) return;
    const target = drawer;
    if (target.kind === 'action') {
      const item = character.actions.find((entry) => entry.id === target.id);
      if (!item) return;
      void onChange((previous) => ({
        ...previous,
        actions: previous.actions.map((entry) => (entry.id === target.id ? { ...entry, equipped: !entry.equipped } : entry)),
      }), `${item.name} ${item.equipped ? 'unequipped' : 'equipped'}.`);
    } else if (target.kind === 'inventory') {
      const item = character.inventory.items.find((entry) => entry.id === target.id);
      if (!item) return;
      const nowEquipped = !item.equipped;
      void onChange((previous) => {
        let actions = previous.actions.map((entry) =>
          entry.custom?.inventoryId === item.id ? { ...entry, equipped: nowEquipped } : entry,
        );
        // Equipping a weapon with no linked attack adds it to the Actions tab.
        if (nowEquipped && !previous.actions.some((entry) => entry.custom?.inventoryId === item.id)) {
          const linked = actionFromInventoryItem({ ...item, equipped: true }, true);
          if (linked) actions = [...actions, linked];
        }
        return {
          ...previous,
          actions,
          inventory: {
            ...previous.inventory,
            items: previous.inventory.items.map((entry) => (entry.id === target.id ? { ...entry, equipped: nowEquipped } : entry)),
          },
        };
      }, `${item.name} ${item.equipped ? 'unequipped' : 'equipped'}.`);
    }
  }

  function customizeFromDrawer(option: string) {
    if (!drawer || !character) return;
    const target = drawer;
    const previousName = drawerData && 'item' in drawerData ? drawerData.item.name : '';
    if (target.kind === 'action') {
      void onChange((previous) => ({
        ...previous,
        actions: previous.actions.map((entry) => {
          if (entry.id !== target.id) return entry;
          if (option === 'pact-weapon') return { ...entry, custom: { ...entry.custom, pactWeapon: !entry.custom?.pactWeapon } };
          if (option === 'bonus-1') return { ...entry, bonusOverride: 1 };
          if (option === 'bonus-3') return { ...entry, bonusOverride: 3 };
          if (option === 'bonus-clear') return { ...entry, bonusOverride: null };
          return entry;
        }),
      }), option === 'pact-weapon' ? 'Pact Weapon bond updated.' : option === 'bonus-clear' ? 'Hit bonus override cleared.' : 'Hit bonus override saved.');
    } else if (target.kind === 'spell') {
      if (option !== 'free-cast') return;
      void onChange((previous) => ({
        ...previous,
        spells: {
          ...previous.spells,
          items: previous.spells.items.map((entry) => (entry.id === target.id ? { ...entry, freeCast: !entry.freeCast } : entry)),
        },
      }), 'Free-cast setting saved.');
    } else if (target.kind === 'inventory') {
      void onChange((previous) => ({
        ...previous,
        inventory: {
          ...previous.inventory,
          items: previous.inventory.items.map((entry) => {
            if (entry.id !== target.id) return entry;
            if (option === 'pact-weapon') {
              const bonded = !entry.custom?.pactWeapon;
              return { ...entry, custom: { ...entry.custom, pactWeapon: bonded }, equipped: bonded ? true : entry.equipped };
            }
            if (option === 'attune-toggle') return { ...entry, attuned: !entry.attuned };
            return entry;
          }),
        },
      }), option === 'attune-toggle' ? 'Attunement updated.' : 'Pact Weapon bond updated.');
    } else if (target.kind === 'feature') {
      if (option !== 'recharge-short' && option !== 'recharge-long') return;
      const recharge = option === 'recharge-short' ? 'short' : 'long';
      void onChange((previous) => ({
        ...previous,
        features: previous.features.map((entry) => (entry.id === target.id && entry.uses ? { ...entry, uses: { ...entry.uses, recharge } } : entry)),
      }), `${previousName}: uses now return on a ${recharge === 'short' ? 'Short Rest' : 'Long Rest'}.`);
    }
  }

  function moveFromDrawer(value: string) {
    if (!drawer || !character) return;
    const target = drawer;
    if (target.kind === 'action') {
      const category = value as (typeof character.actions)[number]['category'];
      if (!(category in ACTION_CATEGORY_LABELS)) return;
      void onChange((previous) => ({
        ...previous,
        actions: previous.actions.map((entry) => (entry.id === target.id ? { ...entry, category } : entry)),
      }), `Moved to ${ACTION_CATEGORY_LABELS[category]}.`);
    } else if (target.kind === 'inventory') {
      const category = value as (typeof character.inventory.items)[number]['category'];
      if (!(category in INVENTORY_CATEGORY_LABELS)) return;
      void onChange((previous) => ({
        ...previous,
        inventory: {
          ...previous.inventory,
          items: previous.inventory.items.map((entry) => (entry.id === target.id ? { ...entry, category } : entry)),
        },
      }), `Moved to ${INVENTORY_CATEGORY_LABELS[category]}.`);
    } else if (target.kind === 'feature') {
      const category = value as (typeof character.features)[number]['category'];
      if (!(category in FEATURE_CATEGORY_LABELS)) return;
      void onChange((previous) => ({
        ...previous,
        features: previous.features.map((entry) => (entry.id === target.id ? { ...entry, category } : entry)),
      }), `Moved to ${FEATURE_CATEGORY_LABELS[category]}.`);
    } else if (target.kind === 'spell') {
      const level = clamp(asInt(value, 0), 0, 9);
      void onChange((previous) => ({
        ...previous,
        spells: {
          ...previous.spells,
          items: previous.spells.items.map((entry) => (entry.id === target.id ? { ...entry, level } : entry)),
        },
      }), `Moved to ${level === 0 ? 'Cantrip' : `${ordinal(level)} level`}.`);
    }
  }

  function handleToggleSaveProf(key: AbilityKey) {
    void onChange((previous) => ({
      ...previous,
      saving_throws: {
        ...previous.saving_throws,
        [key]: { ...previous.saving_throws[key], proficient: !previous.saving_throws[key].proficient, bonusOverride: null },
      },
    }));
  }

  function handleCycleSaveAd(key: AbilityKey) {
    void onChange((previous) => ({
      ...previous,
      saving_throws: {
        ...previous.saving_throws,
        [key]: { ...previous.saving_throws[key], ad: nextAd(previous.saving_throws[key].ad) },
      },
    }));
  }

  function handleCycleSkillProf(id: SkillKey) {
    void onChange((previous) => {
      const entry = previous.skills[id];
      const next = entry.expertise
        ? { proficient: false, expertise: false, bonusOverride: null }
        : entry.proficient
          ? { proficient: true, expertise: true, bonusOverride: null }
          : { proficient: true, expertise: false, bonusOverride: null };
      return { ...previous, skills: { ...previous.skills, [id]: { ...entry, ...next } } };
    });
  }

  function handleCycleSkillAd(id: SkillKey) {
    void onChange((previous) => ({
      ...previous,
      skills: { ...previous.skills, [id]: { ...previous.skills[id], ad: nextAd(previous.skills[id].ad) } },
    }));
  }

  function handleSetExhaustion(level: number) {
    void onChange((previous) => ({ ...previous, conditions: setExhaustionLevel(previous.conditions, level) }));
  }

  function handleAddCustomCondition(name: string, description: string, effectsText: string): boolean {
    const condition = createCustomCondition(name, description, effectsText);
    if (!condition) return false;
    void onChange((previous) => ({ ...previous, conditions: [...previous.conditions, condition] }), 'Custom condition added.');
    return true;
  }

  function handleRemoveCustomCondition(id: string) {
    const condition = character?.conditions.find((entry) => entry.id === id);
    void onChange((previous) => ({ ...previous, conditions: previous.conditions.filter((entry) => entry.id !== id) }), `${condition?.name ?? 'Custom condition'} removed.`);
    if (drawer?.id === id) setDrawer(null);
  }

  function handleSaveCustomCondition(name: string, description: string, effectsText: string) {
    if (!conditionEditorId) return;
    const effects = effectsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    void onChange((previous) => ({
      ...previous,
      conditions: previous.conditions.map((entry) =>
        entry.id === conditionEditorId ? { ...entry, name: name.trim(), description: description.trim(), effects } : entry,
      ),
    }), 'Custom condition saved.');
    setConditionEditorId(null);
  }

  function handleConditionLevel(id: string, level: number) {
    if (level <= 0) {
      void onChange((previous) => ({ ...previous, conditions: removeCondition(previous.conditions, id) }), 'Exhaustion removed.');
      if (drawer?.id === id) setDrawer(null);
      return;
    }
    void onChange((previous) => ({ ...previous, conditions: setExhaustionLevel(previous.conditions, level) }));
  }

  function handleShortRest() {
    void onChange((previous) => shortRest(previous), 'Short Rest complete: Pact Magic and short-rest uses restored.');
  }

  function handleLongRest() {
    const ok = window.confirm('Finish a Long Rest? Hit Points, spell slots, and limited uses reset, and Exhaustion drops by 1 level.');
    if (!ok) return;
    setDrawer(null);
    void onChange((previous) => longRest(previous), 'Long Rest complete: HP, spell slots, and limited uses restored.');
  }

  function exportBackup() {
    if (!character || readOnly) return;
    const { owner_id: _owner, ...safe } = character;
    const payload = { ...safe, exported_at: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = character.name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'character';
    link.href = url;
    link.download = `${slug}-backup.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('JSON backup exported.');
  }

  async function importBackupFile(file: File) {
    if (!character || readOnly) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Backup JSON is larger than 2 MB.');
      const backup = parseBackupJson(await file.text());
      const ok = window.confirm(
        `Import the backup for “${backup.name}” over “${character.name}”? This replaces the current sheet data. Share settings stay the same.`,
      );
      if (!ok) return;
      setDrawer(null);
      setTab('actions');
      void onChange((previous) => applyBackup(previous, backup), 'Backup imported. Review the sheet before play.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not import that backup.', 'error');
    }
  }

  function handleManageSave(next: Character) {
    setSettingsOpen(false);
    // Keep the newest HP, which viewers may have changed while this modal was open.
    void onChange((previous) => ({
      ...next,
      current_hp: clamp(previous.current_hp, 0, next.max_hp),
      temp_hp: previous.temp_hp,
      updated_at: previous.updated_at,
    }), 'Character updated.');
  }

  function handleExperienceSave(rawXp: number) {
    if (!character || readOnly) return;
    const xp = Math.max(0, Math.trunc(rawXp));
    const level = levelFromXp(xp);
    void onChange(
      (previous) => ({
        ...previous,
        xp,
        level,
        xp_next: XP_THRESHOLDS[level] ?? XP_THRESHOLDS[XP_THRESHOLDS.length - 1],
        proficiency_bonus: proficiencyBonus(level),
      }),
      'Experience updated.',
    );
  }

  function openBuilderForLevels() {
    if (!character || readOnly) return;
    setManageOpen(false);
    router.push(`/characters/${character.id}/builder?step=class&levelup=1`);
  }

  function handlePortraitFile(file: File) {
    const problem = validatePortraitFile(file);
    if (problem) {
      notify(problem, 'error');
      return;
    }
    setPortraitFile(file);
  }

  async function handlePortraitApply(dataUrl: string) {
    if (!character) return;
    setPortraitBusy(true);
    try {
      await onChange((previous) => ({ ...previous, avatar_base64: dataUrl }), 'Portrait updated.');
    } finally {
      setPortraitBusy(false);
      setPortraitFile(null);
    }
  }

  function handleRemovePortrait() {
    if (!character || readOnly) return;
    void onChange((previous) => ({ ...previous, avatar_base64: null }), 'Portrait removed.');
  }

  const managerRows = itemManager ? managerRowsFor(itemManager, character) : [];

  return (
    <div className="min-h-screen">
      <SheetHeader
        character={character}
        readOnly={readOnly}
        onManage={() => setManageOpen(true)}
        onShare={() => setShareOpen(true)}
        onShortRest={handleShortRest}
        onLongRest={handleLongRest}
        onExport={exportBackup}
        onExportPdf={() => exportCharacterPdf(character.name)}
        onImportFile={(file) => void importBackupFile(file)}
        onPortraitFile={handlePortraitFile}
        onRemovePortrait={handleRemovePortrait}
        portraitBusy={portraitBusy}
      />

      <main className="mx-auto max-w-[1560px] px-3 pb-20 pt-4 sm:px-5 print:hidden">
        <TopStatStrip
          character={character}
          readOnly={readOnly}
          onHeal={(amount) => void applyHpChange(applyHeal(character.current_hp, character.max_hp, amount), character.temp_hp)}
          onDamage={(amount) => {
            const after = applyDamage(character.current_hp, character.temp_hp, amount);
            void applyHpChange(after.current_hp, after.temp_hp);
          }}
          onSetTemp={(temp) => void applyHpChange(character.current_hp, Math.max(0, temp))}
          onToggleInspiration={() =>
            void onChange((previous) => ({ ...previous, heroic_inspiration: !previous.heroic_inspiration }), 'Heroic Inspiration toggled.')
          }
        />

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[250px_320px_minmax(0,1fr)] xl:grid-cols-[280px_340px_minmax(0,1fr)]">
          <div className="min-w-0">
            <LeftColumn
              character={character}
              reminders={reminders}
              readOnly={readOnly}
              onToggleSaveProf={handleToggleSaveProf}
              onCycleSaveAd={handleCycleSaveAd}
            />
          </div>

          <div className="min-w-0">
            <SkillsColumn
              character={character}
              reminders={reminders}
              readOnly={readOnly}
              onCycleSkillProf={handleCycleSkillProf}
              onCycleSkillAd={handleCycleSkillAd}
            />
          </div>

          <div className="min-w-0 space-y-4">
            <CombatStrip
              character={character}
              reminders={reminders}
              readOnly={readOnly}
              onOpenConditions={(anchor) => setConditionPicker(anchor)}
              onOpenCondition={(id) => openDrawer('condition', id)}
            />
            <TabPanel
              character={character}
              readOnly={readOnly}
              reminders={reminders}
              tab={tab}
              onTabChange={setTab}
              onOpen={openDrawer}
              onManage={openManager}
              onChange={onChange}
              onOpenSpellLibrary={() => setLibraryOpen(true)}
              onCreateHomebrewSpell={() => setForge({ entry: null })}
            />
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-ink/40">
          {readOnly
            ? 'Shared view. Hit Points sync live; every other control is hidden or locked.'
            : 'Click any action, spell, item, feature, or condition to open its details. Changes save to your account.'}
        </p>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[10px] leading-relaxed text-ink/35">
          {COMPENDIUM_ATTRIBUTION}
        </p>
      </main>

      <PrintSheet character={character} />

      {drawerData ? (
        <DetailDrawer
          key={`${drawerData.kind}:${drawerData.kind === 'condition' ? drawerData.item.id : drawerData.item.id}`}
          data={drawerData}
          character={character}
          readOnly={readOnly}
          onClose={() => setDrawer(null)}
          onEdit={openEditorFromDrawer}
          onEquip={toggleEquip}
          onCustomize={customizeFromDrawer}
          onMove={moveFromDrawer}
          onDelete={deleteFromDrawer}
          onConditionLevel={(level) => {
            if (drawerData.kind === 'condition') handleConditionLevel(drawerData.item.id, level);
          }}
        />
      ) : null}

      {!readOnly && conditionPicker ? (
        <>
          <button
            type="button"
            aria-label="Close condition picker"
            tabIndex={-1}
            className="fixed inset-0 z-30 cursor-default bg-black/20 print:hidden"
            onClick={() => setConditionPicker(null)}
          />
          <ConditionPicker
            character={character}
            style={{ top: conditionPicker.top, left: conditionPicker.left, width: conditionPicker.width, maxHeight: conditionPicker.maxHeight }}
            onClose={() => setConditionPicker(null)}
            onToggleCompendium={toggleCompendium}
            onSetExhaustion={handleSetExhaustion}
            onAddCustom={handleAddCustomCondition}
            onRemoveCustom={handleRemoveCustomCondition}
            onEditCustom={(id) => {
              setConditionPicker(null);
              setConditionEditorId(id);
            }}
          />
        </>
      ) : null}

      {!readOnly && manageOpen ? (
        <ManageDrawer
          character={character}
          onClose={() => setManageOpen(false)}
          onManageLevels={openBuilderForLevels}
          onOpenSettings={() => {
            setManageOpen(false);
            setSettingsOpen(true);
          }}
          onExperienceSave={handleExperienceSave}
          onShortRest={() => {
            setManageOpen(false);
            handleShortRest();
          }}
          onLongRest={() => {
            setManageOpen(false);
            handleLongRest();
          }}
          onShare={() => {
            setManageOpen(false);
            setShareOpen(true);
          }}
          onExport={() => {
            setManageOpen(false);
            exportBackup();
          }}
          onExportPdf={() => {
            setManageOpen(false);
            exportCharacterPdf(character.name);
          }}
          onImportFile={(file) => {
            setManageOpen(false);
            void importBackupFile(file);
          }}
        />
      ) : null}

      {!readOnly && settingsOpen ? (
        <ManageCharacterModal character={character} onClose={() => setSettingsOpen(false)} onSave={handleManageSave} />
      ) : null}

      {!readOnly && shareOpen ? (
        <ShareModal
          character={character}
          onClose={() => setShareOpen(false)}
          onUpdated={(share) => setCharacter((current) => (current ? { ...current, ...share } : current))}
          onToast={(message, tone) => notify(message, tone)}
        />
      ) : null}

      {!readOnly && itemManager ? (
        <ItemManagerModal
          kind={itemManager}
          rows={managerRows}
          onClose={() => setItemManager(null)}
          onAdd={addFromManager}
          onEdit={editFromManager}
          onDelete={(id) => deleteItemFromManager(itemManager, id)}
          onBrowse={itemManager === 'spell' || itemManager === 'inventory' ? browseFromManager : undefined}
        />
      ) : null}

      {!readOnly && compendiumKind ? (
        <CompendiumModal
          character={character}
          kind={compendiumKind}
          onClose={() => setCompendiumKind(null)}
          onAddSpell={addCompendiumSpell}
          onAddInventory={addCompendiumInventory}
          onCreateCustom={createCustomFromCompendium}
        />
      ) : null}

      {!readOnly && itemEditor ? (
        <ItemEditorModal
          kind={itemEditor.kind}
          initial={itemEditor.initial}
          isNew={itemEditor.isNew}
          onClose={() => setItemEditor(null)}
          onSave={(item) => saveItem(itemEditor.kind, itemEditor.index, item)}
        />
      ) : null}

      {!readOnly && libraryOpen ? (
        <SpellLibraryModal
          character={character}
          refreshKey={libraryVersion}
          onClose={() => setLibraryOpen(false)}
          onAdd={addSpellFromLibrary}
          onEdit={(entry) => setForge({ entry })}
          onDelete={removeHomebrewSpell}
          onCreate={() => setForge({ entry: null })}
        />
      ) : null}

      {!readOnly && forge ? (
        <HomebrewSpellModal
          initial={forge.entry}
          defaultClass={characterClasses(character.spells.className || character.class_line)[0]}
          onClose={() => setForge(null)}
          onSave={saveHomebrewSpell}
        />
      ) : null}

      {!readOnly && akashicNotice ? (
        <AkashicNoticeModal
          message={akashicNotice.message}
          spellName={akashicNotice.spellName}
          version={akashicNotice.version}
          note={akashicNotice.note}
          onClose={() => setAkashicNotice(null)}
        />
      ) : null}

      {!readOnly && conditionBeingEdited ? (
        <ConditionEditorModal
          condition={conditionBeingEdited}
          onClose={() => setConditionEditorId(null)}
          onSave={handleSaveCustomCondition}
        />
      ) : null}

      {portraitFile ? (
        <PortraitCropModal
          file={portraitFile}
          onCancel={() => setPortraitFile(null)}
          onApply={handlePortraitApply}
        />
      ) : null}

      <DiceRoller scope={character.id} />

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
