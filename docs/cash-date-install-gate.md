# Cash-date engine installation gate (#45)

Status: DEV only. Preview ran in Apps Script; user reported runtime and dashboard tests passing. Backup created and confirmed in Drive. Formula parity verified by backup script; triggers/properties/deployments not verified.

## Blockers
- Future monthly card totals are unknown. Confirmed monthly due day is 15, but historical off-cycle bank debits exist. Do not treat residual budget as verified card debt.
- Fixed expense budget is an estimate; map every direct bank debit to budget membership before promotion. Do not add card purchase rows to bank debits.
- Bank anchor dated 2026-12-03; fresh sync alone does not establish bank balance.
- Car actual November amount matches annual budget; planned amount differs. Preserve both until reconciled.
- Existing annual sheet formulas use average daily expenses and hard-coded pre-2027 building day 23. Preview scope is Jan–Mar 2027 only. Do not replace full-year range with partial results.
- Existing annual first salary / one-off classification must be checked before replacing income columns; future dated events and month rollovers require tests.

## Release gate
1. Verify recurring direct bank debits and off-cycle exceptions, and reconcile actual credit card aggregates with budget membership.
2. Refresh bank anchor and verify forecast starting balance.
3. Produce parallel daily scenario for full annual horizon; test loan end, reserve separation, duplicate prevention, monthly totals, and rollover.
4. Verify backup recovery including trigger inventory and script properties without logging secrets.
5. Obtain explicit promotion approval after tests and readback. Do not install triggers or change active annual formulas before gate passes.

## 2026-12-08 sandbox acceptance
- Apps Script reported 14 engine tests, 24 monthly reconciliations and 730 daily rows with readback. Independent Sheets read verified 730 rows, 24 balanced month/scenario groups and car expense reduction from April.
- Transaction source contains 2232 rows and no duplicate transaction IDs. September–November bank records support car day 10, savings day 15, historical building day 28, Maccabi day 10 (one observation), bank fees day 1–2 and off-cycle MAX debits. These are observations, not guaranteed future recurring amounts. No verified future monthly card aggregate or complete fixed-cost membership map exists.
- Production promotion remains blocked on source freshness and expense reconciliation. Sandbox success is not a production release. Keep current formulas and triggers unchanged.

## Fixed-cost reconciliation follow-up
- User reconfirmed the bank anchor on 2026-12-08; source date was updated and read back. Exact observation time is unknown, not midnight despite date-only representation.
- December RiseUp budget contains 31 positive fixed envelopes; their aggregate matches the rounded 2027 fixed-budget baseline to rounding precision. Only four envelope suffixes matched transaction commitment IDs exactly. Amount-only matches are candidates, not proof of identity or recurrence.
- The separately planned building fee has no verified budget-envelope mapping; do not assume it is already included or add it twice. Installment tracking is partial; final installment does not establish that recurring insurance ends. Historical Maccabi bank debit and recent card charge must not both be projected as the same obligation.
- Keep baseline and production unchanged until envelope membership, direct-bank exceptions and future renewal/installment assumptions are resolved. Allow clearly labeled scenario estimates but not verified cash dates.

## Improved envelope join
Match the envelope suffix against transactionId OR commitmentId, not commitmentId alone. For December positive fixed envelopes this resolves 29/31 to a unique source type: creditCard 4124.98 NIS, checkingAccount 958.99 NIS, unresolved 426.19 NIS (339.92 and 86.27, both raw envelopes have no actuals). Total 5510.16 NIS. Maccabi resolves to creditCard in this budget; do not duplicate historical checking debit. Building fee not found among matched envelopes; membership remains unresolved. This is a December budget mapping, not proof of future recurrence, debit dates or complete annual budget. No financial data changed.

## Annual Gantt formula migration (2026-12-08)
User explicitly requested switching the engine. The production spreadsheet annual Gantt E16:E380 was migrated to dynamic formulas implementing the tested 2027 expense-date scenario (with reserve). Backup formula parity for all 365 previous expense formulas verified before write. Annual income and one-off columns were checked against the parallel snapshot before migration and unchanged. Independent readback confirmed 365/365 opening, outflow and closing values matched the published scenario within half an agora. C13 labels the estimate and assumptions. This is a Sheets formula implementation of the scenario, not an Apps Script Core deployment or repository promotion. For dates outside 2027 formulas deliberately return NA; year rollover must be addressed before that date range changes. Rollback: restore E16:E380 formulas and C13 text from verified backup, without replacing the live spreadsheet. No change to short-term cash forecast, triggers, or main branch. Remaining limitations: residual and reserve assigned to 15, building assumed in budget, unverified exceptional charges/renewals. Parallel sheet is a manual snapshot; annual Gantt formulas recalculate from referenced cells.

## Live Core view acceptance
2026-12-08 12:50 Israel time: user supplied Apps Script execution log reporting CORE VIEW PASS, 14 engine tests, 365 annual rows, 30-day coverage and dashboard/budget KPI parity. Existing short-term calculation retained. Annual formula migration accepted operationally as an estimated scenario. Full production release not approved or performed: main release metadata and dev release metadata describe incompatible architectures; dev explicitly disables promotion. Do not merge whole dev or change release version based on this acceptance. A scoped release requires explicit approval and a compatible release plan. Annual year rollover, short-term cash reconciliation and unresolved expense assumptions remain open.

## Architecture reconciliation (2026-12-10)
The user reaffirmed Gabi on main and Doron on dev. Prior single-branch/promotion-disabled statements above are historical. Do not infer installation approval from repository reconciliation. The financial acceptance blockers, year rollover and live verification requirements remain open; keep current formulas and triggers unchanged during DEV reconciliation.
