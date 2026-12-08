# Haven architecture

Status: foundation. Everything here was type-checked only partially and unit-tested for the pure `*-core.ts`
modules; run `bun run check` and `bun run build` before relying on it (see "Verification" at the bottom).

## Layers

| Layer | Path | Rule |
| --- | --- | --- |
| Pages / UI | `src/app`, `src/features/*`, `src/shared/*` | May not import `@/db` or `@/server` from `src/shared` (ESLint-enforced). |
| API (REST) | `src/app/api/v1/**/route.ts` | Every handler is wrapped in `defineRoute`. |
| Server actions | none | Not used: writes go through REST routes. A guard test fails if a `"use server"` file appears. |
| Server core | `src/server/*` | auth, tenancy, rate limit, soft delete, purge. `server-only`. |
| Database | `src/db/*`, `src/features/*/schema.ts` | Drizzle schema; migrations in `src/db/migrations/`. |

Pure logic lives in `*-core.ts` files with no framework imports so it can be tested with `node --test`.

## Tenancy: data is shared by household

- `households`, `householdMembers(householdId, userId, role)`; roles `owner > admin > member`.
- Every feature table is built with `householdOwned()` (household FK + createdBy) and `baseColumns()`.
- Every query goes through a `HouseholdContext` ({ userId, householdId, role }); use `forHousehold(table, ctx)`
  from `src/server/soft-delete.ts`, never a bare `where` on a feature table.
- Active household: `x-household-id` header (strict: not a member -> 403) or the HttpOnly `haven_household`
  cookie (lenient: falls back to the oldest membership). Set the cookie with `PUT /api/v1/households/active`.

## IDs and soft delete

- UUID primary keys (`defaultRandom()`).
- `deletedAt` / `deletedBy` on every table. Normal reads use `activeOnly`; "trash" views use `trashOf`.
- Unique constraints must be **partial** (`WHERE deleted_at IS NULL`) so a soft-deleted row never blocks re-creating it.
- Hard delete: `POST /api/v1/households/{id}/purge-deleted` (owner only, irreversible). It deletes soft-deleted rows
  children-before-parents using the registry in `src/server/purge-core.ts`. A row still referenced by a live row
  (FK 23503) is reported as `blocked`, never forced.
- Adding a feature table: add it to the purge registry, otherwise its trash is never purged (a test covers ordering).
- Trash page (Settings → Trash): `GET /api/v1/trash` lists every undoable collection's soft-deleted rows the member
  may see, newest first (registry `TRASH` in `src/server/trash.ts`; each resource sets `trash.title` in `defineCrud`).
  `POST /trash/restore { path, id }` brings one back at any age (any member); the Undo toast's `POST /restore` stays
  limited to 15 minutes. `POST /trash/purge { path, id }` erases one for good (owner): 404 when it is not in the
  trash, 409 while a live row still uses it; `purgeDependents` removes what its delete took along (bill payments,
  income receipts). Emptying the whole trash in the app asks five sums in a row first (`trash-gate-core.ts`).
- Adding an undoable collection: add it to `UNDOABLE`, to `TRASH`, and give its `defineCrud` a `trash.title`.

## Identity and household tables

Neon Auth owns email and password. Our tables reference its user id as plain `text` (no FK into the
auth schema, which Neon manages).

| Table | Purpose |
| --- | --- |
| `profiles` | `id` = auth user id, `display_name`, `avatar_url`. Created lazily on first `GET /me/profile`. |
| `households` | name, created_by, soft delete. |
| `household_members` | PK (household_id, user_id), `role` owner/admin/member, `joined_at`. |
| `household_invites` | SHA-256 `invite_token_hash` (unique), role granted, `expires_at` (7 days), `accepted_at/by`, `revoked_at`. |
| `user_settings` | theme (system/light/dark), language (en/id), date_format, notifications_enabled. Created lazily. |

## Endpoints

