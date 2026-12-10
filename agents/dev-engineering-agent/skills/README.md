# Engineering Skills — דורון | dev-3.0.1

שכבת Skills טכנית בטעינה עצלה. **אין Skill שנטען כברירת מחדל.**

## Router
| Skill | טען כאשר |
|---|---|
| `system-architecture` | architecture, boundaries, contracts, source of truth, refactor רחב |
| `root-cause-debugging` | bug, wrong output, drift, race, duplicate/double-count |
| `google-apps-script` | Apps Script code, triggers, PropertiesService, LockService |
| `google-sheets` | נוסחאות, גיליונות, מבנה נתונים, עיצוב, validation |
| `google-sheets-optimization` | גיליון איטי, ביצועי נוסחאות, recalculation |
| `apps-script-security` | OAuth, scopes, הרשאות, secrets, deployments |
| `financial-qa` | רגרסיה פיננסית, reconciliation, בדיקות תזרים |
| `google-workspace-integration` | Gmail, Drive, Sheets integration, מסמכים חסרים |
| `financial-data-integrity` | יתרות, תזרים, reconciliation, idempotency, double-count |
| `github-release-engineering` | GitHub, branch, release, version, restore/rollback |
| `regression-testing` | שינוי קוד, bugfix, refactor, release gate |
| `observability-health-checks` | logs, sync, health, freshness, alerts |
| `context-instruction-audit` | latency, context bloat, startup, lazy loading, duplicate rules |

| `github-repository-performance` | GitHub/API latency, repository read plan, measurement |
| `github-repository-maintenance` | repository inventory, duplicate files, safe cleanup |
| `github-ci-quality` | CI, workflow checks, release validation |

## כללי טעינה
1. טען רק Skill שיכול לשנות את דרך הביצוע או למנוע תקלה.
2. אל תטען Skill אם ה־Kernel וה־source הפעיל מספיקים.
3. Historical tests/specs אינם dependency של Skill פעיל.
4. שילוב Skills מותר רק כשיש cross-domain אמיתי.

## שילובים שכיחים
- bug פיננסי ב־Apps Script → debugging + Apps Script + data integrity + regression.
- release/version → GitHub release + regression.
- תקלה בסנכרון → debugging + Apps Script + observability; data integrity רק אם יש השפעה כספית.
- אופטימיזציית context → context audit + architecture; regression אם משתנה חוזה טעינה.

## Boundary
Skills הם ידע/פרוצדורה תחת דורון. הם אינם Agent, אינם עוקפים Approval Gate ואינם מקור אמת פיננסי.

## Google Workspace expert mode (Doron, not a separate agent)
- Formula-only → google-sheets; slow formulas → add optimization only if needed.
- Script-only → google-apps-script; security/deployment → apps-script-security; combine only when code also needs change.
- Financial test → financial-qa, with existing integrity/regression skills as needed.
- Gmail/Drive evidence/integration → google-workspace-integration, following canonical missing-document rule.
- Greeting / nontechnical finance question → no engineering skill. Manifest triggers are hints; intent and affected surface decide. Do not preload the whole package. No new agent, permissions or runtime deployment.
