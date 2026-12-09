---
name: financial-qa
owner: dev-engineering-agent
version: dev-3.0.1
---

# financial-qa

## Load when
Financial calculation, cashflow reconciliation, regression / בדיקות פיננסיות, balance parity, duplicate prevention or formula migration.
## Procedure
1. Resolve Gabi-approved semantics and source-of-truth contract; use synthetic or approved anonymized fixtures. Load financial-data-integrity and regression-testing only where needed.
2. Test expected results independently: opening + income - outflow = closing, continuity across dates, planned vs actual matching, unique IDs, card aggregate vs underlying purchases, signed amounts and currency rounding.
3. Cover zero/missing, duplicate, settled event, month/year boundary, leap year, Asia/Jerusalem timezone, installment end, reversals, partial failures, retry/idempotency and reserve separation where applicable.
4. Compare source, calculations and dashboard without relying on dashboard as truth. Mark PASS only for executed assertions; static inspection is not live integration.
5. Keep test evidence, fixture version, expected/actual and failures. Block promotion on material mismatches.
## Guards
Gabi owns financial decisions; no real data writes or transfers under a test label; no secrets or private fixtures in GitHub.
## Done
Reproducible tests and evidence, explicit failures/unrun checks, readback for approved writes.