| Method + path | Who |
| --- | --- |
| `GET /me`, `GET/PATCH /me/profile`, `GET/PATCH /me/settings` | signed in |
| `GET/POST /households` | signed in (creator becomes owner) |
| `GET/PATCH/DELETE /households/{id}` | member / admin (rename) / owner (soft delete) |
| `PUT /households/active` | member |
| `GET /households/{id}/members` | member |
| `PATCH/DELETE /households/{id}/members/{userId}` | owner (role) / admin+ (remove), anyone may leave |
| `GET/POST /households/{id}/invites`, `DELETE .../{inviteId}` | admin+ |
| `POST /invitations/accept` `{ token }` | signed in |
| `POST /households/{id}/purge-deleted` | owner |
| `GET /trash`, `POST /trash/restore` | member |
| `POST /trash/purge` | owner |

Rules (tested in `tenancy-core.test.ts`): a household always keeps at least one owner; admins can only remove
members; the invite token is returned once at creation and never stored in plain text.

## Finance module (`src/features/finance`)

Tables (`finance_` prefix, public schema): `accounts`, `pockets`, `categories`, `transactions`, `transfers`, `goals`,
`goal_contributions`, `bills`, `bill_payments`, `income_plans`, `income_receipts`. Design decisions:

- **Accounts hold money, pockets are budgets.** A transaction hits one account and optionally one pocket.
- **Balances are derived, never stored**: opening balance + income - expense + transfers in - transfers out
  (`accountBalance` in `server/resources.ts`). A stored balance drifts the first time a write half-fails.
- **Money is `numeric(15,2)` carried as a string.** Transactions store a positive amount; `type` is the direction.
- **Transfers are their own table**, not income plus expense, so they never distort totals.
- **Ownership is checked in code** (`require*` helpers): a foreign key proves a row exists, not that it belongs to
  this household. Hardening option later: composite FKs on (household_id, id).
- **In-use rows are not deletable**: an account/pocket/category with transactions answers 409 (archive accounts instead).
- Currency is per account; totals are always grouped per currency; transfers require equal currencies.
- Left out on purpose until needed: recurring transactions (needs a scheduler), transaction audit logs,
  cached monthly summaries (derivable, so they would only go stale), category-level budgets.

Endpoints (household scoped, `x-household-id` header or active-household cookie):
`/finance/accounts`, `/pockets`, `/categories`, `/transactions` (filters + pagination),
`/transfers`, `/summary?from&to`; each with `/{id}` where it makes sense.

