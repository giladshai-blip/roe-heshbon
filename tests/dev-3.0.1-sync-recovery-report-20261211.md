# DEV sync recovery — 2026-12-11

Candidate on existing dev-3.0.1 reconciliation line. Not a release or deployment approval.

- 9/9 formula guard tests, 22/22 synthetic sync/budget/recovery tests, 15/15 rolling runtime tests with date utility stub; total 46/46. Syntax parsed in JavaScript; no real Sheets writes or RiseUp calls.
- Budget validation occurs before transaction writes; pending recovery forces budget replay even on matching hash. Sync status distinguishes transactions changing from unchanged budget.
- Journal holds only target/mode/month/formula digest/timestamps and phase in Script Properties. On caught failure restore prior refresh timestamp if current marker matches attempted marker. Pending journal allows same-mode, same-month replay with unchanged formula digest. A conflicting marker, changed formula digest or changed month blocks automated replay. History backfill does not publish regular freshness.
- Not ACID: existing financial writes remain and are replayed; no durable backup of financial rows, no automatic formula restoration, no protection against every concurrent manual edit. Hard termination after marker publication can temporarily show a new timestamp until recovery; script Health Check flags the journal but Sheets-only QA does not yet read it. Verify actual Apps Script timestamps, property permissions, failure injection, recovery status, and live performance in isolated DEV before promotion. No real runtime benchmark measured.
- CORE/main and production Sheets unchanged. Version metadata remains dev-3.0.1, promotionReady=false.
