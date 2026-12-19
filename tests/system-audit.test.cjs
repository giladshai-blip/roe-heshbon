// node --test tests/system-audit.test.cjs. No network, Drive access or real triggers.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>require('node:fs').readFileSync(require('node:path').join(__dirname,'..',p),'utf8');
const code=read('src/Code.gs'),audit=read('src/SystemAudit.gs'),integration=read('tests/IntegrationAudit.gs');
const isolated=integration.match(/getId\(\)!=='([^']+)'/)[1];
const headers=['זמן','פעולה','סטטוס','מצב סנכרון','מספר רשומות','חדשות','עודכנו','כפילויות'];
function fixture(core=false) {
 const now=new Date(),row=[now,'RiseUp Sync mock','SUCCESS','UPDATED',3,1,2,0];
 const state={held:false,dialogs:[],menu:[],id:'target',reads:0};
 const ss={getId:()=>state.id},ui={
   showModalDialog:html=>{assert.equal(state.held,false);state.dialogs.push(html.content)},
   alert:msg=>state.dialogs.push(msg),
   createMenu:()=>({addItem(label,id){state.menu.push(id);return this},addSeparator(){return this},addToUi(){}})
 };
 const config={'גרסת מערכת':'core','גרסת דשבורד':'dash','Legacy Build ID — Dashboard':'legacy',
  'תאריך ושעת יתרת עו״ש':now,'יתרת עו״ש נוכחית ידנית':0,'יתרת עו״ש מחושבת אוטומטית':-1};
 const env={Date,Utilities:{formatDate:()=> '19/12/2026 13:00'},
  V56:{RUNTIME_PROFILE:core?'rolling-qa59-core':'rolling-qa59-dev',SPREADSHEET_ID:'target',QA_CHECK_COUNT:59,
    SYNC_STALE_HOURS:4,VERSION:'core',DASHBOARD_VERSION:'dash'},
  DASHBOARD_V56:{SPREADSHEET_ID:'target',VERSION:'dash',LEGACY_BUILD_ID:'legacy'},
  LockService:{getScriptLock:()=>({tryLock:()=>state.held=!state.busy,releaseLock:()=>{state.held=false}})},
  SpreadsheetApp:{getActiveSpreadsheet:()=>ss,getUi:()=>ui},
  HtmlService:{createHtmlOutput:content=>({content,setWidth(){return this},setHeight(){return this}})},
  ScriptApp:{EventType:{CLOCK:'clock'},getProjectTriggers:()=>[{getHandlerFunction:()=>'syncRiseUpV5',getEventType:()=>'clock'}]},
  assertCoreBoundTarget_:()=>ss,assertDevBoundTarget_:()=>ss,
  healthCheckV56_:()=>{state.reads++;return {status:'SUCCESS',errors:[],warnings:[],centralQa:{pass:59,block:0,warn:0}}},
  getSyncRecoveryStatusV5:()=>({pending:false}),readCentralQa_:()=>({recoveryState:'READY',errors:[]}),
  getSheet_:key=>({getLastRow:()=>2,getLastColumn:()=>headers.length,getRange:i=>({
    getValues:()=>key==='SYNC_LOG'?[i===1?headers:row]:key==='DASHBOARD'?[[-123],['date'],['zone'],[1],[0],[0]]:[[]],
    getFormula:()=>'=1',getFormulas:()=>[['=1','=2']],getDisplayValues:()=>[[]]})}),
  getConfigParam_:n=>config[n],findConfigRow_:()=>1,isValidDate_:d=>d instanceof Date,
  bankBalanceFormula_:()=>'=1',bankAnchorParityPlan_:a=>a,auditTransactions_:()=>({duplicates:0,invalid:0,noId:0,missingMonth:0,legacySeen:0}),
  getPlannedReconciliationV59_:()=>({eligible:1,matched:1,rows:[{highConfidence:true,best:{row:2}}]}),
  summarizeVerification_:()=>({active:0,total:1}),getForecast30DayMetrics_:()=>({covered:30,minimum:-123}),
  runSyncFormulaGuardTests:()=>({passed:9,failed:0}),
  checkCoreBankAnchorParityReadOnly:()=>({status:'CORE_ANCHOR_PREFLIGHT_PASS',migrationNeeded:false})};
 vm.runInNewContext(audit,env);
 return {env,state,row,config};
}
test('one RTL dialog, release lock first, zero and negative balances valid',()=>{
 const {env,state}=fixture();const r=env.runFullSystemAudit();
 assert.equal(r.status,'SUCCESS');assert.equal(r.rows.length,11);assert.equal(state.dialogs.length,1);
 assert.match(state.dialogs[0],/dir="rtl"/);assert.doesNotMatch(state.dialogs[0],/-123/);
});
for(const [label,patch,expected] of [
 ['wrong target',x=>x.state.id='other','ERROR'],
 ['busy',x=>x.state.busy=true,'WARNING'],
 ['old sync',x=>x.row[0]=new Date(0),'WARNING'],
 ['failed sync',x=>x.row[2]='ERROR','ERROR'],
 ['locked sync',x=>x.row[2]='SKIPPED','WARNING'],
 ['duplicates',x=>x.row[7]=2,'WARNING'],
 ['missing count',x=>x.row[5]='','WARNING'],
 ['future sync',x=>x.row[0]=new Date(Date.now()+86400000),'ERROR'],
 ['invalid counts',x=>x.row[5]=9,'WARNING'],
 ['missing trigger',x=>x.env.ScriptApp.getProjectTriggers=()=>[],'WARNING'],
 ['duplicate trigger',x=>x.env.ScriptApp.getProjectTriggers=()=>Array(2).fill({getHandlerFunction:()=>'syncRiseUpV5'}),'ERROR'],
 ['pending recovery',x=>x.env.getSyncRecoveryStatusV5=()=>({pending:true}),'ERROR'],
 ['version mismatch',x=>x.config['גרסת מערכת']='wrong','ERROR'],
 ['missing dashboard',x=>delete x.env.DASHBOARD_V56,'ERROR'],
 ['bad forecast',x=>x.env.getForecast30DayMetrics_=()=>({covered:29,minimum:-123}),'ERROR'],
 ['reused transaction',x=>x.env.getPlannedReconciliationV59_=()=>({eligible:2,matched:2,rows:Array(2).fill({highConfidence:true,best:{row:1}})}),'WARNING'],
 ['formula test failed',x=>x.env.runSyncFormulaGuardTests=()=>({passed:8,failed:1}),'ERROR'],
 ['exception',x=>x.env.healthCheckV56_=()=>{throw Error('PRIVATE_SECRET')},'ERROR']
])test(label,()=>{
 const x=fixture();patch(x);const r=x.env.runFullSystemAudit();
 assert.equal(r.status,expected);assert.equal(x.state.dialogs.length,1);
 assert.equal(x.state.held,false);assert.doesNotMatch(JSON.stringify([r,x.state.dialogs]),/PRIVATE_SECRET/);
 if(['wrong target','busy'].includes(label)) assert.equal(x.state.reads,0);
 else assert.equal(r.rows.length,11);
});
test('production never runs on development',()=>{
 const {env,state}=fixture();assert.equal(env.runProductionValidation().status,'ERROR');assert.equal(state.reads,0);
});
test('CORE preflight required',()=>{
 const {env}=fixture(true);assert.equal(env.runProductionValidation().rows.length,12);
 delete env.checkCoreBankAnchorParityReadOnly;assert.equal(env.runProductionValidation().status,'ERROR');
});
test('ordinary audit does not invoke setters, triggers or sync execution',()=>{
 assert.doesNotMatch(audit,/\.(setValue|setFormula|appendRow|newTrigger|deleteTrigger|fetch|insertSheet|deleteSheet)\w*\(|\b(syncRiseUpV5|runV5Now|refreshForecastsV5|runRuntimeSelfTestV57|runDashboardSelfTestV5100)\(/);
});
test('DEV menu uses three entries with one audit command',()=>{
 const {env,state}=fixture();vm.runInNewContext(code.match(/function onOpen\(\)[^]*?\n}/)[0],env);env.onOpen();
 assert.deepEqual(state.menu,['runFullSystemAudit','openDashboardV5','runV5Now']);
});
test('integration restricted to synthetic fixture with both suites',()=>{
 const {env,state}=fixture();vm.runInNewContext(integration,env);
 assert.throws(()=>env.runIntegrationTests());state.id=isolated;assert.throws(()=>env.runIntegrationTests());
 delete env.V56;assert.throws(()=>env.runIntegrationTests());
 env.runCashDateForecastTests=()=>({passed:14});
 env.runIsolatedSyncRecoveryAcceptance=()=>({status:'ISOLATED_SYNC_RECOVERY_PASS',checks:12,nativeSyntheticSheets:true,
   realRiseUpCalled:false,realFinancialTabsChanged:false,realJournalChanged:false,productionPromoted:false});
 assert.equal(env.runIntegrationTests().recovery,12);
 env.runIsolatedSyncRecoveryAcceptance=()=>({checks:12});assert.throws(()=>env.runIntegrationTests());assert.equal(state.held,false);
});
test('existing formula guard and cash fixture contracts still pass offline',()=>{
 const source={};vm.runInNewContext([code,read('src/Dashboard.gs'),audit,read('src/CashDateForecast.gs')].join('\n'),source);
 assert.equal(source.runSyncFormulaGuardTests().passed,9);
 assert.equal(source.runCashDateForecastTests().passed,14);
});
test('actual isolated harness has same target and number of checks',()=>{
 const harness=read('tests/dev-3.0.1-isolated-sync-recovery.gs');
 assert.ok(harness.includes("ss.getId()!=='"+isolated+"'"));
 assert.equal((harness.match(/^\s+check\('/gm)||[]).length,12);
 new vm.Script(harness+'\n'+integration);
});
test('both compatibility functions open one shared report each',()=>{
 const x=fixture();
 for(const name of ['healthCheckV5','showSystemStatusV5']){
  vm.runInNewContext(code.split('\n').find(line=>line.startsWith('function '+name+'(')),x.env);
  x.env[name]();
 }
 assert.equal(x.state.dialogs.length,2);
});
test('collapsed healthy rows, escaped messages and ordered findings',()=>{
 const {env}=fixture();
 const r=env.auditReport21_([{name:'ok',text:'ok',level:'ok'},{name:'check',level:'warn',text:'check'},
    {name:'<img>',level:'error',text:'<script>'}],false,false);
 const html=env.auditHtml21_(r);
 assert.equal(r.rows[0].level,'error');assert.ok(html.includes('<details>'));
 assert.ok(!html.includes('<script>')&&!html.includes('<img>'));
});
