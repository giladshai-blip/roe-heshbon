/** Pure regression tests: no Sheets writes, no API calls, no triggers. */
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
 test('CORE candidate target and write lock',()=>V56.RUNTIME_PROFILE==='rolling-qa59-core-candidate'&&V56.SPREADSHEET_ID==='1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM'&&V56.CORE_WRITES_ENABLED===false);
 test('candidate blocks sync before I/O',()=>{try{syncRiseUpV5();return false;}catch(e){return /כתיבה ל-CORE חסומה/.test(e.message);}});
 return{passed:tests.filter(t=>t.status==='PASS').length,failed:tests.filter(t=>t.status==='FAIL').length,tests};
}

/** Read-only candidate acceptance. Do not install before separate approval. */
function runRollingRuntimeAcceptance(){
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core-candidate'||V56.CORE_WRITES_ENABLED!==false)throw Error('Acceptance is locked candidate only');
 const active=SpreadsheetApp.getActiveSpreadsheet();if(active&&active.getId()!==V56.SPREADSHEET_ID)throw Error('Wrong spreadsheet');
 const pure=runRollingRuntimeTests();if(pure.failed)throw Error('Pure regression failure: '+JSON.stringify(pure.tests.filter(t=>t.status==='FAIL')));
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 const qa=readCentralQa_(),window=getForecast30DayMetrics_(),models=readRollingModelStatus_();
 if(qa.errors.length)throw Error('Central QA: '+qa.errors.join(' | '));
 if(window.covered!==30||!Number.isFinite(window.minimum))throw Error('Incomplete rolling window');
 if([models.annual.status,models.plan.status,models.wealth.status].some(v=>v!=='תקין'))throw Error('Rolling model check failed');
 const result={passed:true,pureTests:pure.passed,centralQa:qa.counts,gate:qa.gate,coveredDays:window.covered,models:{annual:models.annual.status,plan:models.plan.status,wealth:models.wealth.status},forecastVerified:false};
 Logger.log(JSON.stringify(result));return result;
}
