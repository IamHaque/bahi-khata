# Security

The threats considered, the control that answers each one, and where it is
proved. This is not a claim about a penetration test.

"Suite §NN" means a section of
`supabase/tests/bahikhata_consolidated_tests.sql`.

## Threats and controls

| # | Threat | Control | Proof |
| --- | --- | --- | --- |
| 1 | A non-member reads or writes another business's rows | Row-level security on every table, membership taken from the caller's token; outsiders read zero rows and writes are refused | Suite §03 |
| 2 | A Viewer writes | Read-only policies for the viewer role | Suite §03, §07, §08 |
| 3 | An Editor escalates: deleting a customer, changing roles, removing members, deleting the business | Owner-only functions and policies; the functions raise `42501`, direct deletes affect no rows | Suite §03, §07 |
| 4 | Someone accepts an invitation addressed to someone else, or responds twice | `respond_to_invitation` matches the invitation's email against the caller's and allows one response | Suite §03 |
| 5 | A business is left without an owner | The Owner cannot leave or be removed; ownership changes only through `transfer_ownership` | Suite §05, §22, §24 |
| 6 | Functions abused across businesses | Membership is checked in or under each function; signed-out callers cannot execute any | Suite §01, §03, §14 |
| 7 | A service-role key leaks into the repo or the client bundle | The app holds only the URL and a client-safe key; `.env` is ignored by git | `src/lib/__tests__/clientHygiene.test.tsx` (repo, built bundle, `.env.example`, local `.env`) |
| 8 | Database access outside the API layer | `src/lib/supabase.ts` is imported only by `api.ts` files | Same test file |
| 9 | User text run as HTML or script | React escaping; no `dangerouslySetInnerHTML`, `innerHTML` or `document.write` in `src/` | Same test file |
| 10 | An exported CSV runs formulas in a spreadsheet | Dangerous cells are prefixed. A phone value made only of a leading `+`, digits, spaces, hyphens and brackets is not, unless it has a hyphen and no spaced groups. One with spaced groups is left as typed and may still be calculated | `src/features/import-export/__tests__/csv.test.ts` |
| 11 | Signed-out visitors browse app pages | `ProtectedRoute` sends them to sign-in | `src/features/business/__tests__/landingResolver.test.tsx` |
| 12 | Error reports carry customer data | Each report is built from an allow list; no SDK; error messages are never sent | `src/lib/__tests__/errorReporting.test.ts` |

Hiding controls by role in the UI is convenience only; the database is what
refuses.

## Error reporting

Off unless `VITE_SENTRY_DSN` is set. An unexpected error sends Sentry: an event
id, the time, platform and level, the app version, the build mode, the error
type, where it was caught, the app and database error codes, the route pattern
(never the address or its ids), and file, line and column positions in the
app's own files. The browser's IP address and user agent reach Sentry with the
request.

## Audit fields

`created_by`, `updated_by` and `voided_by` are written by database triggers,
not trusted from the client. Administrator sessions keep what they supply, and
a restore keeps the original authors.

## Deletion is logged

Deleting a customer or a transaction first writes a full snapshot to
`deletion_log`. Only database functions write that table and only the Owner
reads it. Items can be restored until the Owner cleans up the log (items older
than 30 days only) or deletes the business.

## Response headers

`vercel.json` sends these on every response:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

There is no Content-Security-Policy header.

## CI checks

- The client hygiene tests run with the full suite, and again after the build
  to scan the built bundle.
- `npm audit --omit=dev --audit-level=high` fails the build on a high or
  critical finding in the shipped packages.
- The SQL suite runs against a throwaway Postgres.

## Re-running the proofs

```bash
npm run build
npx vitest run src/lib/__tests__/clientHygiene.test.tsx   # the bundle scan needs dist/
DATABASE_URL=postgresql://…/scratch npm run test:sql      # see supabase/tests/README.md
```

Google sign-in cannot be automated; it is checked by hand.