**Private money (couples).** An account or pocket can belong to one member (`ownerUserId`) and be `isPrivate`: then
only its owner sees it, anywhere (lists, balances, summary, search, calendar); for anyone else it is a plain 404.
A transaction carries `scope` (`household` | `personal`): who the spending was for. `GET /finance/overview` ("our
money") shows another member's private account only as ONE number per member: how much of it went to household
spending. Their personal spending is never revealed.

**Recurring bills** (`/finance/bills`, `/{id}`, `/{id}/pay`, `/{id}/payments/{paymentId}`): a monthly due day
(clamped to short months), optional start/end, a responsible member, default account/category/pocket. Status per
month (paid / overdue / due_today / due_soon / upcoming) is derived for the client's `today`
(`bills-core.ts`). "Pay" records a payment for one month (default: the oldest unpaid) and, by default, the expense
transaction, in one batch; undo deletes both. Deleting the transaction also undoes the payment.

**Income plans** (`/finance/income-plans`, `/{id}`, `/{id}/receive`, `/{id}/receipts/{receiptId}`): expected salary,
allowance or bonus per member. An allowance has a `fromAccountId` and is received as a transfer; other income as an
income transaction. A private plan is visible to its receiver only. `/finance/overview?today&tz&month` combines
expected vs received income, household spending vs the shared pocket budgets, and the caller's personal spending.

Dates: every "what day is it" answer depends on the client, so such endpoints take `today` (YYYY-MM-DD) and
`tz` (IANA zone). A date chosen by the user is stored into a timestamp column at local noon
(`zonedDayToInstant`); a month range in SQL is `'YYYY-MM-01'::timestamp at time zone tz`.

**Savings = goals, not "a pocket tagged saving".** A pocket is a monthly spending budget (resets every month); a goal
is a cumulative target with no reset (target amount, date, progress). Mixing them forces every query to special-case
one kind. A goal's `saved` is the sum of its contributions (negative = withdrawal, never below zero); `remaining` and
`isCompleted` are derived in SQL. Contributions are tracking only: moving the real money between accounts is a normal
transfer. `/finance/goals`, `/goals/{id}`, `/goals/{id}/contributions`, `/goals/{id}/contributions/{contributionId}`.

## Beauty, Food and Life modules

One CRUD factory (`src/server/crud.ts`, `defineCrud`) generates list/create/get/update/soft-delete routes for a
household-owned table. Each feature declares its resources in `server/resources.ts` and route files only re-export:

```ts
import { brands } from "@/features/beauty/server/resources";
export const { GET, PATCH, DELETE } = brands.item;
```

The factory covers search (`?search`, LIKE wildcards escaped), filters, pagination, ownership `check`s, private rows
(`visible`), dependent rows soft-deleted in the same batch (`cascade`), 409 on in-use rows (`canDelete`) and an activity
feed entry. Actions (pay, receive, use, refill, visit, done...) are a `defineRoute` in their own route file. Boolean
query parameters use `queryBool` (`z.coerce.boolean()` would read "false" as true).
All lists accept the household header/cookie, are capped at 500 rows or paginated, and return derived fields from SQL.

| Module | Resource (`/api/v1/...`) | Notes |
| --- | --- | --- |
| Beauty | `beauty/products` (`?search&category&barcode&brandId&lowStock`, + `/{id}/use`, `/{id}/refill`) | a product is the catalog entry, one per brand + name; openedCount, backupCount and isLowStock (backups < minStock) come from its units. POST takes a brand name (found or created, ignoring case) and optional first `stock`; refill adds `quantity` units, so restocking never duplicates a product |
| | `beauty/units` (`?productId&status`, + `/{id}`) | one physical bottle: backup / opened / finished / expired / discarded; paoExpiresOn = opened + PAO months |
| | `beauty/wishlist` (+ `/{id}/move-to-shelf`) | move claims the wish, then creates the product and its backup unit |
| | `beauty/lookup` (`?barcode`), `beauty/haul`, `beauty/spend` (`?today`), `beauty/products/{id}/buy-list` | lookup: shelf, then wishlist, then Open Beauty Facts (server side, barcode only). Haul saves restocks and new products in one batch. Stock, new products and hauls can also write a Finance expense (`finance/server/expense.ts`, shared with Assets). Cost per month of use = price / months between opened and `closedOn` (`beauty-core.ts`) |
| | `beauty/brands` (+ `/{id}`), `beauty/categories` (+ `/{id}`) | a brand has an optional purchase link (`storeUrl`); one in use cannot be deleted. Categories: the built-in list plus the household's own (`beauty_categories`, name + icon). A product's or wish's `category` is a built-in key or the id of an own one (stored as `customCategoryId` with `category` "other", so deleting the category moves its items to Other and restoring it brings them back). GET lists every category with counts; `PUT beauty/categories/hidden` leaves a built-in one (not "other") out of the picker for the household (`beauty_hidden_categories`) |
| Food | `food/logs` (paginated, filters, `tag`) | ratingHis / ratingHer 1-5, isFavorite, price level 1-3, tags, https photo URL |
| | `food/places` (+ `/{id}/visit`) | visit flips to visited and writes a log entry; double tap is safe |
| | `food/recipes` (`?today` adds missingCount, + `/suggestions`, `/{id}/send-to-buy-list`) | suggestions rank recipes by pantry items to use soon minus missing ones (`food-core.ts`) |
| | `food/pantry` (+ `/{id}/used-up`) | daysLeft and expired / use_soon / ok derived for `today` |
| | `food/meal-plan` (GET range, PUT one slot, DELETE), `/autofill`, `/send-to-buy-list` | one meal per day and slot; buy list skips what the pantry has |
| Life | `life/tasks` | priority, completedAt/By (By defaults to the caller); `assignedTo` must be a member, null = both |
| | `life/buy-items` | checkedAt/By like tasks; recipes and the meal plan add to it without duplicates |
| | `life/events` (`?from&to`), `life/notes`, `life/memories` | `repeatsYearly` events (anniversaries, birthdays) are expanded per occurrence by the calendar; notes are `format: "plain"` (shown as typed) or `"rich"` (the note editor's small markup: `**b**` `*i*` `__u__` `==highlight==`, `- ` and `1. ` lists, see `life/note-format-core.ts`) |
| | `life/chores` (+ `/{id}/done`, `/history`, `/completions/{id}`, `/completions/{id}/thanks`, `/week?from&to`) | due every N days; done rotates the turn to the next member unless `takeTurns` is off ("either of us"); week = how many done and which chores each member did (no points or scores); thanks pushes the doer a notification |
| Assets | `assets` (`?today&category&q`), `/{id}`, `/by-code/{code}`, `/{id}/services`, `/{id}/services/{serviceId}` | label code HAV-0001 never reused; warranty and next service derived; purchase and services can record a Finance expense in the same batch |
| Cycle | `cycle/profile`, `/today`, `/periods`, `/logs/{date}`, `/intimacy`, `/care/{item}`, `/heads-up` | see below |

**Cycle privacy.** One tracked member per household (the "subject"). Only the subject writes periods, logs and
settings. Other members see what `partnerAccess` allows: `guide_only` = today's phase, next period, partner guide
key and the care checklist (no fertility, logs or intimacy); `full` = everything read-only, plus the couple's
intimacy log. Cycle data never goes to the shared activity feed; the heads-up is a feed entry visible to the
partner only, with a day count and nothing else. Predictions are calendar estimates (`cycle-core.ts`), never stored,
and never presented as contraception.

**Cross-module endpoints** (`src/features/dashboard`): `GET /home?today&tz` (everything the Home tab shows),
`GET /calendar?from&to&tz&layers` (max 62 days, one flat list), `GET /reminders?today&tz` (respects the member's
reminder settings; each has a stable `key` and `read`, cleared ones are left out), `POST /reminders/state`
(`{ keys, state: "read" | "cleared" | "restored" }`, per member, table `reminder_reads`), `GET /search?q`, `GET /activity` (feed; entries with `visibleTo` are private),
`POST /onboarding/defaults` (admin; seeds categories, a cash account, pockets and beauty categories only while each
list is still empty). `PATCH /me/settings` takes `stylePack`, `accentTheme` and `reminders` (partial map of kinds).

Not in the API yet: photo uploads (needs object storage; the API takes https URLs), import/export, push
notifications (reminders are computed on read), "random place to eat" (done on the client from `food/places`).

Conventions enforced by `src/server/conventions.test.ts`: route files export only HTTP handlers, every soft-deletable
feature table is in the purge registry, and schema files used by drizzle-kit use relative imports.

## REST API (`/api/v1`)

Envelope (all responses, including errors):

```json
{ "meta": { "success": true, "code": 200, "message": "OK", "requestId": "...", "errorCode": "optional" },
  "data": {}, "errors": { "fieldErrors": { "name": ["Required"] } } }
```

- Lists: `data: { items, meta: { page, size, total, totalPages } }` (`paginated()` helper).
- `defineRoute({ name, body?, query?, params?, rateLimit?, public? }, handler)` runs: authenticate -> CSRF origin
  check (cookie auth, unsafe methods) -> rate limit -> validate -> handler. Always `cache-control: no-store`.
- No CORS headers are sent. Opening the API to third-party front ends later needs (1) a bearer/API-key
  authenticator (extension point in `route.ts`) and (2) an explicit CORS allow-list. Do not add `*`.
- First-party browser code uses `createCrudService` / `apiFetch`; Server Components query the DB directly.

## Theming

DaisyUI `light` and `dark` themes are overridden in `globals.css`. With no `data-theme`, the OS preference decides.
A manual toggle (Phase B) sets `data-theme` on `<html>` and persists it.

## Verification (not done in the authoring sandbox)

- Done: `node --test "src/**/*.test.ts"` (71 passing), `tsc --noEmit` and ESLint clean, migration `0002` applied
  to an empty PGlite (Postgres) database.
- Not done: `next build`, routes against a real database, real browser checks.
- New tables require `bun run db:generate` then `bun run db:migrate` (review the SQL first).
- `0002_feature_modules` creates every feature table (households, profiles, finance, beauty, food, life, cycle,
  assets, activity log). A database that already has some of them from `drizzle-kit push` must be reconciled
  before running it (or keep using `push` for that database).
