/** BETA REHEARSAL — private disposable copy ONLY.
 * Native dashboard rebuild + QA migration + integrated acceptance using the proposed production source mapped to this test copy.
 * Synthetic sync/retry uses temporary sheets, in-memory properties and a simulated RiseUp API.
 * No actual RiseUp, no secret or real trigger access. Never install this in CORE.
 */
function runBetaRehearsal(){
 const active=SpreadsheetApp.getActiveSpreadsheet();
 if(!active||active.getId()!=='1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY')throw Error('STOP: BETA REHEARSAL COPY ONLY');
 const journal=Object.create(null);
 const PropertiesService={getScriptProperties:()=>({getProperty:k=>k==='RISEUP_PAT'?'riseup_pat_SYNTHETIC_NOT_REAL':journal[k]||null,setProperty:(k,v)=>{if(k==='RISEUP_PAT')throw Error('REAL_TOKEN_FORBIDDEN');journal[k]=v;},deleteProperty:k=>{if(k==='RISEUP_PAT')throw Error('REAL_TOKEN_FORBIDDEN');delete journal[k];}})};
 const ScriptApp={getProjectTriggers:()=>[{getHandlerFunction:()=> 'syncRiseUpV5',getEventType:()=> 'CLOCK'}]};
 const UrlFetchApp={fetch:()=>{throw Error('REAL_NETWORK_FORBIDDEN');}};
 const DriveApp={getFileById:()=>{throw Error('REAL_DRIVE_FILE_ACCESS_FORBIDDEN');}};
 /**
 * ============================================================
 * רואה חשבון — Core V5.10.1
 * ============================================================
 * קובץ מלא להחלפת Code.gs ב-Google Apps Script.
 *
 * עיקרי V5.10.1:
 * - גיליון "תנועות" נשמר אוטומטית בסדר כרונולוגי יורד אחרי Setup וסנכרון.
 * - "מוח אחד": Snapshot מרכזי יחיד ל-KPI תזרים, תקציב, אשראי וכרית ביטחון.
 * - גיליון "תקציב חודשי" הפך לצרכן KPI: הכנסות, הוצאות, קבועות, משתנות, מסגרות ומאזנים מחושבים ב-Core.
 * - Dashboard צורך את אותו Snapshot ואינו מחשב מחדש KPI פיננסיים.
 * - נשמרת הפרדה בין מאזן בפועל למאזן חודשי מתוכנן כדי למנוע שינוי סמנטיקה.
 * - מנגנון התאמת תזרים מתוכנן ↔ תנועות עבר נשאר ב-Core עם סינון סטטוס מדויק.
 * - בדיקות Runtime כוללות כעת parity של KPI בין Core לתצוגות ובדיקת סדר כרונולוגי.
 * ============================================================
 */

const V56 = {
  VERSION: 'V5.10.1',
  DASHBOARD_VERSION: 'core-3.0.1',
  // Proposed CORE cutover target; not an approved or installed release.
  SPREADSHEET_ID: '1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY',
  RUNTIME_PROFILE: 'rolling-qa59-core',
  QA_CHECK_COUNT: 59,
  TIMEZONE: 'Asia/Jerusalem',
  API_BASE: 'https://input.riseup.co.il',
  SAFETY_MONTHS: 2,
  SYNC_INTERVAL_HOURS: 3,
  SYNC_STALE_HOURS: 4,
  LARGE_TRANSACTION_ALERT: 2000,
  MAX_RETRIES: 4,
  INITIAL_RETRY_MS: 1000,
  RECONCILIATION_WINDOW_DAYS: 3,
  RECONCILIATION_AMOUNT_TOLERANCE: 1,
  SHEET_NAMES: {
    DASHBOARD: 'לוח מחוונים',
    MONTHLY_BUDGET: 'תקציב חודשי',
    PLANNED_CASHFLOW: 'תזרים מתוכנן',
    TRANSACTIONS: 'תנועות',
    ANNUAL_CASHFLOW: 'גאנט תזרים שנתי', // legacy, optional
    ROLLING_FORECAST: 'תחזית מתגלגלת',
    ROLLING_PLAN: 'תוכנית 60 חודשים',
    ROLLING_WEALTH: 'תחזית הון מתגלגלת',
    CENTRAL_QA: 'בקרת תקינות',
    FRESHNESS: 'עדכניות ואימות',
    FIXED_CREDIT_MAPPING: 'מיפוי הוצאות ואשראי',
    OVERDUE_EVENTS: 'אירועים באיחור',
    TARGET_BUDGET: 'תקציב יעד 2027',
    BUDGET: 'תקציב',
    CASHFLOW: 'תזרים',
    CREDIT_CARDS: 'כרטיסי אשראי',
    LOANS: 'הלוואות',
    SAVINGS: 'חסכונות',
    GOALS: 'יעדים',
    RULES: 'כללים',
    CONFIG: 'הגדרות',
    SYNC_LOG: 'יומן סנכרון',
    VERIFICATION: 'אימות נתונים',
    FIVE_YEAR_PLAN: 'תוכנית 5 שנים',
    ALERTS: 'התראות מערכת',
    AUTOMATION_LOG: 'יומן אוטומציות'
  },
  TRANSACTION_HEADERS: [
    'transactionId','transactionDate','cashflowMonth','businessName','categoryLabel',
    'amount','direction','sourceType','source','accountNickname','accountNumberHash',
    'billingDate','isInstallment','installmentNumber','totalInstallments','isPostponed',
    'commitmentId','actualType','categoryType','lastSyncedAt','firstSeenAt'
  ],
  BUDGET_HEADERS: [
    'budgetDate','envelopeId','type','originalAmount','balancedAmount',
    'balanceDate','lastUpdatedAt','cashflowHash','rawData'
  ],
  LOG_HEADERS: [
    'זמן','פעולה','סטטוס','מספר רשומות','הודעה','cashflowHash','RiseUp lastUpdatedAt',
    'מצב סנכרון','X-Riseup-Token-Ref','משך_ms','חדשות','עודכנו','כפילויות',
    'יתרה לפני','יתרה אחרי','Health Check'
  ]
};

function onOpen() {
  assertCoreBoundTarget_();
  SpreadsheetApp.getUi()
    .createMenu('💼 רואה חשבון')
    .addItem('🔄 סנכרון עכשיו', 'runV5Now')
    .addToUi();
}

function onInstall() { onOpen(); }

function setupV56() {assertCoreBoundTarget_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('המערכת בשימוש. נסה שוב בעוד מספר שניות.');
  try {
    validateRequiredSheets_();
    validateSyncSchema_();
    validateModelLayout_();
    setupTransactionHeaders_();
    setupBudgetHeaders_();
    setupSyncLogHeaders_();
    applyModelIntegrityFixes_();
    ensureAutomaticBankBalanceFormula_();
    sortTransactionsChronologically_();
    refreshDuplicateFormulas_();
    setConfigParam_('גרסת מערכת', V56.VERSION, '', 'Core ' + V56.VERSION);
    setConfigParam_('מקור עסקאות', 'get_transactions', '', 'RiseUp External API');
    setConfigParam_('מפתח upsert', 'transactionId + fingerprint fallback', '', 'transactionId מפתח ראשי');
    setConfigParam_('חלון סנכרון עסקאות', V56.SAFETY_MONTHS, 'חודשים', 'חודש נוכחי + חודש קודם');
    setConfigParam_('תדירות סנכרון RiseUp', V56.SYNC_INTERVAL_HOURS, 'שעות', 'טריגר מתוזמן; התקנה באמצעות installRiseupSyncTriggerV5');
    setConfigParam_('מצב מנוע תחזיות', V56.RUNTIME_PROFILE, '', 'מנועים מתגלגלים ובקרת תקינות מרכזית');
    // Dashboard is optional and is never installed/refreshed by Core.
    SpreadsheetApp.flush();
    refreshFinancialViewsV510_();
    SpreadsheetApp.flush();
    const health = healthCheckV56_();
    logSync_({action:V56.VERSION + ' Setup',status:health.status,records:0,message:'התקנת Core ' + V56.VERSION + ' + בדיקות שלמות',syncState:'SETUP',health:health.summary});
    getSpreadsheet_().toast(health.status==='SUCCESS'?V56.VERSION+' הותקן ונבדק בהצלחה':V56.VERSION+' הותקן — יש לעיין בדוח הבדיקה','רואה חשבון',8);
    return health;
  } finally { lock.releaseLock(); }
}

function setupV5101() { return setupV56(); }
function setupV510() { return setupV56(); }
function setupV59() { return setupV56(); }
function setupV58() { return setupV56(); }
function setupV57() { return setupV56(); }
function setupV54() { return setupV56(); }
function setupV5() { return setupV56(); }

function setRiseupPatV5(pat) {assertCoreBoundTarget_();
  if (!pat || typeof pat !== 'string') throw new Error('PAT חסר.');
  pat = pat.trim();
  if (!pat.startsWith('riseup_pat_')) throw new Error('PAT אינו בפורמט RiseUp תקין.');
  PropertiesService.getScriptProperties().setProperty('RISEUP_PAT', pat);
  getSpreadsheet_().toast('PAT נשמר ב-Script Properties', 'רואה חשבון', 5);
}
function clearRiseupPatV5(){assertCoreBoundTarget_(); PropertiesService.getScriptProperties().deleteProperty('RISEUP_PAT'); }
function getRiseupPat_(){assertCoreBoundTarget_(); const pat=PropertiesService.getScriptProperties().getProperty('RISEUP_PAT'); if(!pat||!pat.startsWith('riseup_pat_')) throw new Error('RISEUP_PAT אינו מוגדר או אינו תקין.'); return pat; }

function syncRiseUpV5() {assertCoreBoundTarget_();
  const startedAt=new Date(),startMs=Date.now();
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(10000)){safeLogSync_({action:'RiseUp Sync '+V56.VERSION,status:'SKIPPED',records:0,message:'סנכרון אחר כבר פעיל',syncState:'LOCKED'});return null;}
  const metrics={inserted:0,updated:0,unchanged:0,duplicates:0,months:[],tokenRef:'',riseupLastUpdatedAt:'',budgetUpdated:false,balanceBefore:'',balanceAfter:'',reconciliation:null};
  let recovery=null,failedHealth=null;
  try{
    validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
    const formulaGuardBefore=captureSyncFormulaGuard_();
    const pending=preflightSyncRecovery_('regular',formulaGuardBefore);
    const pat=getRiseupPat_();
    metrics.balanceBefore=getAutomaticBankBalance_();metrics.months=getSyncMonths_();
    let all=[];
    metrics.months.forEach(function(month){const r=riseupGet_('/api/external/transactions?cashflowMonth='+encodeURIComponent(month),pat);if(r&&r._meta&&r._meta.tokenRef)metrics.tokenRef=r._meta.tokenRef;const txs=requireTransactions_(r);all=all.concat(withCashflowMonth_(txs,month));});
    const currentMonth=formatMonth_(new Date());
    const budget=riseupGet_('/api/external/budget/'+encodeURIComponent(currentMonth),pat);
    if(budget&&budget._meta&&budget._meta.tokenRef)metrics.tokenRef=budget._meta.tokenRef;
    if(budget&&budget.lastUpdatedAt)metrics.riseupLastUpdatedAt=new Date(budget.lastUpdatedAt);
    const preparedBudget=prepareSyncBudget_(currentMonth,budget);
    recovery=beginSyncRecovery_('regular',formulaGuardBefore);
    const txr=upsertTransactions_(all);Object.assign(metrics,txr);
    metrics.budgetUpdated=syncBudget_(currentMonth,budget,preparedBudget,!!pending);
    applyModelIntegrityFixes_();ensureAutomaticBankBalanceFormula_();sortTransactionsChronologically_();refreshDuplicateFormulas_();SpreadsheetApp.flush();
    metrics.reconciliation=getPlannedReconciliationV59_();
    refreshFinancialViewsV510_();
    SpreadsheetApp.flush();
    metrics.formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    publishSyncRefresh_(recovery);
    setConfigParam_('מצב hash',metrics.budgetUpdated?'UPDATED':'SKIPPED_UNCHANGED','','Budget hash');
    SpreadsheetApp.flush();
    // Check again after completion markers: never report formula drift as a successful sync.
    metrics.formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    metrics.balanceAfter=getAutomaticBankBalance_();
    const health=healthCheckV56_(true);
    if(!health.ok){failedHealth=health;throw Error('SYNC_HEALTH_BLOCKED');}
    metrics.formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    logSync_({time:startedAt,action:'RiseUp Sync '+V56.VERSION,status:health.status,records:all.length,message:'חודשים: '+metrics.months.join(', ')+' | חדשות: '+metrics.inserted+' | עודכנו: '+metrics.updated+' | ללא שינוי: '+metrics.unchanged+' | כפילויות API: '+metrics.duplicates+' | Formula Guard PASS: '+metrics.formulaGuard.checked+' | תכנון נסרק: '+metrics.reconciliation.eligible+' | התאמות בטוחות: '+metrics.reconciliation.matched+' | לבדיקה: '+metrics.reconciliation.review,tokenRef:metrics.tokenRef,riseupLastUpdatedAt:metrics.riseupLastUpdatedAt,syncState:metrics.inserted||metrics.updated||metrics.budgetUpdated?'UPDATED':'SKIPPED_UNCHANGED',durationMs:Date.now()-startMs,inserted:metrics.inserted,updated:metrics.updated,duplicates:metrics.duplicates,balanceBefore:metrics.balanceBefore,balanceAfter:metrics.balanceAfter,health:health.summary});
    finishSyncRecovery_(recovery);
    try{showSyncToast_(metrics,health);}catch(e){console.warn('Sync completed; toast unavailable');}
    return {success:health.ok,metrics:metrics,health:health};
  }catch(e){const recoveryState=handleSyncRecoveryFailure_(recovery);safeLogSync_({time:startedAt,action:'RiseUp Sync '+V56.VERSION,status:'ERROR',records:0,message:String(e.message||e),syncState:recoveryState,durationMs:Date.now()-startMs,health:failedHealth?failedHealth.summary:'ERROR'});throw e;}
  finally{lock.releaseLock();}
}

function runV5Now(){const ui=SpreadsheetApp.getUi();try{const r=syncRiseUpV5();if(!r)return;ui.alert('הסנכרון הסתיים','חדשות: '+r.metrics.inserted+'\nעודכנו: '+r.metrics.updated+'\nיתרת עו״ש מחושבת: '+formatMoney_(r.metrics.balanceAfter)+'\n\n'+r.health.summary,ui.ButtonSet.OK);}catch(e){ui.alert('שגיאת סנכרון',String(e.message||e),ui.ButtonSet.OK);throw e;}}

function syncRiseUpHistory12MonthsV5(){assertCoreBoundTarget_();
  const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error('סנכרון אחר פעיל.');const start=Date.now();let recovery=null,failedHealth=null;
  try{
    validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();const formulaGuardBefore=captureSyncFormulaGuard_();preflightSyncRecovery_('history',formulaGuardBefore);const pat=getRiseupPat_();const months=[];const now=new Date();months.push.apply(months,syncMonthsAt_(now,12).reverse());
    let all=[];const details=[];
    months.forEach(function(m){const r=riseupGet_('/api/external/transactions?cashflowMonth='+encodeURIComponent(m),pat);const txs=requireTransactions_(r);details.push(m+': '+txs.length);all=all.concat(withCashflowMonth_(txs,m));});
    recovery=beginSyncRecovery_('history',formulaGuardBefore);
    const result=upsertTransactions_(all);applyModelIntegrityFixes_();ensureAutomaticBankBalanceFormula_();SpreadsheetApp.flush();sortTransactionsChronologically_();refreshDuplicateFormulas_();
    refreshFinancialViewsV510_();
    SpreadsheetApp.flush();
    const formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    const health=healthCheckV56_(true);
    if(!health.ok){failedHealth=health;throw Error('SYNC_HEALTH_BLOCKED');}
    assertSyncFormulaGuard_(formulaGuardBefore);
    logSync_({action:'RiseUp History 12M '+V56.VERSION,status:health.status,records:all.length,message:'נטענו 12 חודשים | '+details.join(' | ')+' | Formula Guard PASS: '+formulaGuard.checked,syncState:'HISTORY_BACKFILL',durationMs:Date.now()-start,inserted:result.inserted,updated:result.updated,duplicates:result.duplicates,health:health.summary});
    finishSyncRecovery_(recovery);
    try{getSpreadsheet_().toast('היסטוריית 12 חודשים סונכרנה','רואה חשבון',7);}catch(e){console.warn('History completed; toast unavailable');}return result;
  }catch(e){const recoveryState=handleSyncRecoveryFailure_(recovery);safeLogSync_({action:'RiseUp History 12M '+V56.VERSION,status:'ERROR',records:0,message:String(e.message||e),syncState:recoveryState,durationMs:Date.now()-start,health:failedHealth?failedHealth.summary:'ERROR'});throw e;}finally{lock.releaseLock();}
}

function promptVerifiedBankBalanceV5(){assertCoreBoundTarget_();const ui=SpreadsheetApp.getUi();const r=ui.prompt('עדכון יתרת עו״ש מאומתת','הזן יתרת עו״ש מהבנק. מספר שלילי למינוס.',ui.ButtonSet.OK_CANCEL);if(r.getSelectedButton()!==ui.Button.OK)return;const input=String(r.getResponseText()).replace(/,/g,'').replace(/₪/g,'').trim();if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(input))throw new Error('היתרה אינה מספר תקין');const value=Number(input);if(!isFinite(value))throw new Error('היתרה אינה מספר תקין');const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error('סנכרון פעיל; נסה שוב לאחר סיומו');try{setConfigParam_('יתרת עו״ש נוכחית ידנית',value,'₪','עוגן מאומת ידנית; אינו יתרה חיה');setConfigParam_('תאריך ושעת יתרת עו״ש',new Date(),'תאריך/שעה','מועד אימות העוגן');ensureAutomaticBankBalanceFormula_();SpreadsheetApp.flush();refreshFinancialViewsV510_();SpreadsheetApp.flush();}finally{lock.releaseLock();}ui.alert('עודכן עוגן העו״ש',healthCheckV56_().summary,ui.ButtonSet.OK);}

function refreshForecastsV5(){assertCoreBoundTarget_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error('סנכרון פעיל');try{validateRequiredSheets_();validateSyncSchema_();applyModelIntegrityFixes_();ensureAutomaticBankBalanceFormula_();sortTransactionsChronologically_();refreshDuplicateFormulas_();SpreadsheetApp.flush();refreshFinancialViewsV510_();SpreadsheetApp.flush();const h=healthCheckV56_();logSync_({action:'Forecast Refresh '+V56.VERSION,status:h.status,records:0,message:'רענון הפניות ללא שינוי הנחות',syncState:'FORECAST_REFRESH',health:h.summary});getSpreadsheet_().toast(h.summary,'רואה חשבון',8);return h;}finally{lock.releaseLock();}}

function healthCheckV5(){const h=healthCheckV56_();SpreadsheetApp.getUi().alert('Health Check '+V56.VERSION,h.summary,SpreadsheetApp.getUi().ButtonSet.OK);return h;}

function runRuntimeSelfTestV57(){assertCoreBoundTarget_();
  const tests=[];
  function test(name,fn){try{const detail=fn();tests.push({name:name,status:'PASS',detail:detail||''});}catch(e){tests.push({name:name,status:'FAIL',detail:String(e.message||e)});}}
  test('מבנה גיליונות',function(){validateRequiredSheets_();return 'כל גיליונות החובה קיימים';});
  test('מבנה סנכרון',function(){validateSyncSchema_();return 'כותרות Transactions ו-Budget תקינות';});
  test('מבנה מודל',function(){validateModelLayout_();return 'נקודות העיגון קיימות';});
  test('מניעת כפילויות',function(){const sh=getSheet_('TRANSACTIONS'),rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,21).getValues():[],s=auditTransactions_(rows);if(s.duplicates)throw new Error(s.duplicates+' כפילויות');return rows.length+' עסקאות נבדקו';});
  test('תקינות עסקאות',function(){const sh=getSheet_('TRANSACTIONS'),rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,21).getValues():[],s=auditTransactions_(rows);if(s.invalid)throw new Error(s.invalid+' עסקאות לא תקינות');return 'סכום, תאריך וכיוון תקינים';});
  test('סדר כרונולוגי בתנועות',function(){if(!transactionsAreChronologicallySorted_())throw new Error('גיליון תנועות אינו מסודר מהחדש לישן');return 'תנועות מסודרות מהחדש לישן';});
  test('כיסוי תחזית 30 יום',function(){const m=getForecast30DayMetrics_();if(m.covered!==30)throw new Error('כיסוי '+m.covered+'/30');return 'שפל '+formatMoney_(m.minimum)+' בתאריך '+m.minimumDate;});
  test('התאמת תזרים מתוכנן',function(){const r=getPlannedReconciliationV59_();return 'זכאים '+r.eligible+' | התאמות בטוחות '+r.matched+' | לבדיקה '+r.review;});
  test('מוח אחד — KPI תקציב',function(){const errors=[];validateCoreKpiViewParityV510_(getFinancialSnapshotV510_(),errors);if(errors.length)throw new Error(errors.join(' | '));return 'תקציב חודשי תואם ל-Core; ללא תלות בדשבורד';});
  test('עקביות KPI',function(){const h=healthCheckV56_();if(!h.ok)throw new Error(h.errors.join(' | '));return h.warnings.length?('אזהרות: '+h.warnings.length):'ללא אזהרות';});
  const failed=tests.filter(function(t){return t.status==='FAIL';});
  const summary=(failed.length?'🔴 ':'🟢 ')+(tests.length-failed.length)+'/'+tests.length+' בדיקות עברו'+(failed.length?'\n\n'+failed.map(function(t){return '• '+t.name+': '+t.detail;}).join('\n'):'');
  safeLogSync_({action:'Runtime Self Test '+V56.VERSION,status:failed.length?'ERROR':'SUCCESS',records:tests.length,message:summary,syncState:'SELF_TEST',health:summary});
  SpreadsheetApp.getUi().alert('בדיקות Runtime '+V56.VERSION,summary,SpreadsheetApp.getUi().ButtonSet.OK);
  return{ok:failed.length===0,tests:tests,summary:summary};
}

