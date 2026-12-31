# BahiKhata v3.3.0

**Status:** not yet released.

The database now enforces the ledger's rules itself, a large import finishes in
time, and the import can update a changed entry. **There is one new database
migration.** Apply it before deploying this client, and do not merge to `master`
before then, because merging deploys the client: see "v3.3.0 rollout" in
[MANUAL_STEPS.md](MANUAL_STEPS.md). No new npm dependencies were added.

## Changes for users

### Import

- A file of 10,000 rows now imports in about a second on a local test database.
  Before, it took 89 seconds, far over the 8-second limit. The time on the live
  site has not been measured.
- A row that looks like a changed entry now offers "Update" beside "Add as new"
  and "Skip". The old values are kept in the entry's history.
- The import is refused, and nothing is saved, if another import is running or
  finished after your file was checked, or if an entry you chose to update has
  changed since. Check the file again.
- A name over 100 characters or a note over 500 is shown as a problem row.
- A comma at the end of the heading line no longer hides a wrong amount.

### Working offline

- When the device is offline, a change now says at once that nothing was saved.
  It is not sent later, and what you typed stays in the form.
- You can sign out without a connection, and the sign-in page still appears.

### Rules now kept by the database

- Who added, edited or voided an entry, and when, is recorded by the database.
- A voided entry cannot be changed until it is restored. Voiding many entries
  keeps the first reason of those already voided.
- Amounts, names, notes and dates have the same limits as in the app. Entries
  you already have are not changed.
- A business keeps exactly one owner, even if two people change members at the
  same moment.
- Deleting a customer no longer loses an edit saved at the same moment.
- Removing a member also cancels the pending invitations to and from them.

### Smaller fixes

- Phone numbers starting with `+` are exported without an apostrophe.
- A `*` in search finds only a real `*`.
- A list that changes while it loads shows an error instead of missing or
  repeating a row.
- "Payment history unavailable" appears once on the dashboard.
- One entry is counted as "1 entry".

## Known limits

- A tab still running the old version can import the same rows twice. This lasts
  until everyone has reloaded.
- Signing out while offline signs you out on that device only. The server is not
  told, so the session stays valid there until it is used or revoked.
- A phone number written like `+880-1711-000000` is exported without protection,
  and a spreadsheet may calculate it instead of showing it.
- Entries typed by hand between checking a file and importing it are not
  detected.
- If a row is removed and another added while a backup downloads, one row can
  still be left out.
- Entries already doubled, or outside the new limits, stay as they are.
- A few rare letters, such as the Turkish dotted I, can make an import be refused
  or create a second customer.
- There is no undo for a whole import and no offline saving.

## Not in this release

A staging project with browser tests, WhatsApp reminders, a printable ledger
statement, a per-business chase threshold, two-step ownership transfer and phone
number normalisation.

## Verification

- The database tests and the two-session race tests passed on a local test
  database. They cover: a transfer while the new owner leaves, is removed or
  changes role; deleting a customer during an edit; and two imports at once.
- None of these races is claimed as reproduced against the old database: they
  were found by reading the code. The race tests pass on the new one.
- The pre-check has not yet been run on a copy of production.
- Not checked: a real phone, a 10,000-row import in the browser, and the live
  site.

## Rollback

Put the v3.2.2 client back first; it works on the new database. The database
steps are in [MANUAL_STEPS.md](MANUAL_STEPS.md).
