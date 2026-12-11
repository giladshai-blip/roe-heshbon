# CORE-only bank anchor parity candidate — 2026-12-11

## Scope and target
The owner requested CORE-only installable script files. The prior CORE-only incident recovery artifact (commit 201c7280a1f17180b4bf0b447dc26d95ad312037) completed a read-only native preflight and a no-change native sync, corroborated by the CORE sync log at 23:41 (247 checked, 133 protected formulas, 0 new or updated, 49/10/0 central checks, READY). Do not deploy src/Code.gs from DEV to CORE. This separate candidate replaces only Code.gs, retains the CORE bound-target guard, and derives from the recovered CORE artifact, not a wholesale release promotion.

## Candidate
- File: recovery/core-only/bank-anchor-parity/Code.gs; immutable code commit e5d4f18b14e4b1936f400cbd0e52e3e6f8a23261.
- Explicit read-only preflight, migration of only CASHFLOW C2:D2 and CONFIG B21, planned suffix preserved, existing bank anchor and transactions untouched. The firstSeenAt rule remains an estimate and the central anchor-day uncertainty warning remains visible. No assertion of actual bank inclusion.
- Lock; formula-only backup in script properties, journal and PENDING gate; independent numeric checks of bank estimate, daily and month-end delta, rolling link and central QA; explicit rollback after interruption or success, with conflict detection. Sync and history refuse old/mixed formulas or a pending migration. No new trigger, setup, external API call, or unrelated financial write during migration. A rollback restores original formulas; the operator must then restore the prior CORE recovery source before resuming sync. A hard crash or external concurrent edit may require manual recovery; no claim of transactional database semantics.
- Operator sequence: backup installed Code.gs, replace only Code.gs with the CORE candidate; run checkCoreBankAnchorParityReadOnly, require CORE_ANCHOR_PREFLIGHT_PASS; then run installCoreBankAnchorParity, require CORE_ANCHOR_PARITY_PASS; inspect independent live readback before syncRiseUpV5; if CORE_ANCHOR_ROLLED_BACK restore prior recovery source; if pending or CORE_ANCHOR_RECOVERY_REQUIRED do not sync, run rollbackCoreBankAnchorParity and require rollback pass before restoring source.

## Evidence
- Direct live read-only preimage: legacy balance formula matches exactly, both forecast formulas match known pattern, planned suffix retained, journal payload 5,750 UTF-8 bytes, rolling B5 links to month-end. Current transaction ambiguity not resolved. No private balances or transaction IDs stored here.
- 20/20 CORE candidate mock checks passed from GitHub readback; syntax passed. Tests: tests/core-bank-anchor-parity-candidate.mock.cjs, commit 466c55ac1616b6d1df9d915cc7867490de521bb1. Includes both anchor policies, boundary, foreign-target, read-only, idempotence, numeric mock, lock, invalid journal, rollback, hard interruption simulation, formula guard. These are synthetic results, not live Sheets recalculation.
- DEV baseline regression remains 150/150 and 14/14 syntax (previous run). CORE candidate native preflight/migration/sync not yet executed. No writes to live sheets, triggers, Apps Script or main during this task.

## Promotion review
Main remains approved baseline; dev remains unapproved. Candidate is ready for scoped operator native validation, not production release approval. Must verify actual bank inclusion separately, native migration/readback and post-migration sync, source/installed parity, and other open release gates before formal promotion.