function healthCheckV56_(allowPendingSync){
 const errors=[],warnings=[];let autoBalance=NaN,central=null;
 try{
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 if(allowPendingSync!==true&&readSyncRecovery_())errors.push('SYNC_RECOVERY_PENDING: סנכרון קודם טרם הושלם');
 const ss=getSpreadsheet_();if(ss.getSpreadsheetTimeZone()!==V56.TIMEZONE)errors.push('אזור הזמן בגיליון אינו Asia/Jerusalem');
 central=readCentralQa_(allowPendingSync);errors.push.apply(errors,central.errors);warnings.push.apply(warnings,central.warnings);
 const anchor=getConfigParam_('תאריך ושעת יתרת עו״ש'),balance=numberOrNaN_(getConfigParam_('יתרת עו״ש נוכחית ידנית'));autoBalance=numberOrNaN_(getConfigParam_('יתרת עו״ש מחושבת אוטומטית'));
 if(!isValidDate_(anchor)||anchor.getTime()>Date.now()||!isFinite(balance)||!isFinite(autoBalance))errors.push('עוגן או יתרת עו״ש מחושבת אינם תקינים');
 const autoRow=findConfigRow_('יתרת עו״ש מחושבת אוטומטית',false);if(!autoRow||getSheet_('CONFIG').getRange(autoRow,2).getFormula()!==bankBalanceFormula_('B'+findConfigRow_('יתרת עו״ש נוכחית ידנית',false),'B'+findConfigRow_('תאריך ושעת יתרת עו״ש',false)))errors.push('נוסחת העו״ש אינה תואמת למקור');
 const models=readRollingModelStatus_();if([models.annual.status,models.plan.status,models.wealth.status].some(function(v){return v!=='תקין';}))errors.push('בדיקות פנימיות של מנוע מתגלגל אינן תקינות');
 const horizon=getForecast30DayMetrics_();if(horizon.covered!==30)errors.push('תחזית 30 יום מכסה '+horizon.covered+' מתוך 30 ימים');
 const goalRow=findGoalRow_(),targetRow=findConfigRow_('יעד כרית ביטחון',false);if(getSheet_('CONFIG').getRange(targetRow,2).getFormula()!=="='יעדים'!B"+goalRow)errors.push('יעד ההגדרות אינו מפנה למקור היחיד ביעדים');
 const tx=getSheet_('TRANSACTIONS'),rows=tx.getLastRow()>1?tx.getRange(2,1,tx.getLastRow()-1,21).getValues():[],stats=auditTransactions_(rows);
 if(stats.duplicates||stats.invalid)errors.push('עסקאות כפולות או לא תקינות: '+stats.duplicates+' / '+stats.invalid);
 if(!transactionsAreChronologicallySorted_())warnings.push('גיליון תנועות אינו מסודר כרונולוגית');
 if(stats.missingMonth||stats.noId||stats.legacySeen)warnings.push('עסקאות עם חודש/מזהה/מועד קליטה דורשים בדיקה: '+stats.missingMonth+' / '+stats.noId+' / '+stats.legacySeen);
 if(stats.ccTotal>=20&&stats.ccIncome/stats.ccTotal>0.8)errors.push('רוב עסקאות האשראי מסווגות כהכנסה');
 validateCoreKpiViewParityV510_({budget:getBudgetMetricsV510_()},errors);
 const errorCells=findFormulaErrors_();if(errorCells.length)errors.push('שגיאות נוסחה ('+errorCells.length+'): '+errorCells.slice(0,12).join(', '));
 const triggerCount=getRiseupSyncTriggerCount_();if(triggerCount===0)warnings.push('טריגר סנכרון RiseUp אוטומטי אינו מותקן');else if(triggerCount>1)errors.push('טריגרי RiseUp כפולים: '+triggerCount);
 if(getConfigParam_('גרסת מערכת')!==V56.VERSION)warnings.push('מזהה build בהגדרות אינו '+V56.VERSION);
 }catch(e){errors.push(String(e.message||e));}
 const result=healthResult_(errors,warnings,autoBalance);result.centralQa=central?central.counts:null;result.summary+='\n\nבקרה מרכזית: '+(central?central.counts.pass+'/'+central.counts.total+' תקין | '+central.counts.warn+' אזהרות | '+central.counts.block+' חסמים':'לא נקראה')+'\nתחזיות הן אומדן; אינן אימות יתרת בנק או נכסים.';return result;
}

function checkDuplicatesV5(){const sh=getSheet_('TRANSACTIONS');const lr=sh.getLastRow();if(lr<2)return{duplicates:0,items:[]};const vals=sh.getRange(2,1,lr-1,21).getValues();const seen=Object.create(null),dup=[];vals.forEach(function(r,i){const key=transactionKeyFromRow_(r);if(!key)return;if(seen[key]!==undefined)dup.push({key:key,rows:[seen[key]+2,i+2]});else seen[key]=i;});SpreadsheetApp.getUi().alert('בדיקת כפילויות',dup.length?'נמצאו '+dup.length+' כפילויות.':'לא נמצאו כפילויות.',SpreadsheetApp.getUi().ButtonSet.OK);return{duplicates:dup.length,items:dup};}
function scanVerificationStatusV5(){const sh=getSheet_('VERIFICATION');const lr=sh.getLastRow();const rows=lr>1?sh.getRange(2,1,lr-1,9).getDisplayValues():[];const result=summarizeVerification_(rows);SpreadsheetApp.getUi().alert('סריקת אימות','נושאים פעילים: '+result.active+' מתוך '+result.total,SpreadsheetApp.getUi().ButtonSet.OK);return result;}
function showSystemStatusV5(){const h=healthCheckV56_();const sync=getConfigParam_('תאריך רענון אחרון');const anchor=getConfigParam_('תאריך ושעת יתרת עו״ש');const text='Core build: '+String(getConfigParam_('גרסת מערכת')||'')+'\nRuntime: '+V56.RUNTIME_PROFILE+'\nסנכרון אחרון: '+formatDateTime_(sync)+'\nאימות עו״ש: '+formatDateTime_(anchor)+'\n\n'+h.summary;SpreadsheetApp.getUi().alert('סטטוס מערכת',text,SpreadsheetApp.getUi().ButtonSet.OK);return text;}
function openDashboardV5(){const ss=getSpreadsheet_(),sh=getSheet_('DASHBOARD');ss.setActiveSheet(sh);sh.getRange('A1').activate();}
function installRiseupSyncTriggerV5(){assertCoreBoundTarget_();deleteV5Triggers();ScriptApp.newTrigger('syncRiseUpV5').timeBased().everyHours(V56.SYNC_INTERVAL_HOURS).create();const count=getRiseupSyncTriggerCount_();if(count!==1)throw new Error('התקנת טריגר RiseUp לא הסתיימה במצב תקין; נמצאו '+count+' טריגרים');setConfigParam_('תדירות סנכרון RiseUp',V56.SYNC_INTERVAL_HOURS,'שעות','טריגר אוטומטי מאומת; syncRiseUpV5');getSpreadsheet_().toast('טריגר RiseUp הותקן: כל '+V56.SYNC_INTERVAL_HOURS+' שעות','רואה חשבון',5);return{intervalHours:V56.SYNC_INTERVAL_HOURS,triggerCount:count};}
function installHourlyTriggerV5(){return installRiseupSyncTriggerV5();}
function deleteV5Triggers(){assertCoreBoundTarget_();ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='syncRiseUpV5')ScriptApp.deleteTrigger(t);});}
function getRiseupSyncTriggerCount_(){if(typeof ScriptApp==='undefined'||!ScriptApp.getProjectTriggers)return-1;return ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction()==='syncRiseUpV5';}).length;}

function applyModelIntegrityFixes_(){validateModelLayout_();const goalRow=findGoalRow_(),config=getSheet_('CONFIG'),targetRow=findConfigRow_('יעד כרית ביטחון',false);const cell=config.getRange(targetRow,2),expected="='יעדים'!B"+goalRow;if(cell.getFormula()!==expected)cell.setFormula(expected); // Never rewrite legacy or rolling forecast formulas.
}

function ensureAutomaticBankBalanceFormula_(){const sh=getSheet_('CONFIG');const balanceRow=findConfigRow_('יתרת עו״ש נוכחית ידנית',false);const anchorRow=findConfigRow_('תאריך ושעת יתרת עו״ש',false);if(!balanceRow||!anchorRow)throw new Error('חסרים פרטי עוגן יתרת עו״ש בהגדרות');const row=findConfigRow_('יתרת עו״ש מחושבת אוטומטית',true);ensureGridSize_(sh,row,4);sh.getRange(row,1).setValue('יתרת עו״ש מחושבת אוטומטית');sh.getRange(row,2).setFormula(bankBalanceFormula_('B'+balanceRow,'B'+anchorRow));sh.getRange(row,2).setNumberFormat('#,##0.00 ₪');sh.getRange(row,3).setValue('₪');const note='אומדן: עוגן + תנועות בנק מיום שאחרי העוגן ועד היום, וכן תנועות ביום העוגן שנקלטו אחריו. firstSeenAt היסטורי אינו בהכרח אמין; נדרשת התאמה לבנק. עסקאות עתידיות אינן יתרה נוכחית.';sh.getRange(row,4).setValue(note);sh.getRange(row,2).setNote(note);}
function backfillFirstSeenAt_(){return{changed:0};}
function setupTransactionHeaders_(){const sh=getSheet_('TRANSACTIONS');ensureGridSize_(sh,1,V56.TRANSACTION_HEADERS.length);sh.getRange(1,1,1,V56.TRANSACTION_HEADERS.length).setValues([V56.TRANSACTION_HEADERS]);sh.setFrozenRows(1);}
function setupBudgetHeaders_(){const sh=getSheet_('BUDGET');ensureGridSize_(sh,1,V56.BUDGET_HEADERS.length);sh.getRange(1,1,1,V56.BUDGET_HEADERS.length).setValues([V56.BUDGET_HEADERS]);sh.setFrozenRows(1);}
function setupSyncLogHeaders_(){const sh=getSheet_('SYNC_LOG');const current=sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0];const out=current.filter(function(h,i){return h!==''||i<current.length-1;});V56.LOG_HEADERS.forEach(function(h){if(out.indexOf(h)===-1)out.push(h);});ensureGridSize_(sh,1,out.length);sh.getRange(1,1,1,out.length).setValues([out]);sh.setFrozenRows(1);}

function upsertTransactions_(transactions){const sh=getSheet_('TRANSACTIONS'),lr=sh.getLastRow(),width=V56.TRANSACTION_HEADERS.length;const existing=lr>1?sh.getRange(2,1,lr-1,width).getValues():[];const index=Object.create(null);existing.forEach(function(r,i){const key=transactionKeyFromRow_(r);if(key)index[key]=i;});let inserted=0,updated=0,unchanged=0,duplicates=0;const seenApi=Object.create(null),now=new Date(),output=existing.map(function(r){return r.slice();});transactions.forEach(function(tx){const row=normalizeTransaction_(tx,now),key=transactionKeyFromRow_(row);if(!key)return;if(seenApi[key]){duplicates++;return;}seenApi[key]=true;if(index[key]===undefined){row[20]=now;index[key]=output.length;output.push(row);inserted++;return;}const i=index[key],old=output[i];row[20]=old[20]||'';if(rowsEquivalent_(old,row,19))unchanged++;else{output[i]=row;updated++;}});if(output.length&&(inserted||updated)){ensureGridSize_(sh,output.length+1,width);sh.getRange(2,1,output.length,width).setValues(output);}return{inserted:inserted,updated:updated,unchanged:unchanged,duplicates:duplicates};}

function sortTransactionsChronologically_(){const sh=getSheet_('TRANSACTIONS'),lr=sh.getLastRow();if(lr<3)return;const width=Math.max(sh.getLastColumn(),22);ensureGridSize_(sh,lr,width);sh.getRange(2,1,lr-1,width).sort([{column:2,ascending:false},{column:21,ascending:false},{column:1,ascending:true}]);}
function transactionsAreChronologicallySorted_(){const sh=getSheet_('TRANSACTIONS'),lr=sh.getLastRow();if(lr<3)return true;const dates=sh.getRange(2,2,lr-1,1).getValues();let previous=Infinity;for(let i=0;i<dates.length;i++){const d=dates[i][0];if(!isValidDate_(d))continue;const t=d.getTime();if(t>previous)return false;previous=t;}return true;}

