# Dashboard reactive KPI regression — development candidate dev-3.0.1

Scope: feature/gabi-intelligence only. No production spreadsheet edits or deployment. No financial fixture or personal data stored.

## Root cause
The dashboard stored month-end, Core 30-day minimum and frame margin as scalar snapshots while the cashflow sheets recalculated. Z19 independently calculated a live minimum. Direct source updates therefore caused display drift between Z3/Z4/Z16 and Z19.

## Contract
- Z3 uses the existing canonical endOfMonthFormula_ (same as annual opening).
- Z4 uses the Core-defined reactive 30-day projection and returns unavailable unless 30 distinct valid dates exist.
- Z19 references Z4; Z16 depends on Z4 and a valid frame.
- Refresh writes canonical formulas, never stale forecast amounts.
- Health parity checks both numeric values and exact formula contracts.

## Executed checks
Source readback after commits 5638c9b9d39c1a0e61df4f8dc0d848e8594b2112 and da9a306e5d730fb85f523ee225bcd7078c933c7b.
- JavaScript parse: Code.gs and Dashboard.gs — PASS.
- Executed canonical formula factory: month-end formula equality — PASS.
- Static coverage guard contract: ROWS=30 and COUNTUNIQUE=30 — PASS.
- Executed canonical formula factory: Z19 alias and Z16 dependency — PASS.
- Executed dashboard writer against a mock sheet twice with differing synthetic snapshots; all four forecast formulas retained, frame value preserved — PASS.
- Static check: no stale scalar writes to Z3/Z4/Z16 — PASS.
- Static check: parity includes Z19 and exact canonical formulas — PASS.
- Formula parenthesis balance for four canonical formulas — PASS.

## Integration gate (not executed)
In an isolated non-production workbook, install the compatible Core and Dashboard sources. Compare the displayed month end, 30-day minimum and frame margin with independently computed daily rows. Change a synthetic planned amount without refreshing the dashboard; assert that all four cells recalculate. Test missing day, duplicated day, year boundary, incomplete forecast and recovery; verify the risk panel and health parity. Do not deploy to live workbook before successful integration and explicit approval. Branch remains reconciliation-in-progress; no integrated release number assigned by this patch.
