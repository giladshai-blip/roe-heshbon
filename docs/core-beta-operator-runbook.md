# Beta operator runbook — proposed core-3.0.1 (NOT DEPLOYED)

## Evidence and scope
- Source package pinned to 01c87a7a9aeed94033f9a77b9ecb67fff6735d64. Candidate branch only. Approved main remains core-1.10.0; DEV remains dev-3.0.1.
- 142 mapped offline checks and 15 syntax/namespace checks PASS, rerun after readback. Rehearsal source exactly embeds mapped Code, Dashboard, RollingRuntimeTests, CashDateForecast and CoreBetaSetup; syntax and rejection of CORE target verified.
- Owner-only rehearsal copy was made from the restored CORE backup, because the restored live Dashboard is the older layout (Y19 and A35 absent). Prior native formula acceptance did not test a full Dashboard rebuild from this restored layout.
- Integrated rehearsal is not yet run; actual restored script inventory, manifest, local-only code and rollback verification remain open. No changes to live workbook, scripts, credentials, triggers or main.
- Proposed component release mapping is recorded separately in release.json. Current branch/repository release is deliberately not relabeled as approved. Promote only after complete acceptance, active docs/agent metadata reconciliation and source parity; prior approval intent recorded.

## A — Run once, only in rehearsal workbook
1. Open https://docs.google.com/spreadsheets/d/1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY/edit (BETA REHEARSAL).
2. Extensions > Apps Script. Add a new script file BetaRehearsal. Paste all contents from https://github.com/giladshai-blip/roe-heshbon/blob/01c87a7a9aeed94033f9a77b9ecb67fff6735d64/tests/dev-3.0.1-beta-rehearsal.gs . Do not replace copied scripts, run copied menu/sync, or install triggers.
3. Save and run runBetaRehearsal. Send complete execution log. Expected BETA_REHEARSAL_PASS. Test performs actual native migration and dashboard rebuild on private disposable copy plus synthetic sync failure/replay using temporary tabs, simulated API, credential, and trigger inventory. No actual RiseUp or real trigger edits.
4. STOP on any failure. Do not install in CORE until Doron verifies result and releases cutover gate.

## B — Preparation for production (only after A passes and technical gate is cleared)
- Keep a fresh private workbook copy immediately before cutover; confirm exact restored script source in backup, including manifest, local-only VerificationCenter.gs.gs, VerificationCenter.html, WixSync.gs and other existing files. Save original source privately (do not send PAT, credentials or property values). Record current trigger handlers/schedules and deployment IDs, verify rollback can restore code on isolated project. Do not delete triggers or modify properties.
- Confirm no active sync, no pending recovery and no concurrent editing. Schedule a short controlled maintenance window away from next automatic sync; no unplanned disruption. Record last successful sync and log.
- Reconcile local-only code, function names, manifest/scopes and all active docs/agent release labels against the candidate before installation. Exact production source package is the 11 src files below; do not paste the rehearsal harness or dev branch source into CORE.
- Code.gs (existing קוד.gs)
- Dashboard.gs
- CashDateForecast.gs
- CashDateScenarioAdapter.gs
- CashDatePreview.gs
- CashDateBackup.gs
- CashDateParallel.gs
- CashDateCoreAcceptance.gs
- CashDateInstall.gs
- RollingRuntimeTests.gs
- CoreBetaSetup.gs
- Preserve appsscript.json, local-only UI/Wix files and trigger names. Do not create duplicate definitions or remove existing functions blindly. Existing legacy mutation entry points disabled in candidate deliberately.

