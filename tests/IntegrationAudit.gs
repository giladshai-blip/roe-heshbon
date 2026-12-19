/** #21. Private synthetic fixture project only. Never install in the financial project.
 * The original harness independently enforces this same target and cleans up its test tabs.
 */
function runIntegrationTests() {
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if (!ss || ss.getId()!=='1fyPeawUcSChH4Q7tZuHmPw4khhfJ0FB6KsRDUPi4Y_E') throw Error('נדרש עותק הבדיקה המבודד');
  if (typeof V56!=='undefined') throw Error('אין להריץ לצד הקוד הפיננסי הפעיל');
  if (typeof runIsolatedSyncRecoveryAcceptance!=='function' ||
      typeof runCashDateForecastTests!=='function') throw Error('חסרים קובצי בדיקה');
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(1000)) throw Error('בדיקה אחרת פעילה');
  let result;
  try {
    const cash=runCashDateForecastTests();
    if (!cash || cash.passed!==14) throw Error('בדיקות התזרים לא עברו');
    const sync=runIsolatedSyncRecoveryAcceptance();
    if (!sync || sync.status!=='ISOLATED_SYNC_RECOVERY_PASS' || sync.checks!==12 ||
        sync.nativeSyntheticSheets!==true || sync.realRiseUpCalled!==false ||
        sync.realFinancialTabsChanged!==false || sync.realJournalChanged!==false ||
        sync.productionPromoted!==false) throw Error('לא התקבל אישור מלא לבדיקת השחזור');
    result={cash:cash.passed,recovery:sync.checks,scope:'isolated'};
  } finally { lock.releaseLock(); }
  SpreadsheetApp.getUi().alert('בדיקות העותק המבודד עברו. נבדקו '+result.cash+' מקרי תזרים ו־'+result.recovery+' מקרי סנכרון ושחזור.');
  return result;
}
