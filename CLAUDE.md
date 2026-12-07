# CLAUDE.md: Test Market

Test Market helps Gen Z founders check their strategy against the market (course mission E1, "Strategy by enthusiasm"). A founder uploads one offer, runs a short sales experiment across several channels, and gets a report on who paid, through which channel, and at what cost per buyer. The success rule is locked before launch.

The build is split into three prompt files, run one per session, in order:
`01_PART_1_Foundation_and_Design.md` → `02_PART_2_Core_Market_Test.md` → `03_PART_3_Channels_Growth_Strategy.md`. `COMPETITORS.md` is reference for Part 3. `00_START_HERE.md` is the pack overview.

## Hard rules

- **The owner does not use the Terminal.** Run every command yourself. Never ask them to type commands.
- **Node.js is portable and lives in `.runtime/node`** (official LTS from nodejs.org, not installed system-wide, git-ignored). Every shell command must put it on the PATH first:
  `export PATH="$PWD/.runtime/node/bin:$PATH"` (run from the project root). If `.runtime/node` is missing, `Start Test Market.command` downloads it again.
- **No secrets in chat.** Never ask for keys or passwords in the chat. Put empty slots in `.env.local` (git-ignored) and document them in `.env.example`. Tell the owner which slot to fill.
- **No brand marks.** No real logos, brand names, game fonts, characters, trademarks, controller-button symbols, or emojis anywhere in the UI. Icons are inline SVG line icons (1.5px stroke, round caps) from `components/ui/Icon.tsx`.
- **No image or audio files.** All visuals are CSS, SVG or canvas. All sounds are synthesized with the Web Audio API.
- **Tokens only.** Colours, radii, type, motion and z-index come from `styles/tokens.css` (CSS) and its mirror `lib/tokens.ts` (JS/canvas/SVG). Nothing is hard-coded anywhere else. `tests/unit/tokens.test.ts` checks the two files match.
- **Two skins, one token set.**
  - *Cinematic skin*: founder app, partner portal, admin, auth pages, style guide. World background, HUD, sound.
  - *Calm skin*: public buyer pages (`app/(buyer)`). Same colours and type, no world, no sound, no HUD. Mobile-first, fast, trustworthy.
- **Business logic lives in `/server`**, never in components. Components call server actions or route handlers that call `/server`.
- **Likes are not evidence. Payments are.** Applause metrics never enter a verdict (Part 2).
- **Work in phases.** After each phase: run the app, open it in the preview, check 0 console errors and 0 server errors, screenshot, report in 2 short lines, commit, continue.

## Next.js 16.5 docs

This Next.js is newer than most training data. Read the bundled docs in `node_modules/next/dist/docs/` before using an API you are unsure of (`AGENTS.md`, written by `next dev`, says the same). Known differences used here: `proxy.ts` replaces `middleware.ts`; `params`, `searchParams`, `cookies()` and `headers()` are async; Turbopack is the default; `revalidateTag` needs a second argument.

## Stack

| Piece | Choice |
|---|---|
| Runtime | Node.js 26 LTS, portable in `.runtime/node` |
| Web | Next.js 16.5 (App Router, Turbopack) + React 19.3 + TypeScript 5.9 |
| DB | Prisma 6.19 + SQLite (`prisma/dev.db`). Postgres-compatible schema |
| Auth | Email + password, bcrypt (bcryptjs, cost 12), DB sessions, httpOnly cookie `tm_session` |
| Styling | Plain CSS: `styles/tokens.css`, `app/globals.css`, CSS Modules per component |
| Jobs | `Job` table + `worker/index.ts` (polling worker run with tsx) |
| Tests | Vitest (`tests/unit`) + Playwright (`tests/e2e`) |
| Validation | zod |

## Folder structure

```
app/              routes
  (cinematic)/    world + HUD layout: login, signup, home, app/*, partner/*, admin, style-guide
  (buyer)/        calm-skin public buyer pages
  api/            route handlers (health)
components/
  ui/             design system (23 components + Icon)
  world/          canvas world, scenes, overlays
  hud/            HUD (clock, stars, pills, mini-map)
  home/           home row, tiles, loading screen
  shell/          cinematic shell, providers, transitions, hosts
lib/              db, auth, tokens, sound, effects, events, prefs, demo data
server/           services (auth, preferences, jobs). Part 2 logic goes here
worker/           job runner
prisma/           schema, migrations, seed
scripts/          launch.mjs (one-click start)
styles/           tokens.css
tests/            unit/ and e2e/
```