## C — Controlled activation after gate clearance
- Open CORE via Extensions > Apps Script (exact production workbook ID verified). Replace listed matching files with pinned production candidate versions, add missing files only; save. Do not run setupV56, historical installers, history sync, delete/install triggers, or manual READY.
- Run runCoreBetaPreflight (read-only, expected BETA_PREFLIGHT_PASS), then runCoreBetaActivation. Expected CORE_BETA_ACTIVATION_PASS. Activation holds lock, migrates QA, rebuilds generated Dashboard and refreshes budget/dashboard KPIs. It does not call RiseUp, alter actual transactions or reinstall triggers; it records nonsecret activation metadata. If a stage fails, stop.
- Run ordinary syncRiseUpV5 once, then runCoreBetaPostSyncCheck. It requires a successful ordinary sync log after activation, fresh marker, READY with empty recovery journal and health/parity PASS. Send logs. Verify automatic trigger remains exactly one and next normal scheduled run succeeds.
- Final promotion: Doron verifies actual installed source, readback, integrated release metadata, agent routing and relevant assumptions, then promotes only the approved scope and verifies main. Do not label candidate as active release beforehand.

## Rollback
- If activation fails before ordinary sync, stop and use the verified pre-cutover source backup to restore the original Apps Script files and manifest; restore only affected QA/dashboard/config/budget-view content using the matching workbook backup, with formula/readback verification. Do not manually force READY or clear recovery journal.
- If any new financial transactions, sync or edits occurred after backup, NEVER restore entire old workbook over current financial data. Preserve current data and logs; use targeted restoration/recovery after reviewing the journal. A complete automated rollback rehearsal has not been verified. Keep old CORE available until all gates pass.

## Recorded native beta rehearsal outcome — 2026-12-11
- Stage A native migration, full Dashboard rebuild, 38 pure assertions, 11 integrated checks and health WARNING passed at 21:26:02. Initial combined run stopped on synthetic retry assertion; no promotion or production writes.
- Root cause directly demonstrated by native round-trip diagnostic: synthetic unformatted cashflowMonth was coerced to Date; CORE-style explicit text format preserved string. No production logic change was needed. Focused retry harness at commit 0290fb5b9be0e2f2ed11c5e08c01f145b2a186cb passed 13/13 at 21:35:26, including failure/replay, no duplicate insert, log failure recovery, and formula drift rejection. Synthetic sheets removed. No external RiseUp calls or real trigger changes. Results are from two runs, not a single BETA_REHEARSAL_PASS log.
- Independent readback: private rehearsal QA READY, guarded dashboard installed; CORE still legacy QA layout, dashboard V5.8.0, last recorded refresh 21:19:21. Sample of 14 populated transaction-month and 14 budget-month cells confirms TEXT/string representation in CORE. Full-column format enforcement and installed source remain distinct checks.
- A is satisfied in tested scope. Do not repeat it unnecessarily. Continue B backup/source inventory and compatibility before C live cutover. Source package remains pinned, and productionDeploymentAuthorizedByGate=false until remaining gates clear.

## Local integration review — 2026-12-11
- Reviewed owner-provided VerificationCenter server source, HTML, Wix bridge and old FinalSetup. No function name collisions with the 11 proposed source files. VerificationCenter entry points match HTML calls and use getSpreadsheet_. Old FinalSetup is obsolete and must not run.
- The historical installable onOpenAccountantUIV1 handler was absent from the beta source; preserved it via a menu-only alias in CoreBetaSetup.gs, commit adef308524949c059a0b426e29c2c12116d9a6ac. Three offline checks passed (correct target, wrong target, optional verification menu). This delta is not part of the earlier native rehearsal and is not a new approved package pin.
- Wix bridge still uses legacy annual Gantt and site-open invokes syncRiseUpV5. A bound active spreadsheet is unavailable in web-app execution (Google bound-script guide). Existing deployed versions and access controls remain unverified; do not redeploy or allow legacy concurrent writers during cutover. The bridge's action endpoints have no explicit authentication check in supplied code; actual exposure depends on deployment access. No Wix credentials, source attachments or private financial data stored in repository.
- Await manifest and deployment inventory; backup/source parity and cutover gates still open. Main and installed CORE unchanged.
