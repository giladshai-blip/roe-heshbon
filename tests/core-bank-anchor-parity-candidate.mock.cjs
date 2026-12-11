// Mock acceptance of the CORE-only recovery candidate. No Google service calls or live data.
function runCoreAnchorCandidateTests(source){
 const results=[];function check(name,f){try{if(f()!==true)throw Error('assertion');results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});}}
 function rejects(f,re){try{f();return false;}catch(e){return re.test(String(e));}}
 const day=(d)=>d.toISOString().slice(0,10);
 const utilities={formatDate:(d,tz,fmt)=>day(d)};
 const apiFactory=new Function('SpreadsheetApp','LockService','PropertiesService','Utilities','console','hooks',source+`
 getSheet_=hooks.sheet;findConfigRow_=hooks.configRow;validateRequiredSheets_=()=>{};validateSyncSchema_=()=>{};validateModelLayout_=()=>{};
 return {id:V56.SPREADSHEET_ID,profile:V56.RUNTIME_PROFILE,old:legacyBankBalanceFormula_,next:bankBalanceFormula_,plan:bankAnchorParityPlan_,guard:assertCoreBoundTarget_,state:coreAnchorState_,ready:assertCoreAnchorParityReady_,preflight:checkCoreBankAnchorParityReadOnly,install:installCoreBankAnchorParity,rollback:rollbackCoreBankAnchorParity,expect:coreAnchorExpected_,base:syncQaBaseFormula_,publicGate:syncQaPublicFormula_,journal:coreAnchorJournal_,sync:syncRiseUpV5,formulaGuardTests:runSyncFormulaGuardTests};
 `);
 const quiet={log:()=>{},warn:()=>{}};
 const skeleton=apiFactory({}, {}, {}, utilities, quiet, {});
 const old=(d)=>'=IF(A2="","",IF(REGEXMATCH(\'הגדרות\'!$D$9,"אינו כולל תנועות"),SUMIFS(\'תנועות\'!$F$2:$F,\'תנועות\'!$B$2:$B,">="&A2,\'תנועות\'!$B$2:$B,"<"&A2+1,\'תנועות\'!$H$2:$H,"checkingAccount",\'תנועות\'!$G$2:$G,"'+d+'"),0)+SUMPRODUCT(1,2))';
 const original=[old('הכנסה'),old('הוצאה')],next=skeleton.plan(original),oldBal=skeleton.old('B9','B12'),newBal=skeleton.next('B9','B12');
 const anchor=new Date('2020-01-01T15:00:00Z'),before=new Date('2020-01-01T10:00:00Z'),after=new Date('2020-01-01T16:00:00Z');
 function tx(date,amount,direction,seen,type='checkingAccount'){const row=Array(21).fill('');row[1]=new Date(date);row[5]=amount;row[6]=direction;row[7]=type;row[20]=seen;return row;}
 const data=[tx('2020-01-01T00:00Z',50,'הכנסה',before),tx('2020-01-01T00:00Z',60,'הוצאה',before),tx('2020-01-01T00:00Z',15,'הכנסה',after),tx('2020-01-01T00:00Z',100,'הוצאה',after),tx('2020-01-01T00:00Z',500,'הוצאה',after,'creditCard'),tx('2020-01-02T00:00Z',5,'הוצאה',after)];
 function fixture(opts={}){
  let pair=original.slice(),balance=oldBal,qa='READY',writes=0,released=0,fail=!!opts.failWrite,numericWrong=!!opts.badNumeric;
  if(opts.mixed)pair[0]=next[0];if(opts.foreignFormula)balance='=123';
  const props=new Map([['RISEUP_PAT','riseup_pat_synthetic']]);if(opts.pendingSync)props.set('RISEUP_SYNC_RECOVERY_V1','bad');
  const store={getProperty:k=>props.get(k)||null,setProperty:(k,v)=>{props.set(k,v);},deleteProperty:k=>{props.delete(k);}};
  const mode=opts.beforeMode?'אינו כולל תנועות':'כולל תנועות';
  function dayValues(){const income=5+(opts.beforeMode?65:pair[0]===next[0]?15:0),expense=20+(opts.beforeMode?160:pair[1]===next[1]?100:0);return [anchor,1000,income,expense,0,income-expense,1000+income-expense];}
  function end(){return dayValues()[6]-50;}
  const cell=(get,form=()=>'',set)=>({getValue:get,getFormula:form,setValue:set});
  const qaRows=Array.from({length:59},(_,i)=>['check '+i,0,0,'אזהרה',i<49?'תקין':'אזהרה','']);
  const qaFormulas=qaRows.map(()=>['','','','','=1','']);
  function sheet(key){return {getLastRow:()=>data.length+1,getRange:(r,...rest)=>{
   if(key==='TRANSACTIONS')return {getValues:()=>data};
   if(key==='CONFIG'){
    if(r==='B9')return cell(()=>1000);if(r==='B12')return cell(()=>anchor);if(r==='D9')return cell(()=>mode);
    if(r==='B21')return {getFormula:()=>balance,getValue:()=>balance===newBal?(opts.beforeMode?900:910)+(numericWrong?1:0):910,setFormula:f=>{writes++;if(fail){fail=false;throw Error('synthetic write failure');}balance=f;}};
   }
   if(key==='CASHFLOW'){
    if(r==='C2:D2')return {getFormulas:()=>[pair.slice()],getValues:()=>[dayValues().slice(2,4)],setFormulas:v=>{writes++;pair=v[0].slice();}};
    if(r==='A2:G2')return {getValues:()=>[dayValues()]};
    if(r==='A2:G32')return {getValues:()=>[dayValues(),[new Date('2020-01-31T00:00:00Z'),0,0,0,0,0,end()]]};
   }
   if(key==='CENTRAL_QA'){
    if(r==='A65')return cell(()=> 'מצב התאוששות סנכרון');if(r==='A66')return cell(()=> 'שער 59 הבקרות — פנימי');
    if(r==='B65')return cell(()=>qa,()=>'',v=>{qa=v;});
    if(r==='B66')return cell(()=> 'דורש בדיקה',skeleton.base);
    if(r==='B2')return cell(()=>qa==='READY'?'דורש בדיקה':'עצור — אין להציג תחזית כמאומתת',skeleton.publicGate);
    if(r==='A5:F63')return {getValues:()=>qaRows,getFormulas:()=>qaFormulas};
   }
   if(key==='ROLLING_FORECAST'&&r==='B5')return cell(()=>end());
   if(['ROLLING_FORECAST','ROLLING_PLAN','ROLLING_WEALTH'].includes(key))return cell(()=> 'תקין');
   throw Error('unexpected range '+key+' '+r);
  }};}
  const hooks={sheet,configRow:n=>({'יתרת עו״ש נוכחית ידנית':9,'תאריך ושעת יתרת עו״ש':12,'יתרת עו״ש מחושבת אוטומטית':21})[n]||0};
  const app={getActiveSpreadsheet:()=>opts.missing?null:{getId:()=>opts.foreign?'foreign':skeleton.id,getSpreadsheetTimeZone:()=> 'Asia/Jerusalem'},flush:()=>{}};
  const api=apiFactory(app,{getScriptLock:()=>({tryLock:()=>!opts.busy,releaseLock:()=>{released++;}})},{getScriptProperties:()=>store},utilities,quiet,hooks);
  return {api,state:()=>({pair:pair.slice(),balance,qa,writes,released,pending:props.has('CORE_ANCHOR_PARITY_MIGRATION_V1'),backup:props.has('CORE_ANCHOR_PARITY_PREIMAGE_V1')}),interrupt:()=>{props.set('CORE_ANCHOR_PARITY_MIGRATION_V1',JSON.stringify({version:1,target:skeleton.id,old:original,balance:oldBal,next,nextBalance:newBal}));pair[0]=next[0];qa='PENDING';}};
 }
 check('CORE profile and bound guard',()=>skeleton.profile==='rolling-qa59-core'&&fixture().api.guard().getId()===skeleton.id);
 check('foreign or missing workbook blocked',()=>[fixture({foreign:true}),fixture({missing:true})].every(f=>rejects(()=>f.api.install(),/CORE_BOUND_TARGET_MISMATCH/)&&f.state().writes===0));
 check('bank-only signed delta, later day, excludes card',()=>{const r=skeleton.expect(data,anchor,1000,'כולל',new Date('2020-01-02T20:00Z'));return r.current===910&&r.deltaIncome===15&&r.deltaExpense===100;});
 check('before-movements mode includes full anchor day exactly once',()=>{const r=skeleton.expect(data,anchor,1000,'אינו כולל תנועות',new Date('2020-01-02T20:00Z'));return r.current===900&&r.deltaIncome===0&&r.deltaExpense===0;});
 check('future bank day and equal firstSeen cutoff',()=>{const rows=[...data,tx('2020-01-01T00:00Z',25,'הוצאה',anchor),tx('2020-01-03T00:00Z',1000,'הוצאה',after)];return skeleton.expect(rows,anchor,1000,'כולל',new Date('2020-01-02T20:00Z')).current===910;});
 check('missing firstSeen not silently treated as late',()=>skeleton.expect([...data,tx('2020-01-01T00:00Z',50,'הוצאה','')],anchor,1000,'כולל',new Date('2020-01-02T20:00Z')).current===910);
 check('read-only preflight does not write',()=>{const f=fixture(),r=f.api.preflight();return r.status==='CORE_ANCHOR_PREFLIGHT_PASS'&&r.migrationNeeded&&f.state().writes===0&&!f.state().pending});
 check('sync guard refuses unmigrated formulas',()=>rejects(()=>fixture().api.ready(),/CORE_ANCHOR_INSTALL_REQUIRED/));
 check('mixed and foreign formulas refused',()=>[fixture({mixed:true}),fixture({foreignFormula:true})].every(f=>rejects(()=>f.api.install(),/PARTIAL_INSTALL|LAYOUT_CHANGED/)&&f.state().writes===0));
 check('busy lock blocked',()=>{const f=fixture({busy:true});return rejects(()=>f.api.install(),/LOCK_BUSY/)&&f.state().writes===0;});
 check('invalid pending sync journal rejected',()=>{const f=fixture({pendingSync:true});return rejects(()=>f.api.install(),/SYNC_RECOVERY_INVALID_JOURNAL/)&&f.state().writes===0;});
 check('native mock verifies recalculation, QA, journal and idempotence',()=>{const f=fixture(),r=f.api.install(),q=f.state(),rr=f.api.install();f.api.ready();return r.status==='CORE_ANCHOR_PARITY_PASS'&&r.changed&&r.estimatedBalance===910&&r.monthEnd===850&&r.qa.pass===49&&q.qa==='READY'&&!q.pending&&q.backup&&!rr.changed&&f.state().writes===2;});
 check('before-movements mode migration succeeds',()=>{const f=fixture({beforeMode:true}),r=f.api.install();return r.estimatedBalance===900&&r.monthEnd===840&&f.state().qa==='READY';});
 check('caught write failure restores formulas and gate',()=>{const f=fixture({failWrite:true});return rejects(()=>f.api.install(),/CORE_ANCHOR_ROLLED_BACK/)&&f.state().balance===oldBal&&JSON.stringify(f.state().pair)===JSON.stringify(original)&&f.state().qa==='READY'&&!f.state().pending&&f.state().released===1;});
 check('bad calculated result rolls back',()=>{const f=fixture({badNumeric:true});return rejects(()=>f.api.install(),/CORE_ANCHOR_ROLLED_BACK/)&&f.state().balance===oldBal&&f.state().qa==='READY'&&!f.state().pending;});
 check('interrupted migration blocks sync and rollback restores original',()=>{const f=fixture();f.interrupt();if(!rejects(()=>f.api.ready(),/MIGRATION_PENDING/))return false;const r=f.api.rollback();return r.status==='CORE_ANCHOR_ROLLBACK_PASS'&&JSON.stringify(f.state().pair)===JSON.stringify(original)&&f.state().qa==='READY'&&!f.state().pending;});
 check('explicit rollback after success restores original',()=>{const f=fixture();f.api.install();const r=f.api.rollback();return r.status==='CORE_ANCHOR_ROLLBACK_PASS'&&f.state().balance===oldBal&&f.state().qa==='READY'&&!f.state().pending;});
 check('existing formula guard regression',()=>skeleton.formulaGuardTests().tests.every(t=>t.status==='PASS'));
 check('original planned suffix unchanged',()=>next.every((f,i)=>f.slice(f.indexOf('+SUMPRODUCT('))===original[i].slice(original[i].indexOf('+SUMPRODUCT('))));
 check('sync and history guards run before external requests',()=>source.includes("assertCoreAnchorParityReady_();\n    const formulaGuardBefore")&&source.includes("assertCoreAnchorParityReady_();const formulaGuardBefore=captureSyncFormulaGuard_();preflightSyncRecovery_('history'"));
 return results;
}
if(typeof require!=='undefined'&&require.main===module){const fs=require('node:fs'),path=require('node:path');const r=runCoreAnchorCandidateTests(fs.readFileSync(path.join(__dirname,'../recovery/core-only/bank-anchor-parity/Code.gs'),'utf8'));console.log(JSON.stringify(r,null,2));if(r.some(x=>x.status!=='PASS'))process.exitCode=1;}
