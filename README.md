# Test Market

Check your strategy against the market. Upload one offer, run a short sales experiment
across several channels, and see who paid, through which channel, and what each buyer cost.
The success rule is locked before launch. Likes are not evidence. Payments are.

## Start the app

Double-click **`Start Test Market.command`**. It:

1. uses the portable Node.js in `.runtime/node` (downloads it from nodejs.org once if missing),
2. installs packages on the first run,
3. updates the database and loads the demo accounts,
4. builds the app when the code changed,
5. starts the web server and the background worker,
6. opens http://localhost:3000.

Keep the window open while you use the app. Close it to stop.

## Local sign-in

Create a founder account from the sign-up screen. The project also seeds sample data for local development.
The local launcher creates a private password for sample profiles in `.env.local`; the password is never part of the repository.


## Keyboard

- Left and right arrows move along the home row, Enter opens a tile.
- Esc closes a dialog, otherwise goes back home with the reverse zoom.
- G opens the style guide. F shows the frame-rate counter.
- Enter, Space or a click skips the loading screen.

## Settings

Sound starts muted. Turn it on with the Sound pill in the HUD or in Settings.
Lite mode switches off grain, parallax, ambient life, light streaks and blur. It turns on
by itself when the computer asks for reduced motion.

## Private settings

`.env` holds safe defaults. Private values (API keys, tokens) go in `.env.local`, which is
never committed. `.env.example` explains every slot. Never paste keys into a chat.

## For developers

Every command needs the portable Node on the PATH first:

```bash
export PATH="$PWD/.runtime/node/bin:$PATH"
```

| Command | What it does |
|---|---|
| `npm run dev:all` | dev server with hot reload, plus the worker |
| `npm run start:all` | production build and start (what the .command runs) |
| `npm run typecheck` | TypeScript check |
| `npm test` | unit tests (Vitest) |
| `npm run test:e2e` | smoke test (Playwright) on an isolated copy: port 3100, `prisma/e2e.db`, `.next-e2e` |
| `npm run db:setup` | migrations and seed |

Project notes, rules and decisions live in `CLAUDE.md`.
