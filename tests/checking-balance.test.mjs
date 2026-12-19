// Exercise the planner's decision table, not a live bank connection or model.
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
const planner = readFileSync(new URL('../agents/family-cfo-agent/QUERY-PLANNER.md', import.meta.url), 'utf8')
const section = planner.split('### `מה היתרה`')[1].split('\n### ')[0]
const rows = section.split('\n').filter(line => /^\| (yes|no) /.test(line))
  .map(line => line.split('|').slice(1,-1).map(cell => cell.trim()))
const outcomes = ['unavailable','conflict','blocked','unverified','historical','calculated','live']
for (let mask = 0; mask < 64; mask++) {
  const facts = Array.from({length:6}, (_,i) => (mask >> i) & 1 ? 'yes' : 'no')
  const firstFailure = facts.indexOf('no')
  const expected = outcomes[firstFailure < 0 ? 6 : firstFailure]
  test(facts.join('/') + ' -> ' + expected, () => {
    const matches = rows.filter(row => row.length === 7 &&
      facts.every((value,i) => row[i] === '-' || row[i] === value))
    assert.deepEqual(matches.map(row => row[6]), [expected])
  })
}
test('sync success cannot certify a stale balance', () => {
  assert.match(section, /Never infer anchor freshness from sync time/)
  assert.match(section, /only the separately verified historical anchor amount/)
})
test('non-live amounts require calculation evidence', () => {
  assert.match(section, /יתרת עו״ש מחושבת/)
  assert.match(section, /If calculation evidence is missing, use historical/)
})

const intake = planner.split('### דיווח יתרת עו״ש של גלעד')[1]?.split('\n### ')[0] ?? ''
const rules = intake.split('\n').filter(line => /^\| (manual|image|file|any) /.test(line))
  .map(line => line.split('|').slice(1,-1).map(cell => cell.trim()))
for (const channel of ['manual','image','file']) {
  for (const report of ['yes','no']) for (const clear of ['yes','no']) {
    test([channel, report, clear].join('/'), () => {
      const matches = rules.filter(([source,actual,known]) =>
        (source === channel || source === 'any') && actual === report &&
        (known === clear || known === '-'))
      assert.deepEqual(matches.map(row => row[3]),
        [report === 'no' ? 'exclude' : clear === 'yes' ? '100%' : 'clarify'])
    })
  }
}
test('source trust is separate from freshness and derived amounts', () => {
  assert.match(intake, /Never redate an older report/)
  assert.match(intake, /derived amount never inherits 100%/)
  assert.match(intake, /only later posted movements demonstrably absent from the anchor/)
})
test('runtime recognizes attributed snapshots independently of a bank feed', () => {
  const runtime = readFileSync(new URL('../docs/project-runtime-rules.md', import.meta.url), 'utf8')
  assert.match(runtime, /בהקלדה ידנית, בתמונה או בקובץ.*100%.*יתרת עו״ש מאומתת על ידי גלעד/)
  assert.match(intake, /Ask for scoped approval before writing/)
})

const rise = planner.split('### RiseUp source trust')[1]?.split('\n### ')[0] ?? ''
const trust = rise.split('\n').filter(line => /^\| (yes|no) /.test(line))
  .map(line => line.split('|').slice(1,-1).map(cell => cell.trim()))
for (const origin of ['yes','no']) for (const synced of ['yes','no']) {
  test('RiseUp origin ' + origin + ' synced ' + synced, () => {
    const matches = trust.filter(([o,s]) => o === origin && (s === synced || s === '-'))
    assert.deepEqual(matches.map(row => row[2]),
      [origin === 'yes' && synced === 'yes' ? '100%' : 'no-inference'])
  })
}
test('RiseUp covers all fields while preserving their original meaning', () => {
  const runtime = readFileSync(new URL('../docs/project-runtime-rules.md', import.meta.url), 'utf8')
  assert.match(runtime, /רייזאפ .*מאומת ב־100%.*כל סוגי המידע והשדות/)
  assert.match(rise, /pending item stays pending and a synced forecast stays a forecast/)
  assert.match(rise, /failed later sync does not revoke historical trust/)
  assert.match(rise, /Movement sync alone cannot verify a balance/)
  assert.match(rise, /count each once/)
  assert.match(section, /RiseUp snapshot exception/)
})
