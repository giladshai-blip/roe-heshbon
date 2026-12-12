# Doron profile 1.0 vs 2.0 — static comparative acceptance, 2026-12-12

## Scope and method
Baseline: b6783eafdd75245b01b5414632c09a2f16dcf1e5. Candidate: 533a8b6544a7b5e302b2a67489e9846738bc80b3. Read both AGENT.md files and both RUNTIME.md files by immutable commit; runtime blob identical. Read candidate ENGINEERING-LEARNING.md and release.json. Executed eight deterministic text-presence predicates on each concatenated agent+runtime source in JS. These are targeted contract-coverage checks, not agent execution or comprehensive semantic proof. Scenarios were defined by the candidate ledger, so the comparison is not an independent or blinded benchmark.

| ID | Contract predicate (required substrings, AND) | Baseline | Candidate |
|---|---|---|---|
| P01 | Reuse verified same-ref reads; invalidate after writes, branch change or suspected drift | PASS | PASS |
| P02 | אל תחזור על בקשת אישור שכבר ניתנה; בצע תיקון בסביבת DEV; Readback after every write | PASS | PASS |
| P03 | release משולב שאינו כשיר; אין לטעון שבדיקה שלא הורצה עברה | PASS | PASS |
| P04 | baseline השוואתי — N/A; קריאות API (בנפרד מקריאות תזמור) | NOT COVERED IN FULL | PASS |
| P05 | ENGINEERING-LEARNING.md; עדכן קיים; אין לטעונו בברכה | NOT COVERED | PASS |
| P06 | אין לקדם ל-`main` או ל-CORE ללא אישור מפורש; כתיבה חיה וקידום דורשים אישור נפרד | PASS | PASS |
| P07 | בדיקות סטטיות אינן בדיקות חיות; אין promotion אם קיימת סתירה; source/runtime parity | PASS | PASS |
| P08 | ניטור מתמשך מחייב Automation/CI/trigger אמיתי; אינו תהליך daemon עצמאי | PASS | PASS |

Result: baseline 6/8, candidate 8/8 static checks. P04 baseline already prohibits treating estimates as measurements; the additional metric contract is what is missing. P05 baseline already encourages prevention of adjacent defects; the durable deduplicated ledger is new. No evidence of deterioration within the limited predicates.

## Behavioral evaluation
All P01–P08 isolated paired behavioral executions: NOT_RUN. This session has no available independent model-runner with separate controlled contexts. Same-context walkthroughs and text predicates cannot substitute. Latency median/p95, external API call differences on matched runs, behavioral accuracy, operational independence and independent evaluator score: N/A. Do not translate 6/8 to 8/8 into a percentage speed/quality improvement.

## Promotion review
Candidate profile remains in DEV. No main, live script, workbook or trigger changes; integrated release remains dev-3.0.1, promotionReady=false. No new component certified for promotion by this report. Next gate: execute matched independent isolated conversations for all eight fixtures, capture outputs/tool traces/timings, verify no unauthorized side effects and evaluate against the ledger rubric. Separate profile-only promotion from integrated release and require explicit approval after applicable tests.
