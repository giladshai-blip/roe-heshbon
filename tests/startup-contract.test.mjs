// Run with node --test tests/startup-contract.test.mjs. Checks instructions, not model responses.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

for (const path of ['docs/project-instructions.md', 'agents/family-cfo-agent/AGENT.md']) {
  const doc = readFileSync(new URL('../' + path, import.meta.url), 'utf8')
  const checks = {
    defaultGabi: /(?:conversation_mode=GABI_AGENT|ברירת המחדל היא .GABI_AGENT.)[^]{0,100}ללא תפריט/,
    explicitMenu: /רק בבקשה מפורשת.*תפריט.*החלף מצב|החלף מצב.*תפריט.*שתי האפשרויות רק לפי בקשה מפורשת/,
    clarification: /^- .3. לבדו אינו טריגר.*הבהרה ללא תפריט וללא טעינת נתונים/m,
    greeting: /ברכה כללית בלבד.*היי גבי.*1.*ללא משימה:[\s\S]{0,350}אל תטען/,
    technicalHandoff: /אוטומטית.*לדורון|לדורון אוטומטית|מפעיל את דורון למשימה ללא צורך/,
    explicitDev: /^- .2. .*היי דורון.*DEV_ENVIRONMENT/m
  }
  for (const [name, pattern] of Object.entries(checks))
    test(path + ' ' + name, () => assert.match(doc, pattern))
  test(path + ' no fallback menu', () =>
    assert.doesNotMatch(doc, /בחירה לא תקפה.*(?:תפריט|אפשרויות)|.3. [^\n]*הצג (?:תפריט|את שתי האפשרויות)/))
}
