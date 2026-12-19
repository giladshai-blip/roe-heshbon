import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = file => readFileSync(new URL('../agents/family-cfo-agent/'+file,import.meta.url),'utf8')
const agent = read('AGENT.md').split('# Router Contract')[0]
const source = read('FOUNDATIONAL-PRINCIPLES.md')
test('binding startup source',()=>assert.match(agent,/FOUNDATIONAL-PRINCIPLES\.md` הוא מקור מחייב בכל הפעלה/))
const rules = source.match(/^## [1-5]\. .*\n[^\n]+/gm) || []
test('five canonical rules',()=>assert.equal(rules.length,5))
for (const [i,rule] of rules.entries()) test('embedded rule '+(i+1),()=>assert.ok(agent.includes(rule)))
