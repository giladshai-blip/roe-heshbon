---
name: github-repository-performance
owner: dev-engineering-agent
version: dev-3.0.1
---

# github-repository-performance

## Load when
repository performance, repo optimization, GitHub latency, API calls, ריפו, ביצועי גיטהאב.

## Procedure
1. Pin the intended branch head for the task. For a known-path or targeted read optimization, do not inventory the recursive tree. Only for repository-wide inventory or size analysis, inventory the recursive tree once, check truncation, group blob bytes and classify active vs historical. Distinguish repository size from clone size, context size and end-to-end latency.
2. Fetch exact paths or supported line ranges; reuse verified content by repo/ref/SHA within the conversation. Independent reads may be batched in one orchestration call with bounded concurrency; count actual API requests separately.
3. Inspect targeted diffs rather than full history; avoid repeated repo discovery and full-tree reads. Recheck head before writes, promotion or suspected changes; invalidate changed paths and dependent conclusions.
4. Measure matched scenarios (cold/warm, same task and model, at least five repetitions where feasible): API calls, bytes loaded, elapsed time median and range. Report unavailable metrics.
5. Preserve history, backups, canonical refs and financial controls. Never force-push, prune branches or delete historical files just to claim speed. No new permissions or background jobs.
## Done
For targeted optimization: before/after read-plan comparison, relevant regression and readback; inventory only for repository-wide scope. Distinguish planned request counts from observed requests, and disclose unmeasured actual latency.
