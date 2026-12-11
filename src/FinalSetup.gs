/**
 * CORE candidate: run from the EXISTING CORE Apps Script project.
 * Reads live CORE and executes formula acceptance in the existing verified private test copy.
 * Never writes financial data, QA, formulas, release labels, properties or triggers in live CORE.
 * Existing sync remains blocked by candidate Code.gs until a validated release.
 */
function runCoreFinalSetup(){
 const core=getSpreadsheet_();
 if(core.getId()!=='1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM')throw Error('CORE_TARGET_MISMATCH');
 if(core.getSpreadsheetTimeZone()!==V56.TIMEZONE||DASHBOARD_V56.SPREADSHEET_ID!==core.getId()||V56.DASHBOARD_VERSION!==DASHBOARD_V56.VERSION)throw Error('CORE_CONFIG_MISMATCH');
 if(readSyncRecovery_())throw Error('RECOVERY_PENDING: do not clear journal');
 const a=runCashDateForecastTests(),b=runSyncFormulaGuardTests(),c=runRollingRuntimeTests();
 if(a.passed!==14||b.passed!==9||b.failed!==0||c.passed!==15||c.failed!==0)throw Error('PURE_TESTS_FAILED');
 Logger.log('PASS: 38 pure assertions; CORE target verified');
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 const live=coreCandidateReadWindow_(core);
 const qa=coreCandidateQa_(core);
 if(qa.state==='PENDING')throw Error('CORE_RECOVERY_PENDING');
 const triggers=ScriptApp.getProjectTriggers().map(t=>({handler:t.getHandlerFunction(),event:String(t.getEventType())}));
 Logger.log('PASS: live layout, 59 controls, 30-day window; QA='+qa.status);
 Logger.log('Visible trigger inventory (current account): '+JSON.stringify(triggers));
 // Reuse the copy created by the previous attempt; do not create another.
 const copyId='14WdXHa176Hu6tNzk6L6ibZWcdRLz9LQDBaUlypM7uLI';
 if(copyId===core.getId())throw Error('COPY_TARGET_MISMATCH');
 verifyCorePrivateCopy_(copyId);
 Logger.log('PASS: private copy permission metadata verified');
 const copy=SpreadsheetApp.openById(copyId);
 if(copy.getId()===core.getId()||copy.getSpreadsheetTimeZone()!==V56.TIMEZONE)throw Error('COPY_TARGET_MISMATCH');
 Logger.log('Private test copy: '+copy.getUrl());
 const cloned=coreCandidateReadWindow_(copy),copyQa=coreCandidateQa_(copy);
 if(copyQa.status!==qa.status||copyQa.state!==qa.state||Math.abs(cloned.low-live.low)>0.01||Math.abs(cloned.end-live.end)>0.01)throw Error('COPY_BASELINE_MISMATCH');
 const sh=copy.getSheetByName('בקרת תקינות'),dash=copy.getSheetByName('לוח מחוונים');
 if(!dash||dash.getRange('Y19').getValue()!=='שפל 30 יום — דינמי'||dash.getRange('A35').getValue()!=='שפל וריבית — 30 יום')throw Error('DASHBOARD_LAYOUT_MISMATCH');
 const sourceChecks=sh.getRange('A5:F63').getFormulas();
 if(copyQa.state==='LEGACY'){
   sh.getRange('A65:B66').setValues([['מצב התאוששות סנכרון','PENDING'],['שער 59 הבקרות — פנימי','']]);
   sh.getRange('B66').setFormula(syncQaBaseFormula_());
   sh.getRange('B2').setFormula(syncQaPublicFormula_());
 }else sh.getRange('B65').setValue('PENDING');
 writeDashboardForecastFormulasV510_(dash);
 SpreadsheetApp.flush();
 if(sh.getRange('B2').getValue()!==syncQaBlocked_()||typeof dash.getRange('Z19').getValue()==='number')throw Error('NATIVE_PENDING_GATE_FAILED');
 Logger.log('PASS: native PENDING gate blocks dashboard forecast in private copy');
 sh.getRange('B65').setValue('READY');SpreadsheetApp.flush();
 const after=coreCandidateQa_(copy);
 if(after.state!=='READY'||after.status!==qa.status||JSON.stringify(sh.getRange('A5:F63').getFormulas())!==JSON.stringify(sourceChecks))throw Error('NATIVE_QA_PARITY_FAILED');
 const current=coreCandidateReadWindow_(copy);
 const equal=(cell,x)=>Number.isFinite(dash.getRange(cell).getValue())&&Number.isFinite(x)&&Math.abs(dash.getRange(cell).getValue()-x)<=0.01;
 if(!equal('Z3',current.end)||!equal('Z4',current.low)||!equal('Z19',current.low))throw Error('NATIVE_DASHBOARD_PARITY_FAILED');
 const frame=dash.getRange('Z15').getValue();
 if(Number.isFinite(frame)&&frame>0&&!equal('Z16',frame+current.low))throw Error('NATIVE_HEADROOM_PARITY_FAILED');
 for(const cell of ['Z22','Z23','Z24','Z25','Z26','Z27'])if(!Number.isFinite(dash.getRange(cell).getValue()))throw Error('NATIVE_RISK_FORMULA_FAILED '+cell);
 if(!dash.getRange('Z19').getFormula().includes('COUNTUNIQUE')||!dash.getRange('Z19').getFormula().includes('תחזית מתגלגלת'))throw Error('NATIVE_FORMULA_READBACK_FAILED');
 const result={status:'CORE_NATIVE_COPY_PASS',pureAssertions:38,controls:59,coverage:30,qa:after.status,liveWorkbookChanged:false,syncPaused:true,releaseApproved:false,testCopyUrl:copy.getUrl()};
 Logger.log(JSON.stringify(result));return result;
}
function coreCandidateReadWindow_(ss){
 const get=n=>{const sh=ss.getSheetByName(n);if(!sh)throw Error('MISSING_SHEET '+n);return sh;};
 const cash=get('תזרים').getRange('A2:G32').getValues(),annual=get('תחזית מתגלגלת').getRange('A16:I381').getValues();
 const w=forecastWindow_(cash,annual,new Date()),end=endOfCashflow_(cash);
 if(w.covered!==30||!Number.isFinite(w.minimum)||!Number.isFinite(end.value))throw Error('FORECAST_WINDOW_INCOMPLETE');
 const statuses=[get('תחזית מתגלגלת').getRange('N27').getValue(),get('תוכנית 60 חודשים').getRange('O21').getValue(),get('תחזית הון מתגלגלת').getRange('I25').getValue()];
 if(statuses.some(v=>v!=='תקין'))throw Error('ROLLING_MODEL_BLOCKED');
 return {low:w.minimum,end:end.value};
}
function coreCandidateQa_(ss){
 const sh=ss.getSheetByName('בקרת תקינות');if(!sh)throw Error('QA_SHEET_MISSING');
 const gate=sh.getRange('B2'),reserved=sh.getRange('A65:B66'),rows=sh.getRange('A5:F63');
 let state,base;
 if(gate.getFormula()===syncQaBaseFormula_()&&!reserved.isPartOfMerge()&&reserved.getValues().every(r=>r.every(v=>v===''))&&reserved.getFormulas().every(r=>r.every(v=>v===''))){state='LEGACY';base=gate;}
 else if(gate.getFormula()===syncQaPublicFormula_()&&sh.getRange('A65').getValue()==='מצב התאוששות סנכרון'&&sh.getRange('A66').getValue()==='שער 59 הבקרות — פנימי'&&sh.getRange('B66').getFormula()===syncQaBaseFormula_()&&!sh.getRange('B65').getFormula()){state=String(sh.getRange('B65').getValue());base=sh.getRange('B66');if(!['READY','PENDING'].includes(state)||gate.getValue()!==syncQaExpected_(state,String(base.getValue())))throw Error('QA_STATE_CONFLICT');}
 else throw Error('QA_LAYOUT_CONFLICT');
 const status=String(base.getValue()),q=evaluateCentralQa_(status,base.getFormula(),rows.getValues(),rows.getFormulas());
 if(q.errors.length)throw Error('QA_BLOCKED: '+q.errors.length+' checks');
 return {state,status,counts:q.counts};
}

