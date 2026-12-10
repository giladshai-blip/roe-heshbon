# Recovery QA gate — DEV 3.0.1 candidate

Read-only DEV sheet inspection confirmed original B2 formula and unoccupied A65:B66, 59 existing checks. No live sheet writes or Apps Script execution.

62/62 JavaScript tests: 9 formula guard, 38 synthetic sync/budget/gate cases, 15 rolling tests. Includes blocked base, unknown state, orphan PENDING, journal failure, ready publication failure, formula drift, migration idempotency and occupied range rejection. Sheet formula calculations are simulated in gate tests, not native Sheets acceptance.

Explicit DEV-only migration `installSyncRecoveryQaGateDev` preserves original 59-check formula in B66 and wraps B2 with B65 recovery state. PENDING before financial writes; READY only after health, log and journal clearance. Gabi reads both B2 and A65:B66 in the new runtime; missing or invalid state fails closed. Install requires no pending recovery and exact baseline formula; partial migration may need manual repair. Interrupted marker/journal clearance leaves PENDING even without a journal; no automatic unblock. If Apps Script/Sheets itself is unavailable or users modify cells, gate readback can fail; this is not ACID and does not replace backup or protection. No change to approved CORE or live DEV sheet.

Next: explicit DEV installation/readback, native formula acceptance, durable private backup and measured runtime tests; promotion remains blocked.
