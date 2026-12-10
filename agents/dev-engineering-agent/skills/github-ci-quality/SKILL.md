---
name: github-ci-quality
owner: dev-engineering-agent
version: dev-3.0.1
---

# github-ci-quality

## Load when
GitHub Actions, CI, checks, workflow performance, release checks, בדיקות גיטהאב.

## Procedure
Inspect existing workflows and status before proposing changes. Use path-scoped checks where safe, least privilege, pinned dependencies and deterministic tests. Measure duration and cache hit rate before optimizing. Do not enable workflows or change secrets, branch protection, permissions or deployment without explicit scope. Never substitute static checks for live acceptance. For no existing CI, propose a minimal offline validation first.
## Done
Verified checks, scope, failure behavior, rollback and measured or explicitly unmeasured performance.
