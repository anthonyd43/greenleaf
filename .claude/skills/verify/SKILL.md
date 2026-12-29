---
name: verify
description: Launch Greenleaf (the household utility bill-splitting Next.js web app) against a throwaway local database with invented data and a test sign-in, drive its web UI the way a housemate would, and capture proof. Use to confirm a change works in the real app, to reproduce a UI bug, or whenever asked to run, check, demo or screenshot Greenleaf. Never drives the real database.
---

# Verify Greenleaf

Greenleaf is a Next.js 16 web app (App Router, server actions, Drizzle + Postgres, Auth.js Google sign-in). The only user surface is the web UI. This skill starts a private copy of the app, signs in as an invented housemate, and tells you how to drive it and what to keep as proof.

Everything goes through one helper. From the repo root:

```bash
V=.claude/skills/verify/bin/greenleaf-verify
```

Feature recipes live in [`features/README.md`](features/README.md). Read that index, then the file for the feature you are proving.

## Hard rules

- **Never run `npm run dev` to verify.** It reads `.env.local`, which points at the real hosted database with the household's real bills. The same goes for `npm run seed`, `db:push`, `import:sheet`, `backfill:usage` and `freeze:imported`.
- Drive only an instance that `$V doctor` calls `DRIVABLE`. Port 3000 is the user's own dev server. Do not drive it, stop it, or reuse its tab.
- Use `http://127.0.0.1:<port>`, never `http://localhost:<port>`. Browser cookies ignore the port, so `localhost` would share (and overwrite) the user's real sign-in cookie for `localhost:3000`.
- This skill is committed. Everything else under `.claude/` is gitignored and stays on the machine: the evidence in `.claude/verify-evidence/`, `.claude/launch.json`, and worktrees. Never commit evidence.

## Launch

1. Create the database and data (about 5 seconds; safe to repeat):

   ```bash
   $V up
   ```

   This starts a private Postgres 16 on `127.0.0.1:54330` (data in `~/.cache/greenleaf-verify/pgdata`), creates the database `greenleaf_verify_main`, pushes the schema from the checkout with `drizzle-kit push`, and seeds it when empty. It works from nothing: no Docker, no `.env.local`.

2. Start the app on port 3210. In the Claude desktop app use the launch configuration, so the page opens in the browser pane:

   ```
   preview_start  name: greenleaf-verify
   ```

   Anywhere else, run it as a background command you can stop later: `$V serve`.

   The configuration is in `.claude/launch.json`. If it is missing, add this entry to `configurations`:

   ```json
   { "name": "greenleaf-verify", "runtimeExecutable": "bash",
     "runtimeArgs": [".claude/skills/verify/bin/greenleaf-verify", "serve"],
     "port": 3210, "url": "http://127.0.0.1:3210" }
   ```

3. Wait until it is usable. The log line `✓ Ready` only means the process is up. Ready means this prints `DRIVABLE http://127.0.0.1:3210`:

   ```bash
   $V doctor
   ```

4. Sign the browser in (see Drive).

`serve` sets `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` and `AUTH_TRUST_HOST` in the process environment. Next still prints `Environments: .env.local`, but process variables win; `doctor` proves it by finding the invented housemate on the signed-in Settings page.

`serve` also clears the environment markers that tell Next an AI agent started it. With them set, `next dev` writes an `AGENTS.md` into the checkout. A run must leave `git status` as it found it; if an untracked `AGENTS.md` holding only the `nextjs-agent-rules` block appears, a dev server started outside `serve` made it.

### Seeded baseline

`up` on an empty database, `up --reseed`, and `reset` all produce the same state, anchored to the current month so "days left" and the open cycle never go stale.

