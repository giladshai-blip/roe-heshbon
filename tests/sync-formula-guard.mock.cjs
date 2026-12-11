// Node.js regression harness. Uses synthetic rows only; no network, Sheets, credentials or triggers.

function runMockSyncCases(source) {
  const cases=[
    {name:'unchanged transactions',existing:[['a',10]],incoming:[['a',10]],expect:[0,0,1,0]},
    {name:'new transaction',existing:[['a',10]],incoming:[['a',10],['b',20]],expect:[1,0,1,0]},
    {name:'updated transaction',existing:[['a',10]],incoming:[['a',11]],expect:[0,1,0,0]},
    {name:'duplicate in API batch',existing:[],incoming:[['a',10],['a',10]],expect:[1,0,0,1]},
    {name:'formula drift after transaction write',existing:[],incoming:[['a',10]],drift:true},
    {name:'incomplete preflight read',existing:[],incoming:[['a',10]],incomplete:true},
    {name:'concurrent sync locked',existing:[],incoming:[['a',10]],locked:true},
    {name:'invalid budget stops before write',existing:[],incoming:[['a',10]],badBudget:true},
    {name:'health block restores freshness',existing:[],incoming:[['a',10]],healthFail:true},
    {name:'late formula drift restores freshness',existing:[],incoming:[['a',10]],lateDrift:true},
    {name:'log failure restores freshness',existing:[],incoming:[['a',10]],logFail:true},
    {name:'retry after health failure is idempotent',existing:[],incoming:[['a',10]],retry:true},
    {name:'retry after formula drift is blocked',existing:[],incoming:[['a',10]],driftRetry:true},
    {name:'interrupted commit marker restored and replayed',existing:[],incoming:[['a',10]],interrupted:true},
    {name:'external freshness edit blocks replay',existing:[],incoming:[['a',10]],externalEdit:true},
    {name:'retry across month boundary blocked',existing:[],incoming:[['a',10]],monthChanged:true},
    {name:'history backfill success does not publish regular freshness',existing:[],incoming:[['a',10]],history:true},
    {name:'history backfill block and replay',existing:[],incoming:[['a',10]],history:true,historyRetry:true},
    {name:'orphan pending status blocks all writes',existing:[],incoming:[['a',10]],orphan:true},
    {name:'journal persistence failure leaves public gate blocked',existing:[],incoming:[['a',10]],journalFail:true},
    {name:'final ready publication failure restores refresh and pending status',existing:[],incoming:[['a',10]],readyFail:true}
  ];
  function simulate(c) {
    let rows=c.existing.map(x=>[x[0],x[1],...Array(19).fill('')]),writes=0,refresh=false,release=false,healthCalls=0,marker=false,logs=[],journal={},previous=new Date('2026-12-10T12:00:00Z'),fresh=new Date(previous),healthFail=!!(c.healthFail||c.retry||c.historyRetry),drift=!!(c.drift||c.driftRetry),lateDrift=!!c.lateDrift,logFail=!!c.logFail,month='2026-12',qaState=c.orphan?'PENDING':'READY',qaStateAtWrite=[],qaStateAtHealth=[],readyFailed=false;
    const props={getScriptProperties:()=>({getProperty:k=>journal[k]||null,setProperty:(k,v)=>{if(c.journalFail)throw Error('synthetic journal failure');journal[k]=v;},deleteProperty:k=>{delete journal[k];}})};
    const pending=()=>Object.keys(journal).length>0;
    const freshRestored=()=>fresh.getTime()===previous.getTime();
    const api={LockService:{getScriptLock:()=>({tryLock:()=>!c.locked,releaseLock:()=>{release=true;}})},SpreadsheetApp:{getActiveSpreadsheet:()=>({getId:()=> '1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE'}),flush:()=>{}}};
    const mock={
      validateRequiredSheets_:()=>{},validateSyncSchema_:()=>{},validateModelLayout_:()=>{},
      getRiseupPat_:()=> 'synthetic',getAutomaticBankBalance_:()=>0,getSyncMonths_:()=>['2026-12'],formatMonth_:()=>month,sha256_:s=>s,findConfigRow_:()=>1,getConfigParam_:()=>'',
      riseupGet_:(url)=>url.includes('/transactions')?{transactions:c.incoming.map(x=>({id:x[0],amount:x[1]}))}:c.badBudget?{}:{envelopes:[]},
      normalizeTransaction_:(tx)=>[tx.id,tx.amount,...Array(19).fill('')],
      transactionKeyFromRow_:row=>row[0]||'',rowsEquivalent_:(a,b)=>a[0]===b[0]&&a[1]===b[1],
      syncBudget_:()=>false,applyModelIntegrityFixes_:()=>{},ensureAutomaticBankBalanceFormula_:()=>{},sortTransactionsChronologically_:()=>{},refreshDuplicateFormulas_:()=>{},
      getPlannedReconciliationV59_:()=>({eligible:0,matched:0,review:0}),refreshFinancialViewsV510_:()=>{refresh=true;},
      readSyncQaState_:()=>qaState,setSyncQaState_:v=>{if(v==='READY'&&c.readyFail&&!readyFailed){readyFailed=true;throw Error('synthetic ready failure');}qaState=v;},
      getSheet_:(key)=>({getLastRow:()=>rows.length+1,getRange:(...args)=>{
        if(key==='CONFIG')return {getFormula:()=>'',getValue:()=>fresh,setValue:v=>{fresh=v;marker=!freshRestored();},clearContent:()=>{fresh='';}};
        if(key==='TRANSACTIONS')return {getValues:()=>rows.map(r=>r.slice()),setValues:(v)=>{qaStateAtWrite.push(qaState);rows=v;writes++;}};
        const range=args[0],dims={'K4:N20':[17,4],'E1:K32':[32,7],'K1:K32':[32,1],'B2:B2':[1,1],'B5:E19':[15,4]}[range];
        return {getFormulas:()=>c.incomplete?[]:Array.from({length:dims[0]},(_,i)=>Array.from({length:dims[1]},(_,j)=>(drift&&refresh||lateDrift&&marker)&&key==='CENTRAL_QA'&&range==='B2:B2'?'=2':'=1'))};
      }}),
      ensureGridSize_:()=>{},setConfigParam_:(name)=>{if(name==='תאריך רענון אחרון')marker=true;},
      healthCheckV56_:()=>{healthCalls++;qaStateAtHealth.push(qaState);return {ok:!healthFail,status:healthFail?'ERROR':'WARNING',summary:'synthetic warning'};},
      logSync_:x=>{if(logFail)throw Error('synthetic log failure');logs.push(x);},safeLogSync_:x=>logs.push(x),showSyncToast_:()=>{},getSpreadsheet_:()=>({toast:()=>{}})
    };
    const bind=Object.keys(mock).map(k=>k+'=mock.'+k+';').join('\n');
    const invoke=new Function('mock','LockService','SpreadsheetApp','PropertiesService',source+'\n'+bind+'\nreturn '+(c.history?'syncRiseUpHistory12MonthsV5()':'syncRiseUpV5()')+';');
    const call=()=>invoke(mock,api.LockService,api.SpreadsheetApp,props);
    let result,err;
    if(c.interrupted||c.externalEdit||c.monthChanged){
      const make=new Function('mock','LockService','SpreadsheetApp','PropertiesService',source+'\n'+bind+'\nconst j=beginSyncRecovery_(\'regular\',captureSyncFormulaGuard_());publishSyncRefresh_(j);');
      make(mock,api.LockService,api.SpreadsheetApp,props);if(c.externalEdit)fresh=new Date('2026-12-10T13:00:00Z');if(c.monthChanged)month='2027-01';
    }
    try{result=call();}catch(e){err=e;}
    if(c.orphan)return /SYNC_QA_ORPHAN/.test(String(err))&&writes===0&&qaState==='PENDING';
    if(c.journalFail)return !!err&&writes===0&&qaState==='PENDING'&&freshRestored();
    if(c.readyFail)return !!err&&writes===1&&qaState==='PENDING'&&pending()&&freshRestored();
    if(c.historyRetry){if(!err||!pending()||!freshRestored()||writes!==1)return false;healthFail=false;refresh=false;const next=call();return next.inserted===0&&next.unchanged===1&&next.duplicates===11&&writes===1&&!pending()&&freshRestored();}
    if(c.history)return !err&&result.inserted===1&&result.duplicates===11&&writes===1&&!pending()&&freshRestored();
    if(c.badBudget)return !!err&&writes===0&&!pending()&&freshRestored();
    if(c.healthFail||c.lateDrift||c.logFail)return !!err&&qaState==='PENDING'&&writes===1&&pending()&&freshRestored()&&logs.at(-1).syncState==='RECOVERY_PENDING';
    if(c.retry){if(!err||!pending()||!freshRestored())return false;healthFail=false;refresh=false;const next=call();return next.success&&next.metrics.inserted===0&&next.metrics.unchanged===1&&writes===1&&!pending()&&!freshRestored();}
    if(c.driftRetry){if(!err||!pending())return false;try{call();return false;}catch(e){return /SYNC_RECOVERY_FORMULA_DRIFT/.test(e.message)&&writes===1&&freshRestored();}}
    if(c.interrupted)return result?.success&&writes===1&&!pending()&&!freshRestored();
    if(c.externalEdit)return /SYNC_RECOVERY_REFRESH_CONFLICT/.test(String(err))&&writes===0&&pending()&&fresh.toISOString()==='2026-12-10T13:00:00.000Z';
    if(c.monthChanged)return /SYNC_RECOVERY_MONTH_CHANGED/.test(String(err))&&writes===0&&pending()&&freshRestored();
    if(c.locked)return result===null&&writes===0&&!marker&&logs[0]?.syncState==='LOCKED';
    if(c.incomplete)return !!err&&writes===0&&!marker&&release&&logs[0]?.status==='ERROR';
    if(c.drift)return /SYNC_FORMULA_DRIFT/.test(String(err))&&writes===1&&!marker&&healthCalls===0&&release&&logs[0]?.status==='ERROR';
    if(err)throw err;
    const m=result.metrics;
    return result.success&&qaState==='READY'&&qaStateAtWrite.every(x=>x==='PENDING')&&qaStateAtHealth.every(x=>x==='PENDING')&&m.formulaGuard.checked===133&&JSON.stringify([m.inserted,m.updated,m.unchanged,m.duplicates])===JSON.stringify(c.expect)&&marker&&release&&healthCalls===1&&logs[0].status==='WARNING'&&!pending()&&writes===(c.expect[0]+c.expect[1]>0?1:0);
  }
  return cases.map(c=>{try{return {name:c.name,status:simulate(c)?'PASS':'FAIL'};}catch(e){return{name:c.name,status:'FAIL',error:String(e.message||e)};}});
}


