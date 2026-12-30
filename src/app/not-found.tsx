import Link from 'next/link';
import { ArrowRight, Dices } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-charcoal px-5 py-16 text-stone-100">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_10%,rgba(178,34,34,0.38),transparent_48%),radial-gradient(ellipse_at_90%_85%,rgba(185,138,62,0.18),transparent_42%),linear-gradient(155deg,#292a2d_0%,#1b1c1e_55%,#111213_100%)]" />
      <div className="pointer-events-none absolute -right-24 top-1/2 -z-10 hidden h-[38rem] w-[38rem] -translate-y-1/2 rotate-12 rounded-[4rem] border border-crimson/20 lg:block" />

      <div className="ornate w-full max-w-lg">
        <div className="ornate-inner" style={{ background: 'linear-gradient(180deg,#232427 0%,#191a1c 100%)' }}>
          <div className="flex flex-col items-center px-6 py-10 text-center sm:px-10 sm:py-12">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-crimson-dark shadow-lg shadow-black/30">
              <Dices className="h-7 w-7 text-white" aria-hidden="true" />
            </span>
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.24em] text-red-300">404 — Page not found</p>
            <h1 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
              This page is not in the grimoire
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone-400">
              The link may be old, or the page has moved. Go back to your character folio to continue.
            </p>
            <Link href="/dashboard" className="btn btn-crimson mt-7 min-h-11 text-xs">
              Back to dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
