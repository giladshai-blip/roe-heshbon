// DEV regression harness: synthetic inputs only. No live Apps Script/Sheets calls.
// Invalid input and arithmetic must fail closed.
function runCashDateBoundaryCases(source) {
 const {forecastCashDates:calc,forecastMonthlyCashScenario:monthly,buildCashDateScenarioFromSheetRows:build}=new Function(source+"\nreturn {forecastCashDates,forecastMonthlyCashScenario,buildCashDateScenarioFromSheetRows};")();
 const base={month:"2027-01",openingCents:100000,budgetCents:60000,events:[],residualDay:15};
 const event={id:"salary",day:1,cents:100000,kind:"income",certainty:"verified",inBudget:false,settled:false};
 const input={month:"2027-01",openingCents:100000,totalBudgetCents:60000,reserveCents:10000,bankEvents:[event],cardAggregates:[{accountKey:"a",month:"2027-01",bankDay:15,netDebitCents:30000,inBudget:true,bankDateEvidence:"verified",amountVerified:true}],assumedResidualDay:15,assumedReserveDay:28,includeReserve:false};
 const cases=[];const test=(name,fn)=>{try{cases.push({name,status:fn()?"PASS":"FAIL"})}catch(e){cases.push({name,status:"FAIL",detail:String(e)})}};
 const rejects=fn=>{try{fn();return false}catch(e){return true}};
 test("zero budget and no events",()=>calc({...base,budgetCents:0}).closingCents===100000);
 test("same day independent incomes are summed",()=>calc({...base,events:[event,{...event,id:"other"}]}).rows[0].income===200000);
 test("unbudgeted expense added once",()=>calc({...base,events:[{...event,id:"extra",kind:"expense",cents:20000}]}).closingCents===20000);
 test("closing continuity and daily conservation",()=>{let x=calc({...base,events:[event]});return x.rows.every((v,i)=>v.closing===v.opening+v.income-v.outflow&&(!i||v.opening===x.rows[i-1].closing));});
 test("fractional cents rejected",()=>rejects(()=>calc({...base,budgetCents:1.5})));
 test("negative expense rejected",()=>rejects(()=>calc({...base,events:[{...event,cents:-1}]})));
 test("invalid February day rejected",()=>rejects(()=>calc({...base,month:"2027-02",events:[{...event,day:29}]})));
 test("budget included card counted once",()=>monthly(build(input),calc).closingCents===150000);
 test("reserve not included twice",()=>monthly(build({...input,includeReserve:true}),calc).closingCents===140000);
 test("duplicate card rejected",()=>rejects(()=>build({...input,cardAggregates:[...input.cardAggregates,...input.cardAggregates]})));
 test("purchase and aggregate not both included",()=>rejects(()=>build({...input,bankEvents:[...input.bankEvents,{...event,id:"purchase",sourceType:"creditCard"}]})));
 test("wrong month card rejected",()=>rejects(()=>build({...input,cardAggregates:[{...input.cardAggregates[0],month:"2027-02"}]})));
 test("purchase date not a bank date",()=>rejects(()=>build({...input,cardAggregates:[{...input.cardAggregates[0],isPurchaseDate:true}]})));
 test("invalid reserve budget split",()=>rejects(()=>monthly(build({...input,reserveCents:70000}),calc)));
 test("unsafe integer result must reject",()=>rejects(()=>calc({...base,openingCents:Number.MAX_SAFE_INTEGER,budgetCents:0,events:[event]})));
 // Explicit evidence vocabulary: verified or estimated; unknown values fail closed.
 test("unknown card date evidence enum must reject",()=>rejects(()=>build({...input,cardAggregates:[{...input.cardAggregates[0],bankDateEvidence:"unrecognized"}]})));
 test("estimated card date remains estimated",()=>build({...input,cardAggregates:[{...input.cardAggregates[0],bankDateEvidence:"estimated"}]}).plannedEvents[1].certainty==="estimated");
 test("daily sum overflow rejected",()=>rejects(()=>calc({...base,budgetCents:0,events:[{...event,cents:Number.MAX_SAFE_INTEGER},{...event,id:"other",cents:1}]})));
 test("intraday underflow rejected even when same-day income offsets",()=>rejects(()=>calc({...base,openingCents:-Number.MAX_SAFE_INTEGER,budgetCents:0,events:[{...event,cents:1},{...event,id:"expense",kind:"expense",cents:1}]})));
 test("null event rejected",()=>rejects(()=>calc({...base,events:[null]})));
 test("unrecognized reserve flag rejected",()=>rejects(()=>calc({...base,includeReserve:"false"})));
 return cases;
}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path");
 const source=["CashDateForecast.gs","CashDateScenarioAdapter.gs"].map(n=>fs.readFileSync(path.join(__dirname,"../src",n),"utf8")).join("\n");
 const results=runCashDateBoundaryCases(source);console.log(JSON.stringify(results,null,2));if(results.some(x=>x.status==="FAIL"))process.exitCode=1;
}