| What | Seeded value |
| --- | --- |
| Housemates | Maya Okafor (the default viewer, `maya@example.test`), Jonah Reyes, Priya Nair, Leo Martins (no Venmo username) |
| Utilities | Electricity, Water, Gas (split by days home); Internet (fixed $70.00 monthly), Garbage (split evenly); Maya's Charging and Leo's Charging (personal, taken out of Electricity) |
| Cycles | 7 months ending this month, numbered 12 to 18: five settled, last month finalized, this month open |
| Last month's payments | Maya unpaid, Jonah paid, Priya requested, Leo unpaid |
| This month | 7 confirmed bills, household total $431.45, Maya's share $132.70 |
| Absences | Jonah 12th to 16th and Leo 20th to 26th this month; Jonah 10th to 13th last month; Priya 3rd to 14th four months ago |

Set `VERIFY_MONTH=2026-12` before `up --reseed` or `reset` to pin the open cycle's month (observed with `2027-02`). The feature recipes record December 2026 numbers; shares that depend on days home change with the month's length.

### When this checkout already has a dev server

Next 16 allows one `next dev` per checkout (it holds `.next/dev/lock`). If the user's `npm run dev` is running here, `$V serve` refuses and names the pid. It is not yours to stop. Use one of:

- `$V serve --prod`: builds, then runs `next start`. Observed running beside a dev server of the same checkout. About 15 seconds; no hot reload, so restart it after a code change.
- Verify a different checkout (next section).

### Verifying a worktree or two instances at once

By default the helper runs the checkout it lives in. A worktree cut before this skill was committed has no copy; verify it by running the helper from a checkout that has one and pointing it there. Two instances at once, from one checkout or two, each need their own name and port; the name gets its own database, so two branches with different schemas never share one.

```bash
VERIFY_APP_DIR=/path/to/worktree VERIFY_NAME=feature VERIFY_APP_PORT=3211 $V up
VERIFY_APP_DIR=/path/to/worktree VERIFY_NAME=feature VERIFY_APP_PORT=3211 $V serve
VERIFY_APP_DIR=/path/to/worktree VERIFY_NAME=feature VERIFY_APP_PORT=3211 $V doctor
```

Pass the same variables to every later command for that instance (a worktree with its own copy of the skill needs only `VERIFY_NAME` and `VERIFY_APP_PORT`). The worktree needs its own `node_modules` (`npm ci` there first). The schema is pushed from that checkout, so a branch with schema changes gets them.

## Doctor

```bash
$V doctor
```

Read-only. Run it before driving and again whenever something looks off. It exits non-zero and prints `NOT DRIVABLE` unless all of these hold:

- the harness Postgres is up and the instance's database is seeded;
- something listens on the app port, and that process descends from this instance's `serve` (so the port is ours, not a stranger's);
- the app runs from the expected checkout (it also prints the git revision and the count of uncommitted files, so you know which build you are proving);
- `/signin` answers 200;
- the signed-in Settings page shows `maya@example.test`, which is only true if the app reads the verification database with the harness secret.

If the last check fails, stop. The app may be pointed at real data.

## Drive

Drive the UI in a browser. In the Claude desktop app that is the browser pane (`mcp__Claude_Browser__*`); `preview_start` already opened a tab on the app. Claude in Chrome works the same way.

**Sign in.** Google sign-in cannot be automated, so the harness mints a real Auth.js session cookie for an invented housemate, valid only with this harness's secret.

1. Open any page of the instance (signed out, it lands on `/signin`).
2. Run `$V cookie --js` and execute the one line it prints in that tab (`javascript_tool`). Do not paste the value into replies or files.
3. Navigate to `http://127.0.0.1:3210/`. The heading reads `December 2026` (the open cycle) and the sidebar shows `Maya Okafor`.

`$V cookie --js --as jonah@example.test` signs in as another housemate. To see a page signed out, use a fresh tab before step 2 or delete the `authjs.session-token` cookie.

**Set the width.** The layout changes at 841px: below it the sidebar becomes a top bar and a floating tab bar, the Add a bill form becomes a sheet, and the Splits table becomes one disclosure per housemate. The browser pane can open narrower than that. The feature recipes were recorded at 1280px, so call `resize_window` with width 1280 and height 900 before driving, and `resize_window` with preset `desktop` when you finish.