function normalizeTransaction_(tx,now){if(!tx||typeof tx!=='object'||Array.isArray(tx))throw new Error('עסקה אינה אובייקט תקין');const rawAmount=tx.amount??tx.transactionAmount,numericAmount=numberOrNaN_(rawAmount);if(!isFinite(numericAmount))throw new Error('סכום עסקה חסר או אינו מספר תקין');const amount=Math.abs(numericAmount),month=tx.cashflowDate||tx.cashflowMonth||tx.transactionBudgetDate||'';if(month&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('חודש תזרים אינו תקין');let direction='';if(typeof tx.isIncome==='boolean')direction=tx.isIncome?'הכנסה':'הוצאה';else{direction=tx.direction||'';if(direction==='expense')direction='הוצאה';if(direction==='income')direction='הכנסה';if(direction!=='הכנסה'&&direction!=='הוצאה')throw new Error('כיוון עסקה חסר או לא מוכר; נדרש isIncome או direction תקין');}const date=parseTransactionDate_(tx.transactionDate||tx.date||tx.actualDate);if(!isValidDate_(date))throw new Error('תאריך עסקה חסר או אינו תקין');const billingRaw=tx.billingDate||tx.chargeDate,billing=parseTransactionDate_(billingRaw);if(billingRaw&&!isValidDate_(billing))throw new Error('תאריך חיוב אינו תקין');return[tx.transactionId||tx.id||'',date,month,tx.businessName||tx.description||'',tx.categoryLabel||tx.category||'',amount,direction,tx.sourceType||tx.accountType||'',tx.source||'',tx.accountNickname||tx.accountName||'',tx.accountNumberHash||'',billing,!!tx.isInstallment,tx.installmentNumber||'',tx.totalNumberOfInstallments??tx.totalNumberOfPayments??tx.totalInstallments??'',!!tx.isPostponed,tx.commitmentId||'',tx.actualType||'',tx.categoryType||'',now,''];}
function transactionFingerprintFromRow_(r){if(!r||!r.slice(0,19).some(function(v){return v!==''&&v!==null&&v!==undefined;}))return'';function day(v){return isValidDate_(v)?Utilities.formatDate(v,V56.TIMEZONE,'yyyy-MM-dd'):String(v||'');}return JSON.stringify([day(r[1]),r[3]||'',r[5]??'',r[6]||'',r[7]||'',r[8]||'',r[10]||'',day(r[11]),r[13]??'',r[14]??'']);}
function rowsEquivalent_(a,b,compareCols){for(let i=0;i<compareCols;i++){const av=a[i]instanceof Date?a[i].getTime():String(a[i]??''),bv=b[i]instanceof Date?b[i].getTime():String(b[i]??'');if(av!==bv)return false;}return true;}

function prepareSyncBudget_(month,response){if(!response||typeof response!=='object'||Array.isArray(response))throw new Error('תגובת Budget אינה תקינה');if(response.budgetDate&&response.budgetDate!==month)throw new Error('חודש התקציב אינו תואם לבקשה');const envelopes=Array.isArray(response.envelopes)?response.envelopes:(Array.isArray(response.budget)?response.budget:null);if(!envelopes)throw new Error('תגובת Budget אינה מכילה מערך תקציב תקין; הנתונים הקיימים נשמרו');const raw=stableJson_({month:month,envelopes:envelopes}),hash=sha256_(raw),previous=String(getConfigParam_('cashflowHash אחרון')||'');const rows=envelopes.map(function(env){return[month,env.id||env.envelopeId||'',env.type||env.name||'',budgetAmount_(env.originalAmount??0),budgetAmount_(env.balancedAmount??env.amount??0),parseDateSafe_(env.balanceDate),parseDateSafe_(response.lastUpdatedAt||env.lastUpdatedAt),hash,JSON.stringify(env)];});return {hash:hash,rows:rows,unchanged:previous===hash};}
function syncBudget_(month,response,prepared,forceRewrite){const plan=prepared||prepareSyncBudget_(month,response);if(plan.unchanged&&!forceRewrite)return false;const hash=plan.hash,rows=plan.rows;const sh=getSheet_('BUDGET'),previousRows=Math.max(0,sh.getLastRow()-1);ensureGridSize_(sh,rows.length+1,V56.BUDGET_HEADERS.length);if(rows.length)sh.getRange(2,1,rows.length,V56.BUDGET_HEADERS.length).setValues(rows);if(previousRows>rows.length)sh.getRange(rows.length+2,1,previousRows-rows.length,V56.BUDGET_HEADERS.length).clearContent();setConfigParam_('cashflowHash אחרון',hash,'','SHA-256 של תגובת Budget האחרונה');return true;}

function riseupGet_(path,pat){let wait=V56.INITIAL_RETRY_MS;for(let attempt=1;attempt<=V56.MAX_RETRIES;attempt++){let res;try{res=UrlFetchApp.fetch(V56.API_BASE+path,{method:'get',headers:{Authorization:'Bearer '+pat,Accept:'application/json'},muteHttpExceptions:true});}catch(e){if(attempt===V56.MAX_RETRIES)throw new Error('תקלה ברשת בעת פנייה ל-RiseUp');Utilities.sleep(wait);wait*=2;continue;}const code=res.getResponseCode();const headers=res.getAllHeaders?res.getAllHeaders():{};if(code>=200&&code<300){let obj;try{obj=JSON.parse(res.getContentText());}catch(e){throw new Error('RiseUp החזיר JSON לא תקין');}if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new Error('RiseUp החזיר מבנה תגובה לא תקין');let tokenRef='';Object.keys(headers).forEach(function(k){if(k.toLowerCase()==='x-riseup-token-ref')tokenRef=String(headers[k]);});obj._meta=Object.assign({},obj._meta,{tokenRef:tokenRef});return obj;}if(code===401)throw new Error('RiseUp PAT פג/בוטל (401).');if(code===403)throw new Error('RiseUp PAT חסר הרשאה מתאימה (403).');if(code===429){const retryAfter=riseupRetryAfterSeconds_(headers);throw new Error('RiseUp rate limit (429). הסנכרון נעצר ללא retry אוטומטי'+(retryAfter>0?'; ניתן לנסות שוב בעוד '+retryAfter+' שניות.':'.'));}if(code>=500){if(attempt<V56.MAX_RETRIES){Utilities.sleep(wait);wait*=2;}continue;}throw new Error('RiseUp API החזיר HTTP '+code);}throw new Error('RiseUp API לא הגיב לאחר מספר ניסיונות.');}
function riseupRetryAfterSeconds_(headers){if(!headers||typeof headers!=='object')return 0;let value='';Object.keys(headers).some(function(k){if(k.toLowerCase()==='retry-after'){value=String(headers[k]||'').trim();return true;}return false;});if(!value)return 0;const seconds=Number(value);if(isFinite(seconds)&&seconds>0)return Math.ceil(seconds);const dateMs=Date.parse(value);if(isFinite(dateMs))return Math.max(1,Math.ceil((dateMs-Date.now())/1000));return 0;}
function getSyncMonths_(){return syncMonthsAt_(new Date(),V56.SAFETY_MONTHS);}

function refreshDuplicateFormulas_(){const sh=getSheet_('TRANSACTIONS'),lr=sh.getLastRow(),width=Math.max(22,sh.getLastColumn());ensureGridSize_(sh,Math.max(lr,2),width);const headers=sh.getRange(1,1,1,width).getDisplayValues()[0];let col=headers.indexOf('סטטוס כפילות')+1;if(!col){col=headers[21]?width+1:22;ensureGridSize_(sh,Math.max(lr,2),col);sh.getRange(1,col).setValue('סטטוס כפילות');}if(lr<2)return;const rows=sh.getRange(2,1,lr-1,21).getValues(),counts=Object.create(null);rows.forEach(function(r){const k=transactionKeyFromRow_(r);if(k)counts[k]=(counts[k]||0)+1;});const out=rows.map(function(r){const k=transactionKeyFromRow_(r);return[!k?'':counts[k]>1?'⚠️ כפילות':'ייחודי'];});sh.getRange(2,col,out.length,1).setValues(out);}

function findFormulaErrors_(){const bad=[],keys=['CASHFLOW','ROLLING_FORECAST','ROLLING_PLAN','ROLLING_WEALTH','CENTRAL_QA','FRESHNESS','FIXED_CREDIT_MAPPING','OVERDUE_EVENTS','TARGET_BUDGET','BUDGET','MONTHLY_BUDGET','PLANNED_CASHFLOW','CONFIG','GOALS','CREDIT_CARDS'];keys.forEach(function(key){const sh=getSheet_(key),lr=sh.getLastRow(),lc=sh.getLastColumn();if(!lr||!lc)return;const vals=sh.getRange(1,1,lr,lc).getDisplayValues();for(let r=0;r<vals.length;r++)for(let c=0;c<vals[r].length;c++){if(/^#(?:REF!|VALUE!|N\/A|DIV\/0!|NAME\?|NUM!|ERROR!|NULL!|SPILL!|CALC!)$/.test(vals[r][c]))bad.push(sh.getName()+'!'+columnToLetter_(c+1)+(r+1));}});return bad;}

function validateRequiredSheets_(){const ss=getSpreadsheet_(),optional=['DASHBOARD','ANNUAL_CASHFLOW','FIVE_YEAR_PLAN','ALERTS','AUTOMATION_LOG'],missing=[];Object.keys(V56.SHEET_NAMES).forEach(function(k){if(optional.indexOf(k)===-1&&!ss.getSheetByName(V56.SHEET_NAMES[k]))missing.push(V56.SHEET_NAMES[k]);});if(missing.length)throw new Error('חסרים גיליונות: '+missing.join(', '));}

function formatSystemSheetsRTL_(){getSpreadsheet_().getSheets().forEach(function(sh){sh.setRightToLeft(true);const lr=sh.getLastRow(),lc=sh.getLastColumn();if(lr&&lc)sh.getRange(1,1,lr,lc).setHorizontalAlignment('right');});}
function setConfigParam_(name,value,unit,note){const sh=getSheet_('CONFIG'),row=findConfigRow_(name,true);ensureGridSize_(sh,row,4);sh.getRange(row,1,1,4).setValues([[name,value,unit||'',note||'']]);}
function getConfigParam_(name){const sh=getSheet_('CONFIG'),row=findConfigRow_(name,false);return row?sh.getRange(row,2).getValue():'';}
function findConfigRow_(name,create){const sh=getSheet_('CONFIG'),lr=Math.max(sh.getLastRow(),1),vals=sh.getRange(1,1,lr,1).getDisplayValues();for(let i=0;i<vals.length;i++)if(vals[i][0]===name)return i+1;if(!create)return 0;return lr+1;}
function getAutomaticBankBalance_(){const v=getConfigParam_('יתרת עו״ש מחושבת אוטומטית');return v===''?'':Number(v);}
function getLastNumericValue_(sheet,col,startRow){const lr=sheet.getLastRow();if(lr<startRow)return NaN;const rows=sheet.getRange(startRow,col,lr-startRow+1,1).getValues();for(let i=rows.length-1;i>=0;i--){const n=numberOrNaN_(rows[i][0]);if(isFinite(n))return n;}return NaN;}
function getSheet_(key){const name=V56.SHEET_NAMES[key]||key,sh=getSpreadsheet_().getSheetByName(name);if(!sh)throw new Error('לא נמצא גיליון: '+name);return sh;}
/** CORE target guard. Never open or mutate another workbook from a mismatched project. */
function assertCoreBoundTarget_(){
 const expected='1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY';
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core'||V56.SPREADSHEET_ID!==expected)throw Error('CORE_CONFIG_TARGET_MISMATCH');
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss||ss.getId()!==expected)throw Error('CORE_BOUND_TARGET_MISMATCH');
 return ss;
}
function getSpreadsheet_(){return assertCoreBoundTarget_();}

function logSync_(x){const sh=getSheet_('SYNC_LOG');setupSyncLogHeaders_();const values=[x.time||new Date(),x.action||'',x.status||'',x.records||0,x.message||'',x.cashflowHash||getConfigParam_('cashflowHash אחרון')||'',x.riseupLastUpdatedAt||'',x.syncState||'',x.tokenRef||'',x.durationMs||'',x.inserted||0,x.updated||0,x.duplicates||0,x.balanceBefore??'',x.balanceAfter??'',x.health||''];const headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];ensureGridSize_(sh,sh.getLastRow()+1,headers.length);sh.appendRow(headers.map(function(h){const i=V56.LOG_HEADERS.indexOf(h);return i<0?'':values[i];}));}
function showSyncToast_(m,h){getSpreadsheet_().toast('חדשות '+m.inserted+' | עודכנו '+m.updated+' | עו״ש '+formatMoney_(m.balanceAfter)+'\n'+(h.status==='SUCCESS'?'🟢 תקין':h.ok?'🟡 אזהרות':'🔴 דורש בדיקה'),'RiseUp Sync '+V56.VERSION,8);}
function sha256_(text){const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8);return bytes.map(function(b){const v=(b<0?b+256:b).toString(16);return v.length===1?'0'+v:v;}).join('');}
function parseDateSafe_(v){if(v===''||v===null||v===undefined)return'';if(v instanceof Date)return isValidDate_(v)?v:'';if(typeof v!=='string')return'';const d=new Date(v);return isValidDate_(d)?d:'';}
function formatMonth_(d){return Utilities.formatDate(d,V56.TIMEZONE,'yyyy-MM');}
function formatDateTime_(d){return isValidDate_(d)?Utilities.formatDate(d,V56.TIMEZONE,'dd/MM/yyyy HH:mm'):'לא ידוע';}
function formatMoney_(n){return isFinite(numberOrNaN_(n))?Number(n).toLocaleString('he-IL',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₪':'לא זמין';}
function columnToLetter_(n){let s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26);}return s;}

function bankBalanceFormula_(balance,anchor){function sum(direction,sameDay){const base="SUMIFS('תנועות'!F2:F,'תנועות'!H2:H,\"checkingAccount\",'תנועות'!G2:G,\""+direction+'\",';const dates=sameDay?"'תנועות'!B2:B,\">=\"&INT("+anchor+"),'תנועות'!B2:B,\"<\"&INT("+anchor+")+1,'תנועות'!U2:U,\">\"&"+anchor+",":"'תנועות'!B2:B,\">=\"&INT("+anchor+")+1,";return base+dates+"'תנועות'!B2:B,\"<\"&TODAY()+1)";}return '=IF(OR(NOT(ISNUMBER('+balance+')),NOT(ISNUMBER('+anchor+'))),"",'+balance+'+'+sum('הכנסה',false)+'-'+sum('הוצאה',false)+'+'+sum('הכנסה',true)+'-'+sum('הוצאה',true)+')';}
function transactionKeyFromRow_(r){const id=String(r[0]??'').trim();return id?'id:'+id:(transactionFingerprintFromRow_(r)?'fp:'+transactionFingerprintFromRow_(r):'');}
function summarizeVerification_(rows){let active=0,total=0;rows.forEach(function(r){if(!r[0])return;total++;const lifecycle=String(r[8]||'').trim();if(/נסגר|הוחלף|לא פעיל/.test(lifecycle))return;if(lifecycle){if(/פעיל|דורש רענון/.test(lifecycle))active++;return;}const status=String(r[5]||'');if(!/לא פעיל|נסגר|הוחלף/.test(status)&&/פעיל|דורש|פער|חסר|לא אומת|חלקית/.test(status))active++;});return{active:active,total:total};}
function syncMonthsAt_(now,count){const current=formatMonth_(now).split('-').map(Number),out=[];for(let i=0;i<count;i++){const index=current[0]*12+current[1]-1-i;out.push(Math.floor(index/12)+'-'+String(index%12+1).padStart(2,'0'));}return out;}
function parseTransactionDate_(v){if(v instanceof Date)return isValidDate_(v)?v:'';if(!v||typeof v!=='string')return'';if(!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v))return'';const day=v.slice(0,10);try{const d=Utilities.parseDate(day,V56.TIMEZONE,'yyyy-MM-dd');return Utilities.formatDate(d,V56.TIMEZONE,'yyyy-MM-dd')===day?d:'';}catch(e){return'';}}
function isValidDate_(v){return v instanceof Date&&isFinite(v.getTime());}
function numberOrNaN_(value){if((typeof value!=='number'&&typeof value!=='string')||(typeof value==='string'&&value.trim()===''))return NaN;return Number(value);}
function requireTransactions_(response){if(!response||!Array.isArray(response.transactions))throw new Error('תגובת Transactions אינה תקינה; הסנכרון הופסק');return response.transactions;}
function withCashflowMonth_(transactions,month){return transactions.map(function(tx){if(!tx||typeof tx!=='object'||Array.isArray(tx))throw new Error('עסקה אינה אובייקט תקין');return Object.assign({},tx,{cashflowMonth:tx.cashflowDate||tx.cashflowMonth||tx.transactionBudgetDate||month});});}
function budgetAmount_(v){const n=numberOrNaN_(v);if(!isFinite(n))throw new Error('סכום תקציב אינו תקין; הנתונים הקיימים נשמרו');return n;}
function stableJson_(value){if(Array.isArray(value))return'['+value.map(stableJson_).join(',')+']';if(value&&typeof value==='object')return'{'+Object.keys(value).sort().filter(function(k){return value[k]!==undefined;}).map(function(k){return JSON.stringify(k)+':'+stableJson_(value[k]);}).join(',')+'}';return JSON.stringify(value);}
function ensureGridSize_(sh,rows,cols){if(sh.getMaxRows()<rows)sh.insertRowsAfter(sh.getMaxRows(),rows-sh.getMaxRows());if(sh.getMaxColumns()<cols)sh.insertColumnsAfter(sh.getMaxColumns(),cols-sh.getMaxColumns());}

function validateSyncSchema_(){[['TRANSACTIONS',V56.TRANSACTION_HEADERS],['BUDGET',V56.BUDGET_HEADERS]].forEach(function(pair){const sh=getSheet_(pair[0]),actual=sh.getRange(1,1,1,Math.min(sh.getMaxColumns(),pair[1].length)).getDisplayValues()[0];pair[1].forEach(function(h,i){if(actual[i]!==h&&!(sh.getLastRow()<=1&&!actual[i]))throw new Error('מבנה עמודות לא תואם: '+sh.getName()+'!'+columnToLetter_(i+1)+'1; צפוי '+h);});});}
function validateModelLayout_(){const checks=[['ROLLING_FORECAST','A3','תחילת אופק'],['ROLLING_FORECAST','A5','יתרת פתיחה חזויה'],['ROLLING_FORECAST','I15','סגירה'],['ROLLING_PLAN','A3','תחילת אופק'],['ROLLING_WEALTH','A3','תחילת אופק'],['CENTRAL_QA','A4','בדיקה'],['CENTRAL_QA','E4','מצב']];checks.forEach(function(x){if(String(getSheet_(x[0]).getRange(x[1]).getValue()).trim()!==x[2])throw new Error('מבנה המודל השתנה: '+x[0]+'!'+x[1]);});['יתרת עו״ש נוכחית ידנית','תאריך ושעת יתרת עו״ש','יעד כרית ביטחון','חודש ניתוח'].forEach(function(name){if(!findConfigRow_(name,false))throw new Error('חסרה הגדרה: '+name);});const row=findGoalRow_();if(!(numberOrNaN_(getSheet_('GOALS').getRange(row,2).getValue())>0))throw new Error('יעד כרית הביטחון אינו תקין');}

function findGoalRow_(){const sh=getSheet_('GOALS'),rows=sh.getRange(1,1,Math.max(1,sh.getLastRow()),1).getDisplayValues(),matches=[];rows.forEach(function(r,i){if(r[0]==='כרית ביטחון / חיסכון ראשון')matches.push(i+1);});if(matches.length!==1)throw new Error('נדרש יעד כרית ביטחון יחיד בשם כרית ביטחון / חיסכון ראשון');return matches[0];}
function endOfMonthFormula_(){return '=IFERROR(INDEX(FILTER(\'תזרים\'!G2:G,\'תזרים\'!A2:A=EOMONTH(\'תזרים\'!A2,0),ISNUMBER(\'תזרים\'!G2:G)),1),"")';}
function safeLogSync_(x){try{logSync_(x);}catch(e){console.error('כתיבת יומן סנכרון נכשלה; השגיאה המקורית נשמרת');}}
function healthResult_(errors,warnings,balance){const status=errors.length?'ERROR':warnings.length?'WARNING':'SUCCESS';let summary=(errors.length?'🔴 נמצאו תקלות':warnings.length?'🟡 הבדיקות הסתיימו עם אזהרות':'🟢 הבדיקות תקינות')+'\n\nיתרת עו״ש מחושבת: '+formatMoney_(balance);if(errors.length)summary+='\n\nתקלות:\n• '+errors.join('\n• ');if(warnings.length)summary+='\n\nאזהרות:\n• '+warnings.join('\n• ');return{ok:errors.length===0,status:status,errors:errors,warnings:warnings,summary:summary};}
function dayKey_(d){return isValidDate_(d)?Utilities.formatDate(d,V56.TIMEZONE,'yyyy-MM-dd'):'';}
function addDaysKey_(key,days){return new Date(Date.parse(key+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);}
function endOfCashflow_(rows){if(!rows.length||!isValidDate_(rows[0][0]))return{value:NaN,day:''};const month=dayKey_(rows[0][0]).slice(0,7),parts=month.split('-').map(Number),last=new Date(Date.UTC(parts[0],parts[1],0)).toISOString().slice(0,10),row=rows.find(function(r){return dayKey_(r[0])===last;});return{value:row?numberOrNaN_(row[6]):NaN,day:last};}
function forecastWindow_(cashRows,annualRows,now){const map=Object.create(null);function add(rows,col){rows.forEach(function(r){if(!isValidDate_(r[0]))return;const k=dayKey_(r[0]);if(Object.prototype.hasOwnProperty.call(map,k))throw new Error('כפל תאריך בתחזית: '+k);const v=numberOrNaN_(r[col]);if(!isFinite(v))throw new Error('יתרה חסרה בתאריך '+k);map[k]=v;});}add(cashRows,6);add(annualRows,8);const values=[];let minimum=Infinity,minimumDate='';for(let i=0;i<30;i++){const key=addDaysKey_(dayKey_(now),i);if(Object.prototype.hasOwnProperty.call(map,key)){const value=map[key];values.push(value);if(value<minimum){minimum=value;minimumDate=key;}}}return{covered:values.length,minimum:values.length===30?minimum:NaN,minimumDate:values.length===30?minimumDate:'',values:values};}

function getForecast30DayMetrics_(){const cash=getSheet_('CASHFLOW').getRange('A2:G32').getValues(),rolling=getSheet_('ROLLING_FORECAST').getRange('A16:I381').getValues();return forecastWindow_(cash,rolling,new Date());}
function evaluateCentralQa_(gate,gateFormula,rows,formulas){
 const errors=[],warnings=[],seen=Object.create(null),counts={pass:0,warn:0,block:0,total:V56.QA_CHECK_COUNT};
 if(!gateFormula||!String(gateFormula).startsWith('='))errors.push('נוסחת שער בקרת תקינות חסרה');
 if(rows.length!==counts.total||formulas.length!==counts.total)errors.push('מספר שורות בקרה אינו '+counts.total);
 rows.forEach(function(r,i){const name=String(r[0]||'').trim(),state=String(r[4]||'').trim();if(!name||seen[name])errors.push('שם בקרה חסר או כפול בשורה '+(i+5));seen[name]=true;if(!formulas[i]||!String(formulas[i][4]||'').startsWith('='))errors.push('נוסחת מצב בקרה חסרה בשורה '+(i+5));if(state==='תקין')counts.pass++;else if(state==='אזהרה'){counts.warn++;warnings.push(name);}else if(state==='חסם'){counts.block++;errors.push(name);}else errors.push('מצב בקרה לא מוכר בשורה '+(i+5));});
 const expected=counts.block||counts.pass+counts.warn+counts.block!==counts.total?'עצור — אין להציג תחזית כמאומתת':counts.warn?'דורש בדיקה':'תקין';
 if(gate!==expected)errors.push('סתירה בין שער הבקרה לבין תוצאות השורות');
 if(expected.startsWith('עצור')&&!errors.length)errors.push('שער בקרת תקינות חסום');
 return{counts:counts,gate:gate,errors:errors,warnings:warnings};
}
function readCentralQa_(allowPendingSync){const sh=getSheet_('CENTRAL_QA'),range=sh.getRange('A5:F63'),q=readSyncQaLayout_(),state=String(q.state.getValue()),base=String(q.base.getValue()),gate=String(q.gate.getValue());const result=evaluateCentralQa_(base,q.base.getFormula(),range.getValues(),range.getFormulas());result.gate=gate;result.recoveryState=state;if(gate!==syncQaExpected_(state,base))result.errors.push('SYNC_QA_PUBLIC_GATE_MISMATCH');if(state!=='READY'&&!(allowPendingSync===true&&state==='PENDING'&&readSyncRecovery_()))result.errors.push('SYNC_QA_RECOVERY_BLOCKED');return result;}
function readRollingModelStatus_(){const a=getSheet_('ROLLING_FORECAST'),p=getSheet_('ROLLING_PLAN'),w=getSheet_('ROLLING_WEALTH');return{annual:{start:a.getRange('B3').getValue(),end:a.getRange('B4').getValue(),assumptions:a.getRange('B12').getValue(),status:a.getRange('N27').getValue()},plan:{assumptions:p.getRange('B9').getValue(),status:p.getRange('O21').getValue()},wealth:{reconciliation:w.getRange('B20').getValue(),status:w.getRange('I25').getValue()},verified:false};}

function getBudgetMetricsV510_(){
  const month=String(getConfigParam_('חודש ניתוח')||'').trim();if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('חודש ניתוח אינו תקין: '+month);
  const tx=getSheet_('TRANSACTIONS'),txRows=tx.getLastRow()>1?tx.getRange(2,1,tx.getLastRow()-1,21).getValues():[];
  let actualIncome=0,actualExpenses=0,actualFixed=0,actualVariable=0;
  txRows.forEach(function(r){if(String(r[2]||'')!==month)return;const amount=numberOrNaN_(r[5]);if(!isFinite(amount))return;const direction=String(r[6]||''),actualType=String(r[17]||'');if(direction==='הכנסה')actualIncome+=Number(amount);if(direction==='הוצאה'){actualExpenses+=Number(amount);if(actualType==='fixed')actualFixed+=Number(amount);if(actualType==='variable')actualVariable+=Number(amount);}});
  const budgetSheet=getSheet_('BUDGET'),budgetRows=budgetSheet.getLastRow()>1?budgetSheet.getRange(2,1,budgetSheet.getLastRow()-1,V56.BUDGET_HEADERS.length).getValues():[];
  let variableBudget=0,fixedBudget=0;
  budgetRows.forEach(function(r){if(String(r[0]||'')!==month)return;const amount=numberOrNaN_(r[3]);if(!isFinite(amount)||amount<=0)return;const type=String(r[2]||'');if(type==='trackingCategory')variableBudget+=Number(amount);if(type==='fixed')fixedBudget+=Number(amount);});
  const base=getSheet_('ROLLING_FORECAST').getRange('B6:B8').getValues(),salary=numberOrNaN_(base[0][0]),benefit=numberOrNaN_(base[1][0]),baseExpenses=numberOrNaN_(base[2][0]);
  const plannedIncome=isFinite(salary)&&isFinite(benefit)?salary+benefit:NaN,plannedBalance=isFinite(plannedIncome)&&isFinite(baseExpenses)?plannedIncome-baseExpenses:NaN,actualBalance=actualIncome-actualExpenses,variableRemaining=variableBudget-actualVariable;
  const status=!budgetRows.some(function(r){return String(r[0]||'')===month;})?'אין נתוני תקציב לחודש הניתוח':variableRemaining<0?'🔴 חריגה של '+Math.round(Math.abs(variableRemaining)).toLocaleString('he-IL')+' ₪ ממסגרת המשתנות':actualBalance<0?'🟡 המשתנות בתוך המסגרת, אבל המאזן החודשי עדיין שלילי':'🟢 התקציב החודשי בשליטה כרגע';
  return{month:month,actualIncome:actualIncome,actualExpenses:actualExpenses,actualFixed:actualFixed,actualVariable:actualVariable,variableBudget:variableBudget,variableRemaining:variableRemaining,fixedBudget:fixedBudget,actualBalance:actualBalance,plannedIncome:plannedIncome,plannedExpenses:baseExpenses,plannedBalance:plannedBalance,status:status};
}

function getCreditMetricsV510_(){const sh=getSheet_('CREDIT_CARDS'),rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,9).getValues():[];let chargeSum=0,limitSum=0,maxRatio=-Infinity,maxCard='לא זמין',eligibleCount=0;rows.forEach(function(r){const id=String(r[0]||'').trim(),name=String(r[2]||'').trim(),charge=numberOrNaN_(r[4]),limit=numberOrNaN_(r[6]),ratio=numberOrNaN_(r[7]),status=String(r[8]||'');if(!id||!(limit>0)||!isFinite(ratio)||/זהות.*אימות/.test(status))return;eligibleCount++;if(isFinite(charge)){chargeSum+=Number(charge);limitSum+=Number(limit);}if(Number(ratio)>maxRatio){maxRatio=Number(ratio);maxCard=name||id;}});const target=numberOrNaN_(getConfigParam_('יעד ניצול אשראי'));return{eligibleCards:eligibleCount,aggregateUtilizationPct:limitSum>0?chargeSum/limitSum*100:NaN,maxUtilizationPct:isFinite(maxRatio)?maxRatio*100:NaN,maxCardName:maxCard,targetUtilizationPct:isFinite(target)?target*100:NaN};}
function getSafetyBufferMetricsV510_(){const row=findGoalRow_(),sh=getSheet_('GOALS'),target=numberOrNaN_(sh.getRange(row,2).getValue()),current=numberOrNaN_(sh.getRange(row,3).getValue());return{target:target,current:current,gap:isFinite(target)&&isFinite(current)?Math.max(0,target-current):NaN};}

function getFinancialSnapshotV510_(){const cashRows=getSheet_('CASHFLOW').getRange('A2:G32').getValues(),annualRows=getSheet_('ROLLING_FORECAST').getRange('A16:I381').getValues(),now=new Date();const forecast=forecastWindow_(cashRows,annualRows,now),end=endOfCashflow_(cashRows),currentBalance=numberOrNaN_(getConfigParam_('יתרת עו״ש מחושבת אוטומטית')),checkingFrame=numberOrNaN_(getConfigParam_('מסגרת עו״ש מאומתת'));let breachDate='',breachAmount=NaN;if(isFinite(checkingFrame)&&checkingFrame>0&&forecast.covered===30){for(let i=0;i<forecast.values.length;i++){if(forecast.values[i]<-checkingFrame){breachDate=addDaysKey_(dayKey_(now),i);breachAmount=forecast.values[i];break;}}}return{version:V56.VERSION,runtimeProfile:V56.RUNTIME_PROFILE,calculatedAt:now,currentBalance:currentBalance,monthEnd:end.value,monthEndDate:end.day,low30:forecast.minimum,low30Date:forecast.minimumDate,coveredDays:forecast.covered,checkingFrame:checkingFrame,remainingFrameAtLow:isFinite(checkingFrame)&&checkingFrame>0&&isFinite(forecast.minimum)?checkingFrame+forecast.minimum:NaN,breachDate:breachDate,breachAmount:breachAmount,lastSync:getConfigParam_('תאריך רענון אחרון'),bankVerifiedAt:getConfigParam_('תאריך ושעת יתרת עו״ש'),budget:getBudgetMetricsV510_(),credit:getCreditMetricsV510_(),safetyBuffer:getSafetyBufferMetricsV510_(),models:readRollingModelStatus_(),centralGate:getSheet_('CENTRAL_QA').getRange('B2').getValue(),forecastVerified:false};}

function getFinancialSnapshotV58_(){return getFinancialSnapshotV510_();}

function refreshBudgetViewKpisV510_(optionalSnapshot){const s=optionalSnapshot||getFinancialSnapshotV510_(),b=s.budget,sh=getSheet_('MONTHLY_BUDGET');[['A5',b.actualIncome],['C5',b.actualExpenses],['E5',b.variableBudget],['G5',b.variableRemaining],['A8',b.actualFixed],['C8',b.actualVariable],['E8',b.fixedBudget],['G8',b.actualBalance]].forEach(function(x){sh.getRange(x[0]).setValue(x[1]).setNumberFormat('#,##0.00 ₪').setNote('KPI מחושב ב-Core '+V56.VERSION+' | חודש '+b.month);});sh.getRange('A9').setValue(b.status).setNote('סטטוס מחושב ב-Core '+V56.VERSION);return b;}
function refreshFinancialViewsV510_(){const snapshot=getFinancialSnapshotV510_();refreshBudgetViewKpisV510_(snapshot);
 // Only refresh an already-installed matching beta dashboard; never rebuild it in a sync.
 if(getConfigParam_('גרסת דשבורד')===V56.DASHBOARD_VERSION){
  if(typeof refreshDashboardForecastKpiV56!=='function')throw Error('BETA_DASHBOARD_SOURCE_MISSING');
  const dash=getSheet_('DASHBOARD');
  if(dash.getRange('Y19').getValue()!=='שפל 30 יום — דינמי')throw Error('BETA_DASHBOARD_LAYOUT_MISMATCH');
  refreshDashboardForecastKpiV56(dash,snapshot);
 }
 return snapshot;}

function coreKpiSameV510_(actual,expected){if(isFinite(numberOrNaN_(actual))&&isFinite(numberOrNaN_(expected)))return Math.abs(Number(actual)-Number(expected))<=0.01;return String(actual??'')===String(expected??'');}
function validateCoreKpiViewParityV510_(snapshot,errors){const b=snapshot.budget,sh=getSheet_('MONTHLY_BUDGET'),budgetChecks=[['A5',b.actualIncome],['C5',b.actualExpenses],['E5',b.variableBudget],['G5',b.variableRemaining],['A8',b.actualFixed],['C8',b.actualVariable],['E8',b.fixedBudget],['G8',b.actualBalance],['A9',b.status]];budgetChecks.forEach(function(x){const cell=sh.getRange(x[0]);if(!coreKpiSameV510_(cell.getValue(),x[1]))errors.push('תקציב חודשי אינו תואם Core: '+x[0]);if(cell.getFormula())errors.push('תקציב חודשי עדיין מחשב KPI בעצמו: '+x[0]);});}

function runPlannedReconciliationV59(){const r=getPlannedReconciliationV59_();const text='זכאים לבדיקה: '+r.eligible+'\nהתאמות בטוחות: '+r.matched+'\nלבדיקה ידנית: '+r.review+'\nללא התאמה: '+r.unmatched+'\nפערים מול נוסחאות K–M: '+r.formulaDisagreements;SpreadsheetApp.getUi().alert('התאמת תזרים מתוכנן — Core '+V56.VERSION,text,SpreadsheetApp.getUi().ButtonSet.OK);return r;}
function getPlannedReconciliationV59_(){const planned=getSheet_('PLANNED_CASHFLOW'),txSheet=getSheet_('TRANSACTIONS'),plannedValues=planned.getDataRange().getValues(),txValues=txSheet.getDataRange().getValues();if(plannedValues.length<2||txValues.length<2)return{version:V56.VERSION,eligible:0,matched:0,review:0,unmatched:0,formulaDisagreements:0,rows:[]};const headers=headerMapV59_(txValues[0]);['transactionDate','businessName','amount','direction','sourceType'].forEach(function(h){if(headers[h]==null)throw new Error('חסרה עמודה בתנועות: '+h);});const txs=[];for(let i=1;i<txValues.length;i++){const row=txValues[i];if(String(row[headers.sourceType]||'').trim()!=='checkingAccount')continue;const date=plannedReconciliationDateV59_(row[headers.transactionDate]),amount=numberOrNaN_(row[headers.amount]);if(!date||!isFinite(amount))continue;txs.push({row:i+1,date:date,amount:Math.abs(amount),direction:String(row[headers.direction]||'').trim(),business:String(row[headers.businessName]||'').trim()});}let eligible=0,matched=0,review=0,unmatched=0,formulaDisagreements=0;const rows=[];for(let r=1;r<plannedValues.length;r++){const row=plannedValues[r],date=plannedReconciliationDateV59_(row[0]),type=String(row[1]||'').trim(),description=String(row[2]||'').trim(),amount=Math.abs(numberOrNaN_(row[3])),frequency=String(row[5]||'').trim(),paymentMethod=String(row[6]||'').trim(),included=row[8]===true,status=String(row[11]||'').trim(),formulaMatchCount=numberOrNaN_(row[10]);if(!date||!isFinite(amount)||amount<=0||!included||frequency==='חודשי'||type==='העברה פנימית'||/מזומן/.test(paymentMethod)||plannedReconciliationFinalStatusV59_(status)||['הוצאה','הכנסה','זיכוי'].indexOf(type)===-1)continue;eligible++;const expectedDirection=type==='הוצאה'?'הוצאה':'הכנסה',candidates=txs.filter(function(tx){return tx.direction===expectedDirection&&Math.abs(tx.amount-amount)<=V56.RECONCILIATION_AMOUNT_TOLERANCE&&Math.abs(plannedReconciliationDaysV59_(date,tx.date))<=V56.RECONCILIATION_WINDOW_DAYS;});const scored=candidates.map(function(tx){const exactDate=plannedReconciliationDaysV59_(date,tx.date)===0?2:0;return{tx:tx,score:exactDate+plannedReconciliationTextScoreV59_(description,tx.business)};}).sort(function(a,b){return b.score-a.score;});const best=scored[0],uniqueBest=!!best&&(scored.length===1||best.score>scored[1].score),highConfidence=!!best&&uniqueBest&&(best.score>=2||(candidates.length===1&&plannedReconciliationDaysV59_(date,best.tx.date)===0));if(highConfidence)matched++;else if(candidates.length)review++;else unmatched++;const formulaCount=isFinite(formulaMatchCount)?formulaMatchCount:0;if(formulaCount!==candidates.length)formulaDisagreements++;rows.push({row:r+1,date:dayKey_(date),type:type,description:description,amount:amount,status:status,candidates:candidates.length,highConfidence:highConfidence,formulaMatchCount:formulaCount,best:best?{row:best.tx.row,date:dayKey_(best.tx.date),amount:best.tx.amount,business:best.tx.business,score:best.score}:null});}return{version:V56.VERSION,eligible:eligible,matched:matched,review:review,unmatched:unmatched,formulaDisagreements:formulaDisagreements,rows:rows};}
function plannedReconciliationFinalStatusV59_(status){const s=String(status||'').trim();return /^(?:✅\s*)?(?:בוצע\s*—\s*מאומת אוטומטית|בוצע ידנית|מאומת ידנית|נסגר|בוטל)$/.test(s);}
function plannedReconciliationDateV59_(value){if(isValidDate_(value))return new Date(value.getFullYear(),value.getMonth(),value.getDate());if(value==null||value==='')return null;const s=String(value).trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(Number(m[3]),Number(m[2])-1,Number(m[1]));m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));return null;}
function plannedReconciliationDaysV59_(a,b){return Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate()).getTime()-new Date(a.getFullYear(),a.getMonth(),a.getDate()).getTime())/86400000);}
function plannedReconciliationTextScoreV59_(a,b){const stop={'של':1,'את':1,'עם':1,'עבור':1,'בעמ':1,'בע׳מ':1,'בעמ״':1};const ta=plannedReconciliationNormalizeV59_(a).split(' ').filter(function(t){return t.length>2&&!stop[t];}),tb=plannedReconciliationNormalizeV59_(b).split(' ').filter(function(t){return t.length>2&&!stop[t];});let score=0;ta.forEach(function(t){if(tb.indexOf(t)!==-1)score++;});return score;}
function plannedReconciliationNormalizeV59_(value){return String(value||'').toLowerCase().replace(/["'׳״.,()\[\]{}:;\-–—_/\\]/g,' ').replace(/\s+/g,' ').trim();}
function headerMapV59_(headers){const map={};headers.forEach(function(h,i){map[String(h||'').trim()]=i;});return map;}
function auditTransactions_(rows){const result={duplicates:0,invalid:0,missingMonth:0,legacySeen:0,ccTotal:0,ccIncome:0,noId:0},seen=Object.create(null),validDirections=['הכנסה','הוצאה','העברה פנימית'];rows.forEach(function(r){const key=transactionKeyFromRow_(r);if(!key)return;if(seen[key])result.duplicates++;seen[key]=true;if(!String(r[0]||'').trim())result.noId++;if(!isValidDate_(r[1])||!isFinite(numberOrNaN_(r[5]))||Number(r[5])<0||validDirections.indexOf(String(r[6]||'').trim())===-1)result.invalid++;if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(r[2]||'')))result.missingMonth++;if(!isValidDate_(r[20])||(isValidDate_(r[1])&&dayKey_(r[20])===dayKey_(r[1])))result.legacySeen++;if(r[7]==='creditCard'){result.ccTotal++;if(r[6]==='הכנסה')result.ccIncome++;}});return result;}

/** DEV candidate: detect scoped formula changes; never restore or overwrite formulas automatically. */
function captureSyncFormulaGuard_(sheetReader) {
  const read=sheetReader||function(key,a1){return getSheet_(key).getRange(a1).getFormulas();};
  const result={};
  function add(key,range,firstRow,firstCol,rows,cols){
    const grid=read(key,range);
    rows.forEach(function(row){cols.forEach(function(col){
      const line=grid[row-firstRow],formula=line&&line[col-firstCol];
      if(typeof formula!=='string')throw new Error('קריאת נוסחאות לא מלאה: '+key+' R'+row+'C'+col);
      result[key+'!R'+row+'C'+col]=formula;
    });});
  }
  const sequence=function(a,b){return Array.from({length:b-a+1},function(_,i){return i+a;});};
  add('PLANNED_CASHFLOW','K4:N20',4,11,[4,5,7,16,17,20],[11,12,13,14]);
  add('CASHFLOW','E1:K32',1,5,sequence(2,32),[5]);
  add('CASHFLOW','K1:K32',1,11,sequence(1,32),[11]);
  add('CENTRAL_QA','B2:B2',2,2,[2],[2]);
  add('CENTRAL_QA','B5:E19',5,2,sequence(5,19),[2,3,5]);
  return result;
}

function compareSyncFormulaGuard_(before,after){
  const keys=Array.from(new Set(Object.keys(before).concat(Object.keys(after)))).sort();
  const changed=keys.filter(function(key){return !Object.prototype.hasOwnProperty.call(before,key)||!Object.prototype.hasOwnProperty.call(after,key)||before[key]!==after[key];});
  return {ok:changed.length===0,checked:keys.length,changed:changed};
}

function assertSyncFormulaGuard_(before,sheetReader){
  const result=compareSyncFormulaGuard_(before,captureSyncFormulaGuard_(sheetReader));
  if(!result.ok)throw new Error('SYNC_FORMULA_DRIFT: '+result.changed.length+' תאים השתנו: '+result.changed.slice(0,12).join(', '));
  return result;
}

function runSyncFormulaGuardTests(){
  const tests=[];
  function test(name,fn){try{if(fn()!==true)throw Error('Assertion failed');tests.push({name,status:'PASS'});}catch(e){tests.push({name,status:'FAIL',detail:String(e.message||e)});}}
  function fixture(changes){
    return function(key,range){
      const dimensions={'K4:N20':[4,11,17,4],'E1:K32':[1,5,32,7],'K1:K32':[1,11,32,1],'B2:B2':[2,2,1,1],'B5:E19':[5,2,15,4]};
      const d=dimensions[range];return Array.from({length:d[2]},function(_,i){return Array.from({length:d[3]},function(_,j){const id=key+'!R'+(d[0]+i)+'C'+(d[1]+j);return Object.prototype.hasOwnProperty.call(changes,id)?changes[id]:(id==='PLANNED_CASHFLOW!R4C14'?'':'=1');});});
    };
  }
  const baseline=captureSyncFormulaGuard_(fixture({}));
  test('133 scoped cells, no irrelevant rows',()=>Object.keys(baseline).length===133&&!('PLANNED_CASHFLOW!R6C11' in baseline)&&!('CASHFLOW!R1C5' in baseline));
  test('unchanged formulas pass',()=>assertSyncFormulaGuard_(baseline,fixture({})).ok);
  test('existing formula overwritten by value is detected',()=>!compareSyncFormulaGuard_(baseline,captureSyncFormulaGuard_(fixture({'CASHFLOW!R2C5':''}))).ok);
  test('changed formula detected',()=>!compareSyncFormulaGuard_(baseline,captureSyncFormulaGuard_(fixture({'CENTRAL_QA!R2C2':'=2'}))).ok);
  test('new formula in previously blank cell detected',()=>!compareSyncFormulaGuard_(baseline,captureSyncFormulaGuard_(fixture({'PLANNED_CASHFLOW!R4C14':'=2'}))).ok);
  test('unrelated cell ignored',()=>assertSyncFormulaGuard_(baseline,fixture({'PLANNED_CASHFLOW!R6C11':'=2'})).ok);
  test('drift throws without formula text',()=>{try{assertSyncFormulaGuard_(baseline,fixture({'CASHFLOW!R2C5':'=999'}));return false;}catch(e){return /SYNC_FORMULA_DRIFT/.test(e.message)&&!e.message.includes('=999');}});
  test('incomplete read fails closed',()=>{try{captureSyncFormulaGuard_(()=>[]);return false;}catch(e){return /קריאת נוסחאות/.test(e.message);}});
  test('missing snapshot cell detected',()=>{const other=Object.assign({},baseline);delete other['CASHFLOW!R2C5'];return !compareSyncFormulaGuard_(baseline,other).ok;});
  return {passed:tests.filter(t=>t.status==='PASS').length,failed:tests.filter(t=>t.status==='FAIL').length,tests:tests};
}


/** Recovery journal: metadata only in Script Properties. Replay idempotent writes; never blindly restore financial rows. */
function syncRecoveryStore_(){assertCoreBoundTarget_();return PropertiesService.getScriptProperties();}
function readSyncRecovery_(){
 const raw=syncRecoveryStore_().getProperty('RISEUP_SYNC_RECOVERY_V1');if(!raw)return null;
 let j;try{j=JSON.parse(raw);}catch(e){throw Error('SYNC_RECOVERY_INVALID_JOURNAL');}
 if(!j||j.version!==1||j.target!==V56.SPREADSHEET_ID||!['regular','history'].includes(j.mode)||typeof j.digest!=='string'||typeof j.month!=='string'||!['WRITING','COMMITTING'].includes(j.phase)||!Number.isFinite(j.startedAt)||!(j.previousRefresh===null||Number.isFinite(j.previousRefresh))||!(j.proposedRefresh===null||Number.isFinite(j.proposedRefresh)))throw Error('SYNC_RECOVERY_INVALID_JOURNAL');
 return j;
}
function saveSyncRecovery_(j){syncRecoveryStore_().setProperty('RISEUP_SYNC_RECOVERY_V1',JSON.stringify(j));}
function clearSyncRecovery_(){syncRecoveryStore_().deleteProperty('RISEUP_SYNC_RECOVERY_V1');}
function syncRecoveryDigest_(snapshot){return sha256_(stableJson_(snapshot));}
function syncRefreshCell_(){
 const row=findConfigRow_('תאריך רענון אחרון',false);if(!row)throw Error('SYNC_RECOVERY_REFRESH_CELL_MISSING');
 const cell=getSheet_('CONFIG').getRange(row,2);if(cell.getFormula())throw Error('SYNC_RECOVERY_REFRESH_CELL_IS_FORMULA');return cell;
}
function syncRefreshMillis_(cell){const value=cell.getValue();if(value===''||value===null)return null;if(!isValidDate_(value))throw Error('SYNC_RECOVERY_REFRESH_VALUE_INVALID');return value.getTime();}
function restorePendingRefresh_(j){
 if(!j||j.mode!=='regular'||j.proposedRefresh===null)return;
 const cell=syncRefreshCell_(),current=syncRefreshMillis_(cell);if(current===j.previousRefresh)return;
 if(current!==j.proposedRefresh)throw Error('SYNC_RECOVERY_REFRESH_CONFLICT');
 if(j.previousRefresh===null)cell.clearContent();else cell.setValue(new Date(j.previousRefresh));
 SpreadsheetApp.flush();if(syncRefreshMillis_(cell)!==j.previousRefresh)throw Error('SYNC_RECOVERY_REFRESH_RESTORE_FAILED');
}
function preflightSyncRecovery_(mode,snapshot){
 const j=readSyncRecovery_();checkSyncQaPreflight_(j);if(!j)return null;
 restorePendingRefresh_(j);if(j.mode!==mode)throw Error('SYNC_RECOVERY_MODE_CONFLICT');
 if(j.digest!==syncRecoveryDigest_(snapshot))throw Error('SYNC_RECOVERY_FORMULA_DRIFT');
 if(j.month!==formatMonth_(new Date()))throw Error('SYNC_RECOVERY_MONTH_CHANGED');return j;
}
function beginSyncRecovery_(mode,snapshot){
 const j={version:1,target:V56.SPREADSHEET_ID,mode:mode,month:formatMonth_(new Date()),digest:syncRecoveryDigest_(snapshot),phase:'WRITING',startedAt:Date.now(),previousRefresh:mode==='regular'?syncRefreshMillis_(syncRefreshCell_()):null,proposedRefresh:null};
 setSyncQaState_('PENDING');saveSyncRecovery_(j);return j;
}
function publishSyncRefresh_(j){
 const cell=syncRefreshCell_();if(syncRefreshMillis_(cell)!==j.previousRefresh)throw Error('SYNC_RECOVERY_REFRESH_CONFLICT');
 j.phase='COMMITTING';j.proposedRefresh=Math.floor(Date.now()/1000)*1000;saveSyncRecovery_(j);
 cell.setValue(new Date(j.proposedRefresh));SpreadsheetApp.flush();if(syncRefreshMillis_(cell)!==j.proposedRefresh)throw Error('SYNC_RECOVERY_REFRESH_WRITE_FAILED');
}
function handleSyncRecoveryFailure_(j){
 if(!j){try{return readSyncRecovery_()||readSyncQaState_()!=='READY'?'RECOVERY_MANUAL_REQUIRED':'NO_WRITE_STARTED';}catch(e){return 'RECOVERY_MANUAL_REQUIRED';}}
 let failed=false;try{setSyncQaState_('PENDING');}catch(e){failed=true;}try{saveSyncRecovery_(j);}catch(e){failed=true;}try{restorePendingRefresh_(j);}catch(e){failed=true;}return failed?'RECOVERY_MANUAL_REQUIRED':'RECOVERY_PENDING';
}
function getSyncRecoveryStatusV5(){
 const j=readSyncRecovery_();return j?{pending:true,mode:j.mode,phase:j.phase,startedAt:new Date(j.startedAt),formulaMatches:j.digest===syncRecoveryDigest_(captureSyncFormulaGuard_())}:{pending:false};
}


/** Sheet-visible sync gate. The original 59 checks remain separate from sync state. */
function syncQaBaseFormula_(){return '=IFERROR(IF(OR(COUNTA(A5:A63)<>59,COUNTIF(E5:E63,"תקין")+COUNTIF(E5:E63,"אזהרה")+COUNTIF(E5:E63,"חסם")<>59,COUNTIF(E5:E63,"חסם")>0),"עצור — אין להציג תחזית כמאומתת",IF(COUNTIF(E5:E63,"אזהרה")>0,"דורש בדיקה","תקין")),"עצור — אין להציג תחזית כמאומתת")';}
function syncQaPublicFormula_(){return '=IFERROR(IF(AND(B65="READY",OR(B66="תקין",B66="דורש בדיקה")),B66,"עצור — אין להציג תחזית כמאומתת"),"עצור — אין להציג תחזית כמאומתת")';}
function syncQaBlocked_(){return 'עצור — אין להציג תחזית כמאומתת';}
function syncQaExpected_(state,base){return state==='READY'&&['תקין','דורש בדיקה'].includes(base)?base:syncQaBlocked_();}
function readSyncQaLayout_(){
 const sh=getSheet_('CENTRAL_QA'),gate=sh.getRange('B2'),state=sh.getRange('B65'),base=sh.getRange('B66');
 if(sh.getRange('A65').getValue()!=='מצב התאוששות סנכרון'||sh.getRange('A66').getValue()!=='שער 59 הבקרות — פנימי'||gate.getFormula()!==syncQaPublicFormula_()||base.getFormula()!==syncQaBaseFormula_()||state.getFormula())throw Error('SYNC_QA_GATE_NOT_INSTALLED_OR_CHANGED');
 return {gate:gate,state:state,base:base};
}
function readSyncQaState_(){return String(readSyncQaLayout_().state.getValue());}
function setSyncQaState_(state){
 if(!['READY','PENDING'].includes(state))throw Error('SYNC_QA_STATE_INVALID');
 const q=readSyncQaLayout_();q.state.setValue(state);SpreadsheetApp.flush();
 if(String(q.state.getValue())!==state||String(q.gate.getValue())!==syncQaExpected_(state,String(q.base.getValue())))throw Error('SYNC_QA_STATE_READBACK_FAILED');
}
function checkSyncQaPreflight_(j){
 const state=readSyncQaState_();
 if(!j&&state!=='READY')throw Error('SYNC_QA_ORPHAN_OR_INVALID_STATE');
 if(j&&state!=='PENDING')setSyncQaState_('PENDING');
}
function finishSyncRecovery_(j){
 if(!j||readSyncQaState_()!=='PENDING')throw Error('SYNC_QA_FINISH_WITHOUT_PENDING');
 clearSyncRecovery_();
 setSyncQaState_('READY');
}
/** Explicit, one-time migration in the CORE spreadsheet only. Does not run sync. */
function installSyncRecoveryQaGateCore(){assertCoreBoundTarget_();
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core')throw Error('SYNC_QA_INSTALL_CORE_ONLY');
 const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('SYNC_QA_INSTALL_LOCKED');
 try{return installCoreRecoveryGateLocked_();}finally{lock.releaseLock();}
}
function installCoreRecoveryGateLocked_(){
 assertCoreBoundTarget_();
 if(readSyncRecovery_())throw Error('SYNC_QA_INSTALL_PENDING_RECOVERY');
  const sh=getSheet_('CENTRAL_QA'),gate=sh.getRange('B2'),reserved=sh.getRange('A65:B66');
  if(gate.getFormula()===syncQaPublicFormula_()){const q=readSyncQaLayout_();if(q.state.getValue()!=='READY')throw Error('SYNC_QA_INSTALL_EXISTING_PENDING');return {installed:true,changed:false};}
  if(gate.getFormula()!==syncQaBaseFormula_()||reserved.getValues().some(r=>r.some(v=>v!==''))||reserved.getFormulas().some(r=>r.some(v=>v!==''))||reserved.isPartOfMerge())throw Error('SYNC_QA_INSTALL_LAYOUT_CONFLICT');
  const original=gate.getFormula();
  reserved.setValues([['מצב התאוששות סנכרון','PENDING'],['שער 59 הבקרות — פנימי','']]);
  sh.getRange('B66').setFormula(original);gate.setFormula(syncQaPublicFormula_());SpreadsheetApp.flush();
  const q=readSyncQaLayout_();if(q.gate.getValue()!==syncQaBlocked_())throw Error('SYNC_QA_INSTALL_BLOCK_READBACK_FAILED');
  const rows=sh.getRange('A5:F63'),qa=evaluateCentralQa_(String(q.base.getValue()),q.base.getFormula(),rows.getValues(),rows.getFormulas());
  if(qa.errors.length)throw Error('SYNC_QA_INSTALL_BASE_BLOCKED');
  setSyncQaState_('READY');return {installed:true,changed:true,checks:qa.counts.total};

}

/**
 * ============================================================
 * רואה חשבון — Dashboard | Release core-3.0.1 | Legacy Build V5.10.0
 * ============================================================
 * מיועד ל-Core V5.10.1.
 *
 * חדש בגרסה זו:
 * - תאריך/י נקודת השפל ב-30 יום.
 * - "אזור שפל" דינמי: ימים עד 1,000 ₪ מעל השפל (ניתן לשינוי בהגדרות).
 * - מספר הימים באזור השפל.
 * - אומדן ריבית חובה לכל 30 הימים.
 * - אומדן ריבית לימי אזור השפל בלבד.
 * - הפרדת ריבית בתוך המסגרת מריבית חריגה.
 * - שיעורי 2025 נשמרים כהנחת חישוב עד אימות שיעורי 2026.
 *
 * התקנה:
 * 1) החלף את Dashboard.gs בקובץ זה.
 * 2) ודא ש-Code.gs הוא Legacy Build Core V5.10.1 או release תואם שמספק getFinancialSnapshotV510_.
 * 3) הרץ installDashboardV5100().
 * ============================================================
 */

const DASHBOARD_V56 = {
  SPREADSHEET_ID: '1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY',
  DASHBOARD_SHEET_NAME: 'לוח מחוונים',
  VERSION: 'core-3.0.1',
  LEGACY_BUILD_ID: 'V5.10.0',
  HELPER_START_COL: 25,
  HELPER_END_COL: 26
};

function installDashboardV5100() { return installDashboardV56(); }
function refreshDashboardV5100() { return installDashboardV56(); }
function installDashboardV510() { return installDashboardV56(); }
function refreshDashboardV510() { return installDashboardV56(); }

function installDashboardV56() {
  activateDashboardV510CoreVersion_();
  const ss = assertCoreBoundTarget_();
  const sheet = getDashboardV56Sheet_();
  const qa = readCentralQa_();
  if(qa.errors.length)throw Error('Dashboard preflight: QA or recovery blocked');
  const snapshot = getFinancialSnapshotV510_();
  if(snapshot.coveredDays!==30||!Number.isFinite(snapshot.low30)||!Number.isFinite(snapshot.monthEnd)||!['תקין','דורש בדיקה'].includes(snapshot.centralGate))throw Error('Dashboard preflight: forecast unavailable or QA blocked');

  ensureDashboardV56Grid_(sheet);
  sheet.getCharts().forEach(function(chart){ sheet.removeChart(chart); });
  unmergeDashboardV56_(sheet);
  sheet.clear();
  sheet.clearConditionalFormatRules();
  sheet.setHiddenGridlines(true);
  sheet.setRightToLeft(true);
  sheet.setFrozenRows(0);
  sheet.setFrozenColumns(0);

  try {
    sheet.showColumns(
      DASHBOARD_V56.HELPER_START_COL,
      DASHBOARD_V56.HELPER_END_COL - DASHBOARD_V56.HELPER_START_COL + 1
    );
  } catch (e) {}

  configureDashboardV56Grid_(sheet);
  ensureDashboardRiskConfigV510_();
  buildDashboardV56HelperData_(sheet, snapshot);
  buildDashboardV56Layout_(sheet);
  guardDashboardV561_(sheet);
  applyDashboardV56ConditionalFormatting_(sheet);

  sheet.hideColumns(
    DASHBOARD_V56.HELPER_START_COL,
    DASHBOARD_V56.HELPER_END_COL - DASHBOARD_V56.HELPER_START_COL + 1
  );

  SpreadsheetApp.flush();
  ss.setActiveSheet(sheet);
  sheet.getRange('A1').activate();
  setConfigParam_('גרסת דשבורד',DASHBOARD_V56.VERSION,'','Dashboard release | Legacy Build '+DASHBOARD_V56.LEGACY_BUILD_ID+' | 30D trough + overdraft interest');
  setConfigParam_('Legacy Build ID — Dashboard',DASHBOARD_V56.LEGACY_BUILD_ID,'','Compatibility/build identifier only');
  ss.toast('Dashboard '+DASHBOARD_V56.VERSION+' נבנה בהצלחה', 'רואה חשבון', 8);

  return {
    version: DASHBOARD_V56.VERSION,
    low30: sheet.getRange('Z19').getValue(),
    low30Dates: sheet.getRange('Z20').getDisplayValue(),
    lowZone: sheet.getRange('Z21').getDisplayValue(),
    lowZoneDays: sheet.getRange('Z22').getValue(),
    interest30Low: sheet.getRange('Z23').getValue(),
    interest30High: sheet.getRange('Z24').getValue()
  };
}

function refreshDashboardV56() { return installDashboardV56(); }

function clearDashboardV56() {
  activateDashboardV510CoreVersion_();
  const ss = assertCoreBoundTarget_();
  const sheet = getDashboardV56Sheet_();
  sheet.getCharts().forEach(function(chart){ sheet.removeChart(chart); });
  unmergeDashboardV56_(sheet);
  sheet.clear();
  sheet.clearConditionalFormatRules();
  sheet.setHiddenGridlines(true);
  sheet.setRightToLeft(true);
  ss.toast('לוח המחוונים נוקה', 'רואה חשבון', 5);
}

function installDashboardV55() { return installDashboardV56(); }
function refreshDashboardV55() { return refreshDashboardV56(); }
function clearDashboardV55() { return clearDashboardV56(); }
function installCleanDashboardV54() { return installDashboardV56(); }
function refreshCleanDashboardV54() { return refreshDashboardV56(); }
function clearCleanDashboardV54() { return clearDashboardV56(); }

function activateDashboardV510CoreVersion_() {
  if(typeof V56==='undefined'||!V56||typeof getFinancialSnapshotV510_!=='function')throw Error('Dashboard Core missing');
  if(V56.DASHBOARD_VERSION!==DASHBOARD_V56.VERSION)throw Error('Dashboard release mismatch');
  if(V56.SPREADSHEET_ID!==DASHBOARD_V56.SPREADSHEET_ID)throw Error('Dashboard spreadsheet target mismatch');
  if(V56.RUNTIME_PROFILE!=='rolling-qa59-core')throw Error('Dashboard requires bound CORE');
  assertCoreBoundTarget_();
}

function ensureDashboardRiskConfigV510_() {
  if (typeof getConfigParam_ !== 'function' || typeof setConfigParam_ !== 'function') {
    throw new Error('Core V5.10.1 חסר: פונקציות הגדרות אינן זמינות.');
  }
  const defaults = [
    ['ריבית חובה עו״ש — נמוכה', 0.1435, '% שנתי', 'תעודת זהות בנקאית 2025 — בנק לאומי; דורש רענון לשיעור 2026'],
    ['ריבית חובה עו״ש — גבוהה', 0.1547, '% שנתי', 'תעודת זהות בנקאית 2025 — מדרגת חובה גבוהה; דורש רענון לשיעור 2026'],
    ['ריבית חריגה עו״ש', 0.1942, '% שנתי', 'תעודת זהות בנקאית 2025 — ריבית חריגה; דורש רענון לשיעור 2026'],
    ['סף אזור שפל 30 יום', 1000, '₪ מעל השפל', 'אזור שפל = ימים שבהם היתרה עד הסף מעל נקודת השפל']
  ];
  defaults.forEach(function(item){
    const existing = getConfigParam_(item[0]);
    if (existing === '' || existing === null || existing === undefined) {
      setConfigParam_(item[0], item[1], item[2], item[3]);
    }
  });
}

function buildDashboardV56HelperData_(sheet, optionalSnapshot) {
  const helper = [
    ['מדד','ערך'],
    ['יתרת עו״ש מחושבת',''],
    ['סוף חודש צפוי',''],
    ['שפל 30 יום — Core',''],
    ['יחס חיובים למסגרות — כרטיסים עם נתונים',''],
    ['יעד כרית ביטחון',''],
    ['כרית ביטחון נוכחית',''],
    ['פער כרית ביטחון',''],
    ['מאזן חודשי',''],
    ['סנכרון אחרון',''],
    ['אימות עו״ש אחרון',''],
    ['יחס כרטיס מקסימלי',''],
    ['כרטיס בעל יחס מקסימלי',''],
    ['יעד יחס אשראי באחוזים',''],
    ['מסגרת עו״ש',''],
    ['מרווח במסגרת בשפל',''],
    ['התראה פעילה',''],
    ['פירוט התראה',''],
    ['שפל 30 יום — דינמי',''],
    ['תאריך/י שפל',''],
    ['טווח אזור שפל',''],
    ['ימים באזור שפל',''],
    ['ריבית 30 יום — נמוכה',''],
    ['ריבית 30 יום — גבוהה',''],
    ['ריבית אזור שפל — נמוכה',''],
    ['ריבית אזור שפל — גבוהה',''],
    ['ימים במינוס — 30 יום','']
  ];
  sheet.getRange('Y1:Z27').setValues(helper);

  if (typeof getFinancialSnapshotV510_ !== 'function') {
    throw new Error('Core V5.10.1 אינו מותקן.');
  }
  const snapshot = optionalSnapshot || getFinancialSnapshotV510_();
  if (snapshot.coveredDays !== 30) {
    throw new Error('תחזית 30 יום אינה מלאה: ' + snapshot.coveredDays + '/30.');
  }
  writeDashboardCoreKpisV510_(sheet, snapshot);

  sheet.getRange('Z17').setFormula(`=IFERROR(INDEX(FILTER('התראות מערכת'!E2:E,'התראות מערכת'!I2:I="פתוח"),1),"אין התראות פתוחות")`);
  sheet.getRange('Z18').setFormula(`=IFERROR(INDEX(FILTER('התראות מערכת'!F2:F,'התראות מערכת'!I2:I="פתוח"),1),"")`);

  sheet.getRange('Z2:Z4').setNumberFormat('#,##0.00 ₪');
  sheet.getRange('Z5').setNumberFormat('0.0');
  sheet.getRange('Z6:Z9').setNumberFormat('#,##0.00 ₪');
  sheet.getRange('Z10:Z11').setNumberFormat('dd/mm/yyyy hh:mm');
  sheet.getRange('Z12:Z14').setNumberFormat('0.0');
  sheet.getRange('Z15:Z16').setNumberFormat('#,##0.00 ₪');
  sheet.getRange('Z19').setNumberFormat('#,##0.00 ₪');
  sheet.getRange('Z22').setNumberFormat('0');
  sheet.getRange('Z23:Z26').setNumberFormat('#,##0.00 ₪');
  sheet.getRange('Z27').setNumberFormat('0');
}

function writeDashboardForecastFormulasV510_(sheet) {
  if(sheet.getParent().getId()!==DASHBOARD_V56.SPREADSHEET_ID||sheet.getName()!==DASHBOARD_V56.DASHBOARD_SHEET_NAME)throw Error('Dashboard formula target mismatch');
  const frame = `INDEX('הגדרות'!B:B,MATCH("מסגרת עו״ש מאומתת",'הגדרות'!A:A,0))`;
  const rateLow = `INDEX('הגדרות'!B:B,MATCH("ריבית חובה עו״ש — נמוכה",'הגדרות'!A:A,0))`;
  const rateHigh = `INDEX('הגדרות'!B:B,MATCH("ריבית חובה עו״ש — גבוהה",'הגדרות'!A:A,0))`;
  const rateOver = `INDEX('הגדרות'!B:B,MATCH("ריבית חריגה עו״ש",'הגדרות'!A:A,0))`;
  const lowZoneThreshold = `INDEX('הגדרות'!B:B,MATCH("סף אזור שפל 30 יום",'הגדרות'!A:A,0))`;
  const dates = `VSTACK('תזרים'!A2:A32,'תחזית מתגלגלת'!A16:A381)`;
  const balances = `VSTACK('תזרים'!G2:G32,'תחזית מתגלגלת'!I16:I381)`;

  const qa = `AND('בקרת תקינות'!A65="מצב התאוששות סנכרון",'בקרת תקינות'!A66="שער 59 הבקרות — פנימי",'בקרת תקינות'!B65="READY",'בקרת תקינות'!B2='בקרת תקינות'!B66,OR('בקרת תקינות'!B2="תקין",'בקרת תקינות'!B2="דורש בדיקה"))`;
  const configNumber = key=>`=IFERROR(LET(v,INDEX('הגדרות'!B:B,MATCH("${key}",'הגדרות'!A:A,0)),IF(ISNUMBER(v),v,"לא זמין")),"לא זמין")`;
  sheet.getRange('Z2').setFormula(configNumber('יתרת עו״ש מחושבת אוטומטית'));
  sheet.getRange('Z10').setFormula(configNumber('תאריך רענון אחרון'));
  sheet.getRange('Z11').setFormula(configNumber('תאריך ושעת יתרת עו״ש'));
  sheet.getRange('Z15').setFormula(configNumber('מסגרת עו״ש מאומתת'));
  const guarded = f=>`=IFERROR(IF(ISNUMBER($Z$19),${f.slice(1)},"לא זמין"),"לא זמין")`;
  sheet.getRange('Z19').setFormula(`=IFERROR(LET(d,${dates},b,${balances},wd,FILTER(d,d>=TODAY(),d<TODAY()+30),wb,FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b)),IF(AND(${qa},ROWS(wd)=30,COUNTUNIQUE(ARRAYFORMULA(INT(wd)))=30,COUNT(wb)=30),MIN(wb),"לא זמין")),"לא זמין")`);
  sheet.getRange('Z3').setFormula(`=IFERROR(LET(v,FILTER('תזרים'!G2:G32,'תזרים'!A2:A32=EOMONTH(TODAY(),0)),IF(AND(${qa},ROWS(v)=1,COUNT(v)=1),INDEX(v,1),"לא זמין")),"לא זמין")`);
  sheet.getRange('Z4').setFormula('=IF(ISNUMBER(Z19),Z19,"לא זמין")').setNote('מקור: חלון 30 ימים קנוני ובקרת תקינות');
  sheet.getRange('Z16').setFormula('=IF(AND(ISNUMBER(Z15),Z15>0,ISNUMBER(Z19)),Z15+Z19,"לא זמין")');
  sheet.getRange('Z20').setFormula(guarded(`=LET(d,${dates},b,${balances},m,MIN(FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b))),TEXTJOIN(", ",TRUE,TEXT(FILTER(d,d>=TODAY(),d<TODAY()+30,ROUND(b,2)=ROUND(m,2)),"dd/MM/yyyy")))`));
  sheet.getRange('Z21').setFormula(guarded(`=LET(d,${dates},b,${balances},m,MIN(FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b))),z,FILTER(d,d>=TODAY(),d<TODAY()+30,b<=m+${lowZoneThreshold}),IF(ROWS(z)=1,TEXT(INDEX(z,1),"dd/MM/yyyy"),TEXT(MIN(z),"dd/MM")&"–"&TEXT(MAX(z),"dd/MM/yyyy")))`));
  sheet.getRange('Z22').setFormula(guarded(`=LET(d,${dates},b,${balances},m,MIN(FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b))),ROWS(FILTER(d,d>=TODAY(),d<TODAY()+30,b<=m+${lowZoneThreshold})))`));
  sheet.getRange('Z23').setFormula(guarded(interestFormulaV510_(dates, balances, frame, rateLow, rateOver, false, lowZoneThreshold)));
  sheet.getRange('Z24').setFormula(guarded(interestFormulaV510_(dates, balances, frame, rateHigh, rateOver, false, lowZoneThreshold)));
  sheet.getRange('Z25').setFormula(guarded(interestFormulaV510_(dates, balances, frame, rateLow, rateOver, true, lowZoneThreshold)));
  sheet.getRange('Z26').setFormula(guarded(interestFormulaV510_(dates, balances, frame, rateHigh, rateOver, true, lowZoneThreshold)));
  sheet.getRange('Z27').setFormula(guarded(`=LET(d,${dates},b,${balances},COUNTIF(FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b)),"<0"))`));

}

function interestFormulaV510_(dates, balances, frame, normalRate, overRate, lowZoneOnly, lowZoneThreshold) {
  const filterExpr = lowZoneOnly
    ? `LET(m,MIN(FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b))),FILTER(b,d>=TODAY(),d<TODAY()+30,b<=m+${lowZoneThreshold},ISNUMBER(b)))`
    : `FILTER(b,d>=TODAY(),d<TODAY()+30,ISNUMBER(b))`;
  return `=LET(d,${dates},b,${balances},f,${filterExpr},debt,ARRAYFORMULA(IF(f<0,-f,0)),frm,${frame},r,${normalRate},ro,${overRate},SUM(ARRAYFORMULA(IF(debt<=frm,debt,frm)*r/365+IF(debt>frm,debt-frm,0)*ro/365)))`;
}

function writeDashboardCoreKpisV510_(sheet, snapshot) {
  if(sheet.getParent().getId()!==DASHBOARD_V56.SPREADSHEET_ID||sheet.getName()!==DASHBOARD_V56.DASHBOARD_SHEET_NAME)throw Error('Dashboard KPI target mismatch');
  const budget = snapshot.budget || {};
  const credit = snapshot.credit || {};
  const safety = snapshot.safetyBuffer || {};
  sheet.getRange('Z5').setValue(credit.aggregateUtilizationPct);
  sheet.getRange('Z6').setValue(safety.target);
  sheet.getRange('Z7').setValue(safety.current);
  sheet.getRange('Z8').setValue(safety.gap);
  sheet.getRange('Z9').setValue(budget.plannedBalance);
  sheet.getRange('Z12').setValue(credit.maxUtilizationPct);
  sheet.getRange('Z13').setValue(credit.maxCardName || 'לא זמין');
  sheet.getRange('Z14').setValue(credit.targetUtilizationPct);
  writeDashboardForecastFormulasV510_(sheet);
}

function refreshDashboardForecastKpiV56(optionalSheet, optionalSnapshot) {
  activateDashboardV510CoreVersion_();
  const sheet = optionalSheet || getDashboardV56Sheet_();
  if(sheet.getParent().getId()!==DASHBOARD_V56.SPREADSHEET_ID||sheet.getName()!==DASHBOARD_V56.DASHBOARD_SHEET_NAME)throw Error('Dashboard refresh target mismatch');
  if (typeof getFinancialSnapshotV510_ !== 'function') throw new Error('Core V5.10.1 אינו מותקן.');
  const s = optionalSnapshot || getFinancialSnapshotV510_();
  if (s.coveredDays !== 30 || !isFinite(s.low30)) {
    writeDashboardForecastFormulasV510_(sheet);
    return {covered:s.coveredDays, minimum:NaN, minimumDate:''};
  }
  writeDashboardCoreKpisV510_(sheet, s);
  SpreadsheetApp.flush();
  return {covered:s.coveredDays, minimum:s.low30, minimumDate:s.low30Date};
}

function buildDashboardV56Layout_(sheet) {
  mergeAndSetV56_(sheet,'A1:P2','המצב הכספי שלנו');
  sheet.getRange('A1:P2').setBackground('#16324F').setFontColor('#FFFFFF').setFontSize(22).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle');
  mergeAndSetV56_(sheet,'A3:P3','תמונה פשוטה וברורה של המצב — יתרת העו״ש מחושבת מעוגן מאומת ועסקאות מסונכרנות, לא יתרה חיה מהבנק');
  sheet.getRange('A3:P3').setBackground('#EAF1F8').setFontColor('#38506A').setFontSize(10).setHorizontalAlignment('center');

  buildMetricCardV56_(sheet,'A5:D8','יתרת עו״ש מחושבת','=Z2','#,##0 ₪');
  buildMetricCardV56_(sheet,'E5:H8','סוף חודש צפוי','=Z3','#,##0 ₪');
  buildMetricCardV56_(sheet,'I5:L8','שפל ב־30 יום','=Z4','#,##0 ₪');
  buildMetricCardV56_(sheet,'M5:P8','מאזן חודשי','=Z9','#,##0 ₪');

  buildSectionHeaderV56_(sheet,'A10:H10','מה זה אומר');
  mergeAndSetV56_(sheet,'A11:H14','');
  sheet.getRange('A11').setFormula(`=IF($Z$3<0,"אם לא נעשה שינוי, סוף החודש צפוי להיות במינוס של "&TEXT(ABS($Z$3),"#,##0 ₪")&". נקודת השפל הצפויה ב־30 יום היא "&TEXT($Z$4,"#,##0 ₪")&".",IF($Z$9<0,"התקציב החודשי עדיין שלילי ב־"&TEXT(ABS($Z$9),"#,##0 ₪")&" לחודש.","התזרים החודשי מאוזן או חיובי. אפשר לעבור בהדרגה לבניית כרית ביטחון וחיסכון."))`);
  styleTextPanelV56_(sheet.getRange('A11:H14'));

  buildSectionHeaderV56_(sheet,'I10:P10','המלצה מרכזית');
  mergeAndSetV56_(sheet,'I11:P14','');
  sheet.getRange('I11').setFormula(`=IF($Z$3<0,"המטרה הראשונה היא לצמצם את הפער עד סוף החודש בלי להגדיל אשראי חדש. בדקו הוצאות משתנות, תשלומים שניתן לדחות וחיובים שניתן להזיז למועד בטוח יותר.",IF($Z$9<0,"המטרה הבאה היא לסגור גירעון חודשי של "&TEXT(ABS($Z$9),"#,##0 ₪")&" לחודש.",IF($Z$7<$Z$6,"התזרים יציב. עכשיו בונים כרית ביטחון. חסרים "&TEXT($Z$8,"#,##0 ₪")&" ליעד.","המצב יציב יחסית. אפשר להתקדם לחיסכון והשקעות בהתאם לסדר העדיפויות.")))`);
  styleTextPanelV56_(sheet.getRange('I11:P14'));
  sheet.getRange('I11:P14').setBackground('#FFF7E6');

  buildSectionHeaderV56_(sheet,'A16:P16','משימות לביצוע');
  buildTaskRowV56_(sheet,17,'1',`=IF($Z$3<0,"דחוף","מעקב")`,`=IF($Z$3<0,"עברו על ההוצאות עד סוף החודש וסמנו לפחות 3 הוצאות שניתן לדחות, לצמצם או לבטל.","שמרו על מסגרת ההוצאות עד סוף החודש.")`);
  buildTaskRowV56_(sheet,18,'2',`=IF($Z$9<0,"חשוב","בוצע")`,`=IF($Z$9<0,"מצאו שיפור קבוע של "&TEXT(ABS($Z$9),"#,##0 ₪")&" לחודש באמצעות צמצום הוצאה או תוספת הכנסה.","המאזן החודשי אינו שלילי כרגע — המשיכו לעקוב.")`);
  buildTaskRowV56_(sheet,19,'3',`=IF($Z$12>=50,"דחוף",IF($Z$12>=30,"חשוב","תקין"))`,`=IF($Z$12>=30,"היעד הוא פחות מ-30% לכל כרטיס. הכרטיס בעל היחס הגבוה ביותר הוא "&$Z$13&" עם "&TEXT($Z$12,"0.0")&"%. הימנעו מרכישות חדשות בתשלומים בכרטיס זה עד לירידה מתחת ליעד.","כל הכרטיסים המאומתים מתחת ליעד 30%.")`);
  buildTaskRowV56_(sheet,20,'4',`=IF($Z$8>0,"בהמשך","בוצע")`,`=IF($Z$8>0,"לאחר איזון התזרים, התחילו לבנות כרית ביטחון. חסרים ליעד "&TEXT($Z$8,"#,##0 ₪")&".","יעד כרית הביטחון הושלם.")`);

  buildSectionHeaderV56_(sheet,'A22:H22','יציבות פיננסית');
  mergeAndSetV56_(sheet,'A23:D23','אשראי');
  mergeAndSetV56_(sheet,'E23:H23','כרית ביטחון');
  sheet.getRange('A24:D26').merge();
  sheet.getRange('E24:H26').merge();
  sheet.getRange('A24').setFormula(`=IF(AND(ISNUMBER($Z$5),ISNUMBER($Z$12)),"יחס חיובים מצרפי: "&TEXT($Z$5,"0.0")&"% | מקסימום: "&TEXT($Z$12,"0.0")&"% — "&$Z$13,"נתוני אשראי חלקיים — דורש אימות")`);
  sheet.getRange('A24').setNote('יחס החיוב הקרוב למסגרת בלבד, לא ניצול כולל. כרטיסים ללא מסגרת/חיוב או עם סתירת זהות מוחרגים; מסגרות משותפות עשויות לגרום לכפל במכנה.');
  sheet.getRange('E24').setFormula(`=IF(AND(ISNUMBER($Z$7),ISNUMBER($Z$6)),TEXT($Z$7,"#,##0 ₪")&" מתוך "&TEXT($Z$6,"#,##0 ₪"),"לא זמין")`);
  styleMiniMetricV56_(sheet.getRange('A23:D26'));
  styleMiniMetricV56_(sheet.getRange('E23:H26'));

  buildSectionHeaderV56_(sheet,'I22:P22','עדכניות הנתונים');
  mergeAndSetV56_(sheet,'I23:L23','סנכרון אחרון');
  mergeAndSetV56_(sheet,'M23:P23','אימות עו״ש אחרון');
  sheet.getRange('I24:L26').merge();
  sheet.getRange('M24:P26').merge();
  sheet.getRange('I24').setFormula(`=IF(ISNUMBER($Z$10),TEXT($Z$10,"dd/mm/yyyy hh:mm"),"לא ידוע")`);
  sheet.getRange('M24').setFormula(`=IF(ISNUMBER($Z$11),TEXT($Z$11,"dd/mm/yyyy hh:mm"),"לא ידוע")`);
  styleMiniMetricV56_(sheet.getRange('I23:L26'));
  styleMiniMetricV56_(sheet.getRange('M23:P26'));

  buildSectionHeaderV56_(sheet,'A28:P28','התראה מרכזית');
  mergeAndSetV56_(sheet,'A29:P31','');
  sheet.getRange('A29').setFormula(`=IF($Z$17="אין התראות פתוחות","אין כרגע התראות פתוחות.",$Z$17&IF($Z$18="","",CHAR(10)&$Z$18))`);
  styleTextPanelV56_(sheet.getRange('A29:P31'));
  sheet.getRange('A29:P31').setBackground('#FFF7E6');

  mergeAndSetV56_(sheet,'A33:P34','');
  sheet.getRange('A33').setFormula(`=IF(AND(ISNUMBER($Z$15),ISNUMBER($Z$16)),"מרווח במסגרת בשפל: "&TEXT($Z$16,"#,##0 ₪")&" מתוך מסגרת עו״ש של "&TEXT($Z$15,"#,##0 ₪"),"מרווח מסגרת העו״ש דורש אימות")`);
  sheet.getRange('A33:P34').setBackground('#F2F5F8').setFontColor('#536273').setFontSize(10).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle');

  buildRiskPanelV510_(sheet);
}

function buildRiskPanelV510_(sheet) {
  buildSectionHeaderV56_(sheet,'A35:P35','שפל וריבית — 30 יום');

  buildRiskMetricV510_(sheet,'A36:D36','A37:D37','A38:D38','נקודת השפל','=TEXT($Z$19,"#,##0 ₪")','=$Z$20');
  buildRiskMetricV510_(sheet,'E36:H36','E37:H37','E38:H38','אזור השפל','=$Z$21','=$Z$22&" ימים"');
  buildRiskMetricV510_(sheet,'I36:L36','I37:L37','I38:L38','ריבית משוערת — 30 יום','=TEXT($Z$23,"#,##0 ₪")&"–"&TEXT($Z$24,"#,##0 ₪")','=$Z$27&" ימים במינוס מתוך 30"');
  buildRiskMetricV510_(sheet,'M36:P36','M37:P37','M38:P38','ריבית באזור השפל','=TEXT($Z$25,"#,##0 ₪")&"–"&TEXT($Z$26,"#,##0 ₪")','="ב־"&$Z$22&" ימי אזור השפל"');

  mergeAndSetV56_(sheet,'A39:P39','');
  sheet.getRange('A39').setFormula(`="אזור שפל = עד "&TEXT(INDEX('הגדרות'!B:B,MATCH("סף אזור שפל 30 יום",'הגדרות'!A:A,0)),"#,##0 ₪")&" מעל נקודת השפל | אומדן ריבית לפי שיעורי בנק לאומי המאומתים מ־2025: "&TEXT(INDEX('הגדרות'!B:B,MATCH("ריבית חובה עו״ש — נמוכה",'הגדרות'!A:A,0)),"0.00%")&"–"&TEXT(INDEX('הגדרות'!B:B,MATCH("ריבית חובה עו״ש — גבוהה",'הגדרות'!A:A,0)),"0.00%")&" בתוך המסגרת, "&TEXT(INDEX('הגדרות'!B:B,MATCH("ריבית חריגה עו״ש",'הגדרות'!A:A,0)),"0.00%")&" בחריגה | דורש רענון לשיעורי 2026"`);
  sheet.getRange('A39:P39').setBackground('#F2F5F8').setFontColor('#536273').setFontSize(9).setFontStyle('italic').setWrap(true).setHorizontalAlignment('center').setVerticalAlignment('middle');
}

function buildRiskMetricV510_(sheet, labelRange, valueRange, subRange, label, valueFormula, subFormula) {
  mergeAndSetV56_(sheet,labelRange,label);
  mergeAndSetV56_(sheet,valueRange,'');
  mergeAndSetV56_(sheet,subRange,'');
  const guard=f=>'=IFERROR(IF(ISNUMBER($Z$19),'+f.slice(1)+',"לא זמין"),"לא זמין")';
  sheet.getRange(valueRange.split(':')[0]).setFormula(guard(valueFormula));
  sheet.getRange(subRange.split(':')[0]).setFormula(guard(subFormula));
  const whole = sheet.getRange(labelRange.split(':')[0] + ':' + subRange.split(':')[1]);
  whole.setBackground('#FFFFFF').setBorder(true,true,true,true,false,false,'#D7E0E8',SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange(labelRange).setFontSize(10).setFontWeight('bold').setFontColor('#5B6B7A').setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet.getRange(valueRange).setFontSize(14).setFontWeight('bold').setFontColor('#16324F').setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  sheet.getRange(subRange).setFontSize(10).setFontColor('#5B6B7A').setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
}

function configureDashboardV56Grid_(sheet) {
  for (let c=1;c<=16;c++) sheet.setColumnWidth(c,78);
  for (let r=1;r<=40;r++) sheet.setRowHeight(r,30);
  sheet.setRowHeight(1,34);
  sheet.setRowHeight(2,34);
  sheet.setRowHeight(3,28);
  sheet.setRowHeights(11,4,34);
  sheet.setRowHeights(17,4,34);
  sheet.setRowHeights(24,3,34);
  sheet.setRowHeight(35,30);
  sheet.setRowHeight(36,26);
  sheet.setRowHeight(37,38);
  sheet.setRowHeight(38,30);
  sheet.setRowHeight(39,42);
}

function buildMetricCardV56_(sheet,rangeA1,label,formula,numberFormat) {
  const range=sheet.getRange(rangeA1), row=range.getRow(), col=range.getColumn(), cols=range.getNumColumns();
  sheet.getRange(row,col,1,cols).merge();
  sheet.getRange(row+1,col,range.getNumRows()-1,cols).merge();
  sheet.getRange(row,col).setValue(label).setFontSize(10).setFontWeight('bold').setFontColor('#5B6B7A').setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet.getRange(row+1,col).setFormula(formula).setNumberFormat(numberFormat).setFontSize(20).setFontWeight('bold').setFontColor('#16324F').setHorizontalAlignment('center').setVerticalAlignment('middle');
  range.setBackground('#FFFFFF').setBorder(true,true,true,true,false,false,'#D7E0E8',SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
}

function buildSectionHeaderV56_(sheet,rangeA1,text) {
  mergeAndSetV56_(sheet,rangeA1,text);
  sheet.getRange(rangeA1).setBackground('#DCEAF7').setFontColor('#16324F').setFontSize(12).setFontWeight('bold').setHorizontalAlignment('right').setVerticalAlignment('middle');
}

function buildTaskRowV56_(sheet,row,number,priorityFormula,taskFormula) {
  sheet.getRange(row,1,1,2).merge();
  sheet.getRange(row,3,1,3).merge();
  sheet.getRange(row,6,1,11).merge();
  sheet.getRange(row,1).setValue(number).setFontWeight('bold').setHorizontalAlignment('center');
  sheet.getRange(row,3).setFormula(priorityFormula).setFontWeight('bold').setHorizontalAlignment('center');
  sheet.getRange(row,6).setFormula(taskFormula).setWrap(true).setHorizontalAlignment('right');
  sheet.getRange(row,1,1,16).setBackground('#FFFFFF').setVerticalAlignment('middle').setBorder(false,false,true,false,false,false,'#E3E8ED',SpreadsheetApp.BorderStyle.SOLID);
}

function styleTextPanelV56_(range) {
  range.setBackground('#FFFFFF').setFontColor('#2B3A48').setFontSize(11).setWrap(true).setHorizontalAlignment('right').setVerticalAlignment('middle').setBorder(true,true,true,true,false,false,'#D7E0E8',SpreadsheetApp.BorderStyle.SOLID);
}

function styleMiniMetricV56_(range) {
  range.setBackground('#FFFFFF').setFontColor('#2B3A48').setHorizontalAlignment('center').setVerticalAlignment('middle').setBorder(true,true,true,true,false,false,'#D7E0E8',SpreadsheetApp.BorderStyle.SOLID);
  const sh=range.getSheet(), row=range.getRow(), col=range.getColumn(), rows=range.getNumRows(), cols=range.getNumColumns();
  sh.getRange(row,col,1,cols).setFontWeight('bold').setFontColor('#5B6B7A');
  sh.getRange(row+1,col,Math.max(1,rows-1),cols).setFontSize(14).setFontWeight('bold').setFontColor('#16324F').setWrap(true);
}

function applyDashboardV56ConditionalFormatting_(sheet) {
  const rules=[];
  addCardRulesV56_(rules,sheet,'A5:D8','$Z$2');
  addCardRulesV56_(rules,sheet,'E5:H8','$Z$3');
  addCardRulesV56_(rules,sheet,'I5:L8','$Z$4');
  addCardRulesV56_(rules,sheet,'M5:P8','$Z$9');
  rules.push(
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER($Z$12),ISNUMBER($Z$14),$Z$12>=$Z$14)').setBackground('#FFF7E6').setRanges([sheet.getRange('A23:D26')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER($Z$12),ISNUMBER($Z$14),$Z$12<$Z$14)').setBackground('#ECF8F0').setRanges([sheet.getRange('A23:D26')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER($Z$19),ISNUMBER($Z$15),$Z$19<-$Z$15)').setBackground('#FDECEC').setRanges([sheet.getRange('A36:H38')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER($Z$19),ISNUMBER($Z$15),$Z$19>=-$Z$15)').setBackground('#FFF7E6').setRanges([sheet.getRange('A36:H38')]).build()
  );
  sheet.setConditionalFormatRules(rules);
}

function addCardRulesV56_(rules,sheet,rangeA1,helperRef) {
  const range=sheet.getRange(rangeA1);
  rules.push(
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER('+helperRef+'),'+helperRef+'<0)').setBackground('#FDECEC').setRanges([range]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER('+helperRef+'),'+helperRef+'>=0,'+helperRef+'<1500)').setBackground('#FFF7E6').setRanges([range]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER('+helperRef+'),'+helperRef+'>=1500)').setBackground('#ECF8F0').setRanges([range]).build()
  );
}

function mergeAndSetV56_(sheet,rangeA1,value) {
  const range=sheet.getRange(rangeA1);
  range.merge();
  range.getCell(1,1).setValue(value);
  return range;
}

function unmergeDashboardV56_(sheet) {
  const whole=sheet.getRange(1,1,sheet.getMaxRows(),sheet.getMaxColumns());
  whole.getMergedRanges().forEach(function(range){ range.breakApart(); });
}

function ensureDashboardV56Grid_(sheet) {
  const requiredColumns=26, requiredRows=40;
  if(sheet.getMaxColumns()<requiredColumns) sheet.insertColumnsAfter(sheet.getMaxColumns(),requiredColumns-sheet.getMaxColumns());
  if(sheet.getMaxRows()<requiredRows) sheet.insertRowsAfter(sheet.getMaxRows(),requiredRows-sheet.getMaxRows());
}

function getDashboardV56Sheet_() {
  activateDashboardV510CoreVersion_();
  const ss=assertCoreBoundTarget_();
  const sheet=ss.getSheetByName(DASHBOARD_V56.DASHBOARD_SHEET_NAME);
  if(!sheet) throw new Error('לא נמצא גיליון בשם "'+DASHBOARD_V56.DASHBOARD_SHEET_NAME+'".');
  return sheet;
}

function guardDashboardV561_(sheet) {
  sheet.getRange('A3').setFormula('=IF(ISNUMBER($Z$19),"יתרת העו״ש מחושבת; תחזיות תלויות בהנחות. יתר המדדים הם תמונת מצב מהרענון האחרון.","תחזית חסומה או חסרה — אין להסתמך על תמונת המצב לקבלת החלטה.")');
  const essential='AND(ISNUMBER($Z$2),ISNUMBER($Z$3),ISNUMBER($Z$4),ISNUMBER($Z$6),ISNUMBER($Z$7),ISNUMBER($Z$8),ISNUMBER($Z$9))';
  ['A11','I11','F17','F18'].forEach(function(cell){
    const old=sheet.getRange(cell).getFormula();
    sheet.getRange(cell).setFormula('=IF('+essential+','+old.slice(1)+',"חסרים נתונים לתמונה מלאה. יש לבדוק את הסנכרון, העוגן ותחזית 30 הימים.")');
  });
  ['C17','C18'].forEach(function(cell){
    const old=sheet.getRange(cell).getFormula();
    sheet.getRange(cell).setFormula('=IF('+essential+','+old.slice(1)+',"דורש בדיקה")');
  });
  sheet.getRange('C19').setFormula(`=IF(AND(ISNUMBER($Z$12),ISNUMBER($Z$14)),IF($Z$12>=$Z$14,"חשוב","מעקב"),"דורש אימות")`);
  sheet.getRange('F19').setFormula(`=IF(AND(ISNUMBER($Z$12),ISNUMBER($Z$14)),IF($Z$12>=$Z$14,"יחס החיוב הגבוה ביותר הוא "&TEXT($Z$12,"0.0")&"% בכרטיס "&$Z$13&"; היעד הוא "&TEXT($Z$14,"0.0")&"%. בדקו את היתרה הפנויה אצל המנפיק.","בכרטיסים עם נתונים זמינים יחס החיוב מתחת ליעד; המדד אינו כולל את כלל ההתחייבויות."),"יש להשלים או לאמת מסגרות, חיובים וזהות כרטיסים.")`);
  ['C20','F20'].forEach(function(cell){
    const old=sheet.getRange(cell).getFormula();
    sheet.getRange(cell).setFormula('=IF(ISNUMBER($Z$8),'+old.slice(1)+',"דורש אימות")');
  });
}

function runDashboardSelfTestV5100() {
  activateDashboardV510CoreVersion_();
  const sheet = getDashboardV56Sheet_();
  const checks = [
    ['גרסת דשבורד', String(getConfigParam_('גרסת דשבורד')) === DASHBOARD_V56.VERSION],
    ['Legacy Build ID', String(getConfigParam_('Legacy Build ID — Dashboard')) === DASHBOARD_V56.LEGACY_BUILD_ID],
    ['שפל 30 יום מספרי', Number.isFinite(sheet.getRange('Z19').getValue())],
    ['תאריך שפל קיים', !!sheet.getRange('Z20').getDisplayValue()],
    ['אזור שפל קיים', !!sheet.getRange('Z21').getDisplayValue()],
    ['ימי אזור שפל', Number(sheet.getRange('Z22').getValue()) >= 1],
    ['ריבית 30 יום', Number.isFinite(sheet.getRange('Z23').getValue()) && Number.isFinite(sheet.getRange('Z24').getValue())],
    ['פאנל מוצג', sheet.getRange('A35').getDisplayValue() === 'שפל וריבית — 30 יום']
  ];
  const failed = checks.filter(function(x){ return !x[1]; });
  const summary = (failed.length ? '🔴 ' : '🟢 ') + (checks.length-failed.length) + '/' + checks.length + ' בדיקות Dashboard '+DASHBOARD_V56.VERSION+' עברו' + (failed.length ? '\n' + failed.map(function(x){return '• '+x[0];}).join('\n') : '');
  SpreadsheetApp.getUi().alert('Dashboard '+DASHBOARD_V56.VERSION, summary, SpreadsheetApp.getUi().ButtonSet.OK);
  return {ok: failed.length===0, checks: checks, summary: summary};
}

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
 test('CORE target must be production',()=>V56.RUNTIME_PROFILE==='rolling-qa59-core'&&V56.SPREADSHEET_ID==='1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY');
 return{passed:tests.filter(t=>t.status==='PASS').length,failed:tests.filter(t=>t.status==='FAIL').length,tests};
}

