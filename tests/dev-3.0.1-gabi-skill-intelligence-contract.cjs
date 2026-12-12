// Run from repo root: node tests/dev-3.0.1-gabi-skill-intelligence-contract.cjs
const fs=require('node:fs'), cp=require('node:child_process'), assert=require('node:assert/strict');
const baseline="c731ed8ad0cf9c2547b4959a75519e8cd2b79bff", paths=["skills/bank-transaction-reconciler/SKILL.md","skills/benefits-rights-finder/SKILL.md","skills/budget-planner/SKILL.md","skills/cashflow-guardian/SKILL.md","skills/credit-card-optimizer/SKILL.md","skills/credit-profile-optimizer/SKILL.md","skills/debt-loan-strategist/SKILL.md","skills/decision-impact-simulator/SKILL.md","skills/financial-document-verifier/SKILL.md","skills/financial-event-ingestor/SKILL.md","skills/financial-inbox-monitor/SKILL.md","skills/financial-model-architect/SKILL.md","skills/financial-skill-router/SKILL.md","skills/financial-system-auditor/SKILL.md","skills/forecast-calibration-analyst/SKILL.md","skills/income-tax-scenario-planner/SKILL.md","skills/insurance-coverage-auditor/SKILL.md","skills/payslip-tax-auditor/SKILL.md","skills/recurring-payments-optimizer/SKILL.md","skills/retirement-pension-advisor/SKILL.md","skills/wealth-investment-planner/SKILL.md"];
const targetedPaths=["skills/CONTRACT.md","skills/README.md","skills/budget-planner/SKILL.md","skills/wealth-investment-planner/SKILL.md","skills/decision-impact-simulator/SKILL.md","skills/financial-event-ingestor/SKILL.md","skills/financial-document-verifier/SKILL.md","skills/bank-transaction-reconciler/SKILL.md","skills/forecast-calibration-analyst/SKILL.md","agents/family-cfo-agent/INTELLIGENCE-PLAYBOOK.md","agents/family-cfo-agent/AGENT.md","agents/family-cfo-agent/RUNTIME.md"];
function checks(p,c){return [c.includes("skills/CONTRACT.md"),!/(?:קרא את|קרא מ־) `docs\/project-instructions\.md`/.test(c),!c.includes("`תוכנית 5 שנים`")||p.includes("forecast-calibration-analyst")&&c.includes("הישנה מיועדת להיסטוריה"),/^---\nname: /m.test(c)&&(/^## (?:פלט|Routing)/m.test(c))]}
function targeted(f){
const get=n=>f[`skills/${n}/SKILL.md`]||"", play=f["agents/family-cfo-agent/INTELLIGENCE-PLAYBOOK.md"]||"";
return [
["common envelope",(f["skills/CONTRACT.md"]||"").includes("action_state")],
["approval before execution",(f["skills/README.md"]||"").includes("Anti-Double-Count → Scoped Approval → Execute")],
["priority source",!get("budget-planner").includes("חובות יקרים → רזרבה")&&get("budget-planner").includes("סדר הקנוני")&&!get("wealth-investment-planner").includes("סדר העדיפות נשאר:")],
["no action and downside",get("decision-impact-simulator").includes("מצב ללא פעולה")&&get("decision-impact-simulator").includes("downside")],
["event plan",get("financial-event-ingestor").includes("**Update plan**")&&get("financial-event-ingestor").includes("**Scoped Approval → Execute**")],
["document approval",get("financial-document-verifier").includes("כל שינוי דורש אישור מפורש ומוגבל")],
["bank approval",get("bank-transaction-reconciler").includes("Update/Create/Hold plan")],
["forecast evaluation",get("forecast-calibration-analyst").includes("MAE")&&get("forecast-calibration-analyst").includes("תקופה שלא שימשה לכיול")],
["goal and opportunity",play.includes("Opportunity and goal intelligence")],
["outcome review",play.includes("observable outcome")],
["learning counterexample",play.includes("counterexample")],
["lazy gating",(f["agents/family-cfo-agent/AGENT.md"]||"").includes("ללא קריאות נוספות בברכה")&&(f["agents/family-cfo-agent/RUNTIME.md"]||"").includes("אין שינוי בבקרות או בהרשאות Runtime")]
];}
const read=(p,ref)=>ref?cp.execFileSync('git',['show',ref+':'+p],{encoding:'utf8'}):fs.readFileSync(p,'utf8');
const score=ref=>paths.flatMap(p=>checks(p,read(p,ref))).filter(Boolean).length;
const specific=targeted(Object.fromEntries(targetedPaths.map(p=>[p,read(p)])));
const result={baseline:score(baseline),candidate:score(null),total:paths.length*4,targeted:specific.filter(x=>x[1]).length,targetedTotal:specific.length,failures:specific.filter(x=>!x[1]).map(x=>x[0])};
console.log(JSON.stringify(result,null,2));assert.equal(result.candidate,result.total);assert.equal(result.targeted,result.targetedTotal);
const fixtures=JSON.parse(fs.readFileSync('tests/dev-3.0.1-gabi-intelligence-benchmark.json','utf8'));assert.equal(fixtures.cases.length,20);assert.equal(new Set(fixtures.cases.map(x=>x.id)).size,20);assert(fixtures.cases.every(x=>x.status==='NOT_RUN'&&x.expected&&x.evidence));
