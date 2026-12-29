# Greenleaf verification map

This directory is the maintained source for verifying the user-facing behavior of Greenleaf. Read this index before driving the app, then use the matching feature file as the recipe. Launch, sign-in, evidence and cleanup are in [`../SKILL.md`](../SKILL.md).

## Baseline preconditions

- `V=.claude/skills/verify/bin/greenleaf-verify`, run from the repo root.
- `$V up` has run and the app is serving at `http://127.0.0.1:3210`.
- `$V doctor` prints `DRIVABLE http://127.0.0.1:3210`.
- The browser tab is signed in as Maya (`$V cookie --js`, run in the page): `/` shows the heading `December 2026` and the sidebar shows `Maya Okafor`.
- The browser tab is at desktop width, 841px or more. The recipes were recorded at 1280px (`resize_window` to 1280 by 900); put the width back when you finish.
- The data is the seeded baseline described in `../SKILL.md`. Run `$V reset` to get back to it.
- Never drive an instance that `doctor` did not call drivable, and never the app on port 3000.

The recipes were recorded with the baseline seeded on 2026-12-28, so they say `December` (the open cycle) and `November` (last month). The seed follows the calendar, which changes two things in a later month:

- Month names: read "December" as the current month and "November" as the month before it.
- Amounts that depend on days home (shares, dues, collected): they move with the length of the month. Bill amounts, household totals (`$431.45` open, `$418.90` last month), ids and routes do not.

For an exact replay of the recorded numbers, pin the month: `VERIFY_MONTH=2026-12 $V up --reseed`. Otherwise read the expected share on the page before the action and assert the change.

## Driving conventions

- Browser steps name a control by role and accessible name. `find` that name, click the returned ref, then read the page.
- A control's accessible name can be longer than its visible text: the link shown as `Settle up` is named `Settle up November`. The recipes give the accessible name and add the visible text where it differs.
- `find` and `read_page` also return controls that are hidden at the current width (the phone top bar, the tab bar, the phone `Add bill` button). When a name matches twice, pick by region, `href` or `type`.
- Refs do not survive a navigation or a save that re-renders the page. `find` again after each.
- Type into text fields by clicking them and typing. Set date fields and selects with `form_input`.
- Terminal steps are literal `$V` commands.
- After a click that saves, wait for the named result text before reading. First visits to a route compile for a few seconds in dev mode.
- Each recipe starts from the baseline and ends with `$V reset` if it changed data. Do not remove evidence.

## Proof and skip reporting

- Capture the state before, the action, and the state after: `$V shot` for saved state, a browser screenshot for form input and transient messages, `$V sql` for the stored rows.
- Confirm every change from a second screen, as each recipe's `Proof` step says.
- Record the sub-feature ID and the entry point used in `steps.md` in the evidence folder.
- A step marked `(unproven)` was mapped from the page but has not been driven yet. Drive it before relying on it, then update the step with what you saw.
- Report an unreachable path with the control you looked for and what was on the page instead. Do not report a skipped entry point as verified through a different one.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with greenleaf-verify` starts with `Preconditions:` and uses labeled bullets that pair each user action with the control or command and the observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Add and manage bills](./bills.md) covers adding a bill from each entry point, editing, deleting, and how the totals follow.
- [Review and finalize a cycle](./cycle-finalize.md) covers the live splits, finalizing, reopening, and starting the next cycle.
- [Settle up](./settle-up.md) covers marking dues paid, undoing, and the Venmo request links on a finalized cycle.
- [Absences](./absences.md) covers logging days away on the calendar, the days-home tally, and trips.
- [Household settings](./settings.md) covers housemate details, inviting and removing housemates, utilities, and sign out.

Not mapped yet: the `Utility trends` chart on Overview (its utility buttons, hover readout and `Cycles shown` slider), the sign-in page and its error states, the narrow (phone) layout below 841px, the dark colour scheme beyond `shot --scheme dark`, and the paused state of inviting and removing housemates that exists only with imported cycles.