/** Native Apps Script acceptance for CORE only. No writes, network calls or triggers. */
function runRollingRuntimeAcceptance(){
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core'||V56.SPREADSHEET_ID!=='1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY')throw Error('Acceptance is CORE-only');
 const active=SpreadsheetApp.getActiveSpreadsheet();if(active&&active.getId()!==V56.SPREADSHEET_ID)throw Error('Open the CORE spreadsheet, not DEV');
 const pure=runRollingRuntimeTests();if(pure.failed)throw Error('Pure regression failure: '+JSON.stringify(pure.tests.filter(t=>t.status==='FAIL')));
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 const qa=readCentralQa_(),window=getForecast30DayMetrics_(),models=readRollingModelStatus_();
 if(qa.errors.length)throw Error('Central QA: '+qa.errors.join(' | '));
 if(window.covered!==30||!Number.isFinite(window.minimum))throw Error('Incomplete rolling window');
 if([models.annual.status,models.plan.status,models.wealth.status].some(v=>v!=='תקין'))throw Error('Rolling model check failed');
 const result={passed:true,pureTests:pure.passed,centralQa:qa.counts,gate:qa.gate,coveredDays:window.covered,models:{annual:models.annual.status,plan:models.plan.status,wealth:models.wealth.status},forecastVerified:false};
 Logger.log(JSON.stringify(result));return result;
}

