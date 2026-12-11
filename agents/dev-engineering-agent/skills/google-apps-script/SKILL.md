---
name: google-apps-script
owner: dev-engineering-agent
version: dev-3.0.1
---

# Google Apps Script

## Load when
Apps Script / אפס סקריפט, script code, triggers, PropertiesService, LockService, UrlFetch, quotas, execution logs or Web App behavior. Pure Sheets formula work loads google-sheets instead.

## Procedure
1. Inspect actual repository branch, project/file/handler, execution context and current deployment evidence if available; do not assume connector supports Apps Script deployment.
2. Separate pure calculations from Sheets/HTTP I/O. Review function contracts, caller dependencies, existing triggers and failure modes. Preserve legacy identifiers needed by runtime.
3. Read ranges in batches, calculate in memory, write bounded arrays in batches; verify dimensions and preserve formulas. Avoid repeated service calls. Check current quotas against official docs when relevant.
4. For concurrent writes use appropriate LockService scope, bounded acquisition and try/finally release. Locks do not protect external writers; revalidate stale targets. Use stable idempotency keys and reconcile ambiguous write outcomes before retry. Do not retry permanent auth/validation errors blindly.
5. Use bounded retry/backoff for transient errors, checkpoint/resume for long work, redacted logs and explicit failure states. Inspect trigger ownership and schedule before proposing changes.
6. Test pure functions, syntax, fixtures, error paths, duplicate prevention and rollback in isolated DEV/sandbox; load financial-qa or apps-script-security only if relevant. Never execute side-effecting tests on production without separate approval.
7. For approved writes verify actual target, expected result and readback; distinguish static checks, sandbox execution, live execution and deployment status.

## Guards
Never store secrets in source. Financial writes require Gabi-approved semantics, source-of-truth, scoped approval and readback. No new trigger/deploy/permissions without approval. No runtime claim from static source.

## Done
Root cause, targeted patch, test evidence, explicit unrun integration checks, rollback, GitHub handoff.

## References
https://developers.google.com/apps-script/guides/support/best-practices
https://developers.google.com/apps-script/guides/services/quotas
https://developers.google.com/apps-script/reference/lock/lock-service
