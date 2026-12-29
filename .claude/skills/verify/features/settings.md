# Household settings

Settings holds who is in the household (the email list is also who may sign in), how each utility is split, and the signed-in account. Changes here feed sign-in, the splits, and the Venmo request links.

## Sub-features

- `settings-housemate-edit` changes a housemate's name, email or Venmo username.
- `settings-invite` adds a housemate who can then sign in with that email.
- `settings-remove` removes a housemate from the household, when nothing blocks it.
- `settings-utility-edit` changes how a utility is split, its fixed amount, portal link or notes.
- `settings-utility-add` adds a utility.
- `settings-account` shows the signed-in account and signs out.

## How to get to it (user POV)

- Choose `Settings` in the primary navigation.
- Choose `Account and sign out` (the avatar) in the sidebar or the top bar.
- On a finalized cycle (`/cycles/<id>`), choose `Add in Settings` beside a housemate with no Venmo username.
- Within Settings, use the section links `Housemates`, `Utilities` and `Account`.

## Driving it with greenleaf-verify

Preconditions:

- Baseline state, signed in as Maya, `$V doctor` prints `DRIVABLE`.
- `/settings` shows the headings `Housemates`, `Utilities` and `Account`, and Maya's card carries the tag `You`.
- `$V sql "select name, email, venmo_username, is_active from housemates order by id"` returns four active rows; Leo's `venmo_username` is empty.

- **Read housemates.** Each housemate has a card with the textboxes `Name`, `Email` and `Venmo username` and a button `Save <first name>'s details`. Jonah and Priya show `Can sign in` and a button `Remove <name> from the household`. Proven 2026-12-28.
- **Blocked removal.** Leo's card has no remove button and reads `Leo can’t be removed yet: they have a personal bill in December 2026.` Proven 2026-12-28.
- **Missing Venmo prompt.** Leo's card reads `Add a Venmo username so Leo can be sent payment requests`. Proven 2026-12-28.
- **Add a Venmo username.** In Leo's card, click the textbox `Venmo username`, type `leo-martins`, and click `Save Leo's details`. The card's status line confirms the save, and on `/cycles/6` Leo's row shows `@leo-martins` and a link `Request from Leo`. (unproven)
- **Invite.** In the region `Invite a housemate`, fill `Name`, `Email` (`sam@example.test`) and click `Add to household`. A fifth card appears, and the note above the button explains they join the open cycle's split. `$V sql "select email, is_active from housemates order by id desc limit 1"` returns `sam@example.test,t`. (unproven)
- **Remove.** Click `Remove Jonah from the household` and confirm. Jonah's card no longer shows `Can sign in`. `$V cookie --js --as jonah@example.test` in a fresh tab can still load pages, but saving anything as Jonah fails. (unproven)
- **Read utilities.** The Utilities list shows `Electricity · By days home`, `Internet · $70.00 added every month · Evenly`, and `Maya's Charging · Taken out of Electricity before it is split · Personal · billed to Maya`, each with a button `Edit <utility>`. Proven 2026-12-28.
- **Edit a utility.** Click `Edit Garbage`, change how it is split, and save. On `/cycles/7` the Garbage shares follow days home. (unproven)
- **Add a utility.** Click `Add utility`, name it, pick a split, and save. It appears in the list and as a button in the `Which utility?` group on `/bills?add=1`. (unproven)
- **Account.** The region `Account` reads `Maya Okafor` and `maya@example.test · signed in with Google`, with a button `Sign out`. Proven 2026-12-28.
- **Sign out.** Click `Sign out`. The browser lands on `/signin` and `/` redirects there. (unproven)
- **Proof.** Run `$V shot /settings -o "$D/settings-after.png"`, the `housemates` or `utilities` query for the row you changed, and a shot of the second screen named in the step.

## Gotchas

- The page says `signed in with Google` for the harness session too. The harness never signs in with Google; do not cite that text as proof of Google sign-in.
- The test cookie is for `maya@example.test`, and the page warns to sign in again after changing your own email. Change another housemate's email instead; after changing Maya's, expect saves to fail until `$V reset`. (expected, unproven)
- Leo has a personal bill in the open cycle, so his card explains why he cannot be removed. Maya is the viewer and has no remove button either. Jonah and Priya do.
- With real imported history, inviting and removing can be paused and the page shows a notice instead. The seed has no imported cycles, so this harness cannot show that state.
- `doctor` signs in as Maya and looks for her email on this page. If you rename or remove Maya, `doctor` reports `NOT DRIVABLE` until `$V reset`.
- Invited emails must be invented (`@example.test`). Never type a real person's address.
- Portal links (`Open portal for Electricity`) point at `example.test`. Do not open them.
- Run `$V reset` after the run. Housemate and utility changes alter every split.