/** Final native integration gate. CORE only; read-only; requires installed recovery QA and dashboard. */
function runIntegratedCoreAcceptance(){
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-core'||typeof DASHBOARD_V56==='undefined'||V56.SPREADSHEET_ID!==DASHBOARD_V56.SPREADSHEET_ID||V56.DASHBOARD_VERSION!==DASHBOARD_V56.VERSION)throw Error('Integrated CORE environment mismatch');
 const active=SpreadsheetApp.getActiveSpreadsheet();if(active&&active.getId()!==V56.SPREADSHEET_ID)throw Error('Integrated acceptance requires CORE workbook');
 const core=runRollingRuntimeAcceptance(),snapshot=getFinancialSnapshotV510_(),sh=getDashboardV56Sheet_(),checks=[];
 const check=(name,ok)=>{checks.push({name,status:ok===true?'PASS':'FAIL'});};
 const numberCell=(cell,expected)=>{const got=sh.getRange(cell).getValue();return Number.isFinite(got)&&Number.isFinite(expected)&&Math.abs(got-expected)<=0.01;};
 const formula=cell=>String(sh.getRange(cell).getFormula()||'');
 check('Core and recovery acceptance',core.passed===true);
 check('Dashboard release configured',String(getConfigParam_('גרסת דשבורד'))===DASHBOARD_V56.VERSION);
 check('Complete current rolling window',snapshot.coveredDays===30&&Number.isFinite(snapshot.low30));
 check('Central QA usable',['תקין','דורש בדיקה'].includes(snapshot.centralGate));
 check('Month-end parity',numberCell('Z3',snapshot.monthEnd));
 check('30-day low parity',numberCell('Z4',snapshot.low30)&&numberCell('Z19',snapshot.low30));
 check('Headroom parity',Number.isFinite(snapshot.remainingFrameAtLow)?numberCell('Z16',snapshot.remainingFrameAtLow):sh.getRange('Z16').getValue()==='לא זמין');
 check('Reactive month-end and low formulas',formula('Z3').includes('B65')&&formula('Z4').includes('Z19'));
 check('Rolling source and unique date guard',formula('Z19').includes('תחזית מתגלגלת')&&formula('Z19').includes('COUNTUNIQUE')&&formula('Z19').includes('B65')&&!formula('Z19').includes('גאנט תזרים שנתי'));
 check('Headroom reactive formula',formula('Z16').includes('Z19'));
 check('Risk-panel guards',Array.from({length:8},(_,i)=>formula('Z'+(20+i))).every(x=>x.includes('ISNUMBER($Z$19)')));
 const failed=checks.filter(x=>x.status==='FAIL');if(failed.length)throw Error('Integrated CORE acceptance: '+failed.map(x=>x.name).join(' | '));
 const result={passed:true,checks:checks,core:core,forecastVerified:false};Logger.log(JSON.stringify(result));return result;
}

