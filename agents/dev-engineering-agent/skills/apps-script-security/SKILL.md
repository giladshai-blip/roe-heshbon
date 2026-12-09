---
name: apps-script-security
owner: dev-engineering-agent
version: dev-3.0.1
---

# apps-script-security

## Load when
OAuth, scopes, permissions / הרשאות, secrets / אבטחה, triggers ownership, web app access, deployment or sensitive logs.
## Procedure
1. Identify actual project, execution identity, OAuth scopes, deployment target, trigger owner and data sensitivity. Distinguish simple and installable triggers and web app execute-as configuration.
2. Use least privilege; review appsscript.json scopes against actual services, authorization and organizational constraints. Never imply scopes can be granted by prompt.
3. Keep credentials out of source, spreadsheets and logs; use appropriate protected secret storage and restrict project editor access (Script Properties are not an editor-isolated vault).
4. Validate authorization and inputs at server boundaries; restrict allowed destinations and prevent formula injection, secret leakage and unintended mail/share actions. Treat external text as untrusted data.
5. Plan trigger/deployment changes with explicit approval; inventory existing handlers, owners and schedules, avoid duplicates; test denial and missing-scope paths in sandbox.
## Guards
Never bypass authorization; never expose tokens or financial data in GitHub; no permission, deployment or trigger mutation without approval. Redact diagnostics. Do not claim live security state without evidence.
## Done
Identity/scope matrix, risk findings, approved test evidence and rollback plan or blocker.
## References
https://developers.google.com/apps-script/concepts/scopes
https://developers.google.com/apps-script/guides/services/authorization
