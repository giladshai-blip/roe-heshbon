# DEV 3.0.1 — offline acceptance and native release gate
Date: 2026-12-11. Candidate test commit: 43c574e140ef8d0339308cfa6d38e7619511ce01. This supersedes the offline outcome (not the historical evidence) in dev-3.0.1-regression-20261211.md.

## Executed and verified
Run: node tests/dev-3.0.1-integrated-offline.cjs
119/119 reported checks PASS: 12 syntax, 38 sync/recovery, 9 formula guard, 15 rolling, 1 aggregate assertion covering the original 14 cash-date assertions, 21 cash-date boundary cases, 11 annual parity/continuity/reserve checks, 9 dashboard mock/formula-construction checks, 3 legacy CORE entry-point isolation checks. Both prior boundary failures now pass. The integrated harness was read back and rerun against exact fetched source blobs. These are offline checks, not native Sheets formula evaluation or live Apps Script acceptance.

## Integrated changes
- Safe integer arithmetic and explicit verified/estimated card-date evidence; reject invalid events and reserve flags.
- Common annual 2027 scenario helper with both existing public/internal wrapper names preserved; verified before/after parity and 730 synthetic daily rows over two scenarios. Existing calendar assumptions unchanged.
- Dashboard DEV target isolation, preflight before destructive rebuild, reactive rolling forecast source with central recovery gate and complete unique 30-day window. Legacy CORE-only write paths refuse DEV. Dashboard formula strings and guards tested in mocks, not evaluated natively.
- The branch advanced during this task; intervening changes in the two boundary fixes, dashboard and legacy isolation were re-read and included in the verified integrated state rather than overwritten. No claim that all intervening commits were authored by this session.

## Tested source blobs
- Code.gs 372c184a67a6805aed03623dbf1a3c391945522b
- Dashboard.gs 39b1fa18f61ffb6f11348aeb29941c4c30350785
- CashDateForecast.gs 3026a3696743e17ffff53c0143eb75902dbf0743
- CashDateScenarioAdapter.gs 2801684dbff13a93ef35a0c139b061ead726a079
- CashDateInstall.gs 9fd2ab86705c78afcea2feb1a58618d39b735267
- CashDateParallel.gs 35cf03bb195435ec16d90238fded990f5aa81e1f
- CashDateBackup.gs 0edc84bed9b08353e43ef63a4b1242d2d8b20621
- CashDateCoreAcceptance.gs a2c80cb4afeca84ee291cc84021936b32cc4c125
- CashDatePreview.gs 32d495e3fc88b1eef68191b0cabdfa2038012fea
- RollingRuntimeTests.gs 824c6b5a57bb3ab48582010b9046e4e28fc2aa4e
- sync-formula-guard.mock.cjs 88471f828222275b98422cf074ebfb4f4d4b805e
- dev-3.0.1-cash-date-boundary.mock.cjs 2b27970b0bf0e9e88b5a56fcab99b5bb8b777a24
- dev-3.0.1-integrated-offline.cjs ef4a01b683b762e58db2d0b102517a0bcdf36b95

## Native release gate — BLOCKED
Read-only DEV workbook inspection confirmed the intended isolated target and Asia/Jerusalem timezone, central QA B2 has its original formula and A65:B66 remain empty. The new recovery migration is not installed. No live workbook or Apps Script writes were made. Current tools can read Sheets and change GitHub, but cannot install or execute the live Apps Script project. Do not manually populate the recovery marker or interpret a legacy QA result as new gate acceptance.

Ordered acceptance in isolated DEV only, after private backup and explicit scope:
1. Verify target, installed script inventory, script properties/trigger ownership (never expose credentials), backup and rollback. Install the complete compatible DEV source set together, not isolated helper files.
2. Run installSyncRecoveryQaGateDev; verify labels, formulas and state, then run runRollingRuntimeAcceptance. Confirm 59 controls, 30 distinct forecast days and rolling model checks.
3. Run installDashboardV5100 and runDashboardSelfTestV5100 in isolated DEV; verify native formula recalculation and compare Core/dashboard after source edits, invalid dates, missing days, duplicate dates and PENDING recovery.
4. Exercise sync recovery/failure injection only with approved sandbox fixtures; verify idempotent replay, backup and no production writes. Check forecast membership, annual rollover, wealth transfer reconciliation and calibrated assumptions with Gabi; no implied approval of new financial semantics.
5. Test new-chat routing, decision evidence and ambiguous approvals through actual independent agent runs; measure baseline/candidate latency. These have not been behaviorally verified here.
6. Only when gates pass, reconcile release metadata, target configuration and version, preserve rollback, and request explicit promotion approval. Do not merge entire DEV into CORE on offline evidence alone.

Status: offline validated, native acceptance blocked. Keep dev-3.0.1 and promotionReady=false. CORE main unchanged; no deployment, trigger change or financial mutation.
