# Household settings

Settings holds who is in the household (the email list is also who may sign in), how each utility is split, and the signed-in account. Changes here feed sign-in, the splits, and the Venmo request links.

## Sub-features

- `settings-housemate-edit` changes a housemate's name, email or Venmo username.
- `settings-invite` adds a housemate who can then sign in with that email.
- `settings-remove` removes a housemate from the household, when nothing blocks it.
- `settings-utility-edit` changes a utility's name, how it is split, its fixed amount, how often it is billed, or its portal link.
- `settings-utility-add` adds a utility.
- `settings-account` shows the signed-in account and signs out.

## How to get to it (user POV)

- Choose `Settings` in the primary navigation.
- Choose `Account and sign out` (your name and email) at the bottom of the sidebar.
- On Overview (`/`), choose `Add` beside `Leo has no Venmo username` under `Needs attention`.
- On a finalized cycle (`/cycles/<id>`), choose `Add in Settings` beside a housemate with no Venmo username.
- Within Settings, use the section links `Housemates`, `Utilities` and `Account`.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/settings` shows the headings `Housemates`, `Utilities` and `Account`, and Maya's row carries the tag `You`.
- `$V sql "select name, email, venmo_username, is_active from housemates order by id"` returns four active rows; Leo's `venmo_username` is empty.

- **Read housemates.** The Housemates table has the columns `Name`, `Sign-in email` and `Venmo`, one row per housemate, and a button `Edit <first name>` on each row. Jonah's row reads `Jonah Reyes`, `jonah@example.test`, `@jonah-reyes`. The navigation `Settings sections` shows the counts `Housemates 4` and `Utilities 7`. Proven 2026-12-28.
- **Open a housemate.** Click the button `Edit Jonah`. A panel opens with the textboxes `Name`, `Email` and `Venmo username` and the buttons `Save Jonah's details`, `Close` and `Remove Jonah from the household`. Proven 2026-12-28.
- **Remove.** In Jonah's panel, click `Remove Jonah from the household`. An alert dialog reads `Remove Jonah? They can no longer sign in, and December 2026 will be split without them.` with buttons `Cancel` and `Remove`. Click `Remove`. Jonah's row is gone from the table. Proven 2026-12-28. That a session for `jonah@example.test` can no longer save anything is (unproven).
- **Missing Venmo prompt.** Leo's row has no handle. It has a button `Add a Venmo username for Leo` (shown as `Add username`). Click it. Leo's panel opens and reads `Add a Venmo username so Leo can be sent payment requests`. Proven 2026-12-28.
- **Blocked removal.** Leo's panel has no remove button and reads `Leo can’t be removed yet: they have a personal bill in December 2026.` Proven 2026-12-28.
- **Add a Venmo username.** In Leo's panel, click the textbox `Venmo username`, type `leo-martins`, and click `Save Leo's details`. A status reads `Saved` and Leo's row shows `@leo-martins`. Proven 2026-12-28. That `/cycles/6` then offers `Request from Leo` is (unproven).
- **Invite.** In the region `Invite a housemate` (the last row of the table), click the textbox `Name` and type a name, click the textbox `Email` and type `sam@example.test`, and click `Add to household`. A status reads `Added`, a fifth row appears with the buttons `Add a Venmo username for Sam` and `Edit Sam`, and the section count reads `Housemates 5`. `$V sql "select email, is_active from housemates order by id desc limit 1"` returns `sam@example.test,t`, and the Splits table on `/cycles/7` gains a column `Sam 31 d`. Proven 2026-12-28.
- **Read utilities.** The Utilities table has the columns `Utility`, `Split`, `Amount`, `Billed` and `Portal`. Electricity reads `By days home`, `Varies`, `Every month`. Internet reads `Evenly`, `$70.00`, `Every month` with the note `Added when a cycle starts`. Maya's Charging reads `Personal · Maya` with the note `Taken out of Electricity before it is split`. Each row has a button `Edit <utility>`. Proven 2026-12-28.
- **Edit a utility.** Click `Edit Garbage`. Set the combobox `Split` to `By days home` with `form_input` and click `Save Garbage`. A status reads `Saved`, `$V sql "select split_method from utilities where name = 'Garbage'"` returns `person_day`, and on `/cycles/7` Garbage's shares are no longer equal (Jonah's and Leo's are lower). Proven 2026-12-28.
- **Add a utility.** Click the button `Add utility`. A form opens with the textboxes `Name`, `Fixed amount $` and `Portal link`, a button `Cancel`, and a submit button also named `Add utility`. Proven 2026-12-28 up to here. Saving it, and the new button in the `Which utility?` group on `/bills`, are (unproven).
- **Account.** Under the heading `Account` the page reads `Maya Okafor` and `maya@example.test · signed in with Google`, with a button `Sign out`. Proven 2026-12-28.
- **Sign out.** Click `Sign out`. The browser lands on `/signin`, which has the button `Continue with Google`, and `/` now redirects to `/signin`. Proven 2026-12-28.
- **Proof.** Run `$V shot /settings -o "$D/settings-after.png"`, the `housemates` or `utilities` query for the row you changed, and a shot of the second screen named in the step.

## Gotchas

- A housemate's fields exist only while their panel is open. `find "Venmo username"` on the closed page returns the invite row's textbox, not Leo's.
- At desktop width each row's email and handle appear twice in the page tree, and so does `Add a Venmo username for Leo`: one copy is the narrow layout's. Either button opens the panel.
- The page says `signed in with Google` for the harness session too. The harness never signs in with Google; do not cite that text as proof of Google sign-in.
- After `Sign out` the tab has no session. Run `$V cookie --js` in it again before driving anything else.
- The test cookie is for `maya@example.test`, and the page warns to sign in again after changing your own email. Change another housemate's email instead; after changing Maya's, expect saves to fail until `$V reset`. (expected, unproven)
- Leo has a personal bill in the open cycle, so his panel explains why he cannot be removed. Whether Maya, the viewer, has a remove button was not checked. Jonah does.
- With real imported history, inviting and removing can be paused and the page shows a notice instead. The seed has no imported cycles, so this harness cannot show that state.
- `doctor` signs in as Maya and looks for her email on this page. If you rename or remove Maya, `doctor` reports `NOT DRIVABLE` until `$V reset`.
- Invited emails must be invented (`@example.test`). Never type a real person's address.
- Portal links (`Open portal for Electricity`, shown as `Open`) point at `example.test`. Do not open them.
- Run `$V reset` after the run. Housemate and utility changes alter every split.
