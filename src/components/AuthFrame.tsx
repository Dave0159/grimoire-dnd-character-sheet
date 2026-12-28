import { BookOpenText, Dices, Eye, FileUp, ShieldCheck } from 'lucide-react';

const FEATURES = [
  { icon: Eye, title: 'Share without giving up control', text: 'Send one link. Viewers can change HP only.' },
  { icon: ShieldCheck, title: 'Rules that remind you', text: 'Active conditions add Advantage and Disadvantage hints.' },
  { icon: FileUp, title: 'Bring your paper sheet', text: 'Import fields from a PDF, review, then save.' },
];

export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-charcoal text-stone-100">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_10%,rgba(178,34,34,0.38),transparent_48%),radial-gradient(ellipse_at_90%_85%,rgba(185,138,62,0.18),transparent_42%),linear-gradient(155deg,#292a2d_0%,#1b1c1e_55%,#111213_100%)]" />
      <div className="pointer-events-none absolute -right-24 top-1/2 -z-10 hidden h-[38rem] w-[38rem] -translate-y-1/2 rotate-12 rounded-[4rem] border border-crimson/20 lg:block" />
      <div className="pointer-events-none absolute -right-10 top-1/2 -z-10 hidden h-[26rem] w-[26rem] -translate-y-1/2 rotate-12 rounded-[3rem] border border-amber-200/10 lg:block" />

      <div className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16 lg:py-16">
        <section className="max-w-xl">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-crimson-dark shadow-lg shadow-black/30">
              <Dices className="h-6 w-6 text-white" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold tracking-[0.2em] text-white">GRIMOIRE</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-400">
                D&amp;D 5e · 2024 rules
              </p>
            </div>
          </div>

          <p className="mt-10 text-[11px] font-bold uppercase tracking-[0.24em] text-red-300">Digital character sheet</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] text-white sm:text-5xl">
            Your table.
            <br />
            <span className="text-red-300">Your legend.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-stone-300">
            A parchment-and-crimson sheet for the 2024 rules. Track every save, spell, and condition. Share a live
            link with your table while your sheet stays yours.
          </p>

          <ul className="mt-9 space-y-4" aria-label="Features">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-red-300">
                  <feature.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-stone-100">{feature.title}</span>
                  <span className="block text-sm leading-relaxed text-stone-400">{feature.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-10 flex items-center gap-2 text-xs text-stone-500">
            <BookOpenText className="h-4 w-4" aria-hidden="true" />
            Built for the 2024 Player&apos;s Handbook rules.
          </p>
        </section>

        <section className="w-full justify-self-center lg:justify-self-end">{children}</section>
      </div>
    </main>
  );
}
