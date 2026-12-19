import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
const [agent,book,planner,runtime,decision,forecast] = ["agents/family-cfo-agent/AGENT.md","agents/family-cfo-agent/INTELLIGENCE-PLAYBOOK.md","agents/family-cfo-agent/QUERY-PLANNER.md","agents/family-cfo-agent/RUNTIME.md","skills/decision-impact-simulator/SKILL.md","skills/forecast-calibration-analyst/SKILL.md"].map(read)
const cases = [
  [agent,'INTELLIGENCE-PLAYBOOK.md'],[agent,'FOUNDATIONAL-PRINCIPLES.md'],
  [agent,'שער B2'],[book,'Financial task lifecycle'],[book,'Decision intelligence'],
  [book,'Context resolution'],[book,'Learning and friction'],
  [planner,'A5:F63'],[planner,'Batch independent'],[planner,'same request'],
  [planner,'RiseUp source trust'],[planner,'reconciliation checks'],
  [runtime,'INTELLIGENCE-PLAYBOOK.md'],[runtime,'A5:F63'],
  [decision,'Controller FAIL'],[decision,'Cashflow CRITICAL'],[decision,'DEFER'],
  [forecast,'60 חודשים'],[forecast,'מועד עסקה ממועד חיוב']
]
for (const [i,[source,clause]] of cases.entries())
  test('contract '+i+' '+clause,()=>assert.ok(source.includes(clause)))
test('no DEV-only recovery cells in CORE candidate',()=>assert.doesNotMatch([agent,book,planner,runtime,decision,forecast].join('\n'),/\bB6[56]\b/))
