# DEV regression — 2026-12-11
Scope: offline JavaScript tests against current repository source, synthetic fixtures only. No Apps Script deployment, spreadsheet writes, financial data changes or production promotion.

## Executed
- Sync/recovery/budget/public QA mocks: 38/38 PASS.
- Formula guard: 9/9 PASS.
- Rolling runtime: 15/15 PASS, with Utilities.formatDate stub using Intl timezone formatting.
- Existing cash-date tests: 14/14 PASS.
- New cash-date boundary harness: 14/16 PASS, 2 FAIL; persisted harness rerun from exact readback.
- Syntax compilation of Code.gs, Dashboard.gs, CashDateForecast.gs, CashDateScenarioAdapter.gs, RollingRuntimeTests.gs and sync-formula-guard.mock.cjs: 6/6 PASS. Syntax counts separate from behavioral test counts.
- Total behavioral/synthetic assertions: 90/92 PASS. The two failures are intentionally retained.

## Findings and deferred fixes
1. Cash-date arithmetic validates individual safe integers but not accumulated results. Synthetic opening near MAX_SAFE_INTEGER plus income returns unsafe balance instead of rejecting. Add checked integer arithmetic for daily sums, residual, opening/closing and intraday low when scripts are updated.
2. Scenario adapter accepts arbitrary nonempty bankDateEvidence and treats it as estimated. Proposed fail-closed validation: resolve supported evidence vocabulary from all callers; reject unknown values and preserve explicitly estimated valid dates. This is an input-contract gap, not proof that a wrong live charge occurred.

Run new regression: node tests/dev-3.0.1-cash-date-boundary.mock.cjs (currently exits 1).

## Source blobs
- Code.gs: 372c184a67a6805aed03623dbf1a3c391945522b
- Dashboard.gs: 01baaaa83844cbca286eafecb26617681d86810d
- CashDateForecast.gs: c9a6e7f3f322eefdb7448197c3f319ceb57611b2
- CashDateScenarioAdapter.gs: ef0e7f9b6f2b4d80709ec0428c7edd7fd8036a6b
- RollingRuntimeTests.gs: 824c6b5a57bb3ab48582010b9046e4e28fc2aa4e
- sync-formula-guard.mock.cjs: 88471f828222275b98422cf074ebfb4f4d4b805e
- New boundary harness: 2150399cebb20f5b9c3125d1f8cd5dc5eb4b6b02

## Pending
Native DEV recovery QA installation, formula evaluation, private backup and failure injection, dashboard parity after edits, rolling/wealth reconciliation, expense membership and annual rollover. Gabi decision quality and fresh-chat behavior require actual independent scenario runs: missing evidence -> no unconditional GO; critical liquidity -> no positive recommendation; stale task -> recheck; incomplete sync -> no verified zero; ambiguous approval -> no mutation; internal transfer -> no duplicate wealth. These agent scenarios have NOT been behaviorally executed in this test run. Real response latency unmeasured. No new release; promotionReady remains false.
