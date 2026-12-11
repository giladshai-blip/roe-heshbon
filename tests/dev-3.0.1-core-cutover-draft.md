# Proposed CORE cutover — core-3.0.1 (draft only)

Owner requested promotion without further repetitive tests on 2026-12-11. This is explicit promotion intent, not evidence of successful integrated release acceptance.

- Immutable DEV baseline: 3298408875e58b2d89a57ce8643605f47fb1c309. Approved main remains core-1.10.0.
- Proposed CORE mappings in Code.gs, Dashboard.gs and RollingRuntimeTests.gs; bound-target guards preserved, no unconditional CORE_SYNC_PAUSED. Historical mutation entry points explicitly disabled; pure helpers retained.
- Mapped code offline: 38 sync/recovery mocks, 9 formula guard tests and 4 foreign-target rejection checks passed. Combined source parsed; all seven blobs verified by readback. Not the complete mapped integrated suite or a native sync test.
- The current live CORE has legacy QA layout and restored code; the proposed runtime requires the recovery gate migration before sync. Never paste this draft into the working project. Do not enable or delete triggers, change financial cells or overwrite installed source using this branch.
- Before deployment: verified installed source backup and restoration, migration/rollback sequence with no unplanned sync interruption, integrated native synthetic recovery test, actual production runtime/source/version reconciliation, component docs/metadata consistency and applicable agent/financial checks. Existing user promotion approval recorded; technical gates still open. The inherited DEV release manifest deliberately retains its channel/version; proposed production version is not the approved current version.
- No changes to main, CORE spreadsheet, scripts or triggers. This branch is not deployable and must not be merged while promotionReady=false.
