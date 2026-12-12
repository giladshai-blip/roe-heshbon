// DEV read-only audit; pure functions. No SpreadsheetApp, network, writes or secrets.
"use strict";
function assessIntegrity(input) {
  const fail=reason=>({status:"BLOCKED",reason,wealth:"UNVERIFIED",stress:null});
  const cents=n=>typeof n==="number"&&Number.isFinite(n)&&Number.isSafeInteger(Math.round(n*100))?Math.round(n*100):null;
  const {today,qa,days,events,assets,frame}=input||{};
  if(!Number.isInteger(today)||!qa||qa.recovery!=="READY"||!Number.isInteger(qa.pass)||!Number.isInteger(qa.warn)||qa.pass<0||qa.warn<0||qa.block!==0||qa.pass+qa.warn!==59||qa.gate!==(qa.warn?"דורש בדיקה":"תקין")||qa.fresh!==true)return fail("QA_OR_FRESHNESS");
  if(!Array.isArray(days)||!Array.isArray(events)||!Array.isArray(assets)||cents(frame)===null||frame<=0)return fail("INPUT");
  const grid=new Map(),assetIndex=new Map(),eventIds=new Set(),alerts=[],held=[];
  for(const d of days){if(!Number.isInteger(d.day)||grid.has(d.day)||cents(d.close)===null)return fail("DATE_OR_BALANCE");grid.set(d.day,d);}
  const horizon=Array.from({length:30},(_,i)=>grid.get(today+i));
  if(horizon.some(d=>!d))return fail("COVERAGE_30");
  for(const a of assets){if(!a.id||assetIndex.has(a.id)||cents(a.balance)===null||a.balance<0)return fail("ASSET_INPUT");assetIndex.set(a.id,a);}
  const groups=new Map(),redemptionTotals=new Map();
  for(const e of events){
    if(!e.id||eventIds.has(e.id)||!Number.isInteger(e.day)||cents(e.amount)===null||e.amount<=0||typeof e.included!=="boolean"||typeof e.confirmed!=="boolean"||!["redemption","other"].includes(e.kind))return fail("EVENT_INPUT");
    eventIds.add(e.id);
    if(!e.included)continue;
    if(e.kind==="redemption"){
      const a=assetIndex.get(e.assetId);
      // Coverage means an explicit matching model rule, not a verified payout.
      const total=(redemptionTotals.get(e.assetId)||0)+cents(e.amount);redemptionTotals.set(e.assetId,total);
      if(!a||a.covered!==true||total>cents(a.balance))alerts.push({code:"REDEMPTION_ASSET_UNRESOLVED",event:e.id});
      if(!e.confirmed)alerts.push({code:"REDEMPTION_UNCONFIRMED",event:e.id});
    }
    if(e.confirmed||e.day<today||e.day>=today+30)continue;
    const d=grid.get(e.day);
    // Stress only events explicitly identified as included in source-model daily income.
    if(!d||e.includedInDayIncome!==true||cents(d.income)===null||d.income<0){held.push(e.id);continue;}
    groups.set(e.day,(groups.get(e.day)||0)+cents(e.amount));
  }
  for(const [day,total] of groups)if(total>cents(grid.get(day).income))return fail("INFLOW_MISMATCH");
  // A held inflow means the aggregate downside is incomplete. Do not emit a numeric scenario.
  if(held.length)return {status:"PARTIAL",reason:"INCOMPLETE_INFLOW_EVIDENCE",wealth:alerts.length?"UNVERIFIED":"NO_REDEMPTION_CONFLICT_DETECTED",alerts,held,stress:null};
  let removed=0,baseLow=Infinity,stressLow=Infinity,baseDay=null,stressDay=null,firstBreach=null;
  const path=horizon.map(d=>{removed+=groups.get(d.day)||0;const base=cents(d.close),stress=base-removed;if(base<baseLow){baseLow=base;baseDay=d.day;}if(stress<stressLow){stressLow=stress;stressDay=d.day;}if(firstBreach===null&&stress < -cents(frame))firstBreach=d.day;return {day:d.day,base:base/100,stress:stress/100};});
  return {status:"PASS",wealth:alerts.length?"UNVERIFIED":"NO_REDEMPTION_CONFLICT_DETECTED",alerts,held,stress:{conditional:true,baseLow:baseLow/100,baseDay,stressLow:stressLow/100,stressDay,firstBreach,margin:(cents(frame)+stressLow)/100,removed:removed/100,path}};
}
function runIntegrityTests(){
 const f=()=>({today:100,qa:{recovery:"READY",pass:50,warn:9,block:0,gate:"דורש בדיקה",fresh:true},frame:1000,days:Array.from({length:30},(_,i)=>({day:100+i,close:i<2?-600:-800,income:i===2?200:0})),assets:[{id:"A",balance:100,covered:false}],events:[{id:"E",day:102,amount:200,kind:"redemption",assetId:"A",confirmed:false,included:true,includedInDayIncome:true}]});
 const checks=[];function check(name,mut,pred){const x=f();mut(x);try{checks.push({name,pass:pred(assessIntegrity(x))===true});}catch(e){checks.push({name,pass:false});}}
 check("unmapped or insufficient asset flagged",()=>{},r=>r.alerts.some(a=>a.code==="REDEMPTION_ASSET_UNRESOLVED"));
 check("withheld inflow applied once",()=>{},r=>r.stress.removed===200&&r.stress.stressLow===-1000&&r.stress.margin===0);
 check("exact frame is not breach",()=>{},r=>r.stress.firstBreach===null);
 check("breach day",x=>x.frame=999,r=>r.stress.firstBreach===102);
 check("confirmed inflow not removed",x=>x.events[0].confirmed=true,r=>r.stress.removed===0);
 check("excluded event not counted",x=>x.events[0].included=false,r=>r.stress.removed===0&&r.alerts.length===0);
 check("missing explicit income inclusion",x=>x.events[0].includedInDayIncome=false,r=>r.status==="PARTIAL"&&r.held.length===1&&r.stress===null&&r.reason==="INCOMPLETE_INFLOW_EVIDENCE");
 check("two events exceeding daily income",x=>x.events.push({...x.events[0],id:"F"}),r=>r.reason==="INFLOW_MISMATCH");
 check("duplicate event",x=>x.events.push({...x.events[0]}),r=>r.reason==="EVENT_INPUT");
 check("duplicate day",x=>x.days.push(x.days[0]),r=>r.reason==="DATE_OR_BALANCE");
 check("missing day",x=>x.days.pop(),r=>r.reason==="COVERAGE_30");
 check("pending sync blocks",x=>x.qa.recovery="PENDING",r=>r.reason==="QA_OR_FRESHNESS");
 check("stale source blocks",x=>x.qa.fresh=false,r=>r.reason==="QA_OR_FRESHNESS");
 check("gate mismatch blocks",x=>x.qa.gate="תקין",r=>r.reason==="QA_OR_FRESHNESS");
 check("malformed amount blocks",x=>x.events[0].amount="200",r=>r.reason==="EVENT_INPUT");
 check("future outside horizon ignored for stress",x=>x.events[0].day=130,r=>r.stress.removed===0);
 check("covered asset is not verified cash",x=>{x.assets[0].covered=true;x.assets[0].balance=500},r=>r.alerts.length===1&&r.alerts[0].code==="REDEMPTION_UNCONFIRMED");
 check("prior event not removed twice",x=>x.events[0].day=99,r=>r.stress.removed===0);
 check("aggregate redemptions exceed asset",x=>{x.assets[0].covered=true;x.assets[0].balance=300;x.events.push({...x.events[0],id:"F",day:130});},r=>r.alerts.some(a=>a.code==="REDEMPTION_ASSET_UNRESOLVED"&&a.event==="F"));
 check("asset duplicates blocked",x=>x.assets.push({...x.assets[0]}),r=>r.reason==="ASSET_INPUT");
 check("mixed known and held inflows suppress numeric stress",x=>{x.events.push({...x.events[0],id:"F",day:103,amount:100,includedInDayIncome:false});x.days[3].income=100;},r=>r.status==="PARTIAL"&&r.stress===null&&r.held.includes("F"));
 return checks;
}
