# Grimoire — D&D 5e (2024) Digital Character Sheet

A full-stack, responsive character sheet built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, and **Supabase**. It follows the look of a parchment-and-crimson tabletop sheet: crisp ivory cards, chamfered crimson borders, a charcoal header, uppercase section labels, and a serif display face.

The sheet covers a complete Level 4 sample character (Zuldrak Jötunheim, Goliath Barbarian 3 / Warlock 1) and supports PDF import, live HP sharing, 2024 conditions with Advantage/Disadvantage reminders, rests, JSON backup, and strict owner/viewer permissions.

![Owner character sheet](docs/screenshots/owner-sheet.png)

## Features

- **Accounts and dashboard** — email/password sign-up and sign-in, password reset, optional Google sign-in, a protected dashboard, and character cards.
- **Three-column sheet** — ability scores and HP strip on top; saving throws, senses, proficiencies, skills, combat quick stats, and tabbed sections below. On mobile the columns stack and the section tabs stay sticky.
- **Seven sheet tabs** — Actions, Spells, Inventory, Features & Traits, Background, Notes, and Extras. Every item opens a detail drawer with rules text, tags, and owner controls (edit, equip, move, customize, delete).
- **2024 conditions** — all 15 conditions with rules summaries. Active conditions add roll reminders: Advantage, Disadvantage, or automatic failure badges on saves, skills, attacks, and initiative. Exhaustion stacks 1–6 and reduces on a Long Rest. Custom conditions are editable and can carry their own effect lines.
- **Combat and rests** — Temp HP absorbs damage first, healing caps at maximum HP, Short Rest restores Pact Magic and short-rest uses, Long Rest restores HP/slots/uses and lowers Exhaustion by 1. Heroic Inspiration is one click.
- **Live HP sharing** — one switch creates a share link. Viewers can read the whole sheet and change **Hit Points only**. Every other edit, rest, inventory, spell, condition, and manage control is hidden or locked. A/D reminder badges stay visible. Changes sync live between tabs/devices.
- **PDF import** — reads filled **AcroForm** fields with `pdf-lib` first, then falls back to text extraction with `unpdf` for flattened sheets. Everything lands in a **Review & Fix** form where missing or estimated areas are highlighted before saving. Max 10 MB.
- **JSON backup** — export and re-import the whole sheet from the header menu. Owner and share identity are never imported from a backup.
- **Demo mode** — with no Supabase keys, the app runs fully in the browser using `localStorage` and `BroadcastChannel`, so every screen can be tried without a backend.

### Shared view

![Shared view, HP only](docs/screenshots/shared-view.png)

### PDF review and fix

![PDF import review](docs/screenshots/import-review.png)

### Mobile layout

<img src="docs/screenshots/mobile-owner.png" alt="Mobile character sheet" width="300" />

## Quick start

Requirements: **Node.js 20+** and npm. (The project was built and tested with Node 24.)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With no environment variables set, the app starts in **local demo mode**:

- Click **Enter Demo Account** on the login page. Any email and 6+ character password also works.
- Accounts and sheets are stored in this browser only.
- Share links work between tabs in the same browser (`BroadcastChannel` + 5 second polling).

To enable real accounts, cross-device sharing, and database persistence, connect Supabase below.

## Supabase setup

