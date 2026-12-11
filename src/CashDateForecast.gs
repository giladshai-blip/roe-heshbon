/** Issue #45: isolated monthly scenario calculator; NOT wired to live Sheets.
 * Inputs in integer agorot; bank cash dates only. Budget excludes reserve.
 * Caller must reconcile settled events, card aggregates, loan end dates and source freshness.
 * Unknown timing must be explicitly scenario-dated; output is not verified bank availability.
 */
function forecastCashDates(input) {
  const {month,openingCents,budgetCents,reserveCents=0,events=[],residualDay,reserveDay,includeReserve=false}=input;
  const int=(n)=>Number.isSafeInteger(n)&&n>=0;
  const checked=(n)=>{if(!Number.isSafeInteger(n))throw Error("unsafe cash-date arithmetic");return n;};
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Number.isSafeInteger(openingCents)||!int(budgetCents)||!int(reserveCents)||!Array.isArray(events)||typeof includeReserve!=="boolean")throw Error("invalid inputs");
  const [year,m]=month.split("-").map(Number),days=new Date(Date.UTC(year,m,0)).getUTCDate();
  const validDay=d=>Number.isInteger(d)&&d>=1&&d<=days;
  const seen=new Set(),rows=Array.from({length:days},(_,i)=>({day:i+1,income:0,outflow:0,estimated:0}));
  let allocated=0;
  for(const e of events){
    if(!e||typeof e.id!=="string"||!e.id||seen.has(e.id)||!validDay(e.day)||!int(e.cents)||!["income","expense"].includes(e.kind)||!["verified","estimated"].includes(e.certainty)||typeof e.inBudget!=="boolean"||typeof e.settled!=="boolean")throw Error("invalid or duplicate event");
    seen.add(e.id);
    if(e.settled)throw Error("settled event requires anchor reconciliation before monthly forecast");
    if(e.kind==="income"&&e.inBudget)throw Error("income cannot consume expense budget");
    if(e.kind==="expense"&&e.inBudget)allocated=checked(allocated+e.cents);
    const row=rows[e.day-1],key=e.kind==="income"?"income":"outflow";row[key]=checked(row[key]+e.cents);
    if(e.certainty==="estimated")row.estimated=checked(row.estimated+e.cents);
  }
  const residual=checked(budgetCents-allocated);
  if(residual<0)throw Error("scheduled budget expenses exceed baseline");
  if(residual){if(!validDay(residualDay))throw Error("unallocated budget requires explicit scenario date");rows[residualDay-1].outflow=checked(rows[residualDay-1].outflow+residual);rows[residualDay-1].estimated=checked(rows[residualDay-1].estimated+residual);}
  if(includeReserve&&reserveCents){if(!validDay(reserveDay))throw Error("reserve requires explicit scenario date");rows[reserveDay-1].outflow=checked(rows[reserveDay-1].outflow+reserveCents);rows[reserveDay-1].estimated=checked(rows[reserveDay-1].estimated+reserveCents);}
  let balance=openingCents,low=balance,intradayLow=balance;
  for(const r of rows){r.opening=balance;intradayLow=Math.min(intradayLow,checked(balance-r.outflow));balance=checked(balance+checked(r.income-r.outflow));r.closing=balance;low=Math.min(low,balance);}
  return {rows,closingCents:balance,closingLowCents:low,conservativeIntradayLowCents:intradayLow,unallocatedBudgetCents:residual,estimated:rows.some(r=>r.estimated>0)};
}

function runCashDateForecastTests(){
 const base={month:"2027-02",openingCents:-100000,budgetCents:100000,reserveCents:10000,residualDay:15,events:[{id:"salary",day:9,cents:150000,kind:"income",certainty:"estimated",inBudget:false,settled:false},{id:"card",day:15,cents:80000,kind:"expense",certainty:"verified",inBudget:true,settled:false},{id:"car",day:10,cents:20000,kind:"expense",certainty:"verified",inBudget:true,settled:false}]};
 let count=0;const assert=(x)=>{if(!x)throw Error("regression failed "+count);count++};const rejects=x=>{try{forecastCashDates(x);return false}catch(e){return true}};
 const a=forecastCashDates(base);assert(a.rows.length===28);assert(a.closingCents===-50000);assert(a.closingLowCents===-100000);assert(a.unallocatedBudgetCents===0);assert(a.rows[14].outflow===80000);
 assert(forecastCashDates({...base,includeReserve:true,reserveDay:28}).closingCents===-60000);
 assert(rejects({...base,events:[...base.events,base.events[0]]}));
 assert(rejects({...base,events:[{...base.events[0],settled:true}]}));
 assert(rejects({...base,budgetCents:10}));
 assert(rejects({...base,events:[],residualDay:undefined}));
 const b=forecastCashDates({...base,month:"2028-02",events:[],residualDay:29});assert(b.rows.length===29);assert(b.closingCents===-200000);
 const c=forecastCashDates({...base,events:[{...base.events[0],day:15},base.events[1],base.events[2]]});assert(c.conservativeIntradayLowCents===-200000);assert(c.closingLowCents===-120000);
 return {passed:count};
}


/** Shared 2027 scenario engine; historical scenario assumptions remain unchanged. */
function buildCashDateAnnualScenarioShared_(input,calculate){
 const {openingCents,baseBudgetCents,reserveCents,carCents,savingCents,buildingCents,firstSalaryCents,salaryCents,benefitCents,oneOffs,includeReserve}=input;
 let opening=openingCents;const months=[];
 for(let m=1;m<=12;m++){
 const month="2027-"+String(m).padStart(2,"0");
 const e=(id,day,cents,kind,inBudget)=>({id,day,cents,kind,inBudget,certainty:"estimated",settled:false});
 const events=[e("salary",9,m===1?firstSalaryCents:salaryCents,"income",false),e("benefit",28,benefitCents,"income",false),e("saving",15,savingCents,"expense",true),e("building",28,buildingCents,"expense",true)];
 if(m<=3)events.push(e("car",10,carCents,"expense",true));
 for(const x of oneOffs.filter(x=>x.month===month))events.push(e(x.id,x.day,x.cents,x.kind,false));
 const budget=baseBudgetCents-(m>3?carCents:0);
 const result=calculate({month,openingCents:opening,budgetCents:budget,reserveCents,events,residualDay:15,reserveDay:15,includeReserve});
 const expected=opening+events.filter(x=>x.kind==="income").reduce((s,x)=>s+x.cents,0)-budget-(includeReserve?reserveCents:0)-events.filter(x=>x.kind==="expense"&&!x.inBudget).reduce((s,x)=>s+x.cents,0);
 if(result.closingCents!==expected)throw Error("Monthly reconciliation failed "+month);
 months.push({month,...result});opening=result.closingCents;
 }return months;
}
