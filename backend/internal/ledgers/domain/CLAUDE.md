# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this package (`internal/ledgers/domain`).

## Business logic (ledgers module)

### FundSource aggregate (`domain/fund-source*.go`)
A fund source is a place money is held: a **bank** account or **cash**. Fields: uuid (UUIDv7, generated in factory), name, balance (`decimal.Decimal`), currency, and type-specific `details`.

- **Types** are the enum `bank | cash` (`FundSourceType`). Details are a sealed interface `FundSourceDetails` (unexported `sealed()`), implemented only by `*BankDetails` (bankCode, bankBin int32, bankShortName, ownerName, accountNumber) and `*CashDetails` (ownerName). Type is derived from details, not stored separately on the aggregate. Adding a type means a new details struct, enum value, DB check constraint, repo switch case, and read-model mapping.
- **Currency**: only `VND` is supported (`shared.Currency`).
- **Creation always goes through `FundSourceFactory`** (aggregate fields are private). Validation:
  - name: trimmed, required. start balance: must be >= 0. currency and details: required.
  - Bank details: bank code, short name, owner name, account number are trimmed and required; bin is an int32 that must be > 0; then `BankAccountVerifier.Verify(bankCode, accountNumber)` is called. A `common.Error` from the verifier is returned as-is; any other error becomes `bank-account-invalid`. Currently the verifier is a stub (`adapters/bankverifier`) holding a list of valid accounts (`SetValidAccounts`/`AddValidAccounts`): non-empty list → unlisted accounts fail with `bank-account-invalid`; empty list → bypass with a warning log; the real one is a TODO in `module.go`.
  - Cash details: owner name required.
  - Multiple validation failures are aggregated into `common.ErrorDetails` (slugs like `name-required`, `start-balance-negative`) on an `InvalidInputError`.
- **Balance operations**: `TopUp(amount)` and `Withdraw(amount)` require a positive amount; `Withdraw` fails with `insufficient-balance` if it would go below zero. Both return a `FundSourceSnapshot` (fund source UUID, `Balance` before, `BalanceAfter`); on error the snapshot is zero-valued. Balance can never be negative (also enforced by DB `CHECK (balance >= 0)`). The repository's `UpdateBalance` (load-modify-save callback) is stubbed/commented out; not yet implemented.

### LedgerEntry aggregate (`domain/ledger_entry.go`)
A ledger entry is one immutable money movement against a fund source. Fields are private; create with `NewLedgerEntry`. Fields: uuid (UUIDv7), `ledgerPeriodUUID` (required, `ledger-period-required`; `Void` copies it onto the reversal), `fundSourceUUID`, amount, direction (`shared.Direction`: inflow | outflow), description, `occurredAt` (when the transaction happened), required `categoryUUID`, status, kind, and link/void fields.

