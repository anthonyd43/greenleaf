# Settle up

After a cycle is finalized, each housemate owes a fixed amount. Whoever collects the money sends Venmo requests from the app and marks each housemate paid as the money arrives. When everyone has paid, the cycle is settled.

## Sub-features

- `settle-mark-paid` marks one housemate's dues as paid and updates the collected amount.
- `settle-undo` reverses a paid mark.
- `settle-request-link` offers a Venmo request link with the amount and note filled in.
- `settle-no-venmo` shows a prompt instead of a link for a housemate with no Venmo username.
- `settle-overview-item` shows what is still uncollected under `Needs attention` on Overview.
- `settle-cycles-card` gives each unsettled cycle its own card on Cycles.
- `settle-complete` moves the cycle to settled when every housemate has paid.

## How to get to it (user POV)

- On Overview (`/`), choose `Settle up` beside `November has $333.17 uncollected` under `Needs attention`.
- On Cycles (`/cycles`), choose `Settle up` on the card of a cycle that needs settling, or the cycle's name.
- On Cycles, choose a cycle in the `Settled` list to open `/cycles/<id>`.
- In the sidebar, `Cycles` carries a count such as `1 to settle` while a cycle is unsettled.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/cycles/6` is `November 2026`, reading `Cycle #17 · amounts frozen`, with `Collected` `$85.81` `of $418.98` and `Outstanding` `$333.17`.
- Payment marks at baseline: Maya unpaid `$123.74`, Jonah paid `$85.81`, Priya requested `$94.84`, Leo unpaid `$114.59`.

- **Overview item.** On `/`, the region `Needs attention` reads `November has $333.17 uncollected` and `1 of 4 paid · Priya requested · 2 unpaid`, with a link `Settle up November` (shown as `Settle up`) whose `href` is `/cycles/6`. The sidebar link `Cycles` includes `1 to settle`. Proven 2026-12-28.
- **Cycles card.** On `/cycles`, the region `November 2026, needs settling` reads `Outstanding` `$333.17`, `Collected $85.81 of $418.98` and `1 of 4 housemates paid · your share unpaid · Priya requested · Leo not requested`. It has the links `Settle up November 2026` (`/cycles/6`) and `View splits for November 2026` (`/cycles/6#splits`). Proven 2026-12-28.
- **Open settle up.** Open `/cycles/6`. The region `Settle up` shows `Collected` `$85.81` `of $418.98`, `Outstanding` `$333.17`, and one row per housemate with a status of `Unpaid`, `Paid` or `Requested`. Proven 2026-12-28 by direct navigation; the link clicks are (unproven).
- **Request link.** In Priya's row, the link `Remind Priya` (shown as `Remind`) has an `href` starting `https://venmo.com/priya-nair?txn=charge&amount=94.84&note=Greenleaf+utilities`. Read the `href` with `find`; do not click it. Proven 2026-12-28.
- **No Venmo username.** Leo's row reads `No Venmo username yet ·` with the link `Add in Settings` and has no request link. Proven 2026-12-28.
- **Mark paid.** Click the button `Mark paid: Leo`. The button becomes `Undo: Leo paid`, the collected amount reads `$200.40`, and `Outstanding` reads `$218.58`. Proven 2026-12-28.
- **Stored mark.** Run `$V sql "select housemate_id, paid, venmo_requested from payments where cycle_id = 6 order by housemate_id"`. Leo is housemate `4` and now reads `t`. Proven 2026-12-28.
- **Undo.** Click the button `Undo: Leo paid`. The button returns to `Mark paid: Leo` and the collected amount returns to `$85.81`. Proven 2026-12-28.
- **Request sent.** A housemate with a Venmo username and no request yet has the link `Request from <name>` (seen as `Request from Jonah`, `amount=89.17`, on a freshly finalized December). After it is used the row reads `Requested` and the link reads `Remind <name>`. (unproven: clicking opens venmo.com, which this harness does not do)
- **Settle the cycle.** Click `Mark paid: Maya`, `Mark paid: Priya` and `Mark paid: Leo`. The collected amount reads `$418.98` `of $418.98` and the stage image is named `Cycle stage: settled`. On `/cycles` the region `November 2026, needs settling` is gone and the region `Settled cycles` lists `November 2026 · Cycle #17 · 7 bills · Settled · $418.90`. On `/` nothing reads `uncollected` and the sidebar no longer says `to settle`. `$V sql "select status from bill_cycles where id = 6"` returns `settled`. Proven 2026-12-28.
- **Proof.** Run `$V shot /cycles/6 -o "$D/settle-after.png"` and `$V shot / -o "$D/overview-after.png"`, plus the `payments` query. Overview's `Needs attention` item shows the lower uncollected amount.

## Gotchas

- Marking paid is immediate. There is no confirmation and no status message; assert the button name, the collected amount and `Outstanding`.
- The collected figure is three separate texts (`Collected`, `$85.81`, `of $418.98`) on the cycle page and one (`Collected $85.81 of $418.98`) on the Cycles card. Find the amount, not the whole sentence.
- The viewer's own row (`Maya (you)`) has `Mark paid` but never a request link.
- Request links leave the app for venmo.com. Check the `href` and stop. Never open one, and never report a Venmo request as sent.
- The collected amount is out of the dues total (`$418.98`), which is a few cents above the household total (`$418.90`) because shares round up.
- The stage tracker lists `Open`, `Finalized`, `Requested` and `Settled` on every cycle page. Finding `Settled` there does not prove the cycle is settled; read the stage image's name or the Cycles list.
- Reopening a cycle clears all of its marks. Use `$V reset` to restore the baseline marks instead.
- The `Add in Settings` link is shown for any housemate without a Venmo username. Whether it should show for a removed housemate is an open product question, not something this recipe proves.
