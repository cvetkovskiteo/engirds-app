# PART 1 of 3: Foundation and Design

You are the engineer starting **TEST MARKET**, a web app that helps Gen Z founders test their strategy against the market before and while they build. Part 2 adds the core product and Part 3 adds the channel integrations.

**This part builds:**
- the project, database and accounts;
- the full visual world, navigation, HUD, component library and sound;
- every screen as a styled placeholder with demo numbers.

**Build it so Parts 2 and 3 can plug in without restyling anything.**

---

## 0. How to work

- **I don't use the Terminal.** Run every command yourself. Never ask me to type commands.
- **Node.js:** if it's missing, stop and tell me in 2 short lines: open https://nodejs.org, download the LTS installer, run it, then tell you "done".
- **Order:** first create `CLAUDE.md` (section 11), then work through the phases in section 10.
- **After each phase:**
  1. Start the app and open it in the browser preview.
  2. Check that the console shows 0 errors and the server log shows 0 errors.
  3. Take a screenshot and compare it with the phase's checks.
  4. Tell me **2 short lines**: what works, and anything you changed.
  5. Continue straight away. Only stop if something is broken after 2 fix attempts.
- **Unclear spec:** pick the simplest option that keeps the look, note it in `CLAUDE.md`, and continue.
- **Secrets:** never ask me to paste keys into the chat. Create `.env.example` (documented) and `.env.local` (empty slots). Add `.env.local` to `.gitignore`.

---

## 1. Stack (use this unless something blocks it, then explain why)

- **Next.js** (current stable, App Router) with **TypeScript** and **npm**.
- **Prisma** with **SQLite** locally. The schema must stay Postgres-compatible, so we can move to hosted Postgres later by changing only the connection string.
- **Auth:** email and password with secure hashed passwords (argon2 or bcrypt) and httpOnly session cookies. Roles are `FOUNDER`, `PARTNER` and `ADMIN`. Keep it simple: no third-party login yet.
- **Styling:** plain CSS (CSS Modules plus a global tokens file). No UI kit, so the look stays unique.
- **Background jobs:** a small database-backed job queue processed by a separate `worker` script. Part 2 uses it for scheduled posting and retries.
- **Tests:** Vitest for logic and Playwright for end-to-end flows.
- **Git:** run `git init` and make a commit at the end of each phase, with clear messages.

**One-click start.** Create `Start Test Market.command` (macOS, executable). When I double-click it, it must:
1. go to the project folder;
2. install dependencies if they're missing;
3. run the migrations and the seed;
4. start the web server **and** the worker;
5. open http://localhost:3000.

Also add `npm run dev:all` for the same thing.

## 2. Folder structure

```
/app            routes (founder app, partner portal, public buyer pages, /style-guide)
/components     ui/ (design system), world/ (background), hud/, home/
/lib            db, auth, tokens, sound, effects, events
/server         services (Part 2 logic lives here, not in components)
/worker         job runner
/prisma         schema + seed
/tests          unit + e2e
```

## 3. Design system

**The look.** A 50/50 mix of a *modern console home screen* (thin, clean UI, big focus tiles, very smooth motion) and a *1980s Miami-style crime-game mood* (sunset skyline, palm trees, neon night, cinematic feel). Gen Z founders skip strategy because it feels slow and old-fashioned, so this app makes it feel like a game.

**Rules:**
- Use the general aesthetic only: **no real logos, brand names, game fonts, characters, trademarks or controller-button symbols, and no emojis.**
- Use clean inline SVG line icons (1.5px stroke, round caps).
- Draw all visuals with CSS, SVG or canvas. No image or audio files.

**Two skins built from the same tokens:**
- **Cinematic skin:** the founder app and the partner portal (everything below).
- **Calm skin:** **public buyer pages** (offer page, checkout return, order and delivery pages). These use the same colours and type but no world animation, no sound, no HUD. They must be mobile-first, load fast and look trustworthy, because a buyer is deciding whether to pay.

**Tokens.** Put them all in `styles/tokens.css` and mirror them in `lib/tokens.ts`. Nothing is hard-coded anywhere else.

