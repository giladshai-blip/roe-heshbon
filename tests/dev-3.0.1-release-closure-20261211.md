# dev-3.0.1 — release closure / incident record — 2026-12-11

## Baseline and containment
- Approved repository CORE: core-1.10.0, main 8d098d7d4b5797ea415c497d088e910ec30c200e.
- Owner restored the working CORE Apps Script after the staging code paused RiseUp sync. CORE config readback: last refresh 2026-12-11 19:51:26 Asia/Jerusalem, Legacy Core V5.10.1, dashboard label V5.8.0, legacy dashboard build V5.10.0, forecast mode AUTO+SEMANTIC_CHECK. QA: requires review. These are sheet labels and refresh evidence, not verified installed source or complete sync health.
- Current source in installed CORE is not accessible for export through connected tools. The repository history and live script can differ. Do not replace the recovered source with a candidate to obtain test results.
- No writes to CORE workbook, Apps Script, secrets or triggers during this closure work. Production remains on its restored runtime.
- Private candidate acceptance: user-supplied Apps Script log CORE_NATIVE_COPY_PASS at 19:41:34, 38 pure assertions, 59 controls, 30-day coverage. Direct readback confirmed private-copy QA READY and guarded rolling forecast formulas, while live CORE still had legacy QA layout. This verifies the tested native formula scope, not production sync or the later DEV build.

## Completed source work
- DEV now requires the bound workbook and exact DEV configuration before setup, sync, history, token operations, trigger operations, recovery storage, refresh, bank-anchor update and menu creation. Dashboard formula writer rejects foreign sheets.
- Offline regression: 135/135 PASS; syntax/namespace: 14/14 PASS. Readback of four changed blobs verified and suite rerun from GitHub.
- Includes 14 new isolation regression cases (correct target, foreign CORE target for 11 entry points, missing active workbook, foreign dashboard formula writer).
- Bound-target protection prevents wrong-workbook access and side effects on tested paths. It cannot prevent an operator from replacing working production code with staging code; that deployment is prohibited.

## Release gates still open
1. Secure export and immutable hash of actual restored CORE Apps Script, manifest, local-only UI/Wix files and deployments/trigger inventory; never export tokens. Confirm a restore rehearsal on an isolated test project.
2. Deploy final DEV only into the separate bound DEV Apps Script project. Verify active target, native recovery migration, formula acceptance and trigger/manual execution context; run real isolated fault/retry acceptance without any CORE writes or external live sync side effects.
3. Reconcile installed source/runtime and release metadata, verify assumptions with financial owner where needed, independent Gabi behavioral tests. Candidate/private-copy acceptance is not integrated release acceptance.
4. Map production target and release labels through a reviewed release artifact; backup verified before promotion. No untested runtime writes, no candidate in CORE, no automatic pause of working CORE sync for development.
5. Promote only after all technical gates and explicit promotion approval. Readback the actual installed source and successful sync. Main is unchanged.

## Operator instruction
Do not replace any Apps Script files in the functioning CORE project during DEV development. No further manual action on CORE is requested by this report.

## Subsequent isolated native acceptance — 20:17 Asia/Jerusalem
- Owner executed the read-only acceptance harness from commit 71deb12e0081de08a5a66577da7feeb7ccd5846a, using source snapshot 510fb9d1c13119b52a0762e473afb909b4f32cab.
- Reported execution completed at 20:17:33: ISOLATED_RELEASE_ACCEPTANCE_PASS; 38/38 pure assertions; 49 pass, 10 warn, 0 block out of 59 controls; 30-day coverage; 3 rolling model checks; dashboard parity=true; readOnly=true; liveSyncTested=false; productionPromoted=false.
- Independent Sheets readback confirmed test-copy QA READY with warning status, numeric forecast formulas in Z3/Z4/Z19, and all three rolling model status cells OK. Earlier connector-driven test verified PENDING blocked Z3/Z4/Z16/Z19:Z27; READY restored numeric output. These tests validate formula behavior and scoped native acceptance, not end-to-end RiseUp integration or installed production source.
- CORE post-restore workbook backup was created 18:03:57 UTC; connector readback confirmed owner-only access, matching 39 tab names/dimensions/timezone and configuration A11:B32. Bound script source contents, trigger restoration and complete backup reproducibility have not been independently verified.
- Live CORE config readback at this stage: refresh 2026-12-11 19:51:26, legacy Core build V5.10.1, dashboard label V5.8.0. No live writes or promotion performed.
- Remaining blockers: installed CORE source inventory and verified restore rehearsal; isolated final integrated sync/failure/replay in native Apps Script (without production external effects); production mapping/version parity; independent agent behavior and financial assumption verification as applicable. Do not substitute the passing isolated formula test for these gates.
