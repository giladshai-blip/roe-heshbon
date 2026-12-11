// Reproducible offline DEV suite. No network, live Sheet or Apps Script calls.
function runOfflineRegression(src) {
 const results=[];
 const check=(name,fn)=>{try{results.push({name,status:fn()===true?'PASS':'FAIL'});}catch(e){results.push({name,status:'FAIL',error:String(e)});}};
 const reject=(fn,re)=>{try{fn();return false;}catch(e){return re.test(String(e));}};
 const code=src['src/Code.gs'],dash=src['src/Dashboard.gs'],cash=src['src/CashDateForecast.gs'],adapter=src['src/CashDateScenarioAdapter.gs'];
 const add=(name,r)=>{for(const x of r)results.push({...x,name:name+': '+x.name});};
 const stub={formatDate:(d,tz,fmt)=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);const m=Object.fromEntries(parts.map(x=>[x.type,x.value]));return fmt.replace('yyyy',m.year).replace('MM',m.month).replace('dd',m.day)}};
 const c=new Function(cash+'\nreturn runCashDateForecastTests();')();for(let i=0;i<c.passed;i++)results.push({name:'cash-date existing '+(i+1),status:'PASS'});
 add('sync',new Function(src['tests/sync-formula-guard.mock.cjs']+'\nreturn runMockSyncCases(arguments[0]).concat(runRecoveryBudgetCases(arguments[0]),runRecoveryQaGateCases(arguments[0]));')(code));
 add('formula guard',new Function(code+'\nreturn runSyncFormulaGuardTests();')().tests);
 add('rolling',new Function('Utilities',code+'\n'+src['src/RollingRuntimeTests.gs']+'\nreturn runRollingRuntimeTests();')(stub).tests);
 add('boundary',new Function(src['tests/dev-3.0.1-cash-date-boundary.mock.cjs']+'\nreturn runCashDateBoundaryCases(arguments[0]);')(cash+'\n'+adapter));
 const api=new Function('V56','getFinancialSnapshotV510_','readCentralQa_','SpreadsheetApp','assertCoreBoundTarget_',dash+'\nreturn {activate:activateDashboardV510CoreVersion_,clear:clearDashboardV56,install:installDashboardV56,refresh:refreshDashboardForecastKpiV56,formulas:writeDashboardForecastFormulasV510_,write:writeDashboardCoreKpisV510_,target:DASHBOARD_V56.SPREADSHEET_ID};');
 const cfg=new Function(code+'\nreturn {id:V56.SPREADSHEET_ID,version:V56.DASHBOARD_VERSION,profile:V56.RUNTIME_PROFILE};')();
 function fixture({id=cfg.id,version=cfg.version,profile=cfg.profile,missing=false,qaErrors=[],snapshot={coveredDays:30,low30:-20,monthEnd:1,centralGate:'תקין'}}={}){let calls=0,mutations=0;const formulas={},values={};const sh={getParent:()=>({getId:()=>cfg.id}),getName:()=>'לוח מחוונים',getRange:k=>({setFormula:v=>{formulas[k]=v;mutations++;return {setNote:()=>{}}},setValue:v=>{values[k]=v;mutations++;return {setNote:()=>{}}}}),getCharts:()=>{mutations++;throw Error('unexpected mutation')}};const app={openById:()=>{calls++;return {getSheetByName:()=>sh}},flush:()=>{}};return{api:api(missing?undefined:{SPREADSHEET_ID:id,DASHBOARD_VERSION:version,RUNTIME_PROFILE:profile},()=>snapshot,()=>({errors:qaErrors}),app,()=>({getId:()=>cfg.id,getSheetByName:()=>sh})),sh,formulas,values,counts:()=>({calls,mutations})}}
 check('dashboard same CORE target',()=>{let f=fixture();f.api.activate();return f.api.target===cfg.id});
 check('dashboard missing Core rejects before access',()=>{let f=fixture({missing:true});return reject(()=>f.api.clear(),/Core missing/)&&f.counts().calls===0});
 check('dashboard target mismatch rejects before access',()=>{let f=fixture({id:'wrong'});return reject(()=>f.api.install(),/target mismatch/)&&f.counts().calls===0});
 check('dashboard wrong release rejects',()=>reject(()=>fixture({version:'other'}).api.activate(),/release mismatch/));
 check('dashboard non-CORE profile rejects',()=>reject(()=>fixture({profile:'rolling-qa59-dev'}).api.activate(),/bound CORE/));
 check('dashboard QA blocked install leaves sheet untouched',()=>{let f=fixture({qaErrors:['blocked']});return reject(()=>f.api.install(),/QA or recovery blocked/)&&f.counts().mutations===0});
 check('dashboard incomplete forecast leaves sheet untouched',()=>{let f=fixture({snapshot:{coveredDays:29,low30:NaN,monthEnd:1,centralGate:'תקין'}});return reject(()=>f.api.install(),/preflight/)&&f.counts().mutations===0});
 check('dashboard refresh rejects foreign sheet',()=>{let f=fixture();return reject(()=>f.api.refresh({getParent:()=>({getId:()=>'wrong'}),getName:()=>'לוח מחוונים'}),/target mismatch/)&&f.counts().mutations===0});
 check('dashboard KPI writer rejects foreign sheet',()=>{let f=fixture();return reject(()=>f.api.write({getParent:()=>({getId:()=>'wrong'}),getName:()=>'לוח מחוונים'},{}),/target mismatch/)&&f.counts().mutations===0});
 check('dashboard rolling source not legacy Gantt',()=>{let f=fixture();f.api.formulas(f.sh);return f.formulas.Z19.includes('תחזית מתגלגלת')&&!Object.values(f.formulas).some(x=>x.includes('גאנט תזרים שנתי'))});
 check('dashboard 30 unique dates and numeric balances guard',()=>{let f=fixture();f.api.formulas(f.sh);return ['ROWS(wd)=30','COUNTUNIQUE(ARRAYFORMULA(INT(wd)))=30','COUNT(wb)=30','ISNUMBER(b)'].every(x=>f.formulas.Z19.includes(x))});
 check('dashboard recovery guard and labels',()=>{let f=fixture();f.api.formulas(f.sh);return ['B65="READY"',"B2='בקרת תקינות'!B66",'A65=','A66='].every(x=>f.formulas.Z19.includes(x)&&f.formulas.Z3.includes(x))});
 check('dashboard low and headroom linked',()=>{let f=fixture();f.api.formulas(f.sh);return f.formulas.Z4.includes('Z19')&&f.formulas.Z16.includes('Z15+Z19')});
 check('dashboard risk formula guard',()=>{let f=fixture();f.api.formulas(f.sh);return Array.from({length:8},(_,i)=>f.formulas['Z'+(20+i)]).every(x=>x.includes('IF(ISNUMBER($Z$19)')&&x.includes('לא זמין'))});
 check('dashboard snapshots preserve formulas',()=>{let f=fixture();f.api.write(f.sh,{budget:{},credit:{},safetyBuffer:{}});return ['Z2','Z3','Z4','Z10','Z11','Z15','Z16'].every(k=>f.formulas[k]&&!(k in f.values))});
 for(const [p,fn] of [['CashDateCoreAcceptance.gs','runCashDateCoreAcceptance'],['CashDateParallel.gs','publishCashDateParallel'],['CashDateBackup.gs','backupCashDateForecast']])check('legacy production blocked: '+fn,()=>reject(()=>new Function('V56',src['src/'+p]+'\nreturn '+fn+'();')({RUNTIME_PROFILE:'rolling-qa59-core'}),/LEGACY_OPERATION_DISABLED/));
 const annual=new Function(cash+'\n'+src['src/CashDateInstall.gs']+'\n'+src['src/CashDateParallel.gs']+'\nreturn {calc:forecastCashDates,annual:buildCashDateAnnualScenario,parallel:buildCashDateParallelAnnual_};')();
 const base={openingCents:-10000,baseBudgetCents:50000,reserveCents:5000,carCents:3000,savingCents:5000,buildingCents:2000,firstSalaryCents:40000,salaryCents:60000,benefitCents:10000,oneOffs:[{id:'once',month:'2027-02',day:12,cents:7000,kind:'income'}]};
 const a=annual.annual({...base,includeReserve:true},annual.calc),b=annual.annual({...base,includeReserve:false},annual.calc);
 check('annual 24 months and 730 days',()=>a.length+b.length===24&&[...a,...b].reduce((n,m)=>n+m.rows.length,0)===730);
 check('annual day and month continuity',()=>[a,b].every(s=>s.every((m,i)=>m.rows.every((row,j)=>row.closing===row.opening+row.income-row.outflow&&(!j||row.opening===m.rows[j-1].closing))&&(!i||m.rows[0].opening===s[i-1].closingCents))));
 check('annual reserve difference',()=>b[11].closingCents-a[11].closingCents===12*base.reserveCents);
 check('annual car loan end',()=>b[2].rows[9].outflow===base.carCents&&b[3].rows[9].outflow===0);
 check('annual one-off appears once',()=>b[1].rows[11].income===7000&&b.filter(m=>m.rows[11].income===7000).length===1);
 check('parallel and install annual model parity',()=>JSON.stringify(annual.parallel({...base,includeReserve:true},annual.calc))===JSON.stringify(a));
 const targetApi=new Function('SpreadsheetApp','LockService','PropertiesService','ScriptApp',code+'\nreturn {assert:assertCoreBoundTarget_,setup:setupV56,sync:syncRiseUpV5,history:syncRiseUpHistory12MonthsV5,pat:setRiseupPatV5,clearPat:clearRiseupPatV5,deleteTriggers:deleteV5Triggers,installTrigger:installRiseupSyncTriggerV5,installQa:installSyncRecoveryQaGateCore,open:onOpen,refresh:refreshForecastsV5,verify:promptVerifiedBankBalanceV5};');
 const foreign='1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE';
 function targetFixture(activeId){let effects=0;const trap=()=>{effects++;throw Error('unexpected side effect');};const app={getActiveSpreadsheet:()=>activeId?{getId:()=>activeId}:null,openById:trap,getUi:trap};return {api:targetApi(app,{getScriptLock:trap},{getScriptProperties:trap},{getProjectTriggers:trap,newTrigger:trap}),effects:()=>effects};}
 check('CORE bound target allows only correct workbook',()=>targetFixture(cfg.id).api.assert().getId()===cfg.id);
 for(const key of ['setup','sync','history','pat','clearPat','deleteTriggers','installTrigger','installQa','open','refresh','verify'])check('CORE foreign DEV blocks '+key+' before side effects',()=>{const f=targetFixture(foreign);return reject(()=>f.api[key](),/CORE_BOUND_TARGET_MISMATCH/)&&f.effects()===0;});
 check('CORE missing active workbook rejected',()=>{const f=targetFixture(null);return reject(()=>f.api.sync(),/CORE_BOUND_TARGET_MISMATCH/)&&f.effects()===0;});
 check('dashboard formula writer rejects foreign sheet',()=>{let f=fixture();return reject(()=>f.api.formulas({getParent:()=>({getId:()=>foreign}),getName:()=>'לוח מחוונים'}),/formula target mismatch/)&&f.counts().mutations===0;});
 const refreshApi=new Function('state','refreshDashboardForecastKpiV56',code+'\ngetFinancialSnapshotV510_=()=>state.snapshot;refreshBudgetViewKpisV510_=()=>state.budgetWrites++;getConfigParam_=()=>state.version;getSheet_=()=>({getRange:()=>({getValue:()=>state.label})});return refreshFinancialViewsV510_;');
 check('beta dashboard refresh for installed release only',()=>{let state={snapshot:{},version:cfg.version,label:'שפל 30 יום — דינמי',budgetWrites:0,dashboardWrites:0};const f=refreshApi(state,()=>state.dashboardWrites++);return f()===state.snapshot&&state.budgetWrites===1&&state.dashboardWrites===1;});
 check('beta old dashboard is not rebuilt by sync',()=>{let state={snapshot:{},version:'old',label:'',budgetWrites:0,dashboardWrites:0};refreshApi(state,()=>state.dashboardWrites++)();return state.budgetWrites===1&&state.dashboardWrites===0;});
 check('beta mismatched dashboard layout stops before dashboard writes',()=>{let state={snapshot:{},version:cfg.version,label:'',budgetWrites:0,dashboardWrites:0};return reject(()=>refreshApi(state,()=>state.dashboardWrites++)(),/BETA_DASHBOARD_LAYOUT_MISMATCH/)&&state.dashboardWrites===0;});
 const beta=src['src/CoreBetaSetup.gs'];
 check('beta activation wrong target rejects before locking',()=>{let calls=0;const fn=new Function('SpreadsheetApp','LockService',code+'\n'+beta+'\nreturn runCoreBetaActivation;')({getActiveSpreadsheet:()=>({getId:()=>foreign})},{getScriptLock:()=>{calls++;throw Error('unexpected lock')}});return reject(fn,/CORE_BOUND_TARGET_MISMATCH/)&&calls===0;});
 check('beta activation preflight failure releases lock without installation',()=>{let release=0,writes=0;const fn=new Function('LockService','Logger','state',beta+'\nbetaPreflight_=()=>{throw Error("preflight blocked")};const assertCoreBoundTarget_=()=>{};const installCoreRecoveryGateLocked_=()=>state.writes++;const installDashboardV56=()=>state.writes++;return runCoreBetaActivation;');const state={writes:0};return reject(fn({getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>release++})},{log:()=>{}},state),/preflight blocked/)&&state.writes===0&&release===1;});
 check('beta activation lock refusal does not install',()=>{let writes=0;const f=new Function('LockService','state',beta+'\nconst assertCoreBoundTarget_=()=>{};betaPreflight_=()=>state.writes++;return runCoreBetaActivation;');const state={writes:0};return reject(f({getScriptLock:()=>({tryLock:()=>false})},state),/BETA_LOCKED/)&&state.writes===0;});
 check('legacy sandbox installer disabled',()=>reject(()=>new Function(src['src/CashDateInstall.gs']+'\nreturn installCashDateForecast();')(),/LEGACY_OPERATION_DISABLED/));
 const syntax=[];for(const [p,s] of Object.entries(src)){try{new Function(s);syntax.push({name:p,status:'PASS'})}catch(e){syntax.push({name:p,status:'FAIL',error:String(e)})}}
 try{new Function(Object.entries(src).filter(([p])=>p.endsWith('.gs')).map(([,s])=>s).join('\n'));syntax.push({name:'combined Apps Script namespace',status:'PASS'})}catch(e){syntax.push({name:'combined Apps Script namespace',status:'FAIL',error:String(e)})}
 return {results,syntax};
}
if(typeof require!=='undefined'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
 const paths=fs.readdirSync(path.join(root,'src')).filter(x=>x.endsWith('.gs')).map(x=>'src/'+x).concat(['tests/sync-formula-guard.mock.cjs','tests/dev-3.0.1-cash-date-boundary.mock.cjs']);
 const source=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));source['tests/sync-formula-guard.mock.cjs']=source['tests/sync-formula-guard.mock.cjs'].replaceAll('1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE','1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM').replaceAll('rolling-qa59-dev','rolling-qa59-core').replaceAll('installSyncRecoveryQaGateDev','installSyncRecoveryQaGateCore');const res=runOfflineRegression(source);
 console.log(JSON.stringify(res,null,2));if([...res.results,...res.syntax].some(x=>x.status==='FAIL'))process.exitCode=1;
}