**Find things by accessible name, not position.** `find` the name, click the returned ref, then read the result with `get_page_text` or `read_page`. Every control used in the feature recipes has a stable role and name, for example link `Add bill`, button `Finalize December`, button `Mark paid: Jonah`, button `Wednesday, December 2`. `find` and `read_page` also return controls hidden at the current width, and refs go stale after a navigation or a save; `features/README.md` says how to handle both.

**Routes**

| Route | Screen |
| --- | --- |
| `/` | Overview: your share, the utility trends chart, bills this cycle |
| `/bills`, `/bills?add=1` | Bills of the open cycle, with the Add a bill form (beside the list at desktop width; `?add=1` opens it as a sheet when narrow) |
| `/bills/<id>` | Edit one bill and see how it splits |
| `/cycles` | Cycles that need settling, the current cycle, settled cycles; start the next cycle when none is open |
| `/cycles/<id>` | One cycle: splits, finalize, settle up, reopen |
| `/absences` | Calendar of days away, days home, trips |
| `/settings` | Housemates, utilities, account and sign out |
| `/signin` | Google sign-in (reachable signed out) |

Cycle and bill ids are database ids, not cycle numbers (the open cycle is cycle #18 at `/cycles/7`). Every seed restarts ids, so at baseline the open cycle is `/cycles/7`, last month is `/cycles/6`, and this month's bills are `/bills/43` to `/bills/49`. Rows you create get new ids; follow links for those.

**Timing.** In dev mode the first visit to each route compiles for one to three seconds, and a server action re-renders the page after it returns. Wait for the expected text (a status line, a changed total), not a fixed sleep, and re-read once before concluding a click did nothing.

**No browser tool?** `get`, `shot` and `sql` can still read state, but they cannot click. Say that the journey could not be driven. Do not call server actions or write rows directly and report it as a user path.

## Evidence

Start a folder for the run. It prints the path and writes `meta.txt` (revision, uncommitted file count, URL, database):

```bash
D=$($V evidence add-bill)
```

Capture the state before the action, the action, and the state after it:

```bash
$V shot /bills -o "$D/01-before.png"                 # full-page PNG, signed in
$V sql "select count(*) from bills where cycle_id = 7" > "$D/01-before.csv"
# ...drive the UI in the browser; take a browser screenshot of the filled form and of the result...
$V shot /bills -o "$D/02-after.png"
$V get /cycles/7 -o "$D/02-after-cycle.html"        # a second, read-only view of the same data
$V sql "select id, amount_cents, notes from bills order by id desc limit 1" > "$D/02-after.csv"
$V logs 120 > "$D/server.log"
```

Then write `$D/steps.md`: each action you took (the control's name), what the page showed next (quote the text), and which file proves it.

Proof standards:

- Exercise the real user path: clicks and typing in the browser. Not `curl` to an action, not a direct insert, not a test-only endpoint.
- Capture the action and the resulting state, not only the final screen.
- Verify the side effect with `$V sql` alongside what is visible, and confirm it from a second screen (a bill added on `/bills` also changes `/` and `/cycles/<id>`).
- A map entry lists several entry points for a reason. Proving one does not prove the others; name the ones you skipped.
- The app follows the system's light or dark setting. `shot` renders light unless you pass `--scheme dark`, so a picture does not depend on the machine; capture both when the change touches colour.
- `shot` opens a fresh headless Chrome and shows saved state only. Unsaved form input and transient messages exist only in your browser tab; screenshot those there. Browser-pane screenshots stay in the conversation and are not written to disk.
- In `shot` images from dev mode, the round `N` badge at the bottom left is Next's dev indicator, not part of the app; at desktop width it covers the avatar of the sidebar's `Account and sign out` link. In narrow full-page shots the floating navigation bar is drawn once, 900px down, over whatever row is there.

What this harness does not exercise, so never report it as verified:

- Real Google sign-in and the allowlist check at sign-in. The cookie skips them.
- The real database, production data shapes (imported cycles), and the Vercel deployment.
- Venmo itself. Request links can be read and their `href` checked; do not open them.
- A real phone. `shot --width 390` shows the narrow layout only.

## Cleanup

Run this after every run, including failed ones:

1. Stop the app you started: `preview_stop` with the server id that `preview_start` returned, or stop the background `$V serve` command.
2. `$V down`

`down` kills only the listener that descends from this instance's `serve` process, never by name, and leaves any other process on the port alone. It stops the harness Postgres unless another verify instance is still running. The seeded database stays for a fast next start; `$V down --purge` also drops the instance's database and state. Run `$V reset` instead when you only need the baseline data back between journeys.

Evidence is never removed: it stays in `.claude/verify-evidence/<timestamp>-<slug>/`. After cleanup, `ls` that folder to confirm, and check that `git status` shows nothing the run added.

## Helpers

All commands are subcommands of the executable `.claude/skills/verify/bin/greenleaf-verify` (`$V`). `$V help` prints this list.

| Command | What it does |
| --- | --- |
| `$V up [--reseed]` | Start Postgres, create and migrate the database, seed it when empty (or always with `--reseed`) |
| `$V serve [--prod]` | Run the app in the foreground on the verify port with the verification environment; refuses a port or checkout already in use |
| `$V doctor` | Read-only health check; prints `DRIVABLE <url>` or `NOT DRIVABLE` |
| `$V cookie [--js] [--as EMAIL]` | Test session cookie for a seeded housemate; `--js` prints a line to run in the page |
| `$V get PATH [--as EMAIL] [-o FILE]` | Fetch a signed-in page's HTML |
| `$V shot PATH -o FILE.png [--as EMAIL] [--width N] [--scheme light\|dark]` | Full-page screenshot of a signed-in page, through headless Chrome; light unless `--scheme dark` |
| `$V sql 'QUERY'` | Run SQL on the verification database, CSV out |
| `$V logs [N]` | Last N lines of this instance's server log |
| `$V evidence SLUG` | Create and print a timestamped evidence folder |
| `$V reset` | Wipe and reseed the instance's database |
| `$V down [--purge]` | Stop what the harness started |
| `$V status` | Paths, ports and URLs for the instance |

Supporting files: `lib/seed.ts` (the invented data; it refuses any database that is not a local `greenleaf_verify_*` one) and `lib/shot.mjs` (the screenshot driver; it refuses any URL that is not `http://127.0.0.1`). The seed imports the checkout's own schema and split engine, so a schema change that adds a required column needs a matching edit in `lib/seed.ts`.

Environment: `VERIFY_APP_DIR`, `VERIFY_NAME`, `VERIFY_APP_PORT`, `VERIFY_PG_PORT`, `VERIFY_MONTH`, `VERIFY_CHROME`, `GREENLEAF_VERIFY_HOME`. Requirements: Postgres 16 command-line tools (`brew install postgresql@16`), Node 22 or later, Google Chrome for `shot`, and `npm ci` done in the checkout.

## What has been proven about this skill

Run end to end on 2026-12-28 on this Mac (macOS, Homebrew Postgres 16.14, Node 24, Next 16.4.6) at revision `7b1795a`: launch from nothing, doctor, the add-a-bill journey, evidence, cleanup, evidence still present. Also observed: a second instance from a temporary worktree, `serve --prod` beside a dev server of the same checkout, the refusal to start a second dev server, and `VERIFY_MONTH`.

Re-driven on 2026-12-28 at revision `114d757`, after the Leaf redesign: all five feature files at 1280px in the browser pane, and `shot` in both colour schemes. Later that day Overview lost its `Needs attention` and `Household spending` cards; only the lines that named them were re-read.

Not run: the feature recipes in the narrow layout, any other machine or operating system, driving through Claude in Chrome, and the steps marked `(unproven)` in the feature files. Keep the map current with `/maintain-verification-skill`.