## How to start the app

- **Owner:** double-click `Start Test Market.command`. It finds Node (downloads the portable copy if missing), installs packages if missing, runs migrations and the seed, builds if the code changed, starts the web server **and** the worker, and opens http://localhost:3000.
- **Dev:** `npm run dev:all` (same steps, dev server with hot reload). `npm run start:all` is what the .command runs (production build).
- Individual pieces: `npm run dev`, `npm run worker:dev`, `npm run db:setup`, `npm test`, `npm run test:e2e`, `npm run typecheck`.
- Demo logins use a local-only password generated by the launcher in `.env.local`.

## Environment

- `.env` (committed): non-secret defaults, `DATABASE_URL`, `APP_URL`.
- `.env.local` (git-ignored): secrets and overrides, empty slots. Documented in `.env.example`.
- Cookies get the `Secure` flag only when `APP_URL` starts with `https://` (Safari drops Secure cookies on http://localhost).

## Roles and routes

Roles: `FOUNDER`, `PARTNER`, `ADMIN` (table `UserRole`; one user can hold several). Sign-up creates a founder.

| Route | Who | What |
|---|---|---|
| `/` | anyone | redirects to the right home (or `/login`) |
| `/login`, `/signup` | signed out | cinematic auth pages |
| `/home` | FOUNDER | home row with 6 tiles |
| `/app` | FOUNDER | Command Center |
| `/app/offers` | FOUNDER | Offers |
| `/app/experiments` | FOUNDER | Launch |
| `/app/channels` | FOUNDER | Channels |
| `/app/reports` | FOUNDER | Reports |
| `/app/strategy` | FOUNDER | Strategy Lab |
| `/partner` | PARTNER | partner home row (3 tiles) |
| `/partner/requests`, `/partner/published`, `/partner/results` | PARTNER | partner sections |
| `/admin` | ADMIN | users, worker status, job queue |
| `/style-guide` | anyone | all components (also the **G** key) |
| `/o/[slug]` | public | buyer offer page, calm skin (demo slug `studystack`) |
| `/api/health` | public | app + DB + worker status JSON |

Protection: `proxy.ts` redirects signed-out visitors away from protected paths (cookie check only). The real check is `requireRole()` in each protected segment layout and in every server action / data access (`lib/auth/session.ts`). Wrong role → redirect to that user's own home.

## Design tokens (`styles/tokens.css` ↔ `lib/tokens.ts`)

- Colours: `--navy-900 #050B1A`, `--navy-800 #0B1E3F`, `--navy-600 #16315F`, `--cyan-400 #22D3EE` (main accent), `--cyan-200 #A5F3FC`, `--white #F5F9FF`, `--white-60`, `--white-30`, `--white-12`, `--success #39FF88` (success only), `--warning #FF5A6E` (warnings only).
- Sunset (backgrounds only, never UI): `--sunset-pink #FF5E8A`, `--sunset-orange #FF8A4C`, `--sunset-peach #FFC27A`, `--sunset-purple #7B3FA0`.
- Radii: `--radius-tile 24px`, `--radius-card 16px`, `--radius-input 12px`, `--radius-pill 999px`.
- Glass: `--glass-bg rgba(11,30,63,0.45)`, `--glass-blur blur(24px) saturate(140%)`, `--glass-border`, `--glass-highlight`, `--glass-shadow`, `--glass-blur-sm blur(12px)` (pills, buttons, inputs), fallback `--glass-solid rgba(11,30,63,0.92)` (also used in Lite mode).
- Type: Inter (next/font) 200/300/400/600. `--font-sans`, sizes `--text-*`, `--label-tracking 0.18em`.
- Motion: `--ease-out cubic-bezier(0.22,1,0.36,1)`, `--ease-in-out cubic-bezier(0.65,0,0.35,1)`, `--fast 150ms`, `--base 300ms`, `--slow 600ms`, `--cinematic 1200ms`, `--stagger 60ms` (section content stagger).
- Z-index scale: `--z-world`, `--z-backdrop`, `--z-overlay`, `--z-content`, `--z-zoom`, `--z-hud`, `--z-modal`, `--z-toast`, `--z-banner`, `--z-intro`, `--z-fps`.

## Components (`components/ui`, all on `/style-guide`)

1 Glass/Card · 2 Button (default, primary, danger, icon, loading) · 3 IconButton · 4 Tabs · 5 Toggle · 6 Slider (1–5) · 7 Input, Textarea, NumberInput/CurrencyInput, DateTimePicker · 8 Select, MultiSelect · 9 StatTile · 10 Meter · 11 Stepper · 12 PersonCard · 13 LineChart, BarChart, FunnelChart · 14 WhyChip · 15 FlipCard · 16 Banner (`showBanner`) · 17 Level-up toast (`levelUp`) · 18 Toasts (`toast`) · 19 Modal, ConfirmDialog · 20 StatusPill · 21 DataTable · 22 EmptyState · 23 Calm skin set: OfferCard, PriceBlock, TermsBox, CheckoutButton, Receipt (`components/ui/calm`). Also `LinkButton` (a Link styled as a Button).

Demo numbers for placeholder screens live in `lib/demo.ts` (one StudyStack experiment); number and money formatting in `lib/format.ts`. Section screens are in `components/sections` (founder.tsx, partner.tsx) inside `components/shell/SectionFrame.tsx`.

## Event and effect API (`lib/effects.ts`, client only)

All effects go through a typed event bus (`lib/events.ts`). Import from `@/lib/effects`:

| Call | Effect |
|---|---|
| `setCityLights(percent)` | World windows move gradually to `percent`% lit (0–100). Part 2: `min(100, buyers/minBuyers×100)`, floor 8 |
| `setStars(n)` | HUD evidence stars 0–5. On change: 3 white/cyan flashes, then fill/fade, `blip` sound |
| `setMiniMap(data)` | HUD radar: `{ offer: { label }, placements: [{ id, label, visitors, buyers, status }] }` |
| `showBanner(title, subtitle?, tone?)` | Cinematic band. tone: `success` / `warning` / `neutral`. Plays `chime` |
| `toast(message, kind?)` | kind: `info` / `success` / `warning`. Top-right, hides after 3s, aria-live |
| `levelUp(title, detail?)` | Level-up toast with particle burst and `arp` sound |
| `sound(name)` | `tick`, `select`, `whoosh`, `blip`, `chime`, `arp` (muted by default; respects user mute) |
| `setActiveExperiment(name)` | HUD top-left experiment name |

Also: `setWorldMode('sunset' | 'night')` is driven by the route automatically (sunset on home rows, Command Center, auth pages; night elsewhere). The API is also on `window.testMarket` (plus `world()` for the engine, `soundEngine` with play counts, and `renderSound(name)` which renders a sound offline and returns its peak and length) for console checks and tests.

## Sound (`lib/sound.ts`)

One AudioContext, created and resumed on the first pointer, key or touch gesture (`soundEngine.installUnlock()` in PrefsProvider; the loading-screen skip also unlocks). Muted by default, master volume 0.15, mute and volume saved per user. Every voice is synthesized: tick (high sine, throttled to 60ms), select (falling triangle plus noise click), whoosh (band-passed noise sweep with stereo pan), blip (two sines), chime (three rising notes into a ConvolverNode with a generated impulse response), arp (two-octave major arpeggio with reverb). Silent while the tab is hidden. Buyer pages never mount the sound engine.

## Keyboard

← → move the home row focus · Enter opens · Esc closes a modal first, otherwise goes home · G style guide · F FPS counter · Enter/Space/click skip the loading screen. Shortcuts are ignored while typing in a field.

## Data model (Part 1)

`User`, `UserRole`, `Session`, `UserPreference` (muted, volume, liteMode, dataMode, activeView), `Job` (queue), `WorkerHeartbeat`. Part 2 adds the market-test models.

## Job queue

`server/jobs/queue.ts`: `enqueue(type, payload, { runAt, dedupeKey, maxAttempts })`, `claimNext(workerId)` (atomic claim via conditional update), `complete`, `fail` (exponential backoff, then FAILED). Handlers registered in `server/jobs/handlers.ts`. The worker polls every 2s, writes a heartbeat every 10s. Part 2 adds publishing jobs.

## Decisions on unclear specs

- **Portable Node.** The owner chose not to install Node.js. The official LTS tarball (checksum-verified) lives in `.runtime/node`; the launcher re-downloads it if missing.
- **Prisma 6.19 (not 7/8).** Prisma's `latest` tag is a release candidate and 7 changes config/driver setup; 6.19 is stable and well known. Upgrade later as a contained change.
- **TypeScript 5.9 (not 7).** TS 7 is the new native compiler; Next.js type-checking relies on the classic JS API.
- **Home row lives at `/home`.** The spec puts Command Center at `/app`, so the founder home row needs its own route. `/` redirects there.
- **World + scenes.** The canvas world (sky, sun/moon, skylines, palms, cars, helicopter) is always mounted in `app/(cinematic)/layout.tsx`. Each tile's "big scene" is a full-screen SVG foreground layer (transparent sky) over the world, so the living city stays visible behind every section. Command Center's big scene is the world itself.
- **FLIP zoom** uses a full-screen overlay: the tile scene is scaled (transform) and clipped (`clip-path: inset`) from the tile rect to full screen in 700ms, then dissolves into the world + section backdrop while the sky crossfades to night.
- **Grain, vignette and light streak** are DOM overlays (generated noise texture, transform-only animation) above the scene backdrop, so they cover everything cheaply.
- **Loading screen** plays once per browser session, on the first cinematic page, including the login page. The server decides: `app/(cinematic)/layout.tsx` reads the session cookie `tm_intro` (no expiry, set by the loading screen on mount). `?intro=0` skips it: `proxy.ts` sets the cookie for that request and the response. No inline script (React 19 logs an error for script tags rendered on the client). `[data-intro="play"]` on the shell hides the page and HUD until the loader releases them.
- **Partner tiles reuse scenes:** Requests = neon street, Published = high-rise, Results = ocean.
- **Style guide is public** (no data on it), so it works from the login screen too.
- **Production mode for the one-click start** (fast, no compile pauses during zoom transitions). It rebuilds only when source files are newer than the last build; if the build fails it falls back to dev mode.
- **Contrast:** sections get a navy scrim over the world so text on glass stays ≥ 4.5:1 even over the sunset sky.
- **Data-mode pill (Demo/Live)** is a per-user preference. Placeholder screens show demo numbers in Demo and empty states in Live.
- **Telemetry off:** the launcher sets `NEXT_TELEMETRY_DISABLED=1` so the local app sends no usage data.
- **npm install scripts:** npm 11 blocks dependency install scripts unless approved; `package.json#allowScripts` approves Prisma and esbuild only.
- **npm audit:** the 4 "high" findings are in Prisma 6's CLI tooling (deepmerge-ts, effect), dev-only, not shipped to the browser or server runtime. They go away with a future Prisma upgrade.
- **Admin** gets a small page (users, worker heartbeat, queue counts) so roles and the worker can be checked.
- **Buyer offer page** route is `/o/[slug]`; Part 1 renders a static demo (`studystack`) in the calm skin.
- **Zoom lock:** one zoom at a time (`busyRef` in ShellContext), mirrored on `<html data-zoom="busy|idle">` so tests can wait for the end of a zoom. Browser Back into a home row also takes the lock while the scene shrinks into its tile.
- **Lite mode on `<html>` too** (`data-lite`), so portals (modals, toasts) also switch to solid navy. Lite turns off grain, parallax, cars and helicopter, light streaks, tile-scene animation and all backdrop blur.
- **FPS counter** (`components/shell/FpsCounter.tsx`, F key) measures real animation frames twice a second and shows the slowest frame; its loop only runs while visible.
- **End-to-end tests** run on an isolated production copy (`scripts/e2e-server.mjs`): port 3100, `prisma/e2e.db`, build folder `.next-e2e` (set through `NEXT_DIST_DIR`). Playwright uses its own headless Chromium. Next.js adds the `.next-e2e` type paths to `tsconfig.json` on build; they stay excluded. The isolated test password is generated by Playwright and is never stored in source.
- **Rebuild check** shared by the launcher and the e2e server: `scripts/build-check.mjs`.
- **Dev-only console noise:** React 19.3's dev build can log `Failed to execute 'measure' on 'Performance'` after a 404 or hot reload, and Fast Refresh can log a hook-dependency size warning after editing a deps array. Neither happens in the production build the owner runs.
