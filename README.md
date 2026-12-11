# רואה חשבון

מערכת פיננסית משפחתית מבוססת Google Sheets, Google Apps Script, RiseUp API ו־Wix.

## גרסה ומבנה
- מערכת חיה: גבי (`family-cfo-agent`) על `main`, גרסת CORE לפי release.json שם.
- דורון (`dev-engineering-agent`) על `dev`, גרסת הפיתוח `dev-3.0.1` בתהליך יישור; אינה מאושרת לקידום.
- קידום ל-main רק לאחר בדיקות, readback ואישור מפורש.
- `release.json` בכל ענף הוא מקור הגרסה שלו.

## כללי ליבה
- כל mutation דורש אישור מפורש; Read Only ו־readback לא.
- `מאושר לקידום` = אישור מפורש לקידום DEV ל-main לאחר עמידה ב-Gate.
- מקור האמת הפיננסי: **"רואה חשבון - מערכת פיננסית"**.
- לפני מספר/תחזית/המלצה: Freshness + conflict/double-count check + Financial Self-Check.
- Historical/Legacy docs אינם נטענים כברירת מחדל.

## מקורות קנוניים
1. `docs/project-instructions.md`
2. `release.json`
3. `agents/family-cfo-agent/AGENT.md` ו-`agents/dev-engineering-agent/AGENT.md`
4. `agents/dev-engineering-agent/RUNTIME.md`
5. `docs/project-runtime-rules.md` לפי צורך
6. Domain Agent / Skill רלוונטי לפי צורך

## Legacy
`V5.x`, `0.7.x` ושמות היסטוריים נשמרים רק לצורכי תאימות/audit ואינם Release Version פעיל.

## שחזור ואבטחה
שחזור מתבצע מ־Git history או backup ref מפורש. אין לשמור secrets, tokens, passwords או API keys ב־GitHub.
