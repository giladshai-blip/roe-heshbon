---
name: google-sheets-optimization
owner: dev-engineering-agent
version: dev-3.0.1
---

# google-sheets-optimization

## Load when
Sheet lag, slow formulas, excessive recalculation, spreadsheet performance / גיליון איטי / אופטימיזציית נוסחאות.
## Procedure
1. Establish measured baseline (same data size, operations, repetitions, execution context); record elapsed time and service call count where observable.
2. Identify actual bottleneck: open-ended ranges, repeated lookups, volatile functions, cross-file imports, duplicated calculations, heavy conditional formatting or service I/O.
3. Prefer bounded ranges, shared helper calculations, batched calls and one KPI owner. Preserve semantics, data types, blank/error behavior, date handling and spill ranges.
4. Compare sandbox before/after with identical fixture, totals and formula parity; test growth and edge cases. Measure again and disclose variance. If unable to measure, label optimization unverified.
## Guards
Do not replace live formulas, remove formatting, install caching or change financial logic without scoped approval. Never trade correctness for speed; stale cache cannot substitute for freshness.
## Done
Measured baseline and comparison or explicit measurement blocker, regression results and rollback plan.
## References
https://developers.google.com/apps-script/guides/support/best-practices
https://developers.google.com/workspace/sheets/api/troubleshoot-api-errors
