// Single offline DEV regression entry point; no real Apps Script, Sheets, Drive or RiseUp.
// Usage: node tests/dev-3.0.1-integrated-offline.cjs
function runIntegratedOffline(s) {
 const code=s["src/Code.gs"],dash=s["src/Dashboard.gs"],cash=s["src/CashDateForecast.gs"],adapter=s["src/CashDateScenarioAdapter.gs"],rolling=s["src/RollingRuntimeTests.gs"],mock=s["tests/sync-formula-guard.mock.cjs"],boundary=s["tests/dev-3.0.1-cash-date-boundary.mock.cjs"];
 const result=[];const add=(suite,rows)=>rows.forEach(x=>result.push({suite,...x}));
 const check=(suite,name,fn)=>{try{result.push({suite,name,status:fn()===true?"PASS":"FAIL"})}catch(e){result.push({suite,name,status:"FAIL",error:String(e.message||e)})}};
 const rejects=(fn,re)=>{try{fn();return false}catch(e){return re.test(String(e.message||e))}};
 Object.keys(s).filter(k=>k.endsWith(".gs")||k.endsWith(".cjs")).forEach(k=>check("syntax",k,()=>{new Function(s[k]);return true}));
 const utilities={formatDate:(d,tz,fmt)=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d).map(x=>[x.type,x.value]));return fmt.replace("yyyy",p.year).replace("MM",p.month).replace("dd",p.day)}};
 add("sync/recovery",new Function(mock+"\nreturn runMockSyncCases(arguments[0]).concat(runRecoveryBudgetCases(arguments[0]),runRecoveryQaGateCases(arguments[0]));")(code));
 add("formula guard",new Function(code+"\nreturn runSyncFormulaGuardTests().tests;")());
 add("rolling",new Function("Utilities",code+"\n"+rolling+"\nreturn runRollingRuntimeTests().tests;")(utilities));
 const original=new Function(cash+"\nreturn runCashDateForecastTests();")();
 check("cash date","original 14 assertions",()=>original.passed===14);
 add("cash date boundaries",new Function(boundary+"\nreturn runCashDateBoundaryCases(arguments[0]);")(cash+"\n"+adapter));
 const eng=new Function([cash,s["src/CashDateInstall.gs"],s["src/CashDateParallel.gs"]].join("\n")+"\nreturn {calc:forecastCashDates,install:buildCashDateAnnualScenario,parallel:buildCashDateParallelAnnual_};")();
 const fixture={openingCents:-100000,baseBudgetCents:100000,reserveCents:10000,carCents:20000,savingCents:5000,buildingCents:5000,firstSalaryCents:130000,salaryCents:150000,benefitCents:30000,oneOffs:[{id:"extra",month:"2027-02",day:1,cents:10000,kind:"expense"}]};
 const withR=eng.install({...fixture,includeReserve:true},eng.calc),without=eng.install({...fixture,includeReserve:false},eng.calc);
 for(const [label,months,includeReserve] of [["reserve",withR,true],["no reserve",without,false]]){
 check("annual",label+" 12 months/365 days",()=>months.length===12&&months.reduce((n,m)=>n+m.rows.length,0)===365);
 check("annual",label+" wrapper parity",()=>JSON.stringify(months)===JSON.stringify(eng.parallel({...fixture,includeReserve},eng.calc)));
 check("annual",label+" day conservation",()=>months.every(m=>m.rows.every((v,i)=>v.closing===v.opening+v.income-v.outflow&&(!i||v.opening===m.rows[i-1].closing))));
 check("annual",label+" month continuity",()=>months.every((m,i)=>!i||m.rows[0].opening===months[i-1].closingCents));
 check("annual",label+" loan ends after March",()=>months[2].rows[9].outflow===fixture.carCents&&months[3].rows[9].outflow===0);
 }
 check("annual","reserve impact exactly 12 months",()=>without[11].closingCents-withR[11].closingCents===12*fixture.reserveCents);
 // Source-level formula construction and mutation-guard mocks, not native formula evaluation.
 function dashboardHarness(variant){
  const formulas={},writes=[],opened=[];const core=new Function(code+"\nreturn {...V56};")();const config={...core,...variant.core};
  const parent={getId:()=>variant.target||core.SPREADSHEET_ID};
  const sheet={getParent:()=>parent,getName:()=>variant.sheetName||"לוח מחוונים",getRange:k=>({setFormula:v=>{formulas[k]=v;writes.push(k);return {setNote:()=>{}}},setValue:v=>{writes.push(k);return {setNote:()=>{}}}}),clear:()=>{writes.push("clear")}};
  const app={openById:id=>{opened.push(id);return{getSheetByName:()=>sheet}},flush:()=>{}};
  const snap=variant.snapshot||{coveredDays:30,low30:-100,monthEnd:100,centralGate:"תקין"};
  const api=new Function("V56","SpreadsheetApp","readCentralQa_","getFinancialSnapshotV510_",dash+"\nreturn {activate:activateDashboardV510CoreVersion_,install:installDashboardV56,write:writeDashboardCoreKpisV510_,formulas:writeDashboardForecastFormulasV510_,refresh:refreshDashboardForecastKpiV56};")(config,app,()=>({errors:variant.qaErrors||[]}),()=>snap);
  return {api,sheet,formulas,writes,opened,core};
 }
 check("dashboard","mismatched target blocked before opening",()=>{const h=dashboardHarness({core:{SPREADSHEET_ID:"wrong"}});return rejects(()=>h.api.install(),/target mismatch/)&&h.opened.length===0&&h.writes.length===0});
 check("dashboard","mismatched release blocked",()=>rejects(()=>dashboardHarness({core:{DASHBOARD_VERSION:"wrong"}}).api.activate(),/release mismatch/));
 check("dashboard","non DEV profile blocked",()=>rejects(()=>dashboardHarness({core:{RUNTIME_PROFILE:"core"}}).api.activate(),/isolated DEV/));
 check("dashboard","QA failure before clearing",()=>{const h=dashboardHarness({qaErrors:["blocked"]});return rejects(()=>h.api.install(),/QA or recovery blocked/)&&h.writes.length===0});
 check("dashboard","partial coverage before clearing",()=>{const h=dashboardHarness({snapshot:{coveredDays:29,low30:0,monthEnd:1,centralGate:"תקין"}});return rejects(()=>h.api.install(),/forecast unavailable/)&&h.writes.length===0});
 check("dashboard","wrong sheet rejected before writing",()=>{const h=dashboardHarness({sheetName:"other"});return rejects(()=>h.api.write(h.sheet,{}),/target mismatch/)&&h.writes.length===0});
 check("dashboard","rolling source, unique coverage and QA guard",()=>{const h=dashboardHarness({});h.api.formulas(h.sheet);const f=h.formulas.Z19;return f.includes("תחזית מתגלגלת")&&!f.includes("גאנט תזרים שנתי")&&f.includes("COUNTUNIQUE")&&f.includes("ROWS(wd)=30")&&f.includes("B65")&&f.includes("READY")&&f.includes("B66")});
 check("dashboard","forecast cards react through formulas",()=>{const h=dashboardHarness({});h.api.formulas(h.sheet);return ["Z3","Z4","Z16","Z19"].every(k=>typeof h.formulas[k]==="string"&&h.formulas[k].startsWith("="))&&h.formulas.Z4.includes("Z19")&&h.formulas.Z16.includes("Z19")});
 check("dashboard","risk details guarded by validated low",()=>{const h=dashboardHarness({});h.api.formulas(h.sheet);return ["Z20","Z21","Z22","Z23","Z24","Z25","Z26","Z27"].every(k=>h.formulas[k].includes("ISNUMBER($Z$19)"))});
 // Legacy CORE write entry points must fail before any Apps Script service call in DEV.
 const legacy=new Function("V56",[s["src/CashDateParallel.gs"],s["src/CashDateBackup.gs"],s["src/CashDateCoreAcceptance.gs"]].join("\n")+"\nreturn {publishCashDateParallel,backupCashDateForecast,runCashDateCoreAcceptance};")({RUNTIME_PROFILE:"rolling-qa59-dev"});
 Object.keys(legacy).forEach(k=>check("isolation",k+" refuses DEV",()=>rejects(legacy[k],/disabled in DEV/)));
 return result;
}
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path");
 const paths=["src/Code.gs","src/Dashboard.gs","src/CashDateForecast.gs","src/CashDateScenarioAdapter.gs","src/CashDateInstall.gs","src/CashDateParallel.gs","src/CashDateBackup.gs","src/CashDateCoreAcceptance.gs","src/CashDatePreview.gs","src/RollingRuntimeTests.gs","tests/sync-formula-guard.mock.cjs","tests/dev-3.0.1-cash-date-boundary.mock.cjs"];
 const s=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.join(__dirname,"..",p),"utf8")]));
 const rows=runIntegratedOffline(s);console.log(JSON.stringify(rows,null,2));if(rows.some(x=>x.status==="FAIL"))process.exitCode=1;
}
