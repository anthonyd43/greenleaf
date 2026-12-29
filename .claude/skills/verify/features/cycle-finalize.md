# Review and finalize a cycle

A cycle is one calendar month of bills. While it is open, the splits are a live estimate. Finalizing freezes the amounts and creates what each housemate owes; reopening undoes that. When no cycle is open, a housemate starts the next one.

## Sub-features

- `cycle-review` shows the live splits and a readiness checklist for the open cycle.
- `cycle-finalize` freezes the amounts and creates each housemate's dues.
- `cycle-reopen` returns a finalized cycle to open after a confirmation, clearing payment marks.
- `cycle-start` starts the next cycle when none is open.
- `cycle-list` groups cycles into needs settling, current, and settled.

## How to get to it (user POV)

- On Overview (`/`), choose `Review` beside `December is ready to finalize` under `Needs attention`.
- On Overview, choose `View splits` under `Bills this cycle`.
- On Bills (`/bills`), choose `View splits` under the bill list.
- On Cycles (`/cycles`), choose the open cycle's name or `Review & finalize` in the `Current cycle` card.
- On any page, choose the open cycle's card at the bottom of the sidebar.
- On Cycles or Overview, with no open cycle, use the `Start cycle` form at the top.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/cycles/7` is `December 2026`, with 7 confirmed bills and a button `Finalize December`.
- `$V sql "select status from bill_cycles where id = 7"` returns `open`, and `$V sql "select count(*) from payments where cycle_id = 7"` returns `0`.

- **Entry links.** On `/`, the region `Needs attention` has a link `Review December` (shown as `Review`). On `/cycles`, the region `Current cycle` has a link `Review & finalize`. Both have the `href` `/cycles/7`. Proven 2026-12-28 by reading the `href`; the clicks are (unproven).
- **Open the review.** Open `/cycles/7`. It shows the heading `December 2026`, the text `Cycle #18 · live estimate · recalculates as bills and absences change`, `Household total` `$431.45`, and `Your share` `$132.70`. Proven 2026-12-28.
- **Read the splits.** In the region `Splits` the tag reads `Live estimate`. The table's header shows days home (`Maya (you) 31 d`, `Jonah 26 d`, `Priya 31 d`, `Leo 24 d`) and the `Total` row reads `$431.45 · $132.70 · $89.17 · $101.10 · $108.54`. Electricity shows `shared $128.45 after charging`. Proven 2026-12-28.
- **Read the checklist.** Under the heading `Ready to finalize?` the count reads `3 of 3` and the items are `7 bills confirmed`, `Usage periods set` (`Every usage bill has a usage period`) and `Absences logged` (`Jonah 5 days, Leo 7 days ·` with a link `Absences`). Proven 2026-12-28.
- **Finalize.** Click the button `Finalize December`. The text reads `Cycle #18 · amounts frozen`, the Splits tag reads `Frozen`, a region `Settle up` appears with `of $431.51` beside the collected amount, and Jonah's and Priya's rows carry the links `Request from Jonah` and `Request from Priya`. Proven 2026-12-28.
- **Stored dues.** Run `$V sql "select housemate_id, amount_due_cents, paid, venmo_requested from payments where cycle_id = 7 order by housemate_id"`. Four rows: `13270`, `8917`, `10110`, `10854`, all `f,f`.
- **Cycle list after finalizing.** Open `/cycles`. There is no region `Current cycle`. A region `December 2026, needs settling` reads `0 of 4 housemates paid · requests not sent yet`, and the heading `Start January 2027` sits above a form with the textbox `Cycle year` and the button `Start cycle`. Proven 2026-12-28.
- **Overview after finalizing.** Open `/`. The heading `Start January 2027` is shown, and the region `Needs attention` reads `December has $431.51 uncollected` and `0 of 4 paid · 4 unpaid` with a link `Settle up December`. Proven 2026-12-28.
- **Reopen.** On `/cycles/7`, in the region `Reopen cycle`, click the button `Reopen December`. An alert dialog asks `Reopen December 2026?` with buttons `Keep it` and `Yes, reopen`. Click `Yes, reopen`. The text reads `Cycle #18 · live estimate · recalculates as bills and absences change`, the Splits tag reads `Live estimate`, and the button `Finalize December` is back. Proven 2026-12-28.
- **Reopen clears payments.** After reopening, `$V sql "select count(*) from payments where cycle_id = 7"` returns `0` and `$V sql "select status from bill_cycles where id = 7"` returns `open`. Proven 2026-12-28.
- **Keep it.** In the reopen dialog, click `Keep it`. The dialog closes and the cycle stays finalized. (unproven)
- **Not yet.** Beside `Finalize December` there is a link `Not yet` whose `href` is `/cycles`. Proven 2026-12-28 by reading the `href`.
- **Start the next cycle.** With December finalized, on `/cycles` the form under `Start January 2027` shows the next month and year. Click `Start cycle`. A new open cycle appears, and Internet's fixed `$70.00` bill is added automatically. (unproven)
- **Proof.** Run `$V shot /cycles/7 -o "$D/cycle-finalized.png"` and `$V shot /cycles -o "$D/cycles-list.png"` after finalizing, plus the `payments` query above. Overview (`$V shot / -o "$D/overview.png"`) then shows the December dues under `Needs attention`.

## Gotchas

- The button name carries the month: `Finalize December`, `Reopen December`. Find by `Finalize` or `Reopen` if the seed month differs.
- Every cycle page lists all four stage names (`Open`, `Finalized`, `Requested`, `Settled`) in its stage tracker, so finding the word `Finalized` proves nothing. Assert `amounts frozen`, the `Frozen` tag and the region `Settle up` instead.
- The checklist is not a named region. Find its heading: `Ready to finalize?` when every item passes. What it shows when an item fails has not been observed.
- The dues total (`$431.51`) is a few cents above the household total (`$431.45`). Shares are rounded up per bill on purpose. Do not report this as a mismatch.
- After finalizing December there is no open cycle: the `Current cycle` region is gone and Overview and Cycles offer `Start January 2027`. Recipes that assume an open cycle do not apply until you reopen it or run `$V reset`.
- Reopening clears every paid and requested mark for that cycle. Never reopen `/cycles/6` in the middle of a settle-up proof.
- `/cycles/<id>` uses the database id. Cycle #18 is `/cycles/7`.
- Below 841px wide the Splits table becomes one disclosure per housemate. These steps were recorded at 1280px; see the width note in `../SKILL.md`.
- Starting a cycle is not undone by reopening. Run `$V reset` afterwards.
