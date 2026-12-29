# Absences

A housemate logs the days they were away. Days away lower that housemate's share of the bills split by days home (electricity, gas and water) for the cycle those days fall in, as long as that cycle is still open.

## Sub-features

- `absence-calendar` marks single days away on a month calendar and saves them.
- `absence-housemate` switches whose calendar is shown.
- `absence-range` adds a date range with a note instead of tapping days.
- `absence-days-home` shows each housemate's days home for the open cycle.
- `absence-trips` lists saved trips, filters them by housemate, and deletes one.
- `absence-locked` marks trips in finalized or settled months as locked.

## How to get to it (user POV)

- Choose `Absences` in the primary navigation.
- On Overview (`/`), choose `Log absence` in the row of quick actions.
- On an open cycle page (`/cycles/<id>`), choose the `Absences` link in the `Ready to finalize?` checklist.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/absences` shows `Maya · 0 days away in December` and, under `Days home this cycle`, `Maya 31 of 31`, `Jonah 26 of 31`, `Priya 31 of 31`, `Leo 24 of 31`.
- `$V sql "select count(*) from absences"` returns `4`.

- **Open.** Click the link `Absences` in the navigation. The page shows the groups `Calendar`, `Days home` and `Trips`, and the calendar group is named `Maya's days away, December 2026`. Proven 2026-12-28 by direct navigation; the nav click is (unproven).
- **Mark a day.** Click the button `Wednesday, December 2`. Its name becomes `Wednesday, December 2, away, not saved yet`. Proven 2026-12-28.
- **Mark a second day.** Click the button `Friday, December 4`. The summary reads `Maya · 2 days away in December · 2 unsaved changes`, and a note reads `Save or reset first. Housemate and month stay locked until then.` Proven 2026-12-28.
- **Save.** Click the button `Save`. The summary reads `Maya · 2 days away in December`, `Days home this cycle` reads `Maya 29 of 31`, and `Trips` gains `Maya · 1 day · Dec 4` and `Maya · 1 day · Dec 2`. Proven 2026-12-28.
- **Stored rows.** Run `$V sql "select housemate_id, start_date, end_date from absences where housemate_id = 1 order by start_date"`. Two rows: `1,2026-12-02,2026-12-02` and `1,2026-12-04,2026-12-04`.
- **Share follows.** Open `/cycles/7`. The Splits header reads `Maya (you) 29 d` and Maya's share is below `$132.70`. (unproven)
- **Delete a trip.** In `Trips`, click the button `Delete Maya's trip, Dec 4`. The trip leaves the list and `Maya` returns to `30 of 31`. (unproven)
- **Switch housemate.** In the group `Housemate`, click the button `J Jonah`. The calendar group is renamed `Jonah's days away, December 2026` and the 12th to 16th are marked away. (unproven)
- **Date range.** Click the button `Add a date range instead`, enter a start date, an end date and a note, and save. One trip spanning the range is listed. (unproven)
- **Locked months.** In `Trips`, `Jonah · 4 days · Nov 10 – 13 · Conference` carries the label `November locked` and `Priya · 12 days · Aug 3 – 14 · Holiday` carries `August locked`. Proven 2026-12-28.
- **Proof.** Run `$V shot /absences -o "$D/absences-after.png"` and `$V shot /cycles/7 -o "$D/cycle-after.png"`, plus the `absences` query.

## Gotchas

- Day buttons are named with the weekday (`Wednesday, December 2`). `find "December 2"` also matches the 20th to the 29th; match the full name.
- While there are unsaved days, the housemate buttons and the month arrows are locked. Save or reset before switching.
- Two tapped days that are not next to each other (the 2nd and 4th) are saved as two one-day trips. Tapping adjacent days has not been tried.
- Today's button has `, today` in its name (`Monday, December 28, today`).
- Trips in finalized or settled months are labelled locked (the seed's November and August trips). That deleting one leaves the frozen amounts unchanged is expected but unproven.
- The `Trips` filter gains a button for a housemate only once they have a trip (Maya is missing at baseline).
- Run `$V reset` after the run. Extra absences change every December share other recipes assert.