/** Issue #45: isolated monthly scenario calculator; NOT wired to live Sheets.
 * Inputs in integer agorot; bank cash dates only. Budget excludes reserve.
 * Caller must reconcile settled events, card aggregates, loan end dates and source freshness.
 * Unknown timing must be explicitly scenario-dated; output is not verified bank availability.
 */
function forecastCashDates(input) {
  const {month,openingCents,budgetCents,reserveCents=0,events=[],residualDay,reserveDay,includeReserve=false}=input;
  const int=(n)=>Number.isSafeInteger(n)&&n>=0;
  const checked=(n)=>{if(!Number.isSafeInteger(n))throw Error("unsafe cash-date arithmetic");return n;};
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Number.isSafeInteger(openingCents)||!int(budgetCents)||!int(reserveCents)||!Array.isArray(events)||typeof includeReserve!=="boolean")throw Error("invalid inputs");
  const [year,m]=month.split("-").map(Number),days=new Date(Date.UTC(year,m,0)).getUTCDate();
  const validDay=d=>Number.isInteger(d)&&d>=1&&d<=days;
  const seen=new Set(),rows=Array.from({length:days},(_,i)=>({day:i+1,income:0,outflow:0,estimated:0}));
  let allocated=0;
  for(const e of events){
    if(!e||typeof e.id!=="string"||!e.id||seen.has(e.id)||!validDay(e.day)||!int(e.cents)||!["income","expense"].includes(e.kind)||!["verified","estimated"].includes(e.certainty)||typeof e.inBudget!=="boolean"||typeof e.settled!=="boolean")throw Error("invalid or duplicate event");
    seen.add(e.id);
    if(e.settled)throw Error("settled event requires anchor reconciliation before monthly forecast");
    if(e.kind==="income"&&e.inBudget)throw Error("income cannot consume expense budget");
    if(e.kind==="expense"&&e.inBudget)allocated=checked(allocated+e.cents);
    const row=rows[e.day-1],key=e.kind==="income"?"income":"outflow";row[key]=checked(row[key]+e.cents);
    if(e.certainty==="estimated")row.estimated=checked(row.estimated+e.cents);
  }
  const residual=checked(budgetCents-allocated);
  if(residual<0)throw Error("scheduled budget expenses exceed baseline");
  if(residual){if(!validDay(residualDay))throw Error("unallocated budget requires explicit scenario date");rows[residualDay-1].outflow=checked(rows[residualDay-1].outflow+residual);rows[residualDay-1].estimated=checked(rows[residualDay-1].estimated+residual);}
  if(includeReserve&&reserveCents){if(!validDay(reserveDay))throw Error("reserve requires explicit scenario date");rows[reserveDay-1].outflow=checked(rows[reserveDay-1].outflow+reserveCents);rows[reserveDay-1].estimated=checked(rows[reserveDay-1].estimated+reserveCents);}
  let balance=openingCents,low=balance,intradayLow=balance;
  for(const r of rows){r.opening=balance;intradayLow=Math.min(intradayLow,checked(balance-r.outflow));balance=checked(balance+checked(r.income-r.outflow));r.closing=balance;low=Math.min(low,balance);}
  return {rows,closingCents:balance,closingLowCents:low,conservativeIntradayLowCents:intradayLow,unallocatedBudgetCents:residual,estimated:rows.some(r=>r.estimated>0)};
}

