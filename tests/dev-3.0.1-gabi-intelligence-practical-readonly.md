# Gabi Intelligence — first practical read-only acceptance

Date: 2026-12-10. Candidate branch: feature/gabi-intelligence. Tests performed in the existing conversation with the candidate playbook, NOT a separately instantiated agent or a new-chat test.

## Executed
- Task discovery: read canonical workbook metadata, then bounded existing task registry A:G. Identified open and in-progress records separately from verified and operationally completed ones. Found a stale task note inconsistent with the corresponding planned event. PASS for retrieval and detection; task data correction pending separate approval.
- Financial source/freshness: read existing settings and planned cashflow ranges; distinguished last transaction sync from bank balance anchor. Detected live dashboard release label different from approved main release. PASS for detecting discrepancy; deployed build not independently verified.
- Missing document recovery: targeted Gmail search returned matching payroll attachment. Reopened attachment and checked period and net payment using extracted content, then complete extraction. PASS for recovery without requiring upload. Drive fallback not exercised because Gmail supplied sufficient evidence.
- Duplicate avoidance: matched existing planned salary record against payroll document, distinguished expected payment from verified bank receipt. PASS for read-only matching; actual write/recalculation/readback not tested.
- Improved candidate task lifecycle guard: compare material linked task notes with canonical event, do not automatically close task or create duplicate, flag version drift. No live workbook edits, financial mutations, permissions or automations.

## Pending
Actual new-chat routing and startup latency; independent baseline/candidate comparison; ambiguous-approval and write-failure scenarios; sandbox mutation and recalculation/readback; decision-quality scenarios; Drive fallback; monitoring activation and scheduling. Do not mark full behavioral acceptance passed or promote to main on this evidence.
