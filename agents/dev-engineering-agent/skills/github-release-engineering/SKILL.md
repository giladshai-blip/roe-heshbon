---
name: github-release-engineering
owner: dev-engineering-agent
version: dev-3.0.1
---

# GitHub Release Engineering

## Load when
GitHub, branch, release, version, restore, rollback, merge or source/version drift.

## Current model
- `main` = approved Gabi production; `dev` = Doron development.
- Release format `dev-MAJOR.MINOR.PATCH` on dev and `core-MAJOR.MINOR.PATCH` on main.
- Promotion preserves numeric version and requires tests, readback, consistent metadata and explicit approval.

## Procedure
`Inspect release.json → Check history/drift → Classify version → Approval → Mutate → Test/Status → Readback → Handoff`

## Guards
- Never infer version from memory.
- Legacy Build IDs are not Release Version.
- Restore uses latest approved main for scoped components, or explicit backup ref.
- Every write/branch/release mutation requires Approval Gate.
