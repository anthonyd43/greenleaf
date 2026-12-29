# Review and finalize a cycle

A cycle is one calendar month of bills. While it is open, the splits are a live estimate. Finalizing freezes the amounts and creates what each housemate owes; reopening undoes that. When no cycle is open, a housemate starts the next one.

## Sub-features

- `cycle-review` shows the live splits and a readiness checklist for the open cycle.
- `cycle-finalize` freezes the amounts and creates each housemate's dues.
- `cycle-reopen` returns a finalized cycle to open after a confirmation, clearing payment marks.
- `cycle-start` starts the next cycle when none is open.
- `cycle-list` groups cycles into open, needs settling, and settled.

## How to get to it (user POV)

- On Overview (`/`), choose `Review & finalize` in the share card.
- On Overview, choose `View splits` under `Bills this cycle`.
- On Bills (`/bills`), choose `View splits` under the bill list.
- On Cycles (`/cycles`), choose the open cycle's name or its `Review & finalize` link.
- On Cycles, with no open cycle, use the `Start cycle` form at the top.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/cycles/7` is `December 2026`, status `Open`, with 7 confirmed bills.
- `$V sql "select status from bill_cycles where id = 7"` returns `open`, and `$V sql "select count(*) from payments where cycle_id = 7"` returns `0`.

- **Open the review.** On `/cycles`, click the link `Review & finalize`. `/cycles/7` shows the heading `December 2026`, the text `Cycle #18 · live estimate · recalculates as bills and absences change`, `Household total $431.45`, and `Your share $132.70`. Proven 2026-12-28.
- **Read the splits.** In the region `Splits` the tag reads `Live estimate`. The table's header shows days home (`Maya (you) 31 d`, `Jonah 26 d`, `Priya 31 d`, `Leo 24 d`) and the `Total` row reads `$431.45 · $132.70 · $89.17 · $101.10 · $108.54`. Electricity shows `shared $128.45 after charging`. Proven 2026-12-28.
- **Read the checklist.** The region `Ready to finalize?` lists `7 bills confirmed`, `Every usage bill has a usage period`, and `Absences logged: Jonah 5 days, Leo 7 days`. Proven 2026-12-28.
- **Finalize.** Click the button `Finalize December`. The status tag changes to `Finalized`, the text reads `Cycle #18 · amounts frozen`, the Splits tag reads `Frozen`, a region `Settle up` appears, and a tile reads `Collected $0.00 of $431.51`. Proven 2026-12-28.
- **Stored dues.** Run `$V sql "select housemate_id, amount_due_cents, paid, venmo_requested from payments where cycle_id = 7 order by housemate_id"`. Four rows: `13270`, `8917`, `10110`, `10854`, all `f,f`.
- **Cycle list after finalizing.** Open `/cycles`. A card reads `BETWEEN CYCLES · December finalized · Start January 2027`, and `December 2026` is listed under `NEEDS SETTLING` with `0 of 4 housemates paid · requests not sent yet`. Proven 2026-12-28.
- **Reopen.** On `/cycles/7`, click the button `Reopen December`. An alert dialog asks `Reopen December 2026?` with buttons `Keep it` and `Yes, reopen`. Click `Yes, reopen`. The status tag reads `Open` and the Splits tag reads `Live estimate` again. Proven 2026-12-28.
- **Reopen clears payments.** After reopening, `$V sql "select count(*) from payments where cycle_id = 7"` returns `0`. (unproven: the page was read, the rows were not queried)
- **Keep it.** In the reopen dialog, click `Keep it`. The dialog closes and the cycle stays `Finalized`. (unproven)
- **Start the next cycle.** With December finalized, on `/cycles` the combobox `Cycle month` shows `January` and the textbox `Cycle year` shows the next year. Click `Start cycle`. A new open cycle appears, and Internet's fixed `$70.00` bill is added automatically. (unproven)
- **Proof.** Run `$V shot /cycles/7 -o "$D/cycle-finalized.png"` and `$V shot /cycles -o "$D/cycles-list.png"` after finalizing, plus the `payments` query above. Overview (`$V shot / -o "$D/overview.png"`) then shows the December dues in its unpaid card.

## Gotchas

- The button name carries the month: `Finalize December`, `Reopen December`. Find by `Finalize` or `Reopen` if the seed month differs.
- The dues total (`$431.51`) is a few cents above the household total (`$431.45`). Shares are rounded up per bill on purpose. Do not report this as a mismatch.
- After finalizing December there is no open cycle (`/cycles` shows `BETWEEN CYCLES`). Recipes that assume an open cycle do not apply until you reopen it or run `$V reset`.
- Reopening clears every paid and requested mark for that cycle. Never reopen `/cycles/6` in the middle of a settle-up proof.
- `/cycles/<id>` uses the database id. Cycle #18 is `/cycles/7`.
- Starting a cycle is not undone by reopening. Run `$V reset` afterwards.
