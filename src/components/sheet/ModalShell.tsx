'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface Props {
  eyebrow?: string;
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: 'md' | 'lg' | 'xl';
}

export function ModalShell({ eyebrow, title, icon, onClose, children, maxWidth = 'lg' }: Props) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => closeRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
    // Mount-only: close behavior is owned by the parent that opened this modal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) return null;

  const maxClass = maxWidth === 'xl' ? 'sm:max-w-4xl' : maxWidth === 'md' ? 'sm:max-w-md' : 'sm:max-w-2xl';

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-5 print:hidden" role="presentation">
      <button type="button" aria-label="Close dialog" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default" />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={`relative z-10 max-h-[94vh] w-full animate-pop-in ${maxClass}`}>
        <div className="ornate">
          <div className="ornate-inner flex max-h-[94vh] flex-col bg-[#fffdf9]">
            <header className="flex shrink-0 items-start gap-3 border-b border-crimson/15 px-4 py-4 sm:px-5">
              {icon ? <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-crimson-soft text-crimson-dark">{icon}</span> : null}
              <div className="min-w-0 flex-1">
                {eyebrow ? <p className="section-title">{eyebrow}</p> : null}
                <h2 id={titleId} className="break-words font-display text-xl font-semibold leading-tight text-ink sm:text-2xl">
                  {title}
                </h2>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} className="icon-btn -mr-1 -mt-1" aria-label="Close dialog">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>
            <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">{children}</div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
