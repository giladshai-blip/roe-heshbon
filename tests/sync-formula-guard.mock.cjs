// Node.js regression harness. Uses synthetic rows only; no network, Sheets, credentials or triggers.

function runMockSyncCases(source) {
  const cases=[
    {name:'unchanged transactions',existing:[['a',10]],incoming:[['a',10]],expect:[0,0,1,0]},
    {name:'new transaction',existing:[['a',10]],incoming:[['a',10],['b',20]],expect:[1,0,1,0]},
    {name:'updated transaction',existing:[['a',10]],incoming:[['a',11]],expect:[0,1,0,0]},
    {name:'duplicate in API batch',existing:[],incoming:[['a',10],['a',10]],expect:[1,0,0,1]},
    {name:'formula drift after transaction write',existing:[],incoming:[['a',10]],drift:true},
    {name:'incomplete preflight read',existing:[],incoming:[['a',10]],incomplete:true},
    {name:'concurrent sync locked',existing:[],incoming:[['a',10]],locked:true}
  ];
  function simulate(c) {
    let rows=c.existing.map(x=>[x[0],x[1],...Array(19).fill('')]),writes=0,refresh=false,release=false,healthCalls=0,marker=false,logs=[];
    const api={LockService:{getScriptLock:()=>({tryLock:()=>!c.locked,releaseLock:()=>{release=true;}})},SpreadsheetApp:{flush:()=>{}}};
    const mock={
      validateRequiredSheets_:()=>{},validateSyncSchema_:()=>{},validateModelLayout_:()=>{},
      getRiseupPat_:()=> 'synthetic',getAutomaticBankBalance_:()=>0,getSyncMonths_:()=>['2026-12'],formatMonth_:()=> '2026-12',
      riseupGet_:(url)=>url.includes('/transactions')?{transactions:c.incoming.map(x=>({id:x[0],amount:x[1]}))}:{},
      normalizeTransaction_:(tx)=>[tx.id,tx.amount,...Array(19).fill('')],
      transactionKeyFromRow_:row=>row[0]||'',rowsEquivalent_:(a,b)=>a[0]===b[0]&&a[1]===b[1],
      syncBudget_:()=>false,applyModelIntegrityFixes_:()=>{},ensureAutomaticBankBalanceFormula_:()=>{},sortTransactionsChronologically_:()=>{},refreshDuplicateFormulas_:()=>{},
      getPlannedReconciliationV59_:()=>({eligible:0,matched:0,review:0}),refreshFinancialViewsV510_:()=>{refresh=true;},
      getSheet_:(key)=>({getLastRow:()=>rows.length+1,getRange:(...args)=>{
        if(key==='TRANSACTIONS')return {getValues:()=>rows.map(r=>r.slice()),setValues:(v)=>{rows=v;writes++;}};
        const range=args[0],dims={'K4:N20':[17,4],'E1:K32':[32,7],'K1:K32':[32,1],'B2:B2':[1,1],'B5:E19':[15,4]}[range];
        return {getFormulas:()=>c.incomplete?[]:Array.from({length:dims[0]},(_,i)=>Array.from({length:dims[1]},(_,j)=>c.drift&&refresh&&key==='CENTRAL_QA'&&range==='B2:B2'?'=2':'=1'))};
      }}),
      ensureGridSize_:()=>{},setConfigParam_:(name)=>{if(name==='תאריך רענון אחרון')marker=true;},
      healthCheckV56_:()=>{healthCalls++;return {ok:true,status:'WARNING',summary:'synthetic warning'};},
      logSync_:x=>logs.push(x),safeLogSync_:x=>logs.push(x),showSyncToast_:()=>{}
    };
    const bind=Object.keys(mock).map(k=>k+'=mock.'+k+';').join('\n');
    const invoke=new Function('mock','LockService','SpreadsheetApp',source+'\n'+bind+'\nreturn syncRiseUpV5();');
    let result,err;try{result=invoke(mock,api.LockService,api.SpreadsheetApp);}catch(e){err=e;}
    if(c.locked)return result===null&&writes===0&&!marker&&logs[0]?.syncState==='LOCKED';
    if(c.incomplete)return !!err&&writes===0&&!marker&&release&&logs[0]?.status==='ERROR';
    if(c.drift)return /SYNC_FORMULA_DRIFT/.test(String(err))&&writes===1&&!marker&&healthCalls===0&&release&&logs[0]?.status==='ERROR';
    if(err)throw err;
    const m=result.metrics;
    return result.success&&m.formulaGuard.checked===133&&JSON.stringify([m.inserted,m.updated,m.unchanged,m.duplicates])===JSON.stringify(c.expect)&&marker&&release&&healthCalls===1&&logs[0].status==='WARNING'&&writes===(c.expect[0]+c.expect[1]>0?1:0);
  }
  return cases.map(c=>{try{return {name:c.name,status:simulate(c)?'PASS':'FAIL'};}catch(e){return{name:c.name,status:'FAIL',error:String(e.message||e)};}});
}

if (typeof require !== 'undefined' && require.main === module) {
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../src/Code.gs'),'utf8');
 const results=runMockSyncCases(source);console.log(JSON.stringify(results,null,2));if(results.some(x=>x.status==='FAIL'))process.exitCode=1;
}
