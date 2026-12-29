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

- On any page, choose `Add bill` at the top of the sidebar.
- On Bills (`/bills`) at desktop width, the form `Add a bill` is already open beside the list.
- On Cycles (`/cycles`), choose `Add bill` in the `Current cycle` card.
- On Bills, choose a bill row, or its `Edit <utility>` link, to open `/bills/<id>`.
- On Overview (`/`), choose a row under `Bills this cycle` to open `/bills/<id>`, or `All bills` to open `/bills`.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- The browser tab is at desktop width (see Gotchas).
- The open cycle (`December 2026`) has 7 bills and the Bills page shows `Household total` `$431.45` and the footer `7 bills · all confirmed`.
- `$V sql "select count(*) from bills where cycle_id = 7"` returns `7`.

- **Open from the sidebar.** On `/`, click the link `Add bill`. The URL becomes `/bills?add=1` and the region `Add a bill` shows the group `Which utility?`. Proven 2026-12-28.
- **Open from Bills.** Open `/bills`. The region `Add a bill` is on the page with no click, beside the region `December 2026 bills`. Proven 2026-12-28.
- **Open from Cycles.** On `/cycles`, the region `Current cycle` has a link `Add bill` whose `href` is `/bills?add=1`. Proven 2026-12-28 by reading the `href`; the click is (unproven).
- **Fill the form.** Click the button `Gas` in the group `Which utility?`. The hint under the amount reads `Last: $58.20 · Nov 2026`, and `Usage month` already shows `December`. Click the textbox `Amount $` and type `12.34`. Set the date field `Paid on` to `2026-12-27` with `form_input`. Click the textbox `Note (optional)` and type a note. Proven 2026-12-28.
- **Save.** Click the submit button `Add bill` inside the region `Add a bill`. The status line reads `Added Gas · $12.34`, the form clears, `Household total` reads `$443.79`, and the footer reads `8 bills · all confirmed`. The list is sorted by amount, so the new row `Gas · Dec 1 – 31 · paid Dec 27 · $12.34` is the last one under `Shared · 6 bills`. Proven 2026-12-28.
- **Stored row.** Run `$V sql "select u.name, b.amount_cents, b.payment_date, b.usage_start, b.usage_end, b.notes, b.status from bills b join utilities u on u.id = b.utility_id order by b.id desc limit 1"`. One row: `Gas,1234,2026-12-27,2026-12-01,2026-12-31,<your note>,confirmed`. Proven 2026-12-28.
- **Delete.** On `/bills`, click the second button `Delete Gas` (the `$12.34` bill sorts after the `$46.75` one). An alert dialog asks `Delete Gas · $12.34?` with buttons `Cancel` and `Delete`. Click `Delete`. The row is gone, the footer reads `7 bills · all confirmed`, and `Household total` reads `$431.45`. Proven 2026-12-28.
- **Edit.** On `/bills`, click the link `Edit Electricity`. The page `/bills/43` has the heading `Electricity` with the tag `Confirmed`, the text `Paid Dec 22 · split by days home`, the region `Bill details`, and the region `How this bill splits` reading `$184.20 − $31.60 − $24.15 =` `$128.45 shared`. Triple-click the textbox `Amount $`, type `190.00`, and click `Save changes`. The browser returns to `/bills`, where the row reads `Electricity · Dec 1 – 31 · paid Dec 22 · $190.00`. Proven 2026-12-28.
- **Personal bill.** In the form, click the button `Maya's Charging`, type `5.00` in `Amount $`, and click the submit button `Add bill`. The status line reads `Added Maya's Charging · $5.00`, the group heading reads `Personal · 3 bills · billed to their owner, not in the total`, and `Household total` does not change. Proven 2026-12-28.
- **Even override.** In the form, click `Gas`, type `12.00`, turn on the switch `Split evenly, ignore absences`, and click the submit button `Add bill`. The new row reads `Gas · Split evenly · $12.00`, and on `/cycles/7` its row in the Splits table shows `$3.00` for every housemate. Proven 2026-12-28.
- **Proof.** Run `$V shot /bills -o "$D/after-bills.png"`, `$V shot / -o "$D/after-overview.png"` and `$V get /cycles/7 -o "$D/after-cycle.html"`. After the `$12.34` Gas bill, Overview's share card reads `8 of 8 bills confirmed` and Maya's share is `$136.12` (was `$132.70`). Proven 2026-12-28 on Overview; that the cycle page lists both Gas bills is (unproven) in this layout.

## Gotchas

- The layout changes below 841px wide. There the form is a sheet behind a button `Add bill` at the top of Bills, and `/bills?add=1` opens that sheet. These steps were recorded at 1280px; the browser pane can open narrower than 841px, so set the width first (`resize_window` to 1280 by 900) and put it back afterwards. The narrow layout is (unproven).
- `read_page` and `find` also list controls that are hidden at the current width. At desktop width `find "Add bill"` returns the sidebar link, the hidden phone button (`type="button"`), and the form's submit (`type="submit"`). Click the one whose type matches the step.
- Every utility already has a bill at baseline, so `Delete Gas` and `Edit Gas` match two controls after you add a Gas bill. Rows are sorted by amount, largest first; check the amount in the confirmation text before clicking `Delete`.
- Bill rows on Bills carry no `Personal` tag. Personal bills sit under their own group heading instead. Overview's `Bills this cycle` does tag them `Personal`.
- A bill saved without `Paid on` has no `paid <date>` in its row.
- Click the amount field and type. That is the path that was proven; `form_input` on it was not tried.
- The edit page also has a button `Delete bill` and a link `Cancel`. Neither has been driven.
- These steps need an open cycle. What Bills shows with no open cycle has not been observed; if you finalized December in the same run, reopen it or run `$V reset` first.
- Shares are rounded up to the cent on purpose, so the shares of one bill can add to a few cents more than the bill. `$128.45 shared` splitting to `$128.47` is correct.
- Personal bills appear in the list and in their owner's share, but not in the household total: at baseline `$431.45` excludes `$55.75` of charging.
- Run `$V reset` after the run. A leftover test bill changes every total other recipes assert.
