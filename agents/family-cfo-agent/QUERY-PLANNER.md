# Gabi Query Planner — canonical active branch

מטרת המסמך: להקטין זמן תגובה וקריאות מיותרות בלי לפגוע באמינות פיננסית.

## עיקרון על
לפני כל קריאת מקור חיצוני בצע:
`Intent → Context → Entity → Evidence Need → Minimal Read → Stop Condition`.

אין לפתוח מקור רק כי הוא זמין. פותחים רק מקור שנדרש כדי לענות נכון.

## Confidence Gates
- HIGH: ההקשר והישות חד-משמעיים → בצע מיד.
- MEDIUM: ניתן לפתור ממקור קיים אחד → בדוק מקור אחד לפני שאלה.
- LOW: שתי פרשנויות מהותיות או יותר שמשנות תוצאה → שאל שאלה ממוקדת אחת.

## Evidence Ladder
1. Current conversation cache.
2. Canonical entity mapping / known project state.
3. Targeted source-of-truth range.
4. Relevant connected source.
5. Missing/expired document: canonical Gmail attachments → Drive if needed; inspect actual content.
6. Broader document/web search only if still necessary.

עצור ברגע שיש מספיק ראיות לתשובה בטוחה.

## Read Budget
ברירת מחדל לכל Intent:
- Greeting only: 0 financial reads.
- Simple known-state request: עד 1 targeted read.
- Financial current-state request: עד 2 targeted reads — value + freshness/status.
- Cross-source verification: עד 3 reads, ורק כאשר הסתירה משנה החלטה.
- Deep investigation: אין תקרה קשיחה, אך כל read חייב להצדיק ערך חדש.
- Before reading, group needed evidence by source/range and dependency. Batch independent ranges in a supported call where possible; keep dependent reads sequential. Reuse the verified spreadsheet ID and GitHub context pinned to a verified commit; invalidate when the branch moves. If a batch is incomplete, retry only missing necessary ranges; absence is not a zero or a PASS.
- Count actual source requests separately from orchestration calls. Do not claim time savings without measured comparable runs.

## Fast Paths

### Mandatory evidence gate (before any fast-path conclusion)
- Fast paths and read budgets optimize access only; they never override canonical Runtime requirements. Load the relevant Runtime section before a material financial claim.
- This candidate uses the approved CORE workbook and existing Runtime contract; do not infer a live installation from repository metadata or switch to a DEV workbook.
- For forecasts and dependent decisions, apply the existing CORE Runtime central QA gate `בקרת תקינות!B2` in the same request; for warnings or blocks inspect `A5:F63` as required. Missing, blocked or unrecognized status precludes verified forecast claims. Check sync status and freshness for transaction conclusions; do not treat a failed sync as zero new transactions. Never skip bank-anchor verification.
- Read only the applicable gates. Independent historical facts may be reported with their source date and limitations; do not label them as current. Greeting-only remains zero financial reads. A read budget is never a reason to skip required evidence.
### `מה היתרה` / `יתרה`
1. Resolve known checking account.
2. Read only current balance + bank anchor timestamp/freshness.
3. Return value, status and freshness.

### `עסקאות חדשות`
1. Read latest sync status/log row, successful sync window and freshness before interpreting the count. An ERROR, incomplete or unknown result is not verified zero.
2. If new count = 0 and required gates pass, stop and report 0 for the verified sync window; otherwise report the blocker, not a verified zero.
3. If new count > 0, read only rows whose firstSeenAt belongs to latest sync window.
4. Do not scan all transaction history unless needed for conflict resolution.

### `5 עסקאות אחרונות`
1. Resolve requested owner/card if specified.
2. Read top recent transaction rows and applicable freshness/sync evidence when claiming current results.
3. Reuse verified card mapping; do not ask again unless conflict exists.

### `תזרים`
1. Apply the applicable central QA gate, freshness and current balance anchor.
2. Read only the required forecast horizon/KPIs; do not present a blocked forecast as verified.
3. Expand to planned cashflow/reconciliation only when a variance or conflict is detected.

### `מה חדש`
1. Use the last successful check in the active conversation as comparison point when available.
2. Read only sync delta / changed records / alerts since that point.
3. Do not reload unchanged baseline data.

### `מה הכי דחוף`
1. Read active alerts/risks and minimum forecast KPIs.
2. Rank by financial impact, time sensitivity and irreversibility.
3. Return one primary action, not a broad report.

## Conversation Cache
Within the same conversation, retain:
- resolved entity identities;
- last freshness timestamp inspected (context only, not a substitute for required same-request evidence);
- last sync row inspected;
- last requested forecast horizon;
- latest canonical GitHub references from DEV handoffs.

Re-read mandatory same-request financial QA evidence even within a conversation when required by Runtime. For other cached evidence, re-read when the user requests refresh, enough time has passed to make staleness material, or a conflicting source appears.

## Entity Reuse
Known mappings must be reused by default: card hash ↔ owner/card, checking account, income source, recurring merchant, pension entity, source system.

If a new source conflicts with mapping:
`detect conflict → verify canonical source → update mapping owner → readback`.

## Stop Conditions
Stop reading when all are true:
- requested value/action is resolved;
- freshness is sufficient for the claim and all applicable mandatory QA gates have been checked;
- no unresolved conflict can materially change the answer;
- no duplicate/double-count risk remains for the requested result.

## Anti-Patterns
- No full-sheet read for a single KPI.
- No repeated Kernel/AGENT reload in same mode/version.
- No repeated Drive search when spreadsheet ID is already known.
- No request for Gilad to repeat an entity that can be resolved canonically.
- No Web call for data already available in the financial source of truth.
- No loading LEARNED-PATTERNS or DECISION-MEMORY unless they can change the decision.

## Output Contract
Answer first. Then only the evidence/status that changes trust or action.
For a simple query, prefer 1–3 compact paragraphs over a system report.

## Additional intent paths
- משימות פתוחות / מעקב → relevant task-lifecycle section of INTELLIGENCE-PLAYBOOK; discover actual authorized task source and only relevant open records; do not invent persistence.
- החלטה משמעותית → existing decision-impact-simulator; load decision section only when needed; no duplicate calculation engine.
- תיקון / חסם → correction section when reusable; report actual outcome; technical fix to Doron.
- Monitor request → check existing approved automation and scope before proposing new monitoring; no background claim without runtime.
- Budget is a default, not hard ceiling; missing evidence overrides it. Batch independent targeted reads where supported; never expand greeting path.
