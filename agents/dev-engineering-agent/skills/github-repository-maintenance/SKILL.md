---
name: github-repository-maintenance
owner: dev-engineering-agent
version: dev-3.0.1
---

# github-repository-maintenance

## Load when
repository hygiene, repository audit, dead files, duplicate docs, branch cleanup, ריפו ניקוי.

## Procedure
Inspect tree and targeted references; classify canonical, runtime dependency, test, historical, orphan candidate. Verify inbound references, scripts, workflows and external contracts before moving files. Prefer excluding historical files from default reads over deleting them. Separate branch/PR cleanup from content changes; retain backup refs and rollback paths. Compare main/dev without assuming ahead means safe. Never rewrite history or remove financial evidence, secrets protections or approval gates. Require scoped approval for destructive cleanup.
## Done
Dependency evidence, explicit proposed scope, tests, readback and rollback plan.
