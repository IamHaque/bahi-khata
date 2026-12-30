# BahiKhata v3.2.2

**Status:** Released 2026-12-31, merged in PR #10 (`7033ba7`). The checks on the live site are still open.

This client release fixes wrong figures, lost or doubled data and misleading
messages. **There are no database changes**: all seven applied migrations remain
frozen. No new npm dependencies were added.

## Changes for users

### Balances and delete messages

- A statement's closing balance is now correct. It is the balance after the last entry in the period, and the oldest entry is listed first.
- If a period has no entries, the closing balance carries over from before it.
- The delete message now starts from the customer's balance today, and shows what it will be after deleting.
- For a voided entry, it says the balance will stay the same.
- While that balance is loading, updating or could not be read, the message leaves it out.

### Importing a file

- **Dates are read day first.** `05/01/2024` is now 5 January. Before, it was read as 1 May.
- Write dates as `2024-01-05`, `05/01/2024` or `05-01-2024`, with two digits for the day and the month. Dates that do not exist, or are in the future, are refused.
- Entries you imported earlier keep the date they were saved with. If a day and month were swapped then, importing that file again can add those entries a second time. Check them, and void the wrong ones.
- Amounts such as `₹1,500`, `1,23,456.50` and `123,456.50` work. Amounts with spaces inside the number, wrongly placed commas or more than two decimals are refused, and so is a comma group that starts with zero, such as `0,500`. One space right after `₹` is accepted.
- A row with more values than the header has columns is now refused. Before, the extra values were dropped, so `1,500` without quotes was read as 1. Put quotes around text or amounts that contain a comma.
- Before importing, you see the first and last date found in your file, and counts shown as plain numbers, not money.
- Error messages give the line number in your file and say what is accepted.
- **Importing a file again no longer doubles your entries.** Rows already in your ledger are skipped, including ones you voided. Voided entries stay voided.
- If a row looks like a recorded entry that was changed, you choose "Add as new" or "Skip". Import waits until you have chosen for every such row. "Add as new" keeps the old entry too, so both count.
- You are also shown entries from earlier imports that are not in this file, for the customers in this file and dated between its first and last date. Nothing happens to them. An entry already shown beside a changed row is not listed again.
- Long lists on this screen show 100 rows at a time. After the import you see how many rows were skipped.
- You are warned when a new customer has the same name or phone as one you already have.
- If two of your customers have the same name and phone, rows go to the one added first. If that one is archived, restore them first.
- If the connection drops during an import, the app no longer says nothing was saved. It says it does not know, and "Check again" looks at your ledger before anything is added. A slow import may still be finishing, so wait a minute and check once more before you import.

### Search and long lists

- Searching transactions by customer name, phone or note works, including text with commas, brackets, quotes or `%`.
- Customer search matches names such as "Rahim (Dhaka)" as typed.
- Long lists, statements, totals and exports are no longer cut off after about 1,000 rows. The deleted-items export is complete too.

### Backup

- The backup now holds every customer and entry, including archived customers and voided entries, with more columns. The other exports are unchanged.
- It does not include change history, recently deleted items or members. Settings and the "Delete business" window say so.
- If customers are archived, restored or added while the backup is being made, it stops and says "Please try again".

### Other fixes

- Editing only the note, amount or type of an entry keeps its exact time, so entries do not change order.
- If your businesses cannot be loaded, you see an error with "Try again". You are no longer asked to create a new business. There is also a "Sign out" button.
- The "Delete business" window shows real counts, or an error with "Try again". Only invitations still waiting for an answer are counted.

## Known limits

- In search, a typed `*` may match any one character.
- Import only compares entries between the first and last date in your file. If you correct a date so that it falls outside them, the row counts as new.
- Two people importing at the same moment can still add the same entries twice.
- Entries already doubled in your ledger stay until you void them.
- If a list of more than 1,000 rows changes while it is loading, you are asked to try again. If one row is removed and another added at that very moment, a row may then be missing or appear twice on screen or in a downloaded file. Reload the page, or download the file again.
- A file with thousands of new rows can fail with "Something went wrong. Please try again." Nothing is saved when this happens. Split the file into smaller ones and import them one by one. Earlier versions have the same problem. On a local test database about 900 rows fitted in the time limit; the live limit has not been measured.

## Verification and acceptance

Run before release, on a development computer with a local test database.
Nothing was run against production.

**Automated checks**

- 992 tests in 99 files passed. Type check and build passed. Lint: 0 errors, 10 warnings.
- Colour contrast, colour token and bundle size checks passed. `npm audit` found no high or critical problems in the packages the app ships.
- The database tests (24 sections) and the check that keeps them away from a Supabase address passed.

**Browser checks**

The manual checks were run by a script in headless Chrome. The owner did not do them by hand.

- All 28 checks ran. Two found a problem: the "Delete business" window kept old numbers after a failed count, and the chosen answer in the import review was hard to see. Both were fixed and those two checks then passed. The other 26 passed and were not repeated after the fixes.
- Three small imports were completed: a changed row added as new, an existing name with a different phone, and an import after a lost connection. The same files were then chosen again, and no entry was added twice.
- One test entry was deleted. The new balance matched the balance the prompt had promised.
- **Failed:** importing 10,000 rows. The review opened and scrolled, but the import itself ran out of time and saved nothing. See Known limits.

**Not checked**

- A real phone. The narrow-screen check used a 375 px wide browser window.
- The "Counting" message after "Try again" in the "Delete business" window was checked by an automated test only, not in a browser.
- The live site, and import time limits there.

## Rollback

Redeploy the v3.2.1 client. There is nothing to undo in the database; do not roll
back or edit the seven frozen migrations.
