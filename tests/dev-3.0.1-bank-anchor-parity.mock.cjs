// Pure/mocked acceptance. No Google API, bank data, network, or installed script writes.
function runBankAnchorParityCases(code) {
 const results=[];
 function check(name,fn){try{if(fn()!==true)throw Error('assertion');results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:String(e)});}}
 function rejects(fn,re){try{fn();return false;}catch(e){return re.test(String(e));}}
 const create=new Function('SpreadsheetApp','LockService','hooks',code+`
 validateModelLayout_=()=>{};
 readSyncRecovery_=()=>hooks.pending;
 findConfigRow_=(name)=>hooks.configRows[name]||0;
 getSheet_=hooks.getSheet;
 return {id:V56.SPREADSHEET_ID,legacy:legacyBankBalanceFormula_,balance:bankBalanceFormula_,plan:bankAnchorParityPlan_,day:anchorDayBankMovementFormula_,install:installBankAnchorParityDev};
 `);
 const empty=create({}, {}, {});
 const old=(direction)=>'=IF(A2="","",IF(REGEXMATCH(\'הגדרות\'!$D$9,"אינו כולל תנועות"),SUMIFS(\'תנועות\'!$F$2:$F,\'תנועות\'!$B$2:$B,">="&A2,\'תנועות\'!$B$2:$B,"<"&A2+1,\'תנועות\'!$H$2:$H,"checkingAccount",\'תנועות\'!$G$2:$G,"'+direction+'"),0)+SUMPRODUCT(1,2))';
 const originals=[old('הכנסה'),old('הוצאה')], originalBalance=empty.legacy('B9','B12');
 function fixture(options={}){
  let pair=originals.slice(),balance=options.foreignFormula?'=123':originalBalance,writes=0,released=0,fail=options.failOnce===true;
  const hooks={pending:options.pending,configRows:{'יתרת עו״ש נוכחית ידנית':9,'תאריך ושעת יתרת עו״ש':12,'יתרת עו״ש מחושבת אוטומטית':21},getSheet:k=>({getRange:r=>k==='CASHFLOW'?{getFormulas:()=>[pair.slice()],setFormulas:v=>{writes++;pair=v[0].slice();}}:{getFormula:()=>balance,setFormula:v=>{writes++;if(fail){fail=false;throw Error('synthetic write failure');}balance=v;}}})};
  const api=create({getActiveSpreadsheet:()=>({getId:()=>options.foreign?'foreign':empty.id}),flush:()=>{}},{getScriptLock:()=>({tryLock:()=>!options.busy,releaseLock:()=>released++})},hooks);
  return {api,state:()=>({pair:pair.slice(),balance,writes,released})};
 }
 const next=empty.plan(originals);
 check('both anchor day directions use same policy as calculated balance',()=>['הכנסה','הוצאה'].every((d,i)=>next[i].includes(empty.day(d,"'הגדרות'!$B$12","'הגדרות'!$D$9"))&&empty.balance('B9','B12').includes(empty.day(d,'B12','D9'))));
 check('planned suffix unchanged',()=>next.every((f,i)=>f.slice(f.indexOf('+SUMPRODUCT('))===originals[i].slice(originals[i].indexOf('+SUMPRODUCT('))));
 check('bank-only and same calendar day boundaries',()=>next.every(f=>f.includes('"checkingAccount"')&&f.includes('">="&INT(')&&f.includes('"<"&INT(')&&f.includes('+1')));
 check('ingestion cutoff strictly after anchor, not >=',()=>next.every(f=>f.includes("'תנועות'!U2:U,\">\"&'הגדרות'!$B$12")));
 check('explicit before-movements mode is retained',()=>next.every(f=>f.includes('אינו כולל תנועות')&&f.match(/SUMIFS\(/g).length===2));
 check('future bank movements excluded in current balance',()=>empty.balance('B9','B12').match(/TODAY\(\)\+1/g).length===2);
 check('idempotent formula plan',()=>JSON.stringify(empty.plan(next))===JSON.stringify(next));
 check('unfamiliar forecast formula rejected',()=>rejects(()=>empty.plan(['=1',originals[1]]),/LAYOUT_CHANGED/));
 check('foreign bound project rejected before writes',()=>{const f=fixture({foreign:true});return rejects(()=>f.api.install(),/DEV_BOUND_TARGET_MISMATCH/)&&f.state().writes===0;});
 check('busy lock rejected before writes',()=>{const f=fixture({busy:true});return rejects(()=>f.api.install(),/LOCK_BUSY/)&&f.state().writes===0;});
 check('pending recovery rejected before writes',()=>{const f=fixture({pending:true});return rejects(()=>f.api.install(),/SYNC_RECOVERY_PENDING/)&&f.state().writes===0;});
 check('unexpected current balance preimage rejected',()=>{const f=fixture({foreignFormula:true});return rejects(()=>f.api.install(),/BANK_BALANCE_LAYOUT_CHANGED/)&&f.state().writes===0;});
 check('migration readback and repeated install no extra writes',()=>{const f=fixture();const one=f.api.install();const state=f.state();const two=f.api.install();return one.changed&&!two.changed&&state.writes===2&&f.state().writes===2&&state.balance===empty.balance('B9','B12')&&JSON.stringify(state.pair)===JSON.stringify(next);});
 check('failed write restores old formulas and releases lock',()=>{const f=fixture({failOnce:true});return rejects(()=>f.api.install(),/synthetic write failure/)&&f.state().balance===originalBalance&&JSON.stringify(f.state().pair)===JSON.stringify(originals)&&f.state().released===1;});
 check('runtime health detects old forecast formula',()=>code.includes('BANK_ANCHOR_FORECAST_PARITY_MISSING')&&code.includes('bankAnchorParityPlan_(anchorFormulas).some'));
 return results;
}
if(typeof require!=='undefined'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path');
 const results=runBankAnchorParityCases(fs.readFileSync(path.join(__dirname,'../src/Code.gs'),'utf8'));
 console.log(JSON.stringify(results,null,2));if(results.some(x=>x.status==='FAIL'))process.exitCode=1;
}