- **Status** (`EntryStatus`): `posted | voided`. **Kind** (`EntryKind`): `normal | reversal`.

  | Entry | status | kind | Links |
  |---|---|---|---|
  | Normal post (just created) | posted | normal | none |
  | Voided original | voided | normal | `reversedByEntryID` → reversal, plus `voidedReason`, `voidedBy`, `voidedAt` |
  | Reversal (created by the void) | posted | reversal | none (the original's `reversedByEntryID` points to it) |

- **Immutability**: entries are never edited. To fix a mistake, the user voids the entry via `Void(reason, voidedBy)`, which marks the original `voided` and returns a new reversal entry (same fund source, amount and category; opposite direction; `occurredAt` = void time; description "Reversal of <uuid>"). Applying the entries to the fund source balance and persisting both is the command handler's job, not the aggregate's.
- **`NewLedgerEntry` validation** (aggregated into `invalid-ledger-entry` details): `fund-source-required`, `amount-must-be-positive`, `direction-required`, `description-required` (trimmed), `occurred-at-required`, `category-required`.
- **`Void` errors**: `ledger-entry-already-voided`, `reversal-entry-cannot-be-voided`, and `invalid-void` details `void-reason-required` / `voided-by-required`. On error the entry is left unchanged.
- **Status checks**: `IsVoided()` (status is voided), `IsReversed()` (a reversal has been linked), `IsReversal()` (kind is reversal).
- **Category**: the entry stores one required `categoryUUID` (the column is `NOT NULL` with a foreign key). A sub-category is a category in the same tree (the relationship is two-way), so the entry needs no separate sub-category reference. `PostJournalEntries` rejects an entry whose category (or sub-category) does not exist (400 `category-not-found`, `EntityID` = entry index). See the `Category` model below.
- **Fund source snapshot**: each entry stores `fsBalanceBefore` / `fsBalanceAfter`, the fund source balance around it. `RecordFundSourceSnapshot(FundSourceSnapshot)` sets them once (errors `fund-source-snapshot-already-recorded`, `snapshot-fund-source-mismatch`); the command handler passes the snapshot returned by `TopUp`/`Withdraw`. This per-entry trail is why `FundSourceStatement` is not reused for it: a statement is one row per period and fund source.
- `voidedBy` is a plain string user ID for now (no user type in the domain). Posting is implemented (see below); void is implemented too: `LedgerPeriodRepo.VoidJournalEntry` loads the entry, its period and fund source in one serializable tx, requires an open period (409 `period-not-open`), and stores the reversal, the voided entry and the new balance.

### LedgerPeriod aggregate (`domain/ledger_period.go`)
A ledger period is a book with an open date and a close date for the whole ledger. Fields: uuid, name, `openingBalance` (total, summed by the service from the period's fund sources), `closingBalance` (nil until reconciled), `openDate`, `closeDate` (both set at creation), status, `reopenReason`, `reopenedAt`, `reconciledAt`, `reportUUID` (nil until the report is generated; `domain.ReportUUID`). Entries and `FundSourceStatement` reference it by `LedgerPeriodUUID`.

- **Status** (`LedgerStatus`): `opened | closed | reconciled`. There is no `reopened` status; reopening goes back to `opened` and records `reopenReason`.

  | From | Method | To | Errors |
  |---|---|---|---|
  | opened | `Close()` | closed | `period-not-open` |
  | closed | `Reopen(reason)` | opened | `period-not-closed`, `reopen-reason-required` |
  | closed | `Reconcile(closingBalance)` | reconciled (locked), fills `closingBalance` | `period-not-closed`, `closing-balance-negative` |
  | reconciled | anything | - | `period-locked` |

- `NewLedgerPeriod(name, openingBalance, openDate, closeDate)` validation (aggregated into `invalid-ledger-period`): `name-required`, `opening-balance-negative`, `open-date-required`, `close-date-required`, `close-date-before-open-date`.
- `CanPostEntries()` is true only while `opened` (so also after a reopen, which is how the user posts adjusting entries). Reconciled is final: nothing can change.
- The aggregate does not check balances. The service must reconcile every `FundSourceStatement` first and call `period.Reconcile(closingBalance)` only when all match, passing the total of their closing balances (the aggregate does not verify the sum).

### FundSourceStatement aggregate (`domain/fund_source_statement.go`)
One fund source's balances within a period (the rows of the reconcile screen). Fields: uuid, `ledgerPeriodUUID`, `fundSourceUUID`, `openingBalance`, `closingBalance` (system balance, set by `Close` when the period is closed), and once reconciled `actualBalance`, `reconciledBy`, `reconciledAt`.

- `NewFundSourceStatement` validation (`invalid-fund-source-statement`): `ledger-period-required`, `fund-source-required`, `opening-balance-negative`. The service supplies the opening balance (previous period's closing balance, or the fund source balance for the first period).
- `Close(closingBalance)`: negative or already reconciled fails; stores the closing balance.
- `Reconcile(actualBalance, reconciledBy)`: already reconciled (`fund-source-statement-already-reconciled`), not closed (`fund-source-statement-not-closed`), empty user (`reconciled-by-required`), negative (`actual-balance-negative`) and a difference from the closing balance (`balance-mismatch`) all fail and leave the entity unchanged; otherwise stores `actualBalance`, `reconciledBy` and `reconciledAt`.
- Movement (closing - opening), difference and totals are computed in the service/read model, not stored.
- Close, reconcile and reopen are implemented (see use cases below). Void is not (its repo method is a stub).

### Category model (`domain/category.go`, table `ledgers.categories`, migration 00005)
Not an aggregate: a plain value with public fields (`UUID`, optional `ParentUUID`, `Name`, optional `Description`, `Children`). It lives in `domain` because `LedgerEntry` needs `CategoryUUID` (`apps/models` imports `domain`, never the reverse). `domain.NewCategory` validates and returns a value (not a pointer). One type serves both levels: a category has no parent and holds its sub-categories in `Children`; a sub-category has `ParentUUID` and no children (two levels at most, `category-too-deep`). Categories are global (shared by all ledger periods) and will belong to an office later (`office_uuid` is to be added to the table and the top-level unique name index). Names are unique within their level, case-insensitive (409 `category-name-taken`).

### Use cases
- `CloseLedgerPeriod` command (`POST /api/v1/ledger-periods/{ledger_period_uuid}/close`, 204): all logic lives in `LedgerPeriodRepo.CloseLedgerPeriod` (no callback). In a serializable tx it loads the period (404 `ledger-period-not-found`), calls `period.Close()` (a non-opened period fails with 400 `period-not-open`), sets each statement's closing balance to its fund source's current balance, and stores the statuses and balances all or nothing.
- `ReopenLedgerPeriod` command (`POST /api/v1/ledger-periods/{ledger_period_uuid}/reopen`, body `{reason}`, 204): all logic lives in `LedgerPeriodRepo.ReopenLedgerPeriod`. In a serializable tx it loads the period (404), calls `period.Reopen(reason)` (400 `period-not-closed`, `period-locked`, `reopen-reason-required`), clears every statement's closing balance and reconciliation result (already reconciled statements must be reconciled again after the next close) and stores the status, reason and time.
- `ReconcileFundSourceStatements` command (`POST /api/v1/ledger-periods/{ledger_period_uuid}/statements/reconcile`, body `{statements: [{statement_uuid, actual_balance}]}`, 204): all or nothing. `LedgerPeriodRepo.ReconcileFundSourceStatements(ctx, periodUUID, reconciledBy, balances)` has no callback; it validates the UUIDs (`statements-required`, `duplicate-statement`), loads the period (404 `ledger-period-not-found`) and requires it closed (409 `period-not-closed`), loads the statements (404 `fund-source-statement-not-found`), then calls `Reconcile(actual, reconciledBy)` per statement (`reconciledBy` = session subject). Failures are collected into `invalid-statement-reconciliation` with `EntityID` = statement UUID and the statement's slug (e.g. `balance-mismatch`); nothing is stored then. The period itself is not locked by this; see `ReconcileLedgerPeriod`.
- `ReconcileLedgerPeriod` command (`POST /api/v1/ledger-periods/{ledger_period_uuid}/reconcile`, 204): `LedgerPeriodRepo.ReconcileLedgerPeriod(ctx, periodUUID)` has no callback; it loads the period (404 `ledger-period-not-found`), requires it closed (409 `period-not-closed`) and every statement reconciled (409 `statements-not-reconciled`, one detail per unreconciled statement, `EntityID` = statement UUID), then calls `period.Reconcile(total of statement closing balances)` and stores status, `closing_balance` and `reconciled_at`. A reconciled period is locked, so a new period can be opened.
- Updates use one COALESCE query per table (`UpdateLedgerPeriod`, `UpdateFundSourceStatement`): a nil argument keeps the column, so a column can't be reset to NULL through them (`status` is always written).
- `ListFundSourceStatements` query (`GET /api/v1/ledger-periods/{ledger_period_uuid}/statements`): the statements of a period (404 `ledger-period-not-found`), so clients can get statement UUIDs and closing balances.
- `UpsertCategory` command (`PUT /api/v1/categories`, body `{categories: [{uuid?, name, description?, sub_categories?: [{uuid?, name, description?}]}]}`, 200 `category_uuids` in request order): creates or updates categories with their sub-categories, all or nothing. An item with `uuid` updates name and description only (the parent never changes); without one it is created. To add a sub-category to an existing category, send the category's `uuid` and `name` with the new sub-category; sub-categories not sent are untouched. Validation errors (`invalid-categories`) carry the index path in `EntityID` (`"1"`, `"1.0"`). `CategoryRepository.UpsertCategories` (interface in `apps/commands`) runs in a serializable tx and saves each item with one `INSERT ... ON CONFLICT (uuid) DO UPDATE` (sqlc `UpsertCategory`, name and description only); a changed parent updates no row and is rejected (400 `parent-category-invalid`). Parents must be top-level categories.
- `ListCategories` query (`GET /api/v1/categories`): all categories, each with its `sub_categories`, sorted by name.
- `PostLedgerEntries` command (`POST /api/v1/ledger-periods/{ledger_period_uuid}/entries`, body `{fund_source_uuid, entries: [...]}`, 201 `ledger_entry_uuids` in request order): posts many entries of one period to ONE fund source, all or nothing. The fund source is required (`fund-source-required`) and must have a statement in the period (400 `fund-source-not-in-period`). Entries are validated first (`entries-required`; `invalid-ledger-entries` with each detail's `EntityID` = entry index). `LedgerPeriodRepo.PostJournalEntries(ctx, periodUUID, fundSourceUUIDs, postFn)` runs in a serializable tx (with `commonDb` retry, so `postFn` rebuilds its entries each call): loads the period and its fund sources (404 `ledger-period-not-found`, 400 `fund-source-not-in-period`), `postFn` checks `CanPostEntries()` (409 `period-not-open`), tops up / withdraws per direction and records snapshots (`insufficient-balance` fails the batch), then entries are inserted with sqlc `:copyfrom` and balances updated with `:batchexec`. Table `ledgers.ledger_entries` (migration 00004).
- `GenerateLedgerPeriodReport` command (`POST /api/v1/ledger-periods/{ledger_period_uuid}/report`, 200 `report_uuid`): only a **reconciled** period gets a report (409 `period-not-reconciled` otherwise; 404 `ledger-period-not-found`). `LedgerPeriodRepo.GenerateLedgerPeriodReport` runs in a serializable tx and loads the domain period (`getLedgerPeriodByUUID`): a period whose `ReportUUID()` is set returns it; one that is not `IsReconciled()` fails; otherwise it reads the fund source rows and category rows (sqlc `ListReportFundSourceRows`, `ListReportCategoryRows`), builds the snapshot with `models.BuildReportSnapshot`, inserts it as jsonb into `ledgers.ledger_period_reports.snapshot` and links it with `ledger_periods.report_uuid`. Snapshot (`models.ReportSnapshot`, snake_case json):
  - `ledger`: start/close balance (the period's opening/closing balance), total inflow/outflow (sum over the fund sources).
  - `fund_sources[]`: start/close balance, total inflow/outflow (all entries, voided originals and reversals included, so opening + inflow - outflow = closing), `reconcile_status` (`reconciled`/`unreconciled`), `reconciled_by`, `reconciled_at`.
  - `categories[]`: top-level category with total inflow/outflow of its live entries (status posted, kind normal; a voided entry and its reversal are both skipped), `percentage` = (inflow + outflow) / the same sum over all categories, rounded to 2 decimals, and `tags[]`: its sub-categories with total inflow/outflow and `difference` = inflow - outflow. An entry on a sub-category counts toward its parent category and its own tag; an entry on a top-level category counts toward the category only.
- `GetLedgerPeriodReport` query (`GET /api/v1/ledger-period-reports/{report_uuid}`): the stored snapshot by report UUID, scoped by the report's `org_id` (the OpenAPI schema `LedgerPeriodReport` is bound to `models.ReportSnapshot`); 404 `report-not-found`.
- `CreateFundSource` command: builds details by type (bank requires the `Bank` input; unknown type -> `unsupported-type`), then the aggregate, then persists; returns the new UUID.
- `ListFundSources` query: returns all fund sources via the read model (no pagination/filtering/user scoping yet).

### Persistence
Single table `ledgers.fund_sources` (schema `ledgers`; each module owns its own Postgres schema). Details are flattened into columns: `owner_name` always set; `bank_*` and `account_number` nullable but enforced non-null when `type = 'bank'`. Balance is `numeric(20,2)`. Repository writes inside `commonDb.UpdateInReadCommittedTx`.

### HTTP API (`/api/v1/fund-sources`)
`GET` lists, `POST` creates (201 returns `fundSourceUuid`). Handlers translate request -> command, leaving missing bank fields as `""` so the domain factory produces the validation errors (do not duplicate validation in the HTTP layer). Errors are returned as `common.Error` values from `golang-common`, which the Echo server maps to HTTP responses; 400/401/500 response shapes are defined in the OpenAPI spec.