function runCashDateForecastTests(){
 const base={month:"2027-02",openingCents:-100000,budgetCents:100000,reserveCents:10000,residualDay:15,events:[{id:"salary",day:9,cents:150000,kind:"income",certainty:"estimated",inBudget:false,settled:false},{id:"card",day:15,cents:80000,kind:"expense",certainty:"verified",inBudget:true,settled:false},{id:"car",day:10,cents:20000,kind:"expense",certainty:"verified",inBudget:true,settled:false}]};
 let count=0;const assert=(x)=>{if(!x)throw Error("regression failed "+count);count++};const rejects=x=>{try{forecastCashDates(x);return false}catch(e){return true}};
 const a=forecastCashDates(base);assert(a.rows.length===28);assert(a.closingCents===-50000);assert(a.closingLowCents===-100000);assert(a.unallocatedBudgetCents===0);assert(a.rows[14].outflow===80000);
 assert(forecastCashDates({...base,includeReserve:true,reserveDay:28}).closingCents===-60000);
 assert(rejects({...base,events:[...base.events,base.events[0]]}));
 assert(rejects({...base,events:[{...base.events[0],settled:true}]}));
 assert(rejects({...base,budgetCents:10}));
 assert(rejects({...base,events:[],residualDay:undefined}));
 const b=forecastCashDates({...base,month:"2028-02",events:[],residualDay:29});assert(b.rows.length===29);assert(b.closingCents===-200000);
 const c=forecastCashDates({...base,events:[{...base.events[0],day:15},base.events[1],base.events[2]]});assert(c.conservativeIntradayLowCents===-200000);assert(c.closingLowCents===-120000);
 return {passed:count};
}


/** Shared 2027 scenario engine; historical scenario assumptions remain unchanged. */
function buildCashDateAnnualScenarioShared_(input,calculate){
 const {openingCents,baseBudgetCents,reserveCents,carCents,savingCents,buildingCents,firstSalaryCents,salaryCents,benefitCents,oneOffs,includeReserve}=input;
 let opening=openingCents;const months=[];
 for(let m=1;m<=12;m++){
 const month="2027-"+String(m).padStart(2,"0");
 const e=(id,day,cents,kind,inBudget)=>({id,day,cents,kind,inBudget,certainty:"estimated",settled:false});
 const events=[e("salary",9,m===1?firstSalaryCents:salaryCents,"income",false),e("benefit",28,benefitCents,"income",false),e("saving",15,savingCents,"expense",true),e("building",28,buildingCents,"expense",true)];
 if(m<=3)events.push(e("car",10,carCents,"expense",true));
 for(const x of oneOffs.filter(x=>x.month===month))events.push(e(x.id,x.day,x.cents,x.kind,false));
 const budget=baseBudgetCents-(m>3?carCents:0);
 const result=calculate({month,openingCents:opening,budgetCents:budget,reserveCents,events,residualDay:15,reserveDay:15,includeReserve});
 const expected=opening+events.filter(x=>x.kind==="income").reduce((s,x)=>s+x.cents,0)-budget-(includeReserve?reserveCents:0)-events.filter(x=>x.kind==="expense"&&!x.inBudget).reduce((s,x)=>s+x.cents,0);
 if(result.closingCents!==expected)throw Error("Monthly reconciliation failed "+month);
 months.push({month,...result});opening=result.closingCents;
 }return months;
}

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

 const before=JSON.stringify(getSheet_('CENTRAL_QA').getRange('A5:F63').getFormulas());
 const fresh=getConfigParam_('תאריך רענון אחרון');
 const run=runCoreBetaActivation();
 if(run.status!=='CORE_BETA_ACTIVATION_PASS'||JSON.stringify(getSheet_('CENTRAL_QA').getRange('A5:F63').getFormulas())!==before||String(getConfigParam_('תאריך רענון אחרון'))!==String(fresh))throw Error('BETA_REHEARSAL_READBACK_FAILED');
 Logger.log('PASS: beta activation in isolated copy; freshness and 59 control formulas unchanged');
 const sync=betaSyntheticSyncAcceptance_();
 if(sync.status!=='ISOLATED_SYNC_RECOVERY_PASS')throw Error('BETA_SYNTHETIC_SYNC_FAILED');
 const result={status:'BETA_REHEARSAL_PASS',activation:run.status,controls:run.controls,coverage:run.coverage,integratedChecks:run.checks,syntheticSyncChecks:sync.checks,realRiseUpCalled:false,realTriggersChanged:false,productionPromoted:false,scope:'private test copy only; simulated trigger and credential'};
 Logger.log(JSON.stringify(result));return result;
}
/** dev-3.0.1 native synthetic sync/recovery acceptance.
 * Source 510fb9d1c13119b52a0762e473afb909b4f32cab; only the bound-target constant is remapped to this private test copy.
 * Real sheet writes are restricted to newly created synthetic sheets. No real RiseUp,
 * PAT, external requests, real financial tabs, real journal or trigger changes.
 * Do NOT install in CORE. Run only runIsolatedSyncRecoveryAcceptance.
 */
function betaSyntheticSyncAcceptance_(){
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss||ss.getId()!=='1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY')throw Error('STOP: wrong spreadsheet — use private test copy');
 const prefix='__SYNC_TEST_'+Utilities.getUuid().slice(0,8)+'_';
 const sheets={},created=[],results=[],journal=Object.create(null);
 const PropertiesService={getScriptProperties:()=>({getProperty:k=>journal[k]||null,setProperty:(k,v)=>{journal[k]=v;},deleteProperty:k=>{delete journal[k];}})};
 const V56 = {
  VERSION: 'V5.10.1',
  DASHBOARD_VERSION: 'dev-3.0.1',
  // DEV isolation: replace with verified CORE target only during approved promotion.
  SPREADSHEET_ID: '1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY',
  RUNTIME_PROFILE: 'rolling-qa59-dev',
  QA_CHECK_COUNT: 59,
  TIMEZONE: 'Asia/Jerusalem',
  API_BASE: 'https://input.riseup.co.il',
  SAFETY_MONTHS: 2,
  SYNC_INTERVAL_HOURS: 3,
  SYNC_STALE_HOURS: 4,
  LARGE_TRANSACTION_ALERT: 2000,
  MAX_RETRIES: 4,
  INITIAL_RETRY_MS: 1000,
  RECONCILIATION_WINDOW_DAYS: 3,
  RECONCILIATION_AMOUNT_TOLERANCE: 1,
  SHEET_NAMES: {
    DASHBOARD: 'לוח מחוונים',
    MONTHLY_BUDGET: 'תקציב חודשי',
    PLANNED_CASHFLOW: 'תזרים מתוכנן',
    TRANSACTIONS: 'תנועות',
    ANNUAL_CASHFLOW: 'גאנט תזרים שנתי', // legacy, optional
    ROLLING_FORECAST: 'תחזית מתגלגלת',
    ROLLING_PLAN: 'תוכנית 60 חודשים',
    ROLLING_WEALTH: 'תחזית הון מתגלגלת',
    CENTRAL_QA: 'בקרת תקינות',
    FRESHNESS: 'עדכניות ואימות',
    FIXED_CREDIT_MAPPING: 'מיפוי הוצאות ואשראי',
    OVERDUE_EVENTS: 'אירועים באיחור',
    TARGET_BUDGET: 'תקציב יעד 2027',
    BUDGET: 'תקציב',
    CASHFLOW: 'תזרים',
    CREDIT_CARDS: 'כרטיסי אשראי',
    LOANS: 'הלוואות',
    SAVINGS: 'חסכונות',
    GOALS: 'יעדים',
    RULES: 'כללים',
    CONFIG: 'הגדרות',
    SYNC_LOG: 'יומן סנכרון',
    VERIFICATION: 'אימות נתונים',
    FIVE_YEAR_PLAN: 'תוכנית 5 שנים',
    ALERTS: 'התראות מערכת',
    AUTOMATION_LOG: 'יומן אוטומציות'
  },
  TRANSACTION_HEADERS: [
    'transactionId','transactionDate','cashflowMonth','businessName','categoryLabel',
    'amount','direction','sourceType','source','accountNickname','accountNumberHash',
    'billingDate','isInstallment','installmentNumber','totalInstallments','isPostponed',
    'commitmentId','actualType','categoryType','lastSyncedAt','firstSeenAt'
  ],
  BUDGET_HEADERS: [
    'budgetDate','envelopeId','type','originalAmount','balancedAmount',
    'balanceDate','lastUpdatedAt','cashflowHash','rawData'
  ],
  LOG_HEADERS: [
    'זמן','פעולה','סטטוס','מספר רשומות','הודעה','cashflowHash','RiseUp lastUpdatedAt',
    'מצב סנכרון','X-Riseup-Token-Ref','משך_ms','חדשות','עודכנו','כפילויות',
    'יתרה לפני','יתרה אחרי','Health Check'
  ]
};
function syncRiseUpV5() {assertDevBoundTarget_();
  const startedAt=new Date(),startMs=Date.now();
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(10000)){safeLogSync_({action:'RiseUp Sync '+V56.VERSION,status:'SKIPPED',records:0,message:'סנכרון אחר כבר פעיל',syncState:'LOCKED'});return null;}
  const metrics={inserted:0,updated:0,unchanged:0,duplicates:0,months:[],tokenRef:'',riseupLastUpdatedAt:'',budgetUpdated:false,balanceBefore:'',balanceAfter:'',reconciliation:null};
  let recovery=null,failedHealth=null;
  try{
    validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
    const formulaGuardBefore=captureSyncFormulaGuard_();
    const pending=preflightSyncRecovery_('regular',formulaGuardBefore);
    const pat=getRiseupPat_();
    metrics.balanceBefore=getAutomaticBankBalance_();metrics.months=getSyncMonths_();
    let all=[];
    metrics.months.forEach(function(month){const r=riseupGet_('/api/external/transactions?cashflowMonth='+encodeURIComponent(month),pat);if(r&&r._meta&&r._meta.tokenRef)metrics.tokenRef=r._meta.tokenRef;const txs=requireTransactions_(r);all=all.concat(withCashflowMonth_(txs,month));});
    const currentMonth=formatMonth_(new Date());
    const budget=riseupGet_('/api/external/budget/'+encodeURIComponent(currentMonth),pat);
    if(budget&&budget._meta&&budget._meta.tokenRef)metrics.tokenRef=budget._meta.tokenRef;
    if(budget&&budget.lastUpdatedAt)metrics.riseupLastUpdatedAt=new Date(budget.lastUpdatedAt);
    const preparedBudget=prepareSyncBudget_(currentMonth,budget);
    recovery=beginSyncRecovery_('regular',formulaGuardBefore);
    const txr=upsertTransactions_(all);Object.assign(metrics,txr);
    metrics.budgetUpdated=syncBudget_(currentMonth,budget,preparedBudget,!!pending);
    applyModelIntegrityFixes_();ensureAutomaticBankBalanceFormula_();sortTransactionsChronologically_();refreshDuplicateFormulas_();SpreadsheetApp.flush();
    metrics.reconciliation=getPlannedReconciliationV59_();
    refreshFinancialViewsV510_();
    SpreadsheetApp.flush();
    metrics.formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    publishSyncRefresh_(recovery);
    setConfigParam_('מצב hash',metrics.budgetUpdated?'UPDATED':'SKIPPED_UNCHANGED','','Budget hash');
    SpreadsheetApp.flush();
    // Check again after completion markers: never report formula drift as a successful sync.
    metrics.formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    metrics.balanceAfter=getAutomaticBankBalance_();
    const health=healthCheckV56_(true);
    if(!health.ok){failedHealth=health;throw Error('SYNC_HEALTH_BLOCKED');}
    metrics.formulaGuard=assertSyncFormulaGuard_(formulaGuardBefore);
    logSync_({time:startedAt,action:'RiseUp Sync '+V56.VERSION,status:health.status,records:all.length,message:'חודשים: '+metrics.months.join(', ')+' | חדשות: '+metrics.inserted+' | עודכנו: '+metrics.updated+' | ללא שינוי: '+metrics.unchanged+' | כפילויות API: '+metrics.duplicates+' | Formula Guard PASS: '+metrics.formulaGuard.checked+' | תכנון נסרק: '+metrics.reconciliation.eligible+' | התאמות בטוחות: '+metrics.reconciliation.matched+' | לבדיקה: '+metrics.reconciliation.review,tokenRef:metrics.tokenRef,riseupLastUpdatedAt:metrics.riseupLastUpdatedAt,syncState:metrics.inserted||metrics.updated||metrics.budgetUpdated?'UPDATED':'SKIPPED_UNCHANGED',durationMs:Date.now()-startMs,inserted:metrics.inserted,updated:metrics.updated,duplicates:metrics.duplicates,balanceBefore:metrics.balanceBefore,balanceAfter:metrics.balanceAfter,health:health.summary});
    finishSyncRecovery_(recovery);
    try{showSyncToast_(metrics,health);}catch(e){console.warn('Sync completed; toast unavailable');}
    return {success:health.ok,metrics:metrics,health:health};
  }catch(e){const recoveryState=handleSyncRecoveryFailure_(recovery);safeLogSync_({time:startedAt,action:'RiseUp Sync '+V56.VERSION,status:'ERROR',records:0,message:String(e.message||e),syncState:recoveryState,durationMs:Date.now()-startMs,health:failedHealth?failedHealth.summary:'ERROR'});throw e;}
  finally{lock.releaseLock();}
}

function upsertTransactions_(transactions){const sh=getSheet_('TRANSACTIONS'),lr=sh.getLastRow(),width=V56.TRANSACTION_HEADERS.length;const existing=lr>1?sh.getRange(2,1,lr-1,width).getValues():[];const index=Object.create(null);existing.forEach(function(r,i){const key=transactionKeyFromRow_(r);if(key)index[key]=i;});let inserted=0,updated=0,unchanged=0,duplicates=0;const seenApi=Object.create(null),now=new Date(),output=existing.map(function(r){return r.slice();});transactions.forEach(function(tx){const row=normalizeTransaction_(tx,now),key=transactionKeyFromRow_(row);if(!key)return;if(seenApi[key]){duplicates++;return;}seenApi[key]=true;if(index[key]===undefined){row[20]=now;index[key]=output.length;output.push(row);inserted++;return;}const i=index[key],old=output[i];row[20]=old[20]||'';if(rowsEquivalent_(old,row,19))unchanged++;else{output[i]=row;updated++;}});if(output.length&&(inserted||updated)){ensureGridSize_(sh,output.length+1,width);sh.getRange(2,1,output.length,width).setValues(output);}return{inserted:inserted,updated:updated,unchanged:unchanged,duplicates:duplicates};}

function normalizeTransaction_(tx,now){if(!tx||typeof tx!=='object'||Array.isArray(tx))throw new Error('עסקה אינה אובייקט תקין');const rawAmount=tx.amount??tx.transactionAmount,numericAmount=numberOrNaN_(rawAmount);if(!isFinite(numericAmount))throw new Error('סכום עסקה חסר או אינו מספר תקין');const amount=Math.abs(numericAmount),month=tx.cashflowDate||tx.cashflowMonth||tx.transactionBudgetDate||'';if(month&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('חודש תזרים אינו תקין');let direction='';if(typeof tx.isIncome==='boolean')direction=tx.isIncome?'הכנסה':'הוצאה';else{direction=tx.direction||'';if(direction==='expense')direction='הוצאה';if(direction==='income')direction='הכנסה';if(direction!=='הכנסה'&&direction!=='הוצאה')throw new Error('כיוון עסקה חסר או לא מוכר; נדרש isIncome או direction תקין');}const date=parseTransactionDate_(tx.transactionDate||tx.date||tx.actualDate);if(!isValidDate_(date))throw new Error('תאריך עסקה חסר או אינו תקין');const billingRaw=tx.billingDate||tx.chargeDate,billing=parseTransactionDate_(billingRaw);if(billingRaw&&!isValidDate_(billing))throw new Error('תאריך חיוב אינו תקין');return[tx.transactionId||tx.id||'',date,month,tx.businessName||tx.description||'',tx.categoryLabel||tx.category||'',amount,direction,tx.sourceType||tx.accountType||'',tx.source||'',tx.accountNickname||tx.accountName||'',tx.accountNumberHash||'',billing,!!tx.isInstallment,tx.installmentNumber||'',tx.totalNumberOfInstallments??tx.totalNumberOfPayments??tx.totalInstallments??'',!!tx.isPostponed,tx.commitmentId||'',tx.actualType||'',tx.categoryType||'',now,''];}
function transactionKeyFromRow_(r){const id=String(r[0]??'').trim();return id?'id:'+id:(transactionFingerprintFromRow_(r)?'fp:'+transactionFingerprintFromRow_(r):'');}
function transactionFingerprintFromRow_(r){if(!r||!r.slice(0,19).some(function(v){return v!==''&&v!==null&&v!==undefined;}))return'';function day(v){return isValidDate_(v)?Utilities.formatDate(v,V56.TIMEZONE,'yyyy-MM-dd'):String(v||'');}return JSON.stringify([day(r[1]),r[3]||'',r[5]??'',r[6]||'',r[7]||'',r[8]||'',r[10]||'',day(r[11]),r[13]??'',r[14]??'']);}
function rowsEquivalent_(a,b,compareCols){for(let i=0;i<compareCols;i++){const av=a[i]instanceof Date?a[i].getTime():String(a[i]??''),bv=b[i]instanceof Date?b[i].getTime():String(b[i]??'');if(av!==bv)return false;}return true;}

function prepareSyncBudget_(month,response){if(!response||typeof response!=='object'||Array.isArray(response))throw new Error('תגובת Budget אינה תקינה');if(response.budgetDate&&response.budgetDate!==month)throw new Error('חודש התקציב אינו תואם לבקשה');const envelopes=Array.isArray(response.envelopes)?response.envelopes:(Array.isArray(response.budget)?response.budget:null);if(!envelopes)throw new Error('תגובת Budget אינה מכילה מערך תקציב תקין; הנתונים הקיימים נשמרו');const raw=stableJson_({month:month,envelopes:envelopes}),hash=sha256_(raw),previous=String(getConfigParam_('cashflowHash אחרון')||'');const rows=envelopes.map(function(env){return[month,env.id||env.envelopeId||'',env.type||env.name||'',budgetAmount_(env.originalAmount??0),budgetAmount_(env.balancedAmount??env.amount??0),parseDateSafe_(env.balanceDate),parseDateSafe_(response.lastUpdatedAt||env.lastUpdatedAt),hash,JSON.stringify(env)];});return {hash:hash,rows:rows,unchanged:previous===hash};}
function syncBudget_(month,response,prepared,forceRewrite){const plan=prepared||prepareSyncBudget_(month,response);if(plan.unchanged&&!forceRewrite)return false;const hash=plan.hash,rows=plan.rows;const sh=getSheet_('BUDGET'),previousRows=Math.max(0,sh.getLastRow()-1);ensureGridSize_(sh,rows.length+1,V56.BUDGET_HEADERS.length);if(rows.length)sh.getRange(2,1,rows.length,V56.BUDGET_HEADERS.length).setValues(rows);if(previousRows>rows.length)sh.getRange(rows.length+2,1,previousRows-rows.length,V56.BUDGET_HEADERS.length).clearContent();setConfigParam_('cashflowHash אחרון',hash,'','SHA-256 של תגובת Budget האחרונה');return true;}

function requireTransactions_(response){if(!response||!Array.isArray(response.transactions))throw new Error('תגובת Transactions אינה תקינה; הסנכרון הופסק');return response.transactions;}
function withCashflowMonth_(transactions,month){return transactions.map(function(tx){if(!tx||typeof tx!=='object'||Array.isArray(tx))throw new Error('עסקה אינה אובייקט תקין');return Object.assign({},tx,{cashflowMonth:tx.cashflowDate||tx.cashflowMonth||tx.transactionBudgetDate||month});});}
function parseTransactionDate_(v){if(v instanceof Date)return isValidDate_(v)?v:'';if(!v||typeof v!=='string')return'';if(!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v))return'';const day=v.slice(0,10);try{const d=Utilities.parseDate(day,V56.TIMEZONE,'yyyy-MM-dd');return Utilities.formatDate(d,V56.TIMEZONE,'yyyy-MM-dd')===day?d:'';}catch(e){return'';}}
function parseDateSafe_(v){if(v===''||v===null||v===undefined)return'';if(v instanceof Date)return isValidDate_(v)?v:'';if(typeof v!=='string')return'';const d=new Date(v);return isValidDate_(d)?d:'';}
function numberOrNaN_(value){if((typeof value!=='number'&&typeof value!=='string')||(typeof value==='string'&&value.trim()===''))return NaN;return Number(value);}
function isValidDate_(v){return v instanceof Date&&isFinite(v.getTime());}
function budgetAmount_(v){const n=numberOrNaN_(v);if(!isFinite(n))throw new Error('סכום תקציב אינו תקין; הנתונים הקיימים נשמרו');return n;}
function stableJson_(value){if(Array.isArray(value))return'['+value.map(stableJson_).join(',')+']';if(value&&typeof value==='object')return'{'+Object.keys(value).sort().filter(function(k){return value[k]!==undefined;}).map(function(k){return JSON.stringify(k)+':'+stableJson_(value[k]);}).join(',')+'}';return JSON.stringify(value);}
function sha256_(text){const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8);return bytes.map(function(b){const v=(b<0?b+256:b).toString(16);return v.length===1?'0'+v:v;}).join('');}
function formatMonth_(d){return Utilities.formatDate(d,V56.TIMEZONE,'yyyy-MM');}
function captureSyncFormulaGuard_(sheetReader) {
  const read=sheetReader||function(key,a1){return getSheet_(key).getRange(a1).getFormulas();};
  const result={};
  function add(key,range,firstRow,firstCol,rows,cols){
    const grid=read(key,range);
    rows.forEach(function(row){cols.forEach(function(col){
      const line=grid[row-firstRow],formula=line&&line[col-firstCol];
      if(typeof formula!=='string')throw new Error('קריאת נוסחאות לא מלאה: '+key+' R'+row+'C'+col);
      result[key+'!R'+row+'C'+col]=formula;
    });});
  }
  const sequence=function(a,b){return Array.from({length:b-a+1},function(_,i){return i+a;});};
  add('PLANNED_CASHFLOW','K4:N20',4,11,[4,5,7,16,17,20],[11,12,13,14]);
  add('CASHFLOW','E1:K32',1,5,sequence(2,32),[5]);
  add('CASHFLOW','K1:K32',1,11,sequence(1,32),[11]);
  add('CENTRAL_QA','B2:B2',2,2,[2],[2]);
  add('CENTRAL_QA','B5:E19',5,2,sequence(5,19),[2,3,5]);
  return result;
}