/** Check authoritative Drive permissions immediately before opening the existing copy. No permission mutations. */
function verifyCorePrivateCopy_(id){
 const fields='id,name,mimeType,trashed,ownedByMe,shared,driveId,permissions(type,role,deleted)';
 const url='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?supportsAllDrives=true&fields='+encodeURIComponent(fields);
 const resp=UrlFetchApp.fetch(url,{method:'get',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},muteHttpExceptions:true});
 if(resp.getResponseCode()!==200)throw Error('PRIVATE_COPY_METADATA_HTTP_'+resp.getResponseCode()+': no changes to CORE');
 const m=JSON.parse(resp.getContentText());
 if(!isCorePrivateCopyMetadata_(m,id))throw Error('PRIVATE_COPY_METADATA_REJECTED: owner-only permissions required; no changes to CORE');
 return true;
}
function isCorePrivateCopyMetadata_(m,id){
 return !!m&&m.id===id&&typeof m.name==='string'&&m.name.startsWith('CORE - PRIVATE NATIVE TEST ')&&m.mimeType==='application/vnd.google-apps.spreadsheet'&&m.trashed===false&&m.ownedByMe===true&&m.shared===false&&!m.driveId&&Array.isArray(m.permissions)&&m.permissions.length===1&&m.permissions[0].type==='user'&&m.permissions[0].role==='owner'&&m.permissions[0].deleted!==true;
}
