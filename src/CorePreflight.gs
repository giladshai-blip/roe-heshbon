/** Read-only inspection. Safe to run in the CURRENT project; does not install, sync, modify Sheets, or reveal secrets. */
function inspectCoreScriptState(){
 const coreId='1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM';
 const devId='1v-q4tojPLgTYCTXBfmCG_nTaLVSG5HTYtJTlew8lrvE';
 const identify=id=>id===coreId?'CORE':id===devId?'DEV':id?'OTHER':'UNKNOWN';
 const result={activeWorkbook:'UNKNOWN',coreCodeTarget:'UNKNOWN',dashboardCodeTarget:'UNKNOWN',runtimeProfile:'UNKNOWN',legacyBuild:'UNKNOWN',dashboardLabel:'UNKNOWN',rollingTests:null,formulaGuardTests:null,triggers:[],qa:null,issues:[]};
 const active=SpreadsheetApp.getActiveSpreadsheet();
 result.activeWorkbook=identify(active&&active.getId());
 if(typeof V56!=='undefined'){result.coreCodeTarget=identify(V56.SPREADSHEET_ID);result.runtimeProfile=V56.RUNTIME_PROFILE||'legacy';result.legacyBuild=V56.VERSION||'UNKNOWN';}
 if(typeof DASHBOARD_V56!=='undefined'){result.dashboardCodeTarget=identify(DASHBOARD_V56.SPREADSHEET_ID);result.dashboardLabel=DASHBOARD_V56.VERSION||'UNKNOWN';}
 if(result.activeWorkbook!=='CORE')result.issues.push('Active workbook not confirmed as CORE');
 if(result.coreCodeTarget!=='CORE'||result.dashboardCodeTarget!=='CORE')result.issues.push('Code and dashboard do not both target CORE');
 try{result.triggers=ScriptApp.getProjectTriggers().map(t=>({handler:t.getHandlerFunction(),event:String(t.getEventType())}));}catch(e){result.issues.push('Trigger inventory unavailable');}
 try{if(typeof runRollingRuntimeTests==='function'){const t=runRollingRuntimeTests();result.rollingTests={passed:t.passed,failed:t.failed};if(t.failed)result.issues.push('Rolling tests failed');}else result.issues.push('Rolling tests missing');}catch(e){result.issues.push('Rolling tests threw an error');}
 try{if(typeof runSyncFormulaGuardTests==='function'){const t=runSyncFormulaGuardTests();result.formulaGuardTests={passed:t.passed,failed:t.failed};if(t.failed)result.issues.push('Formula guard tests failed');}else result.issues.push('Formula guard tests missing');}catch(e){result.issues.push('Formula guard tests threw an error');}
 // Read target workbook only if the bound workbook is conclusively CORE. Never open a different file.
 if(result.activeWorkbook==='CORE'){
  const sh=active.getSheetByName('בקרת תקינות');
  if(sh){const state=sh.getRange('A65:B66').getDisplayValues(),gate=sh.getRange('B2').getDisplayValue();result.qa={gate:gate,recoveryInstalled:state[0][0]==='מצב התאוששות סנכרון'&&state[1][0]==='שער 59 הבקרות — פנימי',recoveryState:['READY','PENDING'].includes(state[0][1])?state[0][1]:'NOT_INSTALLED_OR_UNKNOWN'};}
  else result.issues.push('Central QA sheet missing');
 }
 // Only expose presence of the recovery journal, never its content or other Script Properties.
 try{result.pendingRecovery=!!PropertiesService.getScriptProperties().getProperty('RISEUP_SYNC_RECOVERY_V1');if(result.pendingRecovery)result.issues.push('Recovery journal present; do not clear or retry blindly');}catch(e){result.issues.push('Recovery journal status unavailable');}
 result.releaseAuthorized=false;Logger.log(JSON.stringify(result));return result;
}