function runRecoveryBudgetCases(source){
 const results=[];function check(name,fn){try{results.push({name,status:fn()?'PASS':'FAIL'});}catch(e){results.push({name,status:'FAIL',error:String(e.message||e)});}}
 const factory=new Function('mock',source+'\ngetConfigParam_=mock.getConfigParam;sha256_=mock.sha256;parseDateSafe_=mock.parseDate;getSheet_=mock.getSheet;ensureGridSize_=()=>{};setConfigParam_=mock.setConfig;return {prepare:prepareSyncBudget_,apply:syncBudget_};');
 const fixture=(initialHash='',failClear=false)=>{let hash=initialHash,writes=0,clears=0;const mock={getConfigParam:()=>hash,sha256:s=>s,parseDate:()=>'',setConfig:(k,v)=>{hash=v;},getSheet:()=>({getLastRow:()=>4,getRange:()=>({setValues:()=>{writes++;},clearContent:()=>{if(failClear)throw Error('clear failed');clears++;}})})};return {api:factory(mock),state:()=>({hash,writes,clears})};};
 const response={envelopes:[{id:'a',originalAmount:10,balancedAmount:12}]},month='2026-12';
 check('budget preparation performs no sheet writes',()=>{const f=fixture();const p=f.api.prepare(month,response);return p.rows.length===1&&f.state().writes===0&&f.state().hash==='';});
 check('invalid amount rejected before write',()=>{const f=fixture();try{f.api.prepare(month,{envelopes:[{originalAmount:'invalid'}]});return false;}catch(e){return f.state().writes===0;}});
 check('unchanged budget skipped normally but rewritten on recovery',()=>{const f=fixture();const p=f.api.prepare(month,response),g=fixture(p.hash);return g.api.apply(month,response)===false&&g.state().writes===0&&g.api.apply(month,response,undefined,true)===true&&g.state().writes===1&&g.state().clears===1;});
 check('partial budget write keeps previous hash for retry',()=>{const f=fixture('old',true);try{f.api.apply(month,response);return false;}catch(e){return f.state().writes===1&&f.state().hash==='old';}});
 return results;
}


