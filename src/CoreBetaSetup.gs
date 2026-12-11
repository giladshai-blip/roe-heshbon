/** Proposed core-3.0.1 beta activation. Use ONLY after the documented release gates
 * and a verified source/workbook backup. No real API calls, no trigger changes,
 * no transactions or bank anchors written by these activation functions.
 * Do not run a legacy installer or setupV56 as a substitute.
 */
function betaPreflight_(){
 const ss=assertCoreBoundTarget_();
 if(ss.getSpreadsheetTimeZone()!==V56.TIMEZONE||V56.DASHBOARD_VERSION!=='core-3.0.1'||DASHBOARD_V56.VERSION!==V56.DASHBOARD_VERSION||DASHBOARD_V56.SPREADSHEET_ID!==ss.getId())throw Error('BETA_TARGET_OR_VERSION_MISMATCH');
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 if(readSyncRecovery_())throw Error('BETA_STOP_RECOVERY_PENDING');
 getRiseupPat_(); // only validate presence; never log or export token
 const syncTriggers=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='syncRiseUpV5');
 if(syncTriggers.length!==1||String(syncTriggers[0].getEventType())!=='CLOCK')throw Error('BETA_STOP_EXPECT_ONE_EXISTING_CLOCK_TRIGGER');
 const a=runCashDateForecastTests(),b=runSyncFormulaGuardTests(),c=runRollingRuntimeTests();
 if(a.passed!==14||b.passed!==9||b.failed||c.passed!==15||c.failed)throw Error('BETA_PURE_TESTS_FAILED');
 const qa=getSheet_('CENTRAL_QA'),gate=qa.getRange('B2'),reserved=qa.getRange('A65:B66'),rows=qa.getRange('A5:F63');
 let state,base;
 if(gate.getFormula()===syncQaBaseFormula_()&&!reserved.isPartOfMerge()&&reserved.getValues().every(r=>r.every(v=>v===''))&&reserved.getFormulas().every(r=>r.every(v=>v===''))){state='LEGACY';base=gate;}
 else {const q=readSyncQaLayout_();state=String(q.state.getValue());base=q.base;if(state!=='READY'||gate.getValue()!==syncQaExpected_(state,String(base.getValue())))throw Error('BETA_QA_NOT_READY');}
 const controls=evaluateCentralQa_(String(base.getValue()),base.getFormula(),rows.getValues(),rows.getFormulas());
 if(controls.errors.length)throw Error('BETA_QA_BLOCKED '+controls.errors.length);
 const dash=getSheet_('DASHBOARD');
 if(dash.getRange('Y1').getValue()!=='מדד'||dash.getRange('Y2').getValue()!=='יתרת עו״ש מחושבת'||dash.getRange('Y3').getValue()!=='סוף חודש צפוי'||dash.getRange('Y19').getValue()!==''&&dash.getRange('Y19').getValue()!=='שפל 30 יום — דינמי')throw Error('BETA_DASHBOARD_LAYOUT_UNKNOWN');
 for(const label of ['גרסת מערכת','גרסת דשבורד','Legacy Build ID — Dashboard','מצב מנוע תחזיות','גרסת פיתוח ממתינה']){
  const row=findConfigRow_(label,false);if(!row||getSheet_('CONFIG').getRange(row,2).getFormula())throw Error('BETA_CONFIG_LAYOUT '+label);
 }
 for(const label of ['ריבית חובה עו״ש — נמוכה','ריבית חובה עו״ש — גבוהה','ריבית חריגה עו״ש','סף אזור שפל 30 יום']){
  const n=numberOrNaN_(getConfigParam_(label));if(!Number.isFinite(n)||n<0)throw Error('BETA_RISK_CONFIG_MISSING '+label);
 }
 const s=getFinancialSnapshotV510_();
 if(s.coveredDays!==30||!Number.isFinite(s.low30)||!Number.isFinite(s.monthEnd)||[s.models.annual.status,s.models.plan.status,s.models.wealth.status].some(v=>v!=='תקין'))throw Error('BETA_ROLLING_MODEL_BLOCKED');
 return {status:'BETA_PREFLIGHT_PASS',release:'core-3.0.1',qaState:state,controls:controls.counts,pureAssertions:38,coverage:30,clockTriggers:1,readOnly:true};
}
function runCoreBetaPreflight(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('BETA_LOCKED');
 try{const p=betaPreflight_();Logger.log(JSON.stringify(p));return p;}finally{lock.releaseLock();}
}
function runCoreBetaActivation(){
 assertCoreBoundTarget_();
 const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('BETA_LOCKED');
 let stage='preflight';
 try{
  const p=betaPreflight_();Logger.log(JSON.stringify(p));
  stage='recovery-gate';installCoreRecoveryGateLocked_();
  stage='dashboard';installDashboardV56();
  stage='view-refresh';refreshFinancialViewsV510_();SpreadsheetApp.flush();
  // Keep build ID separate from proposed system release. Never declare GitHub promotion here.
  stage='config';setConfigParam_('גרסת מערכת',V56.VERSION,'','Legacy Core build');
  setConfigParam_('מצב מנוע תחזיות',V56.RUNTIME_PROFILE,'','Rolling forecast + 59-control recovery gate');
  setConfigParam_('גרסת פיתוח ממתינה','core-3.0.1 — בטא בהמתנה לאימות סנכרון','','Candidate only; promotion not yet approved by gate');
  SpreadsheetApp.flush();
  stage='native-readback';const a=runIntegratedCoreAcceptance();
  stage='health';const h=healthCheckV56_();if(!h.ok)throw Error('BETA_HEALTH_BLOCKED: '+h.errors.join(' | '));
  if(readSyncRecovery_()||readSyncQaState_()!=='READY'||getRiseupSyncTriggerCount_()!==1)throw Error('BETA_ACTIVATION_READBACK_FAILED');
  PropertiesService.getScriptProperties().setProperty('CORE_BETA_ACTIVATION_V1',JSON.stringify({target:V56.SPREADSHEET_ID,release:'core-3.0.1',activatedAt:Date.now()}));
  const result={status:'CORE_BETA_ACTIVATION_PASS',candidate:'core-3.0.1',checks:a.checks.length,controls:a.core.centralQa,coverage:a.core.coveredDays,health:h.status,triggerCount:1,liveRiseUpCalled:false,promoted:false};
  Logger.log(JSON.stringify(result));return result;
 }catch(e){Logger.log('BETA_ACTIVATION_STOP stage='+stage+' — do not reset QA or reinstall triggers; follow rollback instructions');throw e;}
 finally{lock.releaseLock();}
}
/** Run after a successful ordinary sync. Does not call RiseUp or mutate any data. */
function runCoreBetaPostSyncCheck(){
 assertCoreBoundTarget_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('BETA_LOCKED');
 try{
  const p=betaPreflight_();if(p.qaState!=='READY')throw Error('BETA_GATE_NOT_READY');
  const a=runIntegratedCoreAcceptance(),h=healthCheckV56_();
  if(!h.ok||readSyncRecovery_()||readSyncQaState_()!=='READY')throw Error('BETA_HEALTH_BLOCKED '+h.errors.join(' | '));
  const raw=PropertiesService.getScriptProperties().getProperty('CORE_BETA_ACTIVATION_V1');let activation;try{activation=JSON.parse(raw||'null');}catch(e){throw Error('BETA_ACTIVATION_MARKER_INVALID');}
  if(!activation||activation.target!==V56.SPREADSHEET_ID||activation.release!=='core-3.0.1'||!Number.isFinite(activation.activatedAt))throw Error('BETA_ACTIVATION_MARKER_MISSING');
  const last=getConfigParam_('תאריך רענון אחרון');if(!isValidDate_(last)||last.getTime()>Date.now()||last.getTime()<Math.floor(activation.activatedAt/1000)*1000||Date.now()-last.getTime()>V56.SYNC_STALE_HOURS*3600000)throw Error('BETA_SYNC_NOT_FRESH_AFTER_ACTIVATION');
  const log=getSheet_('SYNC_LOG'),end=log.getLastRow(),width=log.getLastColumn();
  if(end<2)throw Error('BETA_SYNC_LOG_MISSING');
  const headers=log.getRange(1,1,1,width).getValues()[0],map=headerMapV59_(headers);
  const at=map['זמן'],action=map['פעולה'],status=map['סטטוס'],state=map['מצב סנכרון'];
  if([at,action,status,state].some(i=>i===undefined))throw Error('BETA_SYNC_LOG_SCHEMA');
  const start=Math.max(2,end-29),rows=log.getRange(start,1,end-start+1,width).getValues();
  const recent=rows.filter(row=>row[action]==='RiseUp Sync '+V56.VERSION&&isValidDate_(row[at])&&row[at].getTime()>=activation.activatedAt).pop();
  if(!recent||!['SUCCESS','WARNING'].includes(recent[status])||!['UPDATED','SKIPPED_UNCHANGED'].includes(recent[state]))throw Error('BETA_SUCCESSFUL_SYNC_LOG_NOT_FOUND');
  const result={status:'CORE_BETA_POST_SYNC_CHECK_PASS',candidate:'core-3.0.1',lastRefresh:formatDateTime_(last),checks:a.checks.length,controls:a.core.centralQa,health:h.status,triggerCount:getRiseupSyncTriggerCount_(),promotionPending:true};
  Logger.log(JSON.stringify(result));return result;
 }finally{lock.releaseLock();}
}

/** Preserve the existing installable on-open handler across the CORE beta cutover. Menu setup only. */
function onOpenAccountantUIV1(){
 assertCoreBoundTarget_();
 onOpen();
 if(typeof verificationCenterOnOpenV1==='function')verificationCenterOnOpenV1();
}
