'use client';

import type { SheetTab } from '@/lib/types';
import { ActionsTab } from './ActionsTab';
import { FeaturesTab } from './FeaturesTab';
import { BackgroundTab, ExtrasTab, NotesTab } from './InfoTabs';
import { InventoryTab } from './InventoryTab';
import { SpellsTab } from './SpellsTab';
import type { TabProps } from './tabTypes';

const TABS: { id: SheetTab; label: string }[] = [
  { id: 'actions', label: 'Actions' },
  { id: 'spells', label: 'Spells' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'features', label: 'Features & Traits' },
  { id: 'background', label: 'Background' },
  { id: 'notes', label: 'Notes' },
  { id: 'extras', label: 'Extras' },
];

interface Props extends TabProps {
  tab: SheetTab;
  onTabChange: (tab: SheetTab) => void;
}

export function TabPanel({ tab, onTabChange, ...tabProps }: Props) {
  return (
    <section className="ornate h-[min(78vh,760px)] min-h-[460px]" aria-label="Character sheet sections">
      <div className="ornate-inner flex min-h-0 flex-col">
        <div
          role="tablist"
          aria-label="Sheet sections"
          className="no-scrollbar flex shrink-0 gap-0.5 overflow-x-auto border-b border-crimson/20 bg-[#fffdf9]/95 px-2 pt-2 sm:px-3"
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                id={`tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`tabpanel-${item.id}`}
                tabIndex={active ? 0 : -1}
                onClick={() => onTabChange(item.id)}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                  event.preventDefault();
                  const current = TABS.findIndex((entry) => entry.id === tab);
                  const delta = event.key === 'ArrowRight' ? 1 : -1;
                  const next = TABS[(current + delta + TABS.length) % TABS.length];
                  onTabChange(next.id);
                  window.setTimeout(() => document.getElementById(`tab-${next.id}`)?.focus(), 0);
                }}
                className={`min-h-11 shrink-0 whitespace-nowrap border-b-[3px] px-2.5 pb-2 pt-1 text-[10.5px] font-extrabold uppercase tracking-[0.09em] transition-colors sm:px-3 ${
                  active
                    ? 'border-crimson text-crimson-dark'
                    : 'border-transparent text-ink/50 hover:border-crimson/25 hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          id={`tabpanel-${tab}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          tabIndex={0}
          className="thin-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 focus-visible:outline-none sm:p-4"
        >
          {tab === 'actions' ? <ActionsTab {...tabProps} /> : null}
          {tab === 'spells' ? <SpellsTab {...tabProps} /> : null}
          {tab === 'inventory' ? <InventoryTab {...tabProps} /> : null}
          {tab === 'features' ? <FeaturesTab {...tabProps} /> : null}
          {tab === 'background' ? <BackgroundTab {...tabProps} /> : null}
          {tab === 'notes' ? <NotesTab {...tabProps} /> : null}
          {tab === 'extras' ? <ExtrasTab {...tabProps} /> : null}
        </div>
      </div>
    </section>
  );
}