function runRecoveryQaGateCases(source){
 const results=[];function check(name,fn){try{results.push({name,status:fn()?'PASS':'FAIL'});}catch(e){results.push({name,status:'FAIL',error:String(e.message||e)});}}
 const factory=new Function('mock','SpreadsheetApp','LockService',source+'\ngetSheet_=mock.getSheet;readSyncRecovery_=mock.journal;return {base:syncQaBaseFormula_,pub:syncQaPublicFormula_,expected:syncQaExpected_,read:readCentralQa_,state:readSyncQaState_,set:setSyncQaState_,install:installSyncRecoveryQaGateDev};');
 function fixture(opts={}){
  const blocked='עצור — אין להציג תחזית כמאומתת',data={},forms={};let api,writes=0,flushed=0;
  const states=Array.from({length:59},(_,i)=>['check '+i,0,0,'חסם',i===0?(opts.baseBlock?'חסם':opts.warning?'אזהרה':'תקין'):'תקין','']);
  const baseValue=()=>opts.baseBlock?blocked:opts.warning?'דורש בדיקה':'תקין';
  const value=k=>k==='B2'?(opts.publicMismatch?'תקין':forms.B2===api.pub()?api.expected(data.B65,baseValue()):baseValue()):k==='B66'?baseValue():(data[k]??'');
  const cell=k=>({getValue:()=>value(k),getFormula:()=>forms[k]||'',setValue:v=>{writes++;data[k]=v;},setFormula:f=>{writes++;forms[k]=f;}});
  const sheet={getRange:k=>k==='A5:F63'?{getValues:()=>states,getFormulas:()=>states.map(()=>['','','','','=1',''])}:k==='A65:B66'?{getValues:()=>[['A65','B65'],['A66','B66']].map(row=>row.map(x=>data[x]??'')),getFormulas:()=>[['A65','B65'],['A66','B66']].map(row=>row.map(x=>forms[x]||'')),isPartOfMerge:()=>!!opts.merged,setValues:rows=>{writes++;[['A65','B65'],['A66','B66']].forEach((row,i)=>row.forEach((k,j)=>data[k]=rows[i][j]));}}:cell(k)};
  api=factory({getSheet:()=>sheet,journal:()=>opts.journal?{}:null},{getActiveSpreadsheet:()=>({getId:()=> '1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE'}),flush:()=>flushed++},{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})});
  forms.B2=opts.legacy?api.base():api.pub();
  if(!opts.legacy){data.A65='מצב התאוששות סנכרון';data.A66='שער 59 הבקרות — פנימי';data.B65=opts.state??'READY';forms.B66=opts.badBase?'=1':api.base();}
  if(opts.occupied)data.A65='existing';
  return {api,data,forms,writes:()=>writes,flushed:()=>flushed};
 }
 const throws=(fn,re)=>{try{fn();return false;}catch(e){return re.test(e.message);}};
 check('READY preserves base warning and counts',()=>{const f=fixture({warning:true}),q=f.api.read();return q.gate==='דורש בדיקה'&&q.counts.warn===1&&q.errors.length===0;});
 check('PENDING blocks external health even if 59 checks pass',()=>{const f=fixture({state:'PENDING',journal:true}),q=f.api.read();return q.gate.startsWith('עצור')&&q.counts.pass===59&&q.errors.includes('SYNC_QA_RECOVERY_BLOCKED');});
 check('internal pending validation still checks all 59 rows',()=>{const f=fixture({state:'PENDING',journal:true}),q=f.api.read(true);return q.gate.startsWith('עצור')&&q.counts.pass===59&&q.errors.length===0;});
 check('internal pending cannot suppress financial blocker',()=>{const f=fixture({state:'PENDING',journal:true,baseBlock:true});return f.api.read(true).errors.length>0;});
 check('orphan pending cannot bypass internal check',()=>fixture({state:'PENDING'}).api.read(true).errors.includes('SYNC_QA_RECOVERY_BLOCKED'));
 check('unknown state fails closed',()=>{const q=fixture({state:'unexpected'}).api.read(true);return q.gate.startsWith('עצור')&&q.errors.includes('SYNC_QA_RECOVERY_BLOCKED');});
 check('public gate mismatch detected',()=>fixture({state:'PENDING',publicMismatch:true}).api.read().errors.includes('SYNC_QA_PUBLIC_GATE_MISMATCH'));
 check('changed base formula rejected',()=>throws(()=>fixture({badBase:true}).api.read(),/SYNC_QA_GATE_NOT_INSTALLED_OR_CHANGED/));
 check('state write verified after flush',()=>{const f=fixture();f.api.set('PENDING');return f.api.state()==='PENDING'&&f.flushed()===1&&f.api.read().gate.startsWith('עצור');});
 check('migration preserves base formula, is idempotent',()=>{const f=fixture({legacy:true,warning:true});const x=f.api.install(),w=f.writes(),y=f.api.install();return x.changed&&!y.changed&&f.writes()===w&&f.forms.B66===f.api.base()&&f.api.read().gate==='דורש בדיקה';});
 check('migration refuses occupied or merged cells',()=>[fixture({legacy:true,occupied:true}),fixture({legacy:true,merged:true})].every(f=>throws(()=>f.api.install(),/LAYOUT_CONFLICT/)&&f.writes()===0));
 check('migration refuses active recovery',()=>{const f=fixture({legacy:true,journal:true});return throws(()=>f.api.install(),/PENDING_RECOVERY/)&&f.writes()===0;});
 check('migration with blocked base remains blocked',()=>{const f=fixture({legacy:true,baseBlock:true});return throws(()=>f.api.install(),/BASE_BLOCKED/)&&f.data.B65==='PENDING';});
 return results;
}

if (typeof require !== 'undefined' && require.main === module) {
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/Code.gs'),'utf8');
 const results=runMockSyncCases(source).concat(runRecoveryBudgetCases(source),runRecoveryQaGateCases(source));console.log(JSON.stringify(results,null,2));if(results.some(x=>x.status==='FAIL'))process.exitCode=1;
}
