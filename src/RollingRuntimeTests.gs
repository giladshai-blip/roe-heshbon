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
 test('staged CORE target and profile',()=>V56.RUNTIME_PROFILE==='rolling-qa59-core-candidate'&&V56.SPREADSHEET_ID==='1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM');
 const result={passed:tests.filter(t=>t.status==='PASS').length,failed:tests.filter(t=>t.status==='FAIL').length,tests}; if(typeof Logger!=='undefined')Logger.log(JSON.stringify(result)); if(result.failed)throw Error('Rolling regression failed');return result;
}

/** Native Apps Script acceptance for CORE candidate. No writes, network calls or triggers. */
function runRollingRuntimeAcceptance(){
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core-candidate'||V56.SPREADSHEET_ID!=='1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM')throw Error('Acceptance requires CORE candidate');
 const active=SpreadsheetApp.getActiveSpreadsheet();if(active&&active.getId()!==V56.SPREADSHEET_ID)throw Error('Open CORE');
 const pure=runRollingRuntimeTests();if(pure.failed)throw Error('Pure regression failure: '+JSON.stringify(pure.tests.filter(t=>t.status==='FAIL')));
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 const qa=readCentralQa_(),window=getForecast30DayMetrics_(),models=readRollingModelStatus_();
 if(qa.errors.length)throw Error('Central QA: '+qa.errors.join(' | '));
 if(window.covered!==30||!Number.isFinite(window.minimum))throw Error('Incomplete rolling window');
 if([models.annual.status,models.plan.status,models.wealth.status].some(v=>v!=='תקין'))throw Error('Rolling model check failed');
 const result={passed:true,pureTests:pure.passed,centralQa:qa.counts,gate:qa.gate,coveredDays:window.covered,models:{annual:models.annual.status,plan:models.plan.status,wealth:models.wealth.status},forecastVerified:false};
 Logger.log(JSON.stringify(result));return result;
}

/** Final native integration gate. CORE candidate; read-only; requires installed recovery QA and dashboard. */
function runIntegratedCoreAcceptance(){
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core-candidate'||typeof DASHBOARD_V56==='undefined'||V56.SPREADSHEET_ID!==DASHBOARD_V56.SPREADSHEET_ID||V56.DASHBOARD_VERSION!==DASHBOARD_V56.VERSION)throw Error('Integrated CORE candidate environment mismatch');
 const active=SpreadsheetApp.getActiveSpreadsheet();if(active&&active.getId()!==V56.SPREADSHEET_ID)throw Error('Integrated acceptance requires DEV workbook');
 const core=runRollingRuntimeAcceptance(),snapshot=getFinancialSnapshotV510_(),sh=getDashboardV56Sheet_(),checks=[];
 const check=(name,ok)=>{checks.push({name,status:ok===true?'PASS':'FAIL'});};
 const numberCell=(cell,expected)=>{const got=sh.getRange(cell).getValue();return Number.isFinite(got)&&Number.isFinite(expected)&&Math.abs(got-expected)<=0.01;};
 const formula=cell=>String(sh.getRange(cell).getFormula()||'');
 check('Core and recovery acceptance',core.passed===true);
 check('Candidate code labels agree',V56.DASHBOARD_VERSION===DASHBOARD_V56.VERSION);
 check('Complete current rolling window',snapshot.coveredDays===30&&Number.isFinite(snapshot.low30));
 check('Central QA usable',['תקין','דורש בדיקה'].includes(snapshot.centralGate));
 check('Month-end parity',numberCell('Z3',snapshot.monthEnd));
 check('30-day low parity',numberCell('Z4',snapshot.low30)&&numberCell('Z19',snapshot.low30));
 check('Headroom parity',Number.isFinite(snapshot.remainingFrameAtLow)?numberCell('Z16',snapshot.remainingFrameAtLow):sh.getRange('Z16').getValue()==='לא זמין');
 check('Reactive month-end and low formulas',formula('Z3').includes('B65')&&formula('Z4').includes('Z19'));
 check('Rolling source and unique date guard',formula('Z19').includes('תחזית מתגלגלת')&&formula('Z19').includes('COUNTUNIQUE')&&formula('Z19').includes('B65')&&!formula('Z19').includes('גאנט תזרים שנתי'));
 check('Headroom reactive formula',formula('Z16').includes('Z19'));
 check('Risk-panel guards',Array.from({length:8},(_,i)=>formula('Z'+(20+i))).every(x=>x.includes('ISNUMBER($Z$19)')));
 const failed=checks.filter(x=>x.status==='FAIL');if(failed.length)throw Error('Integrated CORE candidate acceptance: '+failed.map(x=>x.name).join(' | '));
 const result={passed:true,checks:checks,core:core,forecastVerified:false};Logger.log(JSON.stringify(result));return result;
}