Colours:
- `--navy-900 #050B1A`, `--navy-800 #0B1E3F`, `--navy-600 #16315F`
- `--cyan-400 #22D3EE` (main accent: glows, focus rings, buttons, meters, active states)
- `--cyan-200 #A5F3FC` (highlights, light streaks)
- `--white #F5F9FF`, `--white-60`, `--white-30`, `--white-12`
- Sunset sky, **backgrounds only, never UI**: `#FF5E8A` pink, `#FF8A4C` orange, `#FFC27A` peach, `#7B3FA0` purple, fading into navy at the top
- `--success #39FF88` (success only), `--warning #FF5A6E` (warnings only)

Shapes: tiles 24px radius, cards 16px, inputs 12px, buttons full pill.

Glass:
- `rgba(11,30,63,0.45)` background
- `backdrop-filter: blur(24px) saturate(140%)`
- 1px border in white at 12%, an inner top highlight, and a soft large shadow
- An `@supports` fallback that uses a solid `rgba(11,30,63,0.92)` panel

Type:
- Inter (via `next/font`) at weights 200, 300, 400 and 600.
- Headlines: 200–300, large, tight letter-spacing.
- Body: 400.
- Labels: uppercase, 11–12px, `letter-spacing: 0.18em`, `--white-60`.
- Big numbers: weight 200 with tabular figures.

Motion:
- `--ease-out cubic-bezier(0.22,1,0.36,1)`
- `--ease-in-out cubic-bezier(0.65,0,0.35,1)`
- `--fast 150ms`, `--base 300ms`, `--slow 600ms`, `--cinematic 1200ms`

## 4. Background world (cinematic skin, mounted once in the founder layout, never remounted)

**Layered canvas**, from back to front. Parallax with the mouse: back layers move about 2px, front layers about 18px, eased in rAF.
1. **Sky:** a gradient that drifts over about 30s.
2. **Sun glow** (sunset mode) or **moon haze** (night mode).
3. **Far skyline:** many small windows; a few blink slowly at random.
4. **Near skyline:** taller towers with cyan and pink neon roof edges, and blinking red lights on the tallest tops.
5. **Palms:** silhouettes on the left and right, swaying 1–2° over 6–8s, out of phase with each other.
6. **Ambient life:** car lights moving along a road at the bottom, and a helicopter light crossing the sky every 20–40s.
7. **Overlays:** subtle animated grain, a vignette, and a diagonal light streak every 15–25s.

**Performance:**
- Pre-render the static silhouettes to offscreen canvases; each frame, draw only what moves.
- Cap devicePixelRatio at 1.5.
- Pause when the tab is hidden.

**Modes:**
- **SUNSET** on the home row and the Command Center; **NEON NIGHT** in all other sections.
- The switch is a 1.2s interpolated crossfade of sky, neon and window lights.

**API:** `setCityLights(percent)` changes the windows gradually. In Part 2 it shows progress towards the buyer target, so the city lights up as real buyers arrive.

## 5. Loading screen, home row and transitions

**Loading screen (about 5s, first visit per session)**
- Skippable with Enter, Space or click; a click also unlocks audio.
- **Camera pan:** the world starts at about 1.6× on the left of the skyline, then pans right and zooms out to 1× (`--ease-in-out`).
- **Halfway:** "TEST MARKET" fades in (weight 200, `letter-spacing: 0.5em`, cyan glow), and a cyan light sweep passes over it once.
- A thin cyan loading bar with a percentage.
- **Bottom-left:** "TIP:" lines that rotate every 2s, one each on PESTEL, Five Forces, SWOT→TOWS, Rumelt, Mintzberg, Rogers, plus "Likes are not evidence. Payments are."
- **At the end:** no hard cut. The HUD fades in, the home row slides up, and the world stays.

**Home row: 6 large tiles**, each with an inline-SVG mini scene and a thin label underneath:

| Tile | Route | Mini scene | Alive on focus |
|---|---|---|---|
| Command Center | `/app` | Skyline at sunset | Windows blink |
| Offers | `/app/offers` | Neon street, shop signs as plain shapes | Signs flicker |
| Launch | `/app/experiments` | Two palms on a beach at dusk | Palms sway |
| Channels | `/app/channels` | High-rise with lit windows | Window patterns |
| Reports | `/app/reports` | Ocean with the setting sun | Water shimmers |
| Strategy Lab | `/app/strategy` | Night skyline with a light streak | The streak moves |

**Focused tile:**
- Scales to 1.15 with `--ease-out`; the others dim to about 60%.
- Shows a cyan ring and a soft cyan shadow.
- A diagonal shine sweep passes across it **once**.
- Its scene comes alive; only the focused tile animates.
- The full-screen background crossfades (600ms) to a big version of that tile's scene.
- Above the row: the section title (large, thin), a one-line description, and a glass pill button "Open".

**Navigation:**
- ← → move focus and slide the row; hover focuses; Enter or click opens.
- **Esc** closes a modal first, otherwise goes home.
- Browser Back works.

**Icon buttons:** Settings, Lite mode and Mute, above the row on the right.

**Transitions:**
- **Open a section:** FLIP-zoom the tile to full screen (700ms, `--ease-out`, whoosh sound). The scene becomes the section background, the sky crossfades to night, and the content fades in and slides up 16px with a 60ms stagger.
- **Back:** the reverse, into the same tile.
- **Tabs:** fade plus a 12px slide.
- **Modals:** the background blurs and darkens; the modal scales from 0.96 to 1. Focus is trapped inside and returns on close.
- **Toasts:** glass pills from the top-right that hide after 3s.

**Partner portal** (`/partner`): the same world and HUD, with a shorter row of 3 tiles: Requests, Published, Results.

## 6. HUD (founder and partner app, hidden on the loading screen and buyer pages)

**Top-left:** "TEST MARKET", the live time (HH:MM), and the **active experiment name** (Part 2).

**Top-right: 5 outline SVG "Evidence stars"**
- They show how much real evidence the active experiment has (the levels are defined in Part 2).
- `setStars(n)`: when the count changes, the stars flash white/cyan 3 times, then the star fills in or fades out, and the blip sound plays.
- Next to the stars: pills for the **Founder / Partner** view (only if the account has both roles), **Demo / Live** data mode (clearly visible), and **Mute**.

**Bottom-left: mini-map (about 140px)**
- A glass frame with a cyan rim, a navy disc, a subtle grid and a **slowly rotating radar sweep**.
- The offer is the bright centre dot; each placement is a dot around it.
- Dot size = unique visitors; a green ring = has buyers; red = failed or declined.
- Click it to expand into a large modal map.
- `setMiniMap(data)`.

## 7. Component library (React components in `/components/ui`, all shown at `/style-guide` and on the **G** key)

1. **Glass panel / card**
2. **Pill button**
   - Hover or focus: cyan border, glow, lifts 2px, tick sound.
   - Pressed: scales to 0.97.
   - Variants: default, primary (cyan-tinted), danger (soft red), with icon, loading.
3. **Icon button** (round glass)
4. **Tabs**, with a sliding underline
5. **Toggle**
6. **Slider 1–5** with a value bubble that pops
7. **Input, textarea, number/currency input, date-time picker** (glass)
8. **Dropdown and multi-select** (keyboard-usable)
9. **Stat tile**: counts up on appear, with a label, a sparkline, and an "unavailable" state
10. **Circular meter**
11. **Progress stepper** (5 steps)
12. **Person card**, game-character style (initials avatar, role, level badge, XP shimmer). Used for founders, partners and buyer segments.
13. **Line chart**, bar chart and funnel chart (neon, drawn on appear)
14. **"Why this works" chip** that expands into 2 sentences, with a source line
15. **Flip card** (3D, 600ms, cyan sweep on the back)
16. **Cinematic banner** `showBanner(title, subtitle, tone)`, used for "TARGET MET", "TARGET MISSED" and "INSUFFICIENT REACH"
    - A glass band slides in from the left, a cyan sweep passes through, then the big letter-spaced title and subtitle appear.
    - It holds 2.5s, slides out right, and the chime plays.
