# Absences

A housemate logs the days they were away. Days away lower that housemate's share of the bills split by days home (electricity, gas and water) for the cycle those days fall in, as long as that cycle is still open.

## Sub-features

- `absence-calendar` marks single days away on a month calendar and saves them.
- `absence-housemate` switches whose calendar is shown.
- `absence-month` moves the calendar to another month or back to today.
- `absence-range` adds a date range with a note instead of tapping days.
- `absence-days-home` shows each housemate's days home for the open cycle.
- `absence-trips` lists saved trips, filters them by housemate, and deletes one after a confirmation.
- `absence-locked` marks trips in finalized or settled months as locked.

## How to get to it (user POV)

- Choose `Absences` in the primary navigation.
- On an open cycle page (`/cycles/<id>`), choose the `Absences` link in the `Ready to finalize?` checklist.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/absences` shows `Maya · 0 days away in December` and, under `Days home this cycle`, `Maya 31 of 31`, `Jonah 26 of 31`, `Priya 31 of 31`, `Leo 24 of 31`.
- `$V sql "select count(*) from absences"` returns `4`.

- **Open.** Open `/absences`. The page shows the headings `Calendar`, `Days home this cycle` and `Trips`, and the calendar group is named `Maya's days away, December 2026`. Proven 2026-12-28 by direct navigation; the nav click is (unproven).
- **Mark a day.** Click the button `Wednesday, December 2`. Its name becomes `Wednesday, December 2, away, not saved yet`, and a note reads `Save or reset first. Housemate and month stay locked until then.` Proven 2026-12-28.
- **Locked while unsaved.** With an unsaved day, the four housemate buttons and the buttons `Previous month`, `Next month` and `Today` are disabled, and a textbox `Note for the newly added days` is offered. Proven 2026-12-28.
- **Reset.** Click the button `Reset`. The summary returns to `Maya · 0 days away in December`. Proven 2026-12-28.
- **Mark two days.** Click `Wednesday, December 2` and `Friday, December 4`. The summary reads `Maya · 2 days away in December · 2 unsaved changes`. Proven 2026-12-28.
- **Save.** Click the button `Save`. The summary reads `Maya · 2 days away in December`, `Days home this cycle` reads `Maya 29 of 31`, and `Trips` gains two rows for Maya reading `1 day`, with the buttons `Delete Maya's trip, Dec 4` and `Delete Maya's trip, Dec 2`. Proven 2026-12-28.
- **Stored rows.** Run `$V sql "select housemate_id, start_date, end_date from absences where housemate_id = 1 order by start_date"`. Two rows: `1,2026-12-02,2026-12-02` and `1,2026-12-04,2026-12-04`.
- **Share follows.** Open `/cycles/7`. The Splits header reads `Maya (you) 29 d` and Maya's share is below `$132.70`. (unproven)
- **Delete a trip.** In `Trips`, click the button `Delete Maya's trip, Dec 4`. An alert dialog asks `Delete this trip?`. Click its button `Delete`. The trip leaves the list and Maya returns to `30 of 31`. Proven 2026-12-28.
- **Switch housemate.** With nothing unsaved, click the button `J Jonah` above the calendar. The calendar group is renamed `Jonah's days away, December 2026`, the 12th reads `Saturday, December 12, away`, and the summary reads `Jonah · 5 days away in December`. Proven 2026-12-28.
- **Date range.** Click the button `Add a date range instead`. Set `Start date` and `End date` with `form_input` (`2026-12-08`, `2026-12-09`), click the textbox `Note` and type `Check`, and click `Add trip`. `Trips` gains a row reading `Dec 8 – 9 · Check` and Maya's days home drop by two. Proven 2026-12-28.
- **Locked months.** In `Trips`, Jonah's `4 days` row reads `Nov 10 – 13 · Conference` and carries the label `November locked`; Priya's `12 days` row reads `Aug 3 – 14 · Holiday` and carries `August locked`. Proven 2026-12-28.
- **Proof.** Run `$V shot /absences -o "$D/absences-after.png"` and `$V shot /cycles/7 -o "$D/cycle-after.png"`, plus the `absences` query.

## Gotchas

- Day buttons are named with the weekday (`Wednesday, December 2`). `find "December 2"` also matches the 20th to the 29th; match the full name.
- While there are unsaved days, the housemate buttons, the month arrows and `Today` are disabled. Save or reset before switching.
- Two tapped days that are not next to each other (the 2nd and 4th) are saved as two one-day trips. Adjacent days (the 10th and 11th) are saved as one trip.
- Two controls contain "today": the button `Today` beside the month arrows, and today's day button, whose name ends `, today` (`Monday, December 28, today`).
- Deleting a trip asks first. The dialog's `Cancel` button has not been driven.
- Saving, deleting and adding a trip re-render the page, so refs from before the action go stale. `find` the next control again.
- Trips in finalized or settled months are labelled locked (the seed's November and August trips). That deleting one leaves the frozen amounts unchanged is expected but unproven.
- The `Trips` filter gains a button for a housemate only once they have a trip (Maya is missing at baseline).
- Run `$V reset` after the run. Extra absences change every December share other recipes assert.
