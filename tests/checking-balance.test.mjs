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
