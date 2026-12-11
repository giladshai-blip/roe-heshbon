/** #45: manual pre-install full spreadsheet copy. Requires Drive authorization. Does not change source formulas or install engine. Does not verify Apps Script triggers, script properties, or deployments. Keep copy private. */
function backupCashDateForecast(){
 throw Error('CORE_CANDIDATE_NOT_RELEASED — legacy operation disabled');
 if(typeof V56!=='undefined'&&V56.RUNTIME_PROFILE==='rolling-qa59-dev')throw Error('Legacy CORE-only operation is disabled in DEV');
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss||ss.getId()!=="1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM")throw Error("Wrong spreadsheet");
 const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error("System busy");
 try{
 const names=["גאנט תזרים שנתי","תזרים","תזרים מתוכנן","לוח מחוונים","תקציב יעד 2027","הגדרות"];
 const sheets=names.map(n=>{const s=ss.getSheetByName(n);if(!s)throw Error("Missing "+n);return s;});
 SpreadsheetApp.flush();
 const stamp=Utilities.formatDate(new Date(),"Asia/Jerusalem","yyyyMMdd-HHmmss");
 const backup=DriveApp.getFileById(ss.getId()).makeCopy("רואה חשבון — גיבוי טרום מנוע תזרים "+stamp);
 const copied=SpreadsheetApp.openById(backup.getId());
 const checks=sheets.map(s=>{const t=copied.getSheetByName(s.getName());if(!t)throw Error("Backup sheet missing: "+s.getName());const r=s.getDataRange(),f=r.getFormulas(),g=t.getRange(1,1,r.getNumRows(),r.getNumColumns()).getFormulas();if(JSON.stringify(f)!==JSON.stringify(g))throw Error("Formula mismatch: "+s.getName());return s.getName();});
 Logger.log("Backup verified (formula parity only): "+checks.length+" sheets | "+copied.getUrl());
 return {backupId:backup.getId(),url:copied.getUrl(),verifiedFormulaSheets:checks};
 }finally{lock.releaseLock();}
}