17. **Level-up toast** with a cyan particle burst and the arpeggio
18. **Toasts**: info, success, warning
19. **Modal / confirm dialog**
20. **Status pill**: pending, scheduled, published, declined, failed, canceled, uncertain, prepared
21. **Data table**: sortable, empty state, keyboard rows
22. **Empty state**: a line icon, one sentence and one action
23. **Calm-skin set** for buyer pages: offer card, price block, terms box, checkout button, receipt

## 8. Sound (Web Audio API, cinematic skin only)

- **One AudioContext**, unlocked on the first gesture.
- Starts **muted**. The mute setting is saved per user.
- Master volume is about 0.15.

| Name | Used for | Sound |
|---|---|---|
| `tick` | hover / focus | very soft, short, high (throttled to once per 60ms) |
| `select` | open / confirm | deeper soft click |
| `whoosh` | zoom | airy filtered-noise sweep |
| `blip` | stars change | two quick light blips |
| `chime` | banner | rising 3 notes with a ConvolverNode reverb |
| `arp` | level up | quick sparkly arpeggio |

## 9. Performance and accessibility

- **60fps** on a normal laptop: animate only transform and opacity, use rAF for canvas, pause when hidden.
- **Lite mode:** turns off grain, parallax, ambient life, light streaks and heavy blur (glass becomes solid navy). It is saved per user and in localStorage.
- **Reduced motion:** `prefers-reduced-motion` turns Lite mode on automatically and replaces big motion with fades.
- **Contrast:** at least 4.5:1 for text on glass (projector-readable).
- **Keyboard:** full keyboard navigation and visible cyan `:focus-visible` rings.
- **ARIA:** roles on every interactive component, and `aria-live` for toasts.
- **FPS counter:** hidden, on the **F** key.

## 10. Phases and checks

**Phase 1: project setup**
- Next.js, Prisma, SQLite, auth and roles, the seed, `Start Test Market.command`, the worker stub, `.env.example`, git.
- Check: I can sign up as a founder and log in. A seeded partner account and a seeded admin account exist.

**Phase 2: tokens and world**
- All 7 world layers, parallax, and the mode crossfade. `setCityLights` works.

**Phase 3: loading screen and home row**
- Camera pan, skip, no hard cut.
- 6 tiles with mini scenes, all focus effects, keyboard and mouse.

**Phase 4: zoom, sections and HUD**
- The FLIP zoom works in both directions, and Esc and Back work.
- The HUD works: time, stars, mini-map, the mode pills.
- Placeholder screens exist, filled with components and demo numbers.
- The partner portal has its 3-tile row.

**Phase 5: components**
- All 23 components work at `/style-guide`, with buttons that trigger the banner, level-up, toasts and stars.

**Phase 6: sound, Lite mode and polish**
- All sounds work, Lite mode and reduced motion work, and the FPS counter shows about 60.
- One Playwright smoke test: log in → home → open each section → back.

## 11. `CLAUDE.md` (create first, keep updated in every part)

It holds:
- the hard rules (no brand marks or emojis, tokens only, the two skins, no secrets in chat, I don't use the Terminal);
- the stack, the folder structure, and how to start the app;
- the token names and the component list;
- the roles, the routes, and the event and effect API (`setCityLights`, `setStars`, `setMiniMap`, `showBanner`, `toast`, `levelUp`, `sound`);
- every decision you made on unclear specs.

## Definition of done for Part 1

- [ ] Double-clicking `Start Test Market.command` opens the app, with 0 console and server errors.
- [ ] Founder, partner and admin logins work; roles protect their routes.
- [ ] Loading → home → zoom into each section → back is smooth.
- [ ] HUD, all 23 components, sound, Lite mode, reduced motion and keyboard use all work.
- [ ] The buyer-page calm skin exists (shown on the style guide).
- [ ] The smoke test passes, git is committed, and `CLAUDE.md` is written.

End with a summary of 5 lines or fewer and tell me to start a new session for Part 2.
