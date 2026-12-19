# Issue 45 — rolling cash-date comparison

Read-only candidate, 2026-12-19. No trigger, activation, bank anchor edit, sheet write, or release bump. Depends on getSheet_, dayKey_, addDaysKey_ and forecastWindow_. This is a parallel calculation. Do not replace the live snapshot until the remaining checks below pass.

## Inputs and interpretation

- Read the current partial month unchanged from תזרים A2:G32. Require continuity to תחזית מתגלגלת A16:I381. The original opening and every daily closing are checked. The current horizon is not the 2027 legacy Gantt.
- B27 in תקציב יעד 2027 already includes B16. Remove that reserve once from the 15th in base. Restore it only in withReserve. Keep the 10th car installment through B13 and the 28th building payment. Block inconsistent car end dates. Costs without a known date stay on the 15th and are flagged.
- previewRollingCashDates45_ takes asOf (Date), settledIds (bank-matched IDs), cards (one net record per account/cycle), overrides (other reconciled rows), and assumeInBudget (false unless explicitly simulating). Never pass raw purchases. For supplied schedules map the stable ID and unique transaction refs, account, original budget cycle YYYY-MM, source date from and slot, amount in agorot, actual bankDate, date evidence verified/estimated/unknown, inBaseline:true and settled:false. Only use verified for confirmed bank dates. The examples in cash-date-45.cjs are synthetic.
- The optional estimated run assumes each positive next net charge from כרטיסי אשראי A:F is an unsettled part of that month's budget. It uses billingDate, not purchase date. This is NOT proof of bank settlement or inclusion. Explicit schedules take precedence by account. Missing schedules, unsupported net credits and uncovered months keep the existing estimate. Unmatched card credits must be reconciled before activation.
- Income and obligations move from an existing bucket only. A redemption must match the original net receipt, with separate IDs and gross less withholding. Reconcile to actuals upstream. A new receipt outside the baseline requires a reviewed source update first. Do not add it twice.
- daily and months are in integer agorot. windows follow the dashboard in shekels. Compare original vs withReserve to isolate timing, then withReserve vs base for reserve cost. A cross-month change must reconcile to the explicit amount shifted. Conservative intraday low assumes debits first. Monthly totals with reserve must equal the baseline plus dated shifts.

## Evidence and remaining checks

Run node --test tests/cash-date-45.cjs. 23 tests passed. Existing runCashDateForecastTests in DEV passed 14 assertions. Local read-only replay used de-identified sheet extracts and the DEV forecastWindow_ helper. No workbook data is committed.

| Snapshot | Original vs unchanged schedule | Optional billing date scenario | 30-day low vs original, reserve included |
|---|---|---|---|
| DEV, window starting 2026-12-08 | 365/365 equal | 14 daily closings changed | changed |
| CORE, window starting 2026-12-19 | 365/365 equal | 14 daily closings changed | unchanged |

Both inputs covered 12 months. All three windows had 30 days. The timing-only closing matched the original in every month. Windows start on different dates and are not a parity test between environments. The reserve-free output is a separate scenario, not a promised improvement.

Before activation, run checkCashDateCandidate45_ in the isolated native Apps Script project with a current anchor. Verify actual schedule mapping, matched bank IDs, installment end and any redemption receipts. Reconcile the installed rolling source and dashboard against the approved release and check native KPI parity. The current main snapshot reader still uses the legacy annual sheet. Keep the comparison isolated until parity, recovery and promotion approval are established. No full DEV merge.
