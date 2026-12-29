# Add and manage bills

A housemate records a utility bill in the open cycle, and can edit or delete it. The cycle total, every housemate's estimated share, and the splits follow the saved bills straight away.

## Sub-features

- `bill-add` saves a new bill in the open cycle from the Add a bill form.
- `bill-add-entry` opens that form from each entry point.
- `bill-delete` removes a bill after an inline confirmation.
- `bill-edit` changes a saved bill and shows how it splits.
- `bill-personal` keeps a personal (charging) bill out of the household total.
- `bill-even-override` splits one bill evenly, ignoring absences.

## How to get to it (user POV)

- On Overview (`/`), choose `Add bill` in the header.
- On Overview, choose `Add bill` in the row of quick actions under the unpaid card.
- On Bills (`/bills`), choose the `Add bill` button in the header.
- On Bills, choose a bill row, or its `Edit <utility>` link, to open `/bills/<id>`.
- On Overview, choose a row under `Bills this cycle` to open `/bills/<id>`.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- The open cycle (`December 2026`) has 7 bills and the Bills page shows the total `$431.45`.
- `$V sql "select count(*) from bills where cycle_id = 7"` returns `7`.

- **Open from Overview.** On `/`, click the first link `Add bill`. The URL becomes `/bills?add=1` and the region `Add a bill` shows the group `Which utility?`. Proven 2026-12-28.
- **Open from Bills.** On `/bills`, click the button `Add bill`. The same region opens. (unproven)
- **Open from quick actions.** On `/`, click the second link `Add bill`. The URL becomes `/bills?add=1` and the same region opens. Proven 2026-12-28.
- **Fill the form.** Click the button `Gas` in the group `Which utility?`. Click the textbox `Amount $` and type `12.34`. Set the date field `Paid on` to `2026-12-27` with `form_input`. Click the textbox `Note (optional)` and type a note. The hint under the amount reads `Last: $58.20 · Nov 2026`, and `Usage month` already shows `December`. Proven 2026-12-28.
- **Save.** Click the submit button `Add bill` inside the form. The status line reads `Added Gas · $12.34`, the form clears, a row `Gas · Dec 1 – 31 · paid Dec 27 · $12.34` is first in the list, the total reads `$443.79`, and the footer reads `8 bills · all confirmed`. Proven 2026-12-28.
- **Stored row.** Run `$V sql "select u.name, b.amount_cents, b.payment_date, b.usage_start, b.usage_end, b.notes, b.status from bills b join utilities u on u.id = b.utility_id order by b.id desc limit 1"`. One row: `Gas,1234,2026-12-27,2026-12-01,2026-12-31,<your note>,confirmed`. Proven 2026-12-28.
- **Delete.** On `/bills`, click the first button `Delete Gas` (the newest bill is listed first). The row turns into the question `Delete Gas · $12.34?` with buttons `Cancel` and `Delete`. Click `Delete`. The row is gone and the total reads `$431.45`. Proven 2026-12-28.
- **Edit.** On `/bills`, click the link `Edit Electricity`. The page `/bills/43` has the heading `Edit bill`, the region `Bill details`, and the region `How this bill splits` reading `$184.20 − $31.60 − $24.15 = $128.45 shared`. Change `Amount $` and click `Save changes`. (unproven: the page was read, the save was not driven)
- **Personal bill.** Add a bill with the button `Maya's Charging`. Its row reads `Billed to Maya · not in the total` with the tag `Personal`, and the household total does not change. (unproven)
- **Even override.** In the form, turn on the switch `Split evenly, ignore absences` before saving a Gas bill. On `/cycles/7` every housemate's Gas share for that bill is equal. (unproven)
- **Proof.** Run `$V shot /bills -o "$D/after-bills.png"`, `$V shot / -o "$D/after-overview.png"` and `$V get /cycles/7 -o "$D/after-cycle.html"`. Overview shows `Household total $443.79`, `8 of 8 bills confirmed`, and Maya's share `$136.12` (was `$132.70`); the cycle page's Splits table has Gas `$46.75` and Gas `$12.34`. Proven 2026-12-28.

## Gotchas

- On `/bills?add=1` the header button `Add bill` is gone and the only `Add bill` button is the form's submit. On `/bills` there are two.
- Every utility already has a bill at baseline, so `Delete Gas` and `Edit Gas` match two controls after you add a Gas bill. The newest bill is listed first; check the amount in the confirmation text before clicking `Delete`.
- Click the amount field and type. That is the path that was proven; `form_input` on it was not tried.
- These steps need an open cycle. What Bills shows with no open cycle has not been observed; if you finalized December in the same run, reopen it or run `$V reset` first.
- Shares are rounded up to the cent on purpose, so the shares of one bill can add to a few cents more than the bill. `$128.45 shared` splitting to `$128.47` is correct.
- Personal bills appear in the list and in their owner's share, but not in the household total: at baseline `$431.45` excludes `$55.75` of charging.
- Run `$V reset` after the run. A leftover test bill changes every total other recipes assert.