function compareSyncFormulaGuard_(before,after){
  const keys=Array.from(new Set(Object.keys(before).concat(Object.keys(after)))).sort();
  const changed=keys.filter(function(key){return !Object.prototype.hasOwnProperty.call(before,key)||!Object.prototype.hasOwnProperty.call(after,key)||before[key]!==after[key];});
  return {ok:changed.length===0,checked:keys.length,changed:changed};
}

function assertSyncFormulaGuard_(before,sheetReader){
  const result=compareSyncFormulaGuard_(before,captureSyncFormulaGuard_(sheetReader));
  if(!result.ok)throw new Error('SYNC_FORMULA_DRIFT: '+result.changed.length+' תאים השתנו: '+result.changed.slice(0,12).join(', '));
  return result;
}

function syncRecoveryStore_(){assertDevBoundTarget_();return PropertiesService.getScriptProperties();}
function readSyncRecovery_(){
 const raw=syncRecoveryStore_().getProperty('RISEUP_SYNC_RECOVERY_V1');if(!raw)return null;
 let j;try{j=JSON.parse(raw);}catch(e){throw Error('SYNC_RECOVERY_INVALID_JOURNAL');}
 if(!j||j.version!==1||j.target!==V56.SPREADSHEET_ID||!['regular','history'].includes(j.mode)||typeof j.digest!=='string'||typeof j.month!=='string'||!['WRITING','COMMITTING'].includes(j.phase)||!Number.isFinite(j.startedAt)||!(j.previousRefresh===null||Number.isFinite(j.previousRefresh))||!(j.proposedRefresh===null||Number.isFinite(j.proposedRefresh)))throw Error('SYNC_RECOVERY_INVALID_JOURNAL');
 return j;
}
function saveSyncRecovery_(j){syncRecoveryStore_().setProperty('RISEUP_SYNC_RECOVERY_V1',JSON.stringify(j));}
function clearSyncRecovery_(){syncRecoveryStore_().deleteProperty('RISEUP_SYNC_RECOVERY_V1');}
function syncRecoveryDigest_(snapshot){return sha256_(stableJson_(snapshot));}
function syncRefreshCell_(){
 const row=findConfigRow_('תאריך רענון אחרון',false);if(!row)throw Error('SYNC_RECOVERY_REFRESH_CELL_MISSING');
 const cell=getSheet_('CONFIG').getRange(row,2);if(cell.getFormula())throw Error('SYNC_RECOVERY_REFRESH_CELL_IS_FORMULA');return cell;
}
function syncRefreshMillis_(cell){const value=cell.getValue();if(value===''||value===null)return null;if(!isValidDate_(value))throw Error('SYNC_RECOVERY_REFRESH_VALUE_INVALID');return value.getTime();}
function restorePendingRefresh_(j){
 if(!j||j.mode!=='regular'||j.proposedRefresh===null)return;
 const cell=syncRefreshCell_(),current=syncRefreshMillis_(cell);if(current===j.previousRefresh)return;
 if(current!==j.proposedRefresh)throw Error('SYNC_RECOVERY_REFRESH_CONFLICT');
 if(j.previousRefresh===null)cell.clearContent();else cell.setValue(new Date(j.previousRefresh));
 SpreadsheetApp.flush();if(syncRefreshMillis_(cell)!==j.previousRefresh)throw Error('SYNC_RECOVERY_REFRESH_RESTORE_FAILED');
}
function preflightSyncRecovery_(mode,snapshot){
 const j=readSyncRecovery_();checkSyncQaPreflight_(j);if(!j)return null;
 restorePendingRefresh_(j);if(j.mode!==mode)throw Error('SYNC_RECOVERY_MODE_CONFLICT');
 if(j.digest!==syncRecoveryDigest_(snapshot))throw Error('SYNC_RECOVERY_FORMULA_DRIFT');
 if(j.month!==formatMonth_(new Date()))throw Error('SYNC_RECOVERY_MONTH_CHANGED');return j;
}
function beginSyncRecovery_(mode,snapshot){
 const j={version:1,target:V56.SPREADSHEET_ID,mode:mode,month:formatMonth_(new Date()),digest:syncRecoveryDigest_(snapshot),phase:'WRITING',startedAt:Date.now(),previousRefresh:mode==='regular'?syncRefreshMillis_(syncRefreshCell_()):null,proposedRefresh:null};
 setSyncQaState_('PENDING');saveSyncRecovery_(j);return j;
}
function publishSyncRefresh_(j){
 const cell=syncRefreshCell_();if(syncRefreshMillis_(cell)!==j.previousRefresh)throw Error('SYNC_RECOVERY_REFRESH_CONFLICT');
 j.phase='COMMITTING';j.proposedRefresh=Math.floor(Date.now()/1000)*1000;saveSyncRecovery_(j);
 cell.setValue(new Date(j.proposedRefresh));SpreadsheetApp.flush();if(syncRefreshMillis_(cell)!==j.proposedRefresh)throw Error('SYNC_RECOVERY_REFRESH_WRITE_FAILED');
}
function handleSyncRecoveryFailure_(j){
 if(!j){try{return readSyncRecovery_()||readSyncQaState_()!=='READY'?'RECOVERY_MANUAL_REQUIRED':'NO_WRITE_STARTED';}catch(e){return 'RECOVERY_MANUAL_REQUIRED';}}
 let failed=false;try{setSyncQaState_('PENDING');}catch(e){failed=true;}try{saveSyncRecovery_(j);}catch(e){failed=true;}try{restorePendingRefresh_(j);}catch(e){failed=true;}return failed?'RECOVERY_MANUAL_REQUIRED':'RECOVERY_PENDING';
}
function syncQaBaseFormula_(){return '=IFERROR(IF(OR(COUNTA(A5:A63)<>59,COUNTIF(E5:E63,"תקין")+COUNTIF(E5:E63,"אזהרה")+COUNTIF(E5:E63,"חסם")<>59,COUNTIF(E5:E63,"חסם")>0),"עצור — אין להציג תחזית כמאומתת",IF(COUNTIF(E5:E63,"אזהרה")>0,"דורש בדיקה","תקין")),"עצור — אין להציג תחזית כמאומתת")';}
function syncQaPublicFormula_(){return '=IFERROR(IF(AND(B65="READY",OR(B66="תקין",B66="דורש בדיקה")),B66,"עצור — אין להציג תחזית כמאומתת"),"עצור — אין להציג תחזית כמאומתת")';}
function syncQaBlocked_(){return 'עצור — אין להציג תחזית כמאומתת';}
function syncQaExpected_(state,base){return state==='READY'&&['תקין','דורש בדיקה'].includes(base)?base:syncQaBlocked_();}
function readSyncQaLayout_(){
 const sh=getSheet_('CENTRAL_QA'),gate=sh.getRange('B2'),state=sh.getRange('B65'),base=sh.getRange('B66');
 if(sh.getRange('A65').getValue()!=='מצב התאוששות סנכרון'||sh.getRange('A66').getValue()!=='שער 59 הבקרות — פנימי'||gate.getFormula()!==syncQaPublicFormula_()||base.getFormula()!==syncQaBaseFormula_()||state.getFormula())throw Error('SYNC_QA_GATE_NOT_INSTALLED_OR_CHANGED');
 return {gate:gate,state:state,base:base};
}
function readSyncQaState_(){return String(readSyncQaLayout_().state.getValue());}
function setSyncQaState_(state){
 if(!['READY','PENDING'].includes(state))throw Error('SYNC_QA_STATE_INVALID');
 const q=readSyncQaLayout_();q.state.setValue(state);SpreadsheetApp.flush();
 if(String(q.state.getValue())!==state||String(q.gate.getValue())!==syncQaExpected_(state,String(q.base.getValue())))throw Error('SYNC_QA_STATE_READBACK_FAILED');
}
function checkSyncQaPreflight_(j){
 const state=readSyncQaState_();
 if(!j&&state!=='READY')throw Error('SYNC_QA_ORPHAN_OR_INVALID_STATE');
 if(j&&state!=='PENDING')setSyncQaState_('PENDING');
}
function finishSyncRecovery_(j){
 if(!j||readSyncQaState_()!=='PENDING')throw Error('SYNC_QA_FINISH_WITHOUT_PENDING');
 clearSyncRecovery_();
 setSyncQaState_('READY');
}
/** Explicit, one-time migration in the DEV spreadsheet only. Does not run sync. */
function assertDevBoundTarget_(){
 const expected='1GhU9hiYmBWG4JyP9t7XO800keAdLKbXpmS_zVnogeFY';
 if(V56.RUNTIME_PROFILE!=='rolling-qa59-dev'||V56.SPREADSHEET_ID!==expected)throw Error('DEV_CONFIG_TARGET_MISMATCH');
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss||ss.getId()!==expected)throw Error('DEV_BOUND_TARGET_MISMATCH');
 return ss;
}
function ensureGridSize_(sh,rows,cols){if(sh.getMaxRows()<rows)sh.insertRowsAfter(sh.getMaxRows(),rows-sh.getMaxRows());if(sh.getMaxColumns()<cols)sh.insertColumnsAfter(sh.getMaxColumns(),cols-sh.getMaxColumns());}

 // Only these synthetic sheets are accessible through the extracted Core.
 const getSheet_=key=>{if(!sheets[key]||sheets[key].getParent().getId()!==ss.getId()||!sheets[key].getName().startsWith(prefix))throw Error('TEST_SHEET_BOUNDARY');return sheets[key];};
 const getSpreadsheet_=()=>{throw Error('Unexpected workbook-level access');};
 const configRows={'תאריך רענון אחרון':1,'cashflowHash אחרון':2,'מצב hash':3};
 const findConfigRow_=(key)=>configRows[key]||0;
 const getConfigParam_=key=>getSheet_('CONFIG').getRange(findConfigRow_(key),2).getValue();
 const setConfigParam_=(key,value)=>{const row=findConfigRow_(key);if(!row)throw Error('TEST_CONFIG_KEY');getSheet_('CONFIG').getRange(row,2).setValue(value);};
 const initialRefresh=new Date('2026-01-01T00:00:00Z');
 let healthFail=false,badBudget=false,logFail=false,drift=false,logs=[],counter=0;
 const month=formatMonth_(new Date());
 const synthetic={id:'synthetic-001',transactionDate:month+'-01',businessName:'Synthetic',amount:12.34,isIncome:false,sourceType:'checkingAccount'};
 const validateRequiredSheets_=()=>{for(const k of ['TRANSACTIONS','BUDGET','CONFIG','CENTRAL_QA','CASHFLOW','PLANNED_CASHFLOW'])getSheet_(k);};
 const validateSyncSchema_=()=>{if(JSON.stringify(getSheet_('TRANSACTIONS').getRange(1,1,1,21).getValues()[0])!==JSON.stringify(V56.TRANSACTION_HEADERS))throw Error('TEST_SCHEMA');};
 const validateModelLayout_=()=>{};
 const getRiseupPat_=()=> 'SYNTHETIC_ONLY';
 const getAutomaticBankBalance_=()=>0;
 const getSyncMonths_=()=>[month];
 const riseupGet_=(path,pat)=>{if(pat!=='SYNTHETIC_ONLY')throw Error('REAL_API_FORBIDDEN');counter++;if(path.startsWith('/api/external/transactions?'))return {transactions:[synthetic,{...synthetic}]};if(path.startsWith('/api/external/budget/'))return badBudget?{}:{budgetDate:month,envelopes:[{id:'synthetic-budget',type:'fixed',originalAmount:100,balancedAmount:87.66}]};throw Error('UNEXPECTED_API_PATH');};
 const applyModelIntegrityFixes_=()=>{};
 const ensureAutomaticBankBalanceFormula_=()=>{};
 const sortTransactionsChronologically_=()=>{};
 const refreshDuplicateFormulas_=()=>{};
 const getPlannedReconciliationV59_=()=>({eligible:0,matched:0,review:0});
 const refreshFinancialViewsV510_=()=>{if(drift)getSheet_('CASHFLOW').getRange('E2').setFormula('=2');};
 const healthCheckV56_=()=>({ok:!healthFail,status:healthFail?'ERROR':'WARNING',summary:'Synthetic injected health check'});
 const logSync_=x=>{if(logFail)throw Error('SYNTHETIC_LOG_FAILURE');logs.push(x);};
 const safeLogSync_=x=>logs.push(x);
 const showSyncToast_=()=>{};
 const check=(name,ok)=>{if(ok!==true)throw Error('FAIL: '+name);results.push(name);Logger.log('PASS: '+name);};
 const expectError=(re)=>{try{syncRiseUpV5();return false;}catch(e){return re.test(String(e.message||e));}};
 const qa=()=>readSyncQaState_();
 const fresh=()=>syncRefreshMillis_(syncRefreshCell_());
 const txCount=()=>getSheet_('TRANSACTIONS').getLastRow()-1;
 const txValue=()=>getSheet_('TRANSACTIONS').getRange('F2').getValue();
 const budgetCount=()=>getSheet_('BUDGET').getLastRow()-1;
 const reset=()=>{
  getSheet_('TRANSACTIONS').getRange(2,1,Math.max(1,txCount()),21).clearContent();
  getSheet_('BUDGET').getRange(2,1,Math.max(1,budgetCount()),9).clearContent();
  setConfigParam_('תאריך רענון אחרון',initialRefresh);setConfigParam_('cashflowHash אחרון','');setConfigParam_('מצב hash','');
  getSheet_('CASHFLOW').getRange('E2').setFormula('=1');
  for(const k of Object.keys(journal))delete journal[k]; // memory-only test journal
  setSyncQaState_('READY');healthFail=false;badBudget=false;logFail=false;drift=false;logs=[];counter=0;SpreadsheetApp.flush();
 };
 let outcome;
 try{
  for(const key of ['TRANSACTIONS','BUDGET','CONFIG','CENTRAL_QA','CASHFLOW','PLANNED_CASHFLOW']){
   const sh=ss.insertSheet(prefix+key);created.push(sh);sheets[key]=sh;
  }
  getSheet_('TRANSACTIONS').getRange(1,1,1,21).setValues([V56.TRANSACTION_HEADERS]);
  getSheet_('BUDGET').getRange(1,1,1,9).setValues([V56.BUDGET_HEADERS]);
  getSheet_('CONFIG').getRange('A1:B3').setValues([['תאריך רענון אחרון',initialRefresh],['cashflowHash אחרון',''],['מצב hash','']]);
  getSheet_('CENTRAL_QA').getRange('A5:E63').setValues(Array.from({length:59},(_,i)=>['Synthetic '+(i+1),0,0,'חסם','=IF(B'+(i+5)+'<=C'+(i+5)+',"תקין","חסם")']));
  getSheet_('CENTRAL_QA').getRange('A65:B66').setValues([['מצב התאוששות סנכרון','READY'],['שער 59 הבקרות — פנימי',syncQaBaseFormula_()]]);
  getSheet_('CENTRAL_QA').getRange('B2').setFormula(syncQaPublicFormula_());
  getSheet_('CASHFLOW').getRange('E2:E32').setFormula('=1');
  getSheet_('CASHFLOW').getRange('K1:K32').setFormula('=1');
  getSheet_('PLANNED_CASHFLOW').getRange('K4:N20').setFormula('=1');
  SpreadsheetApp.flush();
  check('native formula guard covers 133 cells',Object.keys(captureSyncFormulaGuard_()).length===133);
  check('initial gate READY',qa()==='READY'&&getSheet_('CENTRAL_QA').getRange('B2').getValue()==='תקין');
  badBudget=true;
  check('invalid budget rejected before writes',expectError(/Budget/)&&txCount()===0&&budgetCount()===0&&!readSyncRecovery_()&&fresh()===initialRefresh.getTime());
  badBudget=false;healthFail=true;
  check('injected failure after transaction and budget writes',expectError(/SYNC_HEALTH_BLOCKED/)&&txCount()===1&&budgetCount()===1);
  check('failure preserves refresh and blocks QA',qa()==='PENDING'&&getSheet_('CENTRAL_QA').getRange('B2').getValue()===syncQaBlocked_()&&fresh()===initialRefresh.getTime()&&!!readSyncRecovery_());
  healthFail=false;
  const replay=syncRiseUpV5();
  check('retry succeeds without duplicate transaction',replay.success&&replay.metrics.inserted===0&&replay.metrics.unchanged===1&&replay.metrics.duplicates===1&&txCount()===1&&Math.abs(txValue()-12.34)<0.001);
  check('retry restores READY, clears journal and publishes refresh',qa()==='READY'&&!readSyncRecovery_()&&fresh()>initialRefresh.getTime()&&getSheet_('CENTRAL_QA').getRange('B2').getValue()==='תקין');
  const again=syncRiseUpV5();
  check('repeated sync remains idempotent',again.success&&again.metrics.inserted===0&&again.metrics.updated===0&&again.metrics.unchanged===1&&!again.metrics.budgetUpdated&&budgetCount()===1);
  reset();logFail=true;
  check('log failure fails closed and restores freshness',expectError(/SYNTHETIC_LOG_FAILURE/)&&qa()==='PENDING'&&fresh()===initialRefresh.getTime()&&!!readSyncRecovery_());
  logFail=false;
  check('log failure replay succeeds',syncRiseUpV5().success&&txCount()===1&&qa()==='READY'&&!readSyncRecovery_());
  reset();drift=true;
  check('formula drift blocks sync',expectError(/SYNC_FORMULA_DRIFT/)&&qa()==='PENDING'&&fresh()===initialRefresh.getTime()&&!!readSyncRecovery_());
  drift=false;const before=counter;
  check('formula drift prevents unsafe retry',expectError(/SYNC_RECOVERY_FORMULA_DRIFT/)&&counter===before&&qa()==='PENDING');
  outcome={status:'ISOLATED_SYNC_RECOVERY_PASS',source:'510fb9d1c13119b52a0762e473afb909b4f32cab',checks:results.length,nativeSyntheticSheets:true,realRiseUpCalled:false,realFinancialTabsChanged:false,realJournalChanged:false,productionPromoted:false};
 }finally{
  // Delete only sheets created in this exact invocation, never any original tab.
  for(const sh of created.slice().reverse()){
   if(sh.getParent().getId()!==ss.getId()||!sh.getName().startsWith(prefix))throw Error('TEST_CLEANUP_BOUNDARY');
   ss.deleteSheet(sh);
  }
  SpreadsheetApp.flush();
  if(ss.getSheets().some(sh=>sh.getName().startsWith(prefix)))throw Error('TEST_CLEANUP_FAILED');
  Logger.log('PASS: synthetic test sheets removed');
 }
 Logger.log(JSON.stringify(outcome));return outcome;
}

