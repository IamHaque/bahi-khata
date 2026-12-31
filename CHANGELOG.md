# Changelog

Newest first.

## 3.5.0

- "Who to chase" has a WhatsApp button that opens the chat with a reminder
  typed. A number without a country code is taken as Indian (+91). Nothing is
  sent until you press send.
- The printed statement is laid out as a ledger, with opening balance, period
  totals and closing balance.
- Exported phone numbers that a spreadsheet would calculate, such as
  `+880-1711-000000`, are now guarded.
- Optional error reporting to Sentry, off until `VITE_SENTRY_DSN` is set. A
  report holds the error type and codes, the page's route pattern, positions in
  the app's own files, the app version, the build mode and the time. It never
  holds error messages, addresses, ids or anything you typed. The browser's IP
  address and user agent reach Sentry with the request.

No database changes.

## 3.4.0

- An unknown address shows a "Page not found" page.
- The site has an icon, and pages inside the app have their own tab title.
- Toasts follow the light or dark theme.
- The bulk delete prompts no longer say "permanently" or "within 30 days":
  deleted items go to Recently deleted and can be restored from there.
- The site sends basic security headers.

No database changes.

## 3.3.0

Live. The pre-check and the migration were rehearsed on a local copy of
production. Mobile, airplane mode and Google sign-in were tested by the owner.
**Still open:** on the live site, check that searching Transactions for `*`
finds only entries with a real star.

- A large import finishes much faster (10,000 rows in about a second on a local
  test database; the time on the live site has not been measured).
- A row that looks like a changed entry offers "Update" beside "Add as new" and
  "Skip". The old values stay in the entry's history.
- The import is refused, saving nothing, if another import is running or
  finished after the file was checked, or an entry to update has changed.
- Offline, a change says at once that nothing was saved, and what you typed
  stays. You can sign out without a connection.
- The database records who added, edited or voided an entry, keeps voided
  entries unchanged until restored, applies the app's limits, and keeps exactly
  one owner per business.
- Removing a member cancels the pending invitations to and from them.
- Phone numbers starting with `+` export without an apostrophe.

Known limits:

- A tab still running the old version can import the same rows twice. This
  lasts until everyone has reloaded.
- Signing out offline signs you out on that device only; the session stays
  valid on the server until used or revoked.
- A phone number like `+880-1711-000000` is exported without protection, and a
  spreadsheet may calculate it.
- Entries typed by hand between checking and importing a file are not detected.
- If a row is removed and another added while a backup downloads, one row can
  still be left out.
- Entries already doubled, or outside the new limits, stay as they are.
- A few rare letters, such as the Turkish dotted I, can make an import be
  refused or create a second customer.
- There is no undo for a whole import and no offline saving.

Needs migration `20270101000000_v33_integrity_and_import.sql` before the
client. Rollback: the 3.2.2 client works on the new database.

## 3.2.2

- A statement's closing balance is correct, and the delete prompt starts from
  the customer's balance today.
- Imported dates are read day first: `05/01/2024` is 5 January. Entries
  imported earlier keep the date they were saved with; if day and month were
  swapped then, importing that file again can add them twice.
- Importing a file again no longer doubles entries. Changed rows ask what to
  do.
- Search handles commas, brackets and quotes; long lists, totals and exports
  are no longer cut off at about 1,000 rows.
- The backup holds every customer and entry, including archived and voided
  ones. It does not include change history, recently deleted items or members.

Known limit: import compares only entries between the first and last date in
the file, so a date corrected to fall outside them counts as new.

No database changes.

## 3.2.1

- Amounts up to ₹99,99,99,999.99 work in forms and imports.
- Clearing optional customer details saves.
- The customer picker searches all active customers, offers Retry on failure,
  and selects a customer created inside a transaction.
- Mobile customer cards say who owes whom in words.
- Rows per page is remembered in the address.

No database changes.

## 3.2

- Tooltips on icon buttons; one table design everywhere, with cards on phones.
- A new activity chart and a "Who to chase" list on the dashboard.
- Quick entry on the customer ledger.
- Transaction history for edits, voids and restores.
- Export and clean up of the deletion log, ownership transfer, and bulk
  actions (up to 100 items at a time).

Known limits: history starts when the database was updated; only items deleted
more than 30 days ago can be cleaned up; ownership transfer is immediate, with
no acceptance step.

Four additive migrations. Rollback: the 3.1 client works on the new database.

## 3.1

- Owners can delete transactions and customers; every delete is logged and
  restorable from **Recently deleted**, with a 10-second Undo.
- A new paper-ledger look with light and dark themes.
- The customer page is a ledger with a running balance.
- "Today" follows your time zone.
- Faster first load and accessibility improvements.

Three migrations replace the earlier chain. Rollback: redeploy the previous
client.

## 2

- Several businesses per account, with Owner, Editor and Viewer roles and
  email invitations.
- Customer search, archive, detail ledger and printable statement.
- Charges and payments with edit, void and restore.
- Dashboard, CSV import and export, backup.
- Light, dark and system themes; keyboard, screen reader and phone support.
