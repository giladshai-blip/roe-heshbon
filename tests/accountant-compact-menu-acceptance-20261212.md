# Compact Accountant menu — candidate acceptance, 2026-12-12

Scope: user-approved development of five flat menu actions. No installation or production promotion.
Existing DEV and recovered CORE active source files remain unchanged. No financial record, formula, manifest, trigger or automation was edited.

## Candidate artifacts
- DEV isolated candidate (not for installation): candidates/accountant-compact-menu/Code.gs, blob 5f23d8070d281c537f1f262ca380e8d8f83ba18d, source commit 6553ca51a652dbba8a208ed8df651a76b5715ec2.
- CORE-only isolated candidate: recovery/core-only/accountant-compact-menu/Code.gs, blob 318fb7d8fdd5670762912248b5701dc5500be9f0, source commit 0a94502d26ea38257f4fe5dae7760fe51fc65137. Based on previously owner-export-verified recovery Code.gs, not the older approved main or DEV source. Do not install before native acceptance and explicit promotion.
- Exactly five menu items. Reuses existing sync, forecast refresh and health functions. Latest sync reads actual RiseUp attempts and does not mistake a forecast refresh for sync.
- New anchor UI requires a same-day actual bank observation timestamp, a valid amount and explicit confirmation. Uses existing script lock, QA gate, minimal three-cell write, local preimage journal, readback and conflict-aware rollback. Timestamp precision is minutes; user attestation is not independent bank verification. Late ingestion is not proof of bank inclusion.

## Executed evidence
- Mock UI / target guard / input / cancellation / lock / journal / rollback / sync-log tests: 25/25 for each candidate (50 executions).
- Existing CORE bank-anchor mock regression: 20/20 against CORE candidate.
- Both candidate sources parse; combined CORE candidate and archived Dashboard.gs parse.
- Read-only CORE sync-log header check: first 8 headers match exact contract.
- Sources and test code saved and read back in GitHub. Tests: tests/accountant-compact-menu.mock.cjs (a6dbc5ddac47469f3b512b2298eb206e6dc73fc2). Tests replace the native preflight and numerical verifier with controlled stubs; they do not establish native formula recalculation or persistence.

## Remaining acceptance
- Verify complete installed project source and actual onOpenAccountantUIV1 handler; it may override the simple onOpen menu. No trigger replacement or duplicate trigger is authorized.
- On an isolated compatible workbook, execute native UI/Apps Script checks: render five entries, verify actual time parsing, target/QA gate, cancel, confirmed synthetic anchor, formula/dashboard parity, concurrent sync, interrupted write, recovery and restore; confirm unrelated cells unchanged. Validate recovery across a hard interruption, including publication/cleanup ordering. Verify existing forecast-refresh behavior and latest sync status in native UI.
- Confirm source parity and rollback path before handing over the changed CORE file for installation. No independent access to installed Apps Script runtime is currently available. Do not treat mocked acceptance as release approval.
- Existing integrated release gate stays closed; no new integrated version assigned. User approval here was for development; no automatic production deployment.

Status: MOCK_PASS_NATIVE_PENDING.
