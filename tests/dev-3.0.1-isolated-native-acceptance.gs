/**
 * READ ONLY isolated acceptance — dev-3.0.1 / 510fb9d1c13119b52a0762e473afb909b4f32cab.
 * Add ONLY to the designated private test spreadsheet's bound Apps Script.
 * No network, no trigger changes, no script properties, no financial writes.
 * This is not a deployment or a sync test. Never add to CORE.
 */
function runIsolatedReleaseAcceptance(){
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 const testId='1fyPeawUcSChH4Q7tZuHmPw4khhfJ0FB6KsRDUPi4Y_E';
 if(!ss||ss.getId()!==testId)throw Error('STOP: wrong spreadsheet — use the designated private test copy');
 if(ss.getSpreadsheetTimeZone()!=='Asia/Jerusalem')throw Error('TEST_TIMEZONE_MISMATCH');
 // Local scope only; cannot replace the original project globals.
 const V56={TIMEZONE:'Asia/Jerusalem',QA_CHECK_COUNT:59,RUNTIME_PROFILE:'rolling-qa59-dev',SPREADSHEET_ID:'1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE'};
 const getSheet_=key=>{throw Error('Unexpected implicit sheet access: '+key);};
function numberOrNaN_(value){if((typeof value!=='number'&&typeof value!=='string')||(typeof value==='string'&&value.trim()===''))return NaN;return Number(value);}
function isValidDate_(v){return v instanceof Date&&isFinite(v.getTime());}
function dayKey_(d){return isValidDate_(d)?Utilities.formatDate(d,V56.TIMEZONE,'yyyy-MM-dd'):'';}
function addDaysKey_(key,days){return new Date(Date.parse(key+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);}
function endOfCashflow_(rows){if(!rows.length||!isValidDate_(rows[0][0]))return{value:NaN,day:''};const month=dayKey_(rows[0][0]).slice(0,7),parts=month.split('-').map(Number),last=new Date(Date.UTC(parts[0],parts[1],0)).toISOString().slice(0,10),row=rows.find(function(r){return dayKey_(r[0])===last;});return{value:row?numberOrNaN_(row[6]):NaN,day:last};}
function forecastWindow_(cashRows,annualRows,now){const map=Object.create(null);function add(rows,col){rows.forEach(function(r){if(!isValidDate_(r[0]))return;const k=dayKey_(r[0]);if(Object.prototype.hasOwnProperty.call(map,k))throw new Error('כפל תאריך בתחזית: '+k);const v=numberOrNaN_(r[col]);if(!isFinite(v))throw new Error('יתרה חסרה בתאריך '+k);map[k]=v;});}add(cashRows,6);add(annualRows,8);const values=[];let minimum=Infinity,minimumDate='';for(let i=0;i<30;i++){const key=addDaysKey_(dayKey_(now),i);if(Object.prototype.hasOwnProperty.call(map,key)){const value=map[key];values.push(value);if(value<minimum){minimum=value;minimumDate=key;}}}return{covered:values.length,minimum:values.length===30?minimum:NaN,minimumDate:values.length===30?minimumDate:'',values:values};}

function evaluateCentralQa_(gate,gateFormula,rows,formulas){
 const errors=[],warnings=[],seen=Object.create(null),counts={pass:0,warn:0,block:0,total:V56.QA_CHECK_COUNT};
 if(!gateFormula||!String(gateFormula).startsWith('='))errors.push('נוסחת שער בקרת תקינות חסרה');
 if(rows.length!==counts.total||formulas.length!==counts.total)errors.push('מספר שורות בקרה אינו '+counts.total);
 rows.forEach(function(r,i){const name=String(r[0]||'').trim(),state=String(r[4]||'').trim();if(!name||seen[name])errors.push('שם בקרה חסר או כפול בשורה '+(i+5));seen[name]=true;if(!formulas[i]||!String(formulas[i][4]||'').startsWith('='))errors.push('נוסחת מצב בקרה חסרה בשורה '+(i+5));if(state==='תקין')counts.pass++;else if(state==='אזהרה'){counts.warn++;warnings.push(name);}else if(state==='חסם'){counts.block++;errors.push(name);}else errors.push('מצב בקרה לא מוכר בשורה '+(i+5));});
 const expected=counts.block||counts.pass+counts.warn+counts.block!==counts.total?'עצור — אין להציג תחזית כמאומתת':counts.warn?'דורש בדיקה':'תקין';
 if(gate!==expected)errors.push('סתירה בין שער הבקרה לבין תוצאות השורות');
 if(expected.startsWith('עצור')&&!errors.length)errors.push('שער בקרת תקינות חסום');
 return{counts:counts,gate:gate,errors:errors,warnings:warnings};
}
function syncQaBaseFormula_(){return '=IFERROR(IF(OR(COUNTA(A5:A63)<>59,COUNTIF(E5:E63,"תקין")+COUNTIF(E5:E63,"אזהרה")+COUNTIF(E5:E63,"חסם")<>59,COUNTIF(E5:E63,"חסם")>0),"עצור — אין להציג תחזית כמאומתת",IF(COUNTIF(E5:E63,"אזהרה")>0,"דורש בדיקה","תקין")),"עצור — אין להציג תחזית כמאומתת")';}
function syncQaPublicFormula_(){return '=IFERROR(IF(AND(B65="READY",OR(B66="תקין",B66="דורש בדיקה")),B66,"עצור — אין להציג תחזית כמאומתת"),"עצור — אין להציג תחזית כמאומתת")';}
function syncQaBlocked_(){return 'עצור — אין להציג תחזית כמאומתת';}
function syncQaExpected_(state,base){return state==='READY'&&['תקין','דורש בדיקה'].includes(base)?base:syncQaBlocked_();}
function captureSyncFormulaGuard_(sheetReader) {
  const read=sheetReader||function(key,a1){return getSheet_(key).getRange(a1).getFormulas();};
  const result={};
  function add(key,range,firstRow,firstCol,rows,cols){
    const grid=read(key,range);
    rows.forEach(function(row){cols.forEach(function(col){
      const line=grid[row-firstRow],formula=line&&line[col-firstCol];
      if(typeof formula!=='string')throw new Error('קריאת נוסחאות לא מלאה: '+key+' R'+row+'C'+col);
      result[key+'!R'+row+'C'+col]=formula;
    });});
  }
  const sequence=function(a,b){return Array.from({length:b-a+1},function(_,i){return i+a;});};
  add('PLANNED_CASHFLOW','K4:N20',4,11,[4,5,7,16,17,20],[11,12,13,14]);
  add('CASHFLOW','E1:K32',1,5,sequence(2,32),[5]);
  add('CASHFLOW','K1:K32',1,11,sequence(1,32),[11]);
  add('CENTRAL_QA','B2:B2',2,2,[2],[2]);
  add('CENTRAL_QA','B5:E19',5,2,sequence(5,19),[2,3,5]);
  return result;
}

function compareSyncFormulaGuard_(before,after){
  const keys=Array.from(new Set(Object.keys(before).concat(Object.keys(after)))).sort();
  const changed=keys.filter(function(key){return !Object.prototype.hasOwnProperty.call(before,key)||!Object.prototype.hasOwnProperty.call(after,key)||before[key]!==after[key];});
  return {ok:changed.length===0,checked:keys.length,changed:changed};
}

function assertSyncFormulaGuard_(before,sheetReader){
  const result=compareSyncFormulaGuard_(before,captureSyncFormulaGuard_(sheetReader));
  if(!result.ok)throw new Error('SYNC_FORMULA_DRIFT: '+result.changed.length+' תאים השתנו: '+result.changed.slice(0,12).join(', '));
  return result;
}

function runSyncFormulaGuardTests(){
  const tests=[];
  function test(name,fn){try{if(fn()!==true)throw Error('Assertion failed');tests.push({name,status:'PASS'});}catch(e){tests.push({name,status:'FAIL',detail:String(e.message||e)});}}
  function fixture(changes){
    return function(key,range){
      const dimensions={'K4:N20':[4,11,17,4],'E1:K32':[1,5,32,7],'K1:K32':[1,11,32,1],'B2:B2':[2,2,1,1],'B5:E19':[5,2,15,4]};
      const d=dimensions[range];return Array.from({length:d[2]},function(_,i){return Array.from({length:d[3]},function(_,j){const id=key+'!R'+(d[0]+i)+'C'+(d[1]+j);return Object.prototype.hasOwnProperty.call(changes,id)?changes[id]:(id==='PLANNED_CASHFLOW!R4C14'?'':'=1');});});
    };
  }
  const baseline=captureSyncFormulaGuard_(fixture({}));
  test('133 scoped cells, no irrelevant rows',()=>Object.keys(baseline).length===133&&!('PLANNED_CASHFLOW!R6C11' in baseline)&&!('CASHFLOW!R1C5' in baseline));
  test('unchanged formulas pass',()=>assertSyncFormulaGuard_(baseline,fixture({})).ok);
  test('existing formula overwritten by value is detected',()=>!compareSyncFormulaGuard_(baseline,captureSyncFormulaGuard_(fixture({'CASHFLOW!R2C5':''}))).ok);
  test('changed formula detected',()=>!compareSyncFormulaGuard_(baseline,captureSyncFormulaGuard_(fixture({'CENTRAL_QA!R2C2':'=2'}))).ok);
  test('new formula in previously blank cell detected',()=>!compareSyncFormulaGuard_(baseline,captureSyncFormulaGuard_(fixture({'PLANNED_CASHFLOW!R4C14':'=2'}))).ok);
  test('unrelated cell ignored',()=>assertSyncFormulaGuard_(baseline,fixture({'PLANNED_CASHFLOW!R6C11':'=2'})).ok);
  test('drift throws without formula text',()=>{try{assertSyncFormulaGuard_(baseline,fixture({'CASHFLOW!R2C5':'=999'}));return false;}catch(e){return /SYNC_FORMULA_DRIFT/.test(e.message)&&!e.message.includes('=999');}});
  test('incomplete read fails closed',()=>{try{captureSyncFormulaGuard_(()=>[]);return false;}catch(e){return /קריאת נוסחאות/.test(e.message);}});
  test('missing snapshot cell detected',()=>{const other=Object.assign({},baseline);delete other['CASHFLOW!R2C5'];return !compareSyncFormulaGuard_(baseline,other).ok;});
  return {passed:tests.filter(t=>t.status==='PASS').length,failed:tests.filter(t=>t.status==='FAIL').length,tests:tests};
}


/** Recovery journal: metadata only in Script Properties. Replay idempotent writes; never blindly restore financial rows. */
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

function runRollingRuntimeTests(){
 const tests=[];function test(name,fn){try{if(fn()!==true)throw Error('Assertion failed');tests.push({name,status:'PASS'});}catch(e){tests.push({name,status:'FAIL',detail:String(e.message||e)});}}
 const good=()=>Array.from({length:59},(_,i)=>['check '+i,0,0,'חסם','תקין','']);
 const formulas=()=>good().map(()=>['','','','','=1','']);
 const gate='עצור — אין להציג תחזית כמאומתת';
 const check=(g,rows,f=formulas(),gf='=1')=>evaluateCentralQa_(g,gf,rows,f);
 test('59 checks pass',()=>{const x=check('תקין',good());return x.errors.length===0&&x.counts.pass===59;});
 test('warning does not block',()=>{const a=good();a[3][4]='אזהרה';const x=check('דורש בדיקה',a);return x.errors.length===0&&x.counts.warn===1;});
 test('block is propagated',()=>{const a=good();a[3][4]='חסם';const x=check(gate,a);return x.errors.length>0&&x.counts.block===1;});
 test('missing row fails closed',()=>check('תקין',good().slice(1)).errors.length>0);
 test('unknown status fails closed',()=>{const a=good();a[0][4]='';return check(gate,a).errors.length>0;});
 test('duplicate control label fails closed',()=>{const a=good();a[1][0]=a[0][0];return check('תקין',a).errors.length>0;});
 test('missing status formula fails closed',()=>{const f=formulas();f[2][4]='';return check('תקין',good(),f).errors.length>0;});
 test('missing gate formula fails closed',()=>check('תקין',good(),formulas(),'').errors.length>0);
 test('gate disagreement fails closed',()=>{const a=good();a[0][4]='אזהרה';return check('תקין',a).errors.length>0;});
 function fixture(y,m,d){const now=new Date(Date.UTC(y,m-1,d,12)),cash=[],rolling=[];for(let i=0;i<30;i++){const day=new Date(now.getTime()+i*86400000),r=[day];r[i<12?6:8]=-i;(i<12?cash:rolling).push(r);}return {now,cash,rolling};}
 test('year boundary 30 days',()=>{const f=fixture(2026,12,20),x=forecastWindow_(f.cash,f.rolling,f.now);return x.covered===30&&x.minimum===-29&&x.minimumDate==='2027-01-18';});
 test('leap-year boundary 30 days',()=>{const f=fixture(2028,2,20),x=forecastWindow_(f.cash,f.rolling,f.now);return x.covered===30&&x.minimumDate==='2028-03-20';});
 test('missing forecast day cannot return a low',()=>{const f=fixture(2026,12,20);f.rolling.pop();const x=forecastWindow_(f.cash,f.rolling,f.now);return x.covered===29&&Number.isNaN(x.minimum)&&x.minimumDate==='';});
 test('duplicate date rejected',()=>{const f=fixture(2026,12,20);const r=[f.cash[0][0]];r[8]=0;f.rolling.push(r);try{forecastWindow_(f.cash,f.rolling,f.now);return false;}catch(e){return /כפל/.test(e.message);}});
 test('missing balance rejected',()=>{const f=fixture(2026,12,20);f.rolling[0][8]='';try{forecastWindow_(f.cash,f.rolling,f.now);return false;}catch(e){return /יתרה חסרה/.test(e.message);}});
 test('DEV target cannot be production',()=>V56.RUNTIME_PROFILE!=='rolling-qa59-dev'||V56.SPREADSHEET_ID==='1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE');
 return{passed:tests.filter(t=>t.status==='PASS').length,failed:tests.filter(t=>t.status==='FAIL').length,tests};
}

/** Native Apps Script acceptance for DEV only. No writes, network calls or triggers. */
 const tests=[runCashDateForecastTests(),runSyncFormulaGuardTests(),runRollingRuntimeTests()];
 if(tests[0].passed!==14||tests[1].passed!==9||tests[2].passed!==15||tests.some(x=>x.failed))throw Error('PURE_TESTS_FAILED');
 Logger.log('PASS: 38/38 pure assertions');
 const sh=name=>{const s=ss.getSheetByName(name);if(!s)throw Error('MISSING_TEST_SHEET '+name);return s;};
 const qa=sh('בקרת תקינות'),d=sh('לוח מחוונים');
 const state=qa.getRange('B65').getValue(),base=qa.getRange('B66').getValue(),gate=qa.getRange('B2').getValue();
 if(state!=='READY'||qa.getRange('A65').getValue()!=='מצב התאוששות סנכרון'||qa.getRange('A66').getValue()!=='שער 59 הבקרות — פנימי'||qa.getRange('B2').getFormula()!==syncQaPublicFormula_()||qa.getRange('B66').getFormula()!==syncQaBaseFormula_()||gate!==syncQaExpected_(state,base))throw Error('QA_LAYOUT_OR_STATE_MISMATCH');
 const rows=qa.getRange('A5:F63'),q=evaluateCentralQa_(base,qa.getRange('B66').getFormula(),rows.getValues(),rows.getFormulas());
 if(q.errors.length)throw Error('QA_BLOCKED: '+q.errors.length+' errors');
 const cash=sh('תזרים').getRange('A2:G32').getValues(),rolling=sh('תחזית מתגלגלת').getRange('A16:I381').getValues();
 const w=forecastWindow_(cash,rolling,new Date()),end=endOfCashflow_(cash);
 if(w.covered!==30||!Number.isFinite(w.minimum)||!Number.isFinite(end.value))throw Error('INCOMPLETE_FORECAST_WINDOW');
 const models=[sh('תחזית מתגלגלת').getRange('N27').getValue(),sh('תוכנית 60 חודשים').getRange('O21').getValue(),sh('תחזית הון מתגלגלת').getRange('I25').getValue()];
 if(models.some(v=>v!=='תקין'))throw Error('ROLLING_MODEL_BLOCKED');
 const same=(cell,expected)=>{const v=d.getRange(cell).getValue();return Number.isFinite(v)&&Number.isFinite(expected)&&Math.abs(v-expected)<=0.01;};
 if(!same('Z3',end.value)||!same('Z4',w.minimum)||!same('Z19',w.minimum))throw Error('DASHBOARD_FORECAST_PARITY_FAILED');
 const frame=d.getRange('Z15').getValue();
 if(Number.isFinite(frame)&&frame>0?!same('Z16',frame+w.minimum):d.getRange('Z16').getValue()!=='לא זמין')throw Error('DASHBOARD_HEADROOM_PARITY_FAILED');
 const z19=d.getRange('Z19').getFormula();
 if(!z19.includes('COUNTUNIQUE')||!z19.includes('תחזית מתגלגלת')||!z19.includes('B65'))throw Error('DASHBOARD_FORMULA_GUARD_MISSING');
 for(let row=20;row<=27;row++){const cell=d.getRange('Z'+row);if(!cell.getFormula().includes('ISNUMBER($Z$19)')||(row>=22&&!Number.isFinite(cell.getValue())))throw Error('DASHBOARD_RISK_CHECK_FAILED Z'+row);}
 const result={status:'ISOLATED_RELEASE_ACCEPTANCE_PASS',source:'510fb9d1c13119b52a0762e473afb909b4f32cab',pureAssertions:38,centralQa:q.counts,qa:gate,coverage:30,modelChecks:3,dashboardParity:true,readOnly:true,liveSyncTested:false,productionPromoted:false};
 Logger.log(JSON.stringify(result));return result;
}