1. **Create a project** at [supabase.com](https://supabase.com).
2. **Run the migration.** Open **SQL Editor → New query**, paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates:
   - `public.characters` with owner-based RLS.
   - `get_shared_character(p_token uuid)` and `update_shared_hp(p_token uuid, p_current_hp int, p_temp_hp int)` as `SECURITY DEFINER` functions.
   - Revoked anonymous table privileges and the required grants.
   - An `updated_at` trigger.
   - An optional Realtime publication entry (safe to skip; live HP uses Broadcast + polling).
3. **Configure environment variables.** Copy `.env.example` to `.env.local` and fill in **Project Settings → API**:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   # Optional, used for auth redirect links on Vercel/production:
   # NEXT_PUBLIC_SITE_URL=https://your-app.vercel.app
   ```

   Restart `npm run dev`. The demo-mode notice disappears and Supabase auth is used.

4. **Set auth redirect URLs** in **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` for local development (or your production URL).
   - **Redirect URLs**: add
     - `http://localhost:3000/auth/callback`
     - `https://your-app.vercel.app/auth/callback` (your production domain)
   - Password reset links use `/auth/callback?next=/reset-password`; email confirmation uses `/auth/callback`. Both match the `/auth/callback` redirect entry above.
   - For local production builds, add `http://localhost:3000/**` if you use a different port.

5. **Google sign-in (optional).** Enable Google under **Authentication → Providers**, create an OAuth client in Google Cloud, and use `https://<project-ref>.supabase.co/auth/v1/callback` as the authorized redirect URI. Add the client ID/secret in Supabase. No Google sign-in is required for email/password login.

6. **Deploy to Vercel (optional).** Import the repository, add the same environment variables in Vercel → Settings → Environment Variables, then add your Vercel domain and its `/auth/callback` URL to Supabase URL Configuration. `next build` is the build command.

### Security model

| Actor | Access |
| --- | --- |
| `anon` (signed-out visitor) | **No** `SELECT/UPDATE/INSERT/DELETE` on `public.characters`. Can only call the two share RPCs. |
| `authenticated` owner | RLS policy `auth.uid() = owner_id` allows full access to their own rows only. |
| Shared link holder | `get_shared_character(token)` returns the sheet only when `share_enabled = true`, with `owner_id` and `share_token` stripped. `update_shared_hp(token, hp, temp)` updates **only** `current_hp`, `temp_hp`, and `updated_at`, clamps `current_hp` to `[0, max_hp]` and `temp_hp` to `>= 0`, and raises an error for a disabled/unknown token. |

Turning sharing off or regenerating the link invalidates the old token for both reading and HP writes. The UI hides or disables all non-HP controls in shared mode, and the database functions enforce the same limit independently of the UI.

> The `NEXT_PUBLIC_SUPABASE_ANON_KEY` is safe to expose in the browser; security comes from RLS and the RPC grants in `supabase/schema.sql`. Never put a `service_role` key in this app.

## How live HP sync works

- **Supabase mode:** the sheet loads through the owner RLS query or `get_shared_character`. HP writes go through `updateHp` (owner) or `update_shared_hp` (viewer). Each write publishes an HP event on a Supabase Broadcast channel for the character; open sheets also poll (5 seconds) as a fallback. This means live sync works without enabling table Realtime replication.
- **Demo mode:** the same flow uses `BroadcastChannel` and 5 second polling against `localStorage`.

Only HP data is broadcast. Owner-only edits save to the database and are picked up by the owner's own tab.

## PDF import

- Route: `POST /api/import-pdf` (`src/app/api/import-pdf/route.ts`), called by `/import`.
- Accepts one `file` field, `.pdf`/`application/pdf`, **10 MB maximum**.
- **AcroForm path:** `pdf-lib` reads text fields, checkboxes, dropdowns, and radio groups. It also reads widget annotations directly, which covers exports such as D&D Beyond sheets that keep filled values without an `/AcroForm` dictionary. Both common field names (`CharacterName`, `STR`, `Athletics Prof`, `Wpn1 AtkBonus`, `spellName0`, …) and readable aliases are recognized. If a long widget value has damaged UTF-16 bytes, its readable appearance stream is used instead.
- **Text fallback path:** `unpdf` extracts page text (line breaks preserved). A dedicated reader handles Shard Tabletop exports (including its spells, equipment, traits, and feature layout). The generic section parsers read identity, scores, HP/AC/speed, saves, skills, senses, proficiencies, defenses, attacks, spells, inventory, features, notes, and background. Fields that were estimated from text are marked **Needs check**; fields that were absent are marked **Missing** and show defaults.
- The Review & Fix form pre-fills everything and lets you edit every value before **Save Character**. Notes and list sections (actions, spells, inventory, features, extras) are exposed as JSON text areas for manual correction.
- Scanned/image-only PDFs are not OCR'd; the user gets a clear error and can create a blank sheet instead.

Fixtures used by the tests live at `tests/fixtures/`: `acroform.pdf` (filled interactive form), `flattened.pdf` (generic text fallback), `zuldrak.pdf` (D&D Beyond widget-annotation export), and `shard-tabletop.pdf` (Shard Tabletop text export). Regenerate the first two with:

```bash
npm run make:pdf-fixture
```

## JSON backup

The header menu (three dots) exports a `<name>-backup.json` file and imports one back. Export removes `owner_id`. Import strips owner/share identity from the file, keeps the current sheet's `id`, owner, and share settings, and asks for confirmation before replacing the sheet.

## Scripts and tests

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server on port 3000. |
| `npm run build` | Production build, including lint and type checks. |
| `npm run start` | Serve a production build. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | 33 unit/integration tests with the built-in Node test runner via `tsx`. |
| `npm run make:pdf-fixture` | Rebuild the AcroForm and flattened PDF fixtures. |

`npm test` covers:

- 5e rules math: ability modifiers, proficiency bonus, XP thresholds, passive scores, save/skill totals, HP clamping, damage/healing with Temp HP, Short/Long Rest, character normalization, backup sanitization.
- The condition library: all 15 conditions, Exhaustion stacking/caps, reminders and badge cancellation, custom conditions.
- PDF parsing: filled AcroForm mapping (all 23 review areas found), flattened text fallback (uncertain/missing flags), D&D Beyond widget-annotation mapping with appearance-stream fallback, Shard Tabletop text export mapping, section parsers, empty/oversized/corrupt input, and the API route's validation.
- Demo backend behavior: auth, CRUD, HP clamping, share enable/regenerate/disable rules, stripped owner fields, public HP-only updates, backup parsing/application.
- Static security assertions on `supabase/schema.sql`: RLS policy shape, no anon table grants, `SECURITY DEFINER`, token gating, and that `update_shared_hp` only assigns `current_hp`, `temp_hp`, and `updated_at`.

The UI flow was also browser-tested end to end (Chromium/Playwright) in demo mode: demo login, sample creation, portrait load, action drawer, Poisoned/Exhaustion/custom conditions, HP/Temp HP math, persistence after reload, share enable/regenerate/disable, viewer restrictions, live two-tab HP sync, JSON backup export/import, both PDF fixtures through Review & Fix, dashboard listing, mobile 390 px layout, sticky tabs, and the unavailable-share screen. Real Supabase auth/RLS/RPC calls were **not** exercised end to end because no Supabase project credentials were available; deploy-time checks should verify those against your project.

## Project structure

```text
src/
  app/
    login/ reset-password/ dashboard/ characters/[id]/ share/[token]/ import/
    api/import-pdf/route.ts
    auth/callback/route.ts
    layout.tsx, page.tsx, globals.css
  components/
    AuthFrame.tsx, Portrait.tsx, ShareModal.tsx, Sheet.tsx
    sheet/  (TopStatStrip, LeftColumn, SkillsColumn, CombatStrip, TabPanel,
             ActionsTab, SpellsTab, InventoryTab, FeaturesTab, InfoTabs,
             DetailDrawer, ItemEditorModal, ItemManagerModal,
             ConditionPicker, ConditionEditorModal, ManageCharacterModal, …)
  lib/
    types.ts dnd.ts conditions.ts sample.ts items.ts
    backend.ts supabase.ts pdf.ts pdf-server.ts
  middleware.ts
supabase/
  schema.sql
tests/
  dnd.test.ts conditions.test.ts pdf.test.ts backend.test.ts schema.test.ts
  pdf-fixture.ts fixtures/…
public/
  sample-zuldrak.png
docs/screenshots/
```

### Notes on architecture

- `src/lib/backend.ts` is the single data adapter. It picks Supabase when valid `NEXT_PUBLIC_SUPABASE_*` values exist and local demo mode otherwise. UI components never talk to the database directly.
- In demo mode, the demo owner is `demo-owner` and data lives under `grimoire.demo.user.v1` and `grimoire.demo.characters.v1` in `localStorage`. Clear site data to reset the demo.
- `src/middleware.ts` protects `/dashboard`, `/characters/*`, and `/import` when Supabase is configured. In demo mode, client guards redirect unauthenticated visitors to `/login`.
- The sample portrait is a generated illustration at `public/sample-zuldrak.png`; portraits also support external URLs and fall back to initials if an image fails.

## Known limits

- The text-based PDF parser is heuristic and depends on readable labels; always check the Review & Fix form.
- Built-in condition rules are locked (custom conditions can be edited or removed). Reminder badges are hints; the table/DM resolves edge cases.
- A spell's "free cast" is a one-use toggle, not a long-rest use counter.
- The Warlock's Pact Weapon is a tracked flag with rules text, not full invocation automation.
- No OCR for scanned/image-only PDFs, no dark theme, no built-in dice roller, no table/party management — these are outside the current scope.
- Demo mode is local to one browser; use Supabase for real accounts and sharing across devices.
