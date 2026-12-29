# Settle up

After a cycle is finalized, each housemate owes a fixed amount. Whoever collects the money sends Venmo requests from the app and marks each housemate paid as the money arrives. When everyone has paid, the cycle is settled.

## Sub-features

- `settle-mark-paid` marks one housemate's dues as paid and updates the collected amount.
- `settle-undo` reverses a paid mark.
- `settle-request-link` offers a Venmo request link with the amount and note filled in.
- `settle-no-venmo` shows a prompt instead of a link for a housemate with no Venmo username.
- `settle-overview-card` lists who still owes on Overview.
- `settle-complete` moves the cycle to settled when every housemate has paid.

## How to get to it (user POV)

- On Overview (`/`), choose `Settle up` in the `Still unpaid` card.
- On Overview, choose `Settle up` in the row of quick actions.
- On Cycles (`/cycles`), choose `Settle up <month>` on a cycle under `NEEDS SETTLING`.
- On Cycles, choose a finalized cycle's name to open `/cycles/<id>`.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/cycles/6` is `November 2026`, status `Finalized`, showing `Collected $85.81 of $418.98`.
- Payment marks at baseline: Maya unpaid `$123.74`, Jonah paid `$85.81`, Priya requested `$94.84`, Leo unpaid `$114.59`.

- **Overview card.** On `/`, the card `Still unpaid · November 2026` reads `1 of 4 housemates paid` and `$333.17`, and lists Maya `Unpaid $123.74`, Priya `Requested $94.84`, and Leo `Unpaid $114.59` with `No Venmo username`. Proven 2026-12-28.
- **Open settle up.** Click the first link `Settle up`. `/cycles/6` shows the region `Settle up` with one row per housemate. Proven 2026-12-28 by direct navigation; the link click is (unproven).
- **Request link.** In Priya's row, the link `Remind Priya` has an `href` starting `https://venmo.com/priya-nair?txn=charge&amount=94.84&note=Greenleaf+utilities`. Read the `href` with `read_page`; do not click it. Proven 2026-12-28.
- **No Venmo username.** Leo's row reads `No Venmo username yet ·` with the link `Add in Settings` and has no request link. Proven 2026-12-28.
- **Mark paid.** Click the button `Mark paid: Leo`. Leo's tag changes to `Paid`, the button becomes `Undo: Leo paid`, and the tile reads `Collected $200.40 of $418.98`. Proven 2026-12-28 on December's cycle with `Mark paid: Jonah` (`$0.00` to `$89.17`); these November numbers are (unproven).
- **Stored mark.** Run `$V sql "select housemate_id, paid, venmo_requested from payments where cycle_id = 6 order by housemate_id"`. Leo is housemate `4` and now reads `t`.
- **Undo.** Click the button `Undo: Leo paid`. The tag returns to `Unpaid` and the collected amount returns to `$85.81`. (unproven)
- **Request sent.** A housemate with a Venmo username and no request yet has the link `Request from <name>` (seen as `Request from Jonah` on a freshly finalized cycle). After it is used the row reads `Requested` and the link reads `Remind <name>`. (unproven: clicking opens venmo.com, which this harness does not do)
- **Settle the cycle.** Mark Maya, Priya and Leo paid. The status tag reads `Settled` and `/cycles` lists November under `SETTLED`. (unproven)
- **Proof.** Run `$V shot /cycles/6 -o "$D/settle-after.png"` and `$V shot / -o "$D/overview-after.png"`, plus the `payments` query. Overview's unpaid card no longer lists the housemate you marked paid.

## Gotchas

- Marking paid is immediate. There is no confirmation and no status message; assert the tag, the button name and the collected amount.
- The viewer's own row (`Maya (you)`) has `Mark paid` but never a request link.
- Request links leave the app for venmo.com. Check the `href` and stop. Never open one, and never report a Venmo request as sent.
- The collected amount is out of the dues total (`$418.98`), which is a few cents above the household total (`$418.90`) because shares round up.
- Reopening a cycle clears all of its marks. Use `$V reset` to restore the baseline marks instead.
- The `Add in Settings` link is shown for any housemate without a Venmo username. Whether it should show for a removed housemate is an open product question, not something this recipe proves.
