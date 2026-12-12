/** CORE ONLY — bank anchor parity candidate based on recovered CORE source 201c728. NOT an approved release. Back up Code.gs; run checkCoreBankAnchorParityReadOnly, then installCoreBankAnchorParity, then syncRiseUpV5. Never run setup or trigger installation for this patch. */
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
  // CORE-only incident recovery candidate; no release approval implied.
  SPREADSHEET_ID: '1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM',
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

function onOpen() { accountantMenuInstall_(); }

function onInstall() { onOpen(); }

function setupV56() {assertCoreBoundTarget_();accountantMenuAssertIdle_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('המערכת בשימוש. נסה שוב בעוד מספר שניות.');
  try{accountantMenuAssertIdle_();validateRequiredSheets_();
    validateSyncSchema_();
    validateModelLayout_();
    assertCoreAnchorParityReady_();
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

function syncRiseUpV5() {assertCoreBoundTarget_();accountantMenuAssertIdle_();
  const startedAt=new Date(),startMs=Date.now();
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(10000)){safeLogSync_({action:'RiseUp Sync '+V56.VERSION,status:'SKIPPED',records:0,message:'סנכרון אחר כבר פעיל',syncState:'LOCKED'});return null;}
  const metrics={inserted:0,updated:0,unchanged:0,duplicates:0,months:[],tokenRef:'',riseupLastUpdatedAt:'',budgetUpdated:false,balanceBefore:'',balanceAfter:'',reconciliation:null};
  let recovery=null,failedHealth=null;
  try{accountantMenuAssertIdle_();validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
    assertCoreAnchorParityReady_();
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

function syncRiseUpHistory12MonthsV5(){assertCoreBoundTarget_();accountantMenuAssertIdle_();
  const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error('סנכרון אחר פעיל.');const start=Date.now();let recovery=null,failedHealth=null;
  try{accountantMenuAssertIdle_();validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();assertCoreAnchorParityReady_();const formulaGuardBefore=captureSyncFormulaGuard_();preflightSyncRecovery_('history',formulaGuardBefore);const pat=getRiseupPat_();const months=[];const now=new Date();months.push.apply(months,syncMonthsAt_(now,12).reverse());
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

function promptVerifiedBankBalanceV5(){return accountantMenuBankAnchor();}

function refreshForecastsV5(){assertCoreBoundTarget_();accountantMenuAssertIdle_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw new Error('סנכרון פעיל');try{accountantMenuAssertIdle_();validateRequiredSheets_();validateSyncSchema_();assertCoreAnchorParityReady_();applyModelIntegrityFixes_();ensureAutomaticBankBalanceFormula_();sortTransactionsChronologically_();refreshDuplicateFormulas_();SpreadsheetApp.flush();refreshFinancialViewsV510_();SpreadsheetApp.flush();const h=healthCheckV56_();logSync_({action:'Forecast Refresh '+V56.VERSION,status:h.status,records:0,message:'רענון הפניות ללא שינוי הנחות',syncState:'FORECAST_REFRESH',health:h.summary});getSpreadsheet_().toast(h.summary,'רואה חשבון',8);return h;}finally{lock.releaseLock();}}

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
 assertCoreAnchorParityReady_();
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

function ensureAutomaticBankBalanceFormula_(){const sh=getSheet_('CONFIG');const balanceRow=findConfigRow_('יתרת עו״ש נוכחית ידנית',false);const anchorRow=findConfigRow_('תאריך ושעת יתרת עו״ש',false);if(!balanceRow||!anchorRow)throw new Error('חסרים פרטי עוגן יתרת עו״ש בהגדרות');const row=findConfigRow_('יתרת עו״ש מחושבת אוטומטית',true);ensureGridSize_(sh,row,4);sh.getRange(row,1).setValue('יתרת עו״ש מחושבת אוטומטית');sh.getRange(row,2).setFormula(bankBalanceFormula_('B'+balanceRow,'B'+anchorRow));sh.getRange(row,2).setNumberFormat('#,##0.00 ₪');sh.getRange(row,3).setValue('₪');const note='אומדן: עוגן + תנועות בנק מיום שאחרי העוגן ועד היום, וכן תנועות ביום העוגן לפי מצב העוגן: כולן אם אינו כולל תנועות, אחרת רק אלו שנקלטו אחריו. firstSeenAt היסטורי אינו בהכרח אמין; נדרשת התאמה לבנק. עסקאות עתידיות אינן יתרה נוכחית.';sh.getRange(row,4).setValue(note);sh.getRange(row,2).setNote(note);}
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
/** CORE bound-project guard. Never open or mutate another workbook from a mismatched project. */
function assertCoreBoundTarget_(){
 const expected='1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM';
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

// Keep the bank component of anchor-day forecast and calculated balance on one policy.
// firstSeenAt is ingestion time, NOT bank posting time. Central QA B20 retains the uncertainty.
function bankDaySumFormula_(direction,day,after){
 if(direction!=='הכנסה'&&direction!=='הוצאה')throw Error('BANK_DIRECTION_INVALID');
 const b="'תנועות'!B2:B",h="'תנועות'!H2:H",g="'תנועות'!G2:G",f="'תנועות'!F2:F",u="'תנועות'!U2:U";
 return 'SUMIFS('+f+','+h+',"checkingAccount",'+g+',"'+direction+'",'+b+',">="&INT('+day+'),'+b+',"<"&INT('+day+')+1'+(after?','+u+',">"&'+after:'')+')';
}
function anchorDayBankMovementFormula_(direction,anchor,mode){
 return 'IF(REGEXMATCH('+mode+',"אינו כולל תנועות"),'+bankDaySumFormula_(direction,anchor,'')+','+bankDaySumFormula_(direction,anchor,anchor)+')';
}
function legacyBankBalanceFormula_(balance,anchor){function sum(direction,sameDay){const base="SUMIFS('תנועות'!F2:F,'תנועות'!H2:H,\"checkingAccount\",'תנועות'!G2:G,\""+direction+'\",';const dates=sameDay?"'תנועות'!B2:B,\">=\"&INT("+anchor+"),'תנועות'!B2:B,\"<\"&INT("+anchor+")+1,'תנועות'!U2:U,\">\"&"+anchor+",":"'תנועות'!B2:B,\">=\"&INT("+anchor+")+1,";return base+dates+"'תנועות'!B2:B,\"<\"&TODAY()+1)";}return '=IF(OR(NOT(ISNUMBER('+balance+')),NOT(ISNUMBER('+anchor+'))),"",'+balance+'+'+sum('הכנסה',false)+'-'+sum('הוצאה',false)+'+'+sum('הכנסה',true)+'-'+sum('הוצאה',true)+')';}
function bankBalanceFormula_(balance,anchor){
 const mode=balance.replace(/B(\d+)$/,'D$1');
 if(mode===balance)throw Error('BANK_ANCHOR_REFERENCE_INVALID');
 function later(direction){return "SUMIFS('תנועות'!F2:F,'תנועות'!H2:H,\"checkingAccount\",'תנועות'!G2:G,\""+direction+"\",'תנועות'!B2:B,\">=\"&INT("+anchor+")+1,'תנועות'!B2:B,\"<\"&TODAY()+1)";}
 return '=IF(OR(NOT(ISNUMBER('+balance+')),NOT(ISNUMBER('+anchor+'))),"",'+balance+'+'+later('הכנסה')+'-'+later('הוצאה')+'+'+anchorDayBankMovementFormula_('הכנסה',anchor,mode)+'-'+anchorDayBankMovementFormula_('הוצאה',anchor,mode)+')';
}
// Refuse unfamiliar formulas instead of overwriting planned events or card reconciliation.
function anchorForecastFormula_(formula,direction){
 const prefix='=IF(A2="","",';
 const old='IF(REGEXMATCH(\'הגדרות\'!$D$9,"אינו כולל תנועות"),SUMIFS(\'תנועות\'!$F$2:$F,\'תנועות\'!$B$2:$B,">="&A2,\'תנועות\'!$B$2:$B,"<"&A2+1,\'תנועות\'!$H$2:$H,"checkingAccount",\'תנועות\'!$G$2:$G,"'+direction+'"),0)';
 const next=anchorDayBankMovementFormula_(direction,"'הגדרות'!$B$12","'הגדרות'!$D$9");
 if(formula.startsWith(prefix+next+'+SUMPRODUCT('))return formula;
 if(!formula.startsWith(prefix+old+'+SUMPRODUCT('))throw Error('BANK_ANCHOR_FORECAST_LAYOUT_CHANGED');
 return prefix+next+formula.slice((prefix+old).length);
}
function bankAnchorParityPlan_(formulas){
 if(!Array.isArray(formulas)||formulas.length!==2||formulas.some(f=>typeof f!=='string'))throw Error('BANK_ANCHOR_FORECAST_LAYOUT_CHANGED');
 return [anchorForecastFormula_(formulas[0],'הכנסה'),anchorForecastFormula_(formulas[1],'הוצאה')];
}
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
function refreshFinancialViewsV510_(){const snapshot=getFinancialSnapshotV510_();refreshBudgetViewKpisV510_(snapshot);return snapshot;}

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
/** Incident recovery: do not migrate QA or install triggers. The CORE gate already exists. */
function checkCoreRecoveryReadOnly(){return checkCoreBankAnchorParityReadOnly();}

// Explicit CORE migration. Persist formula-only preimage before any change. No bank data or token in journal.
const CORE_ANCHOR_JOURNAL_KEY='CORE_ANCHOR_PARITY_MIGRATION_V1';
const CORE_ANCHOR_BACKUP_KEY='CORE_ANCHOR_PARITY_PREIMAGE_V1';
function coreAnchorJournal_(key){
 const raw=syncRecoveryStore_().getProperty(key||CORE_ANCHOR_JOURNAL_KEY);if(!raw)return null;
 let j;try{j=JSON.parse(raw);}catch(e){throw Error('CORE_ANCHOR_JOURNAL_INVALID');}
 if(!j||j.version!==1||j.target!==V56.SPREADSHEET_ID||!Array.isArray(j.old)||j.old.length!==2||j.old.some(f=>typeof f!=='string')||typeof j.balance!=='string'||!Array.isArray(j.next)||j.next.length!==2||j.next.some(f=>typeof f!=='string')||typeof j.nextBalance!=='string')throw Error('CORE_ANCHOR_JOURNAL_INVALID');
 if(JSON.stringify(bankAnchorParityPlan_(j.old))!==JSON.stringify(j.next)||j.nextBalance!==bankBalanceFormula_('B9','B12')||![legacyBankBalanceFormula_('B9','B12'),j.nextBalance].includes(j.balance))throw Error('CORE_ANCHOR_JOURNAL_INVALID');
 return j;
}
function coreAnchorCells_(){
 if(findConfigRow_('יתרת עו״ש נוכחית ידנית',false)!==9||findConfigRow_('תאריך ושעת יתרת עו״ש',false)!==12||findConfigRow_('יתרת עו״ש מחושבת אוטומטית',false)!==21)throw Error('CORE_ANCHOR_CONFIG_LAYOUT_CHANGED');
 const cash=getSheet_('CASHFLOW'),cfg=getSheet_('CONFIG');
 return {cash:cash,cfg:cfg,pair:cash.getRange('C2:D2'),balance:cfg.getRange('B21')};
}
function coreAnchorState_(){
 const c=coreAnchorCells_(),old=c.pair.getFormulas()[0],balance=c.balance.getFormula(),next=bankAnchorParityPlan_(old),nextBalance=bankBalanceFormula_('B9','B12');
 const readyFlags=old.map((f,i)=>f===next[i]);if(readyFlags.some(Boolean)&&!readyFlags.every(Boolean))throw Error('CORE_ANCHOR_PARTIAL_INSTALL');
 const pairReady=readyFlags.every(Boolean),balReady=balance===nextBalance;
 if(!balReady&&balance!==legacyBankBalanceFormula_('B9','B12'))throw Error('CORE_ANCHOR_BALANCE_LAYOUT_CHANGED');
 if(pairReady!==balReady)throw Error('CORE_ANCHOR_PARTIAL_INSTALL');
 return {cells:c,old:old,balance:balance,next:next,nextBalance:nextBalance,ready:pairReady&&balReady};
}
function assertCoreAnchorParityReady_(){
 if(coreAnchorJournal_())throw Error('CORE_ANCHOR_MIGRATION_PENDING');
 if(!coreAnchorState_().ready)throw Error('CORE_ANCHOR_INSTALL_REQUIRED');
}
function coreAnchorPreflight_(){
 const ss=assertCoreBoundTarget_();if(ss.getSpreadsheetTimeZone()!==V56.TIMEZONE)throw Error('CORE_TIMEZONE_MISMATCH');
 validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
 if(coreAnchorJournal_()||readSyncRecovery_())throw Error('CORE_ANCHOR_RECOVERY_PENDING');
 const q=readCentralQa_();if(q.errors.length||q.recoveryState!=='READY')throw Error('CORE_QA_NOT_READY');
 const models=readRollingModelStatus_();if([models.annual.status,models.plan.status,models.wealth.status].some(v=>v!=='תקין'))throw Error('CORE_MODEL_CHECK_FAILED');
 const st=coreAnchorState_(),anchor=st.cells.cfg.getRange('B12').getValue(),value=st.cells.cfg.getRange('B9').getValue();
 if(!isValidDate_(anchor)||anchor.getTime()>Date.now()||typeof value!=='number'||!isFinite(value))throw Error('CORE_BANK_ANCHOR_INVALID');
 getRiseupPat_(); // Local existence only. No external calls or token output.
 return {state:st,qa:q.counts};
}
function checkCoreBankAnchorParityReadOnly(){
 const p=coreAnchorPreflight_();
 const out={status:'CORE_ANCHOR_PREFLIGHT_PASS',readOnly:true,migrationNeeded:!p.state.ready,qa:p.qa,releaseApproved:false};
 console.log(JSON.stringify(out));return out;
}
// Independent numeric check of the bank-only component. The uncertain inclusion policy is NOT bank verification.
function coreAnchorExpected_(rows,anchor,value,mode,now){
 const ad=dayKey_(anchor),td=dayKey_(now);let after=0,lateIncome=0,lateExpense=0,allIncome=0,allExpense=0;
 if(!ad||!td||ad>td||typeof value!=='number'||!isFinite(value))throw Error('CORE_ANCHOR_NUMERIC_INPUT');
 const before=/אינו כולל תנועות/.test(String(mode||''));
 rows.forEach(r=>{
  if(r[7]!=='checkingAccount')return;
  const day=dayKey_(r[1]);if(!day||day<ad||day>td)return;
  const a=r[5],income=r[6]==='הכנסה',expense=r[6]==='הוצאה';
  if(typeof a!=='number'||!isFinite(a)||a<0||(!income&&!expense))throw Error('CORE_ANCHOR_TX_INVALID');
  if(day>ad){after+=(income?a:-a);return;}
  if(income)allIncome+=a;else allExpense+=a;
  if(isValidDate_(r[20])&&r[20].getTime()>anchor.getTime()){if(income)lateIncome+=a;else lateExpense+=a;}
 });
 const income=before?allIncome:lateIncome,expense=before?allExpense:lateExpense;
 return {current:value+after+income-expense,deltaIncome:before?0:lateIncome,deltaExpense:before?0:lateExpense};
}
function coreAnchorNumbers_(c){
 const anchor=c.cfg.getRange('B12').getValue(),v=c.cfg.getRange('B9').getValue(),mode=c.cfg.getRange('D9').getValue();
 const tx=getSheet_('TRANSACTIONS'),rows=tx.getLastRow()>1?tx.getRange(2,1,tx.getLastRow()-1,21).getValues():[];
 return coreAnchorExpected_(rows,anchor,v,mode,new Date());
}
function coreAnchorSameNumber_(a,b){return typeof a==='number'&&typeof b==='number'&&isFinite(a)&&isFinite(b)&&Math.abs(a-b)<0.005;}
function verifyCoreAnchorNative_(c,expected,prior){
 if(!coreAnchorState_().ready)throw Error('CORE_ANCHOR_READBACK_FAILED');
 const day=c.cash.getRange('A2:G2').getValues()[0],end=endOfCashflow_(c.cash.getRange('A2:G32').getValues()).value;
 if(!coreAnchorSameNumber_(c.balance.getValue(),expected.current)||!coreAnchorSameNumber_(day[6],day[1]+day[2]-day[3]-day[4]))throw Error('CORE_ANCHOR_NUMERIC_PARITY_FAILED');
 if(prior&&(!coreAnchorSameNumber_(day[2],prior.income+expected.deltaIncome)||!coreAnchorSameNumber_(day[3],prior.expense+expected.deltaExpense)||!coreAnchorSameNumber_(end,prior.end+expected.deltaIncome-expected.deltaExpense)))throw Error('CORE_ANCHOR_FORECAST_DELTA_FAILED');
 const q=readSyncQaLayout_(),range=getSheet_('CENTRAL_QA').getRange('A5:F63'),result=evaluateCentralQa_(String(q.base.getValue()),q.base.getFormula(),range.getValues(),range.getFormulas());
 if(result.errors.length)throw Error('CORE_ANCHOR_NATIVE_QA_FAILED: '+result.errors.join(' | '));
 const rolling=getSheet_('ROLLING_FORECAST').getRange('B5').getValue();if(!coreAnchorSameNumber_(rolling,end))throw Error('CORE_ANCHOR_ROLLING_LINK_FAILED');
 const models=readRollingModelStatus_();if([models.annual.status,models.plan.status,models.wealth.status].some(v=>v!=='תקין'))throw Error('CORE_ANCHOR_MODEL_CHECK_FAILED');
 return {qa:result.counts,estimatedBalance:c.balance.getValue(),monthEnd:end};
}
// Roll back only formula cells whose current contents are known old/new versions; no blind overwrite.
function restoreCoreAnchorJournal_(j){
 if(readSyncRecovery_())throw Error('CORE_ANCHOR_SYNC_RECOVERY_CONFLICT');
 const c=coreAnchorCells_(),cur=c.pair.getFormulas()[0],bal=c.balance.getFormula();
 if(cur.some((f,i)=>f!==j.old[i]&&f!==j.next[i])||(bal!==j.balance&&bal!==j.nextBalance))throw Error('CORE_ANCHOR_ROLLBACK_CONFLICT');
 setSyncQaState_('PENDING');
 c.pair.setFormulas([j.old]);c.balance.setFormula(j.balance);SpreadsheetApp.flush();
 if(c.pair.getFormulas()[0].some((f,i)=>f!==j.old[i])||c.balance.getFormula()!==j.balance)throw Error('CORE_ANCHOR_ROLLBACK_FAILED');
 const q=readSyncQaLayout_(),range=getSheet_('CENTRAL_QA').getRange('A5:F63'),qa=evaluateCentralQa_(String(q.base.getValue()),q.base.getFormula(),range.getValues(),range.getFormulas());
 if(qa.errors.length)throw Error('CORE_ANCHOR_ROLLBACK_QA_FAILED');
 setSyncQaState_('READY');syncRecoveryStore_().deleteProperty(CORE_ANCHOR_JOURNAL_KEY);
}
function rollbackCoreBankAnchorParity(){
 assertCoreBoundTarget_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('CORE_ANCHOR_LOCK_BUSY');
 try{let j=coreAnchorJournal_();if(!j){j=coreAnchorJournal_(CORE_ANCHOR_BACKUP_KEY);if(!j)throw Error('CORE_ANCHOR_NO_BACKUP');if(readSyncRecovery_()||readSyncQaState_()!=='READY')throw Error('CORE_ANCHOR_ROLLBACK_RECOVERY_CONFLICT');const c=coreAnchorCells_();if(c.pair.getFormulas()[0].some((f,i)=>f!==j.next[i])||c.balance.getFormula()!==j.nextBalance)throw Error('CORE_ANCHOR_ROLLBACK_CONFLICT');syncRecoveryStore_().setProperty(CORE_ANCHOR_JOURNAL_KEY,JSON.stringify(j));}restoreCoreAnchorJournal_(j);const out={status:'CORE_ANCHOR_ROLLBACK_PASS',restorePreviousCodeRequired:true};console.log(JSON.stringify(out));return out;}finally{lock.releaseLock();}
}
function installCoreBankAnchorParity(){
 assertCoreBoundTarget_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('CORE_ANCHOR_LOCK_BUSY');
 try{
  const p=coreAnchorPreflight_(),s=p.state,c=s.cells,expected=coreAnchorNumbers_(c);
  if(s.ready){const out={status:'CORE_ANCHOR_PARITY_PASS',changed:false,...verifyCoreAnchorNative_(c,expected,null),bankInclusionVerified:false,releaseApproved:false};console.log(JSON.stringify(out));return out;}
  const v=c.cash.getRange('C2:D2').getValues()[0],prior={income:v[0],expense:v[1],end:endOfCashflow_(c.cash.getRange('A2:G32').getValues()).value};
  if(![prior.income,prior.expense,prior.end].every(x=>typeof x==='number'&&isFinite(x)))throw Error('CORE_ANCHOR_PRIOR_VALUE_INVALID');
  const j={version:1,target:V56.SPREADSHEET_ID,old:s.old,balance:s.balance,next:s.next,nextBalance:s.nextBalance};
  syncRecoveryStore_().setProperty(CORE_ANCHOR_BACKUP_KEY,JSON.stringify(j));
  if(!coreAnchorJournal_(CORE_ANCHOR_BACKUP_KEY))throw Error('CORE_ANCHOR_BACKUP_READBACK_FAILED');
  syncRecoveryStore_().setProperty(CORE_ANCHOR_JOURNAL_KEY,JSON.stringify(j));
  try{
   if(!coreAnchorJournal_())throw Error('CORE_ANCHOR_JOURNAL_READBACK_FAILED');
   setSyncQaState_('PENDING');
   c.pair.setFormulas([s.next]);c.balance.setFormula(s.nextBalance);SpreadsheetApp.flush();
   const evidence=verifyCoreAnchorNative_(c,expected,prior);
   setSyncQaState_('READY');syncRecoveryStore_().deleteProperty(CORE_ANCHOR_JOURNAL_KEY);
   const out={status:'CORE_ANCHOR_PARITY_PASS',changed:true,...evidence,bankInclusionVerified:false,releaseApproved:false};console.log(JSON.stringify(out));return out;
  }catch(e){try{restoreCoreAnchorJournal_(j);}catch(rollback){throw Error('CORE_ANCHOR_RECOVERY_REQUIRED: '+String(rollback.message||rollback));}throw Error('CORE_ANCHOR_ROLLED_BACK: '+String(e.message||e));}
 }finally{lock.releaseLock();}
}


// Accountant compact menu candidate: no new trigger or external API.
// Financial mutation uses a local recovery journal, the existing script lock and QA gate.
const ACCOUNTANT_MENU_ANCHOR_KEY_='ACCOUNTANT_MENU_ANCHOR_UPDATE_V1';
const ACCOUNTANT_MENU_ANCHOR_CELLS_=['B9','D9','B12'];
function accountantMenuInstall_(){
  assertCoreBoundTarget_();
  SpreadsheetApp.getUi().createMenu('💼 רואה חשבון')
    .addItem('🔄 סנכרון עכשיו','runV5Now')
    .addItem('עדכון יתרת עו״ש','accountantMenuBankAnchor')
    .addItem('רענון תחזיות','accountantMenuRefreshForecasts')
    .addItem('בדיקת תקינות המערכת','accountantMenuHealth')
    .addItem('סטטוס סנכרון אחרון','accountantMenuLastSync')
    .addToUi();
}
function accountantMenuAssertIdle_(){
  assertCoreBoundTarget_();
  if(syncRecoveryStore_().getProperty(ACCOUNTANT_MENU_ANCHOR_KEY_))throw Error('MENU_ANCHOR_RECOVERY_PENDING');
}
function accountantMenuRefreshForecasts(){
  assertCoreBoundTarget_();accountantMenuAssertIdle_();
  const ui=SpreadsheetApp.getUi();
  if(ui.alert('רענון תחזיות','לרענן את החישובים הקיימים ללא שינוי הנחות?',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
  return refreshForecastsV5();
}
function accountantMenuHealth(){
  assertCoreBoundTarget_();accountantMenuAssertIdle_();return healthCheckV5();
}
function accountantMenuLastSync(){
  assertCoreBoundTarget_();const sh=getSheet_('SYNC_LOG'),ui=SpreadsheetApp.getUi(),lr=sh.getLastRow();
  if(lr<2){ui.alert('סטטוס סנכרון אחרון','אין רשומת סנכרון זמינה.',ui.ButtonSet.OK);return null;}
  const headers=sh.getRange(1,1,1,sh.getLastColumn()).getDisplayValues()[0];
  const expected=V56.LOG_HEADERS.slice(0,8);
  if(expected.some((h,i)=>headers[i]!==h))throw Error('MENU_SYNC_LOG_SCHEMA_CHANGED');
  // Find the last actual regular/history sync attempt, not a forecast refresh.
  // Read backward in bounded chunks; never output token reference or transaction data.
  let row=null;
  for(let end=lr;end>=2&&!row;){const start=Math.max(2,end-99);const rows=sh.getRange(start,1,end-start+1,8).getDisplayValues();
    for(let i=rows.length-1;i>=0;i--)if(/^RiseUp (?:Sync|History)\b/.test(rows[i][1])){row=rows[i];break;}
    end=start-1;
  }
  const refresh=formatDateTime_(getConfigParam_('תאריך רענון אחרון'));
  const result=row?{attempt:row[0],status:row[2],records:row[3],state:row[7],lastRefresh:refresh}:{attempt:null,lastRefresh:refresh};
  ui.alert('סטטוס סנכרון אחרון',row?'ניסיון אחרון: '+row[0]+'\nתוצאה: '+row[2]+'\nרשומות: '+row[3]+'\nמצב: '+row[7]+'\nרענון אחרון שנרשם: '+refresh:'לא נמצאה רשומת RiseUp מתאימה.\nרענון אחרון שנרשם: '+refresh,ui.ButtonSet.OK);
  return result;
}
function accountantMenuParseAmount_(input){
  const s=String(input).trim();
  if(!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s))throw Error('יש להזין מספר תקין, עד שתי ספרות אחרי הנקודה.');
  const value=Number(s.replace(/,/g,''));
  if(!Number.isFinite(value)||!Number.isSafeInteger(Math.round(value*100)))throw Error('סכום אינו תקין.');
  return value;
}
function accountantMenuParseTime_(input,now){
  const s=String(input).trim(),fmt='dd/MM/yyyy HH:mm',tz=V56.TIMEZONE;
  if(!/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/.test(s))throw Error('מועד נדרש בפורמט DD/MM/YYYY HH:mm.');
  const d=Utilities.parseDate(s,tz,fmt);
  if(!isValidDate_(d)||Utilities.formatDate(d,tz,fmt)!==s||d.getTime()>now.getTime()||dayKey_(d)!==dayKey_(now))throw Error('יש להזין מועד צפייה מהיום שאינו בעתיד.');
  if([-3600000,3600000].some(ms=>Utilities.formatDate(new Date(d.getTime()+ms),tz,fmt)===s))throw Error('מועד לא חד-משמעי עקב שינוי שעון.');
  return d;
}
function accountantMenuAnchorSnapshot_(sh){
  return ACCOUNTANT_MENU_ANCHOR_CELLS_.map((a,i)=>{const c=sh.getRange(a),v=c.getValue();
    if(c.getFormula())throw Error('MENU_ANCHOR_FORMULA_IN_INPUT');
    if(i===2){if(!isValidDate_(v))throw Error('MENU_ANCHOR_INVALID_DATE');return v.getTime();}
    if(i===0&&(typeof v!=='number'||!Number.isFinite(v)))throw Error('MENU_ANCHOR_INVALID_AMOUNT');
    if(i===1&&typeof v!=='string')throw Error('MENU_ANCHOR_INVALID_MODE');
    return v;
  });
}
function accountantMenuAnchorFormulaCheck_(){
  const sh=getSheet_('CONFIG'),cash=getSheet_('CASHFLOW');
  if(findConfigRow_('יתרת עו״ש נוכחית ידנית',false)!==9||findConfigRow_('תאריך ושעת יתרת עו״ש',false)!==12||findConfigRow_('יתרת עו״ש מחושבת אוטומטית',false)!==21)throw Error('MENU_ANCHOR_LAYOUT_CHANGED');
  const pair=cash.getRange('C2:D2').getFormulas()[0];
  if(JSON.stringify(bankAnchorParityPlan_(pair))!==JSON.stringify(pair)||sh.getRange('B21').getFormula()!==bankBalanceFormula_('B9','B12'))throw Error('MENU_ANCHOR_FORMULA_PARITY_REQUIRED');
  return sh;
}
function accountantMenuAnchorPreflight_(){
  const ss=assertCoreBoundTarget_();
  if(ss.getSpreadsheetTimeZone()!==V56.TIMEZONE)throw Error('MENU_TIMEZONE_MISMATCH');
  accountantMenuAssertIdle_();validateRequiredSheets_();validateSyncSchema_();validateModelLayout_();
  assertCoreAnchorParityReady_();
  if(readSyncRecovery_()||readSyncQaState_()!=='READY')throw Error('MENU_SYNC_RECOVERY_PENDING');
  const q=readCentralQa_();if(q.errors.length||q.recoveryState!=='READY')throw Error('MENU_QA_BLOCKED');
  const sh=accountantMenuAnchorFormulaCheck_();
  accountantMenuVerifyAnchor_(sh,accountantMenuAnchorSnapshot_(sh),false);
  return sh;
}
function accountantMenuWriteAnchor_(sh,snapshot){
  ACCOUNTANT_MENU_ANCHOR_CELLS_.forEach((a,i)=>sh.getRange(a).setValue(i===2?new Date(snapshot[i]):snapshot[i]));
  SpreadsheetApp.flush();
}
function accountantMenuVerifyAnchor_(sh,snapshot,pending){
  if(JSON.stringify(accountantMenuAnchorSnapshot_(sh))!==JSON.stringify(snapshot))throw Error('MENU_ANCHOR_READBACK_FAILED');
  accountantMenuAnchorFormulaCheck_();
  const anchor=new Date(snapshot[2]),now=new Date(),ad=dayKey_(anchor),td=dayKey_(now);
  if(!ad||ad>td||anchor.getTime()>now.getTime())throw Error('MENU_ANCHOR_TIME_INVALID');
  // Independent reconciliation of the existing bank-only/late-ingestion rule.
  const tx=getSheet_('TRANSACTIONS'),rows=tx.getLastRow()>1?tx.getRange(2,1,tx.getLastRow()-1,21).getValues():[];
  let expected=snapshot[0];const before=/אינו כולל תנועות/.test(snapshot[1]);
  rows.forEach(r=>{if(r[7]!=='checkingAccount')return;const day=dayKey_(r[1]);
    if(!day||day<ad||day>td)return;
    if(typeof r[5]!=='number'||!Number.isFinite(r[5])||r[5]<0||!['הכנסה','הוצאה'].includes(r[6]))throw Error('MENU_ANCHOR_TRANSACTION_INVALID');
    if(day>ad||before||(isValidDate_(r[20])&&r[20].getTime()>anchor.getTime()))expected+=(r[6]==='הכנסה'?r[5]:-r[5]);
  });
  const eq=(a,b)=>typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.005;
  if(!eq(sh.getRange('B21').getValue(),expected))throw Error('MENU_ANCHOR_BALANCE_PARITY_FAILED');
  const cash=getSheet_('CASHFLOW'),day=cash.getRange('A2:G2').getValues()[0],end=endOfCashflow_(cash.getRange('A2:G32').getValues()).value;
  if(!eq(day[6],day[1]+day[2]-day[3]-day[4])||!eq(getSheet_('ROLLING_FORECAST').getRange('B5').getValue(),end)||getForecast30DayMetrics_().covered!==30)throw Error('MENU_ANCHOR_FORECAST_PARITY_FAILED');
  const models=readRollingModelStatus_();if([models.annual.status,models.plan.status,models.wealth.status].some(v=>v!=='תקין'))throw Error('MENU_ANCHOR_MODEL_BLOCKED');
  const q=readSyncQaLayout_(),range=getSheet_('CENTRAL_QA').getRange('A5:F63'),base=String(q.base.getValue()),res=evaluateCentralQa_(base,q.base.getFormula(),range.getValues(),range.getFormulas());
  if(res.errors.length||String(q.state.getValue())!==(pending?'PENDING':'READY')||String(q.gate.getValue())!==syncQaExpected_(String(q.state.getValue()),base))throw Error('MENU_ANCHOR_QA_BLOCKED');
  return {calculatedBalance:expected,qa:res.counts};
}
function accountantMenuReadJournal_(){
  const raw=syncRecoveryStore_().getProperty(ACCOUNTANT_MENU_ANCHOR_KEY_);
  if(!raw)return null;const j=JSON.parse(raw);
  const valid=x=>Array.isArray(x)&&x.length===3&&typeof x[0]==='number'&&Number.isFinite(x[0])&&typeof x[1]==='string'&&Number.isFinite(x[2]);
  if(!j||j.version!==1||j.target!==V56.SPREADSHEET_ID||!valid(j.old)||!valid(j.next))throw Error('MENU_ANCHOR_JOURNAL_INVALID');
  return j;
}
function accountantMenuRestoreAnchor_(sh,j){
  const current=accountantMenuAnchorSnapshot_(sh);
  if(current.some((v,i)=>v!==j.old[i]&&v!==j.next[i]))throw Error('MENU_ANCHOR_RECOVERY_CONFLICT');
  const state=readSyncQaState_();if(!['READY','PENDING'].includes(state)||readSyncRecovery_())throw Error('MENU_ANCHOR_RECOVERY_CONFLICT');
  if(state!=='PENDING')setSyncQaState_('PENDING');
  accountantMenuWriteAnchor_(sh,j.old);accountantMenuVerifyAnchor_(sh,j.old,true);
  setSyncQaState_('READY');accountantMenuVerifyAnchor_(sh,j.old,false);
  syncRecoveryStore_().deleteProperty(ACCOUNTANT_MENU_ANCHOR_KEY_);
  if(accountantMenuReadJournal_())throw Error('MENU_ANCHOR_JOURNAL_NOT_CLEARED');
}
function accountantMenuCommitAnchor_(snapshot,value,observedAt){
  assertCoreBoundTarget_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('סנכרון פעיל; לא שונה מידע.');
  try{
    const sh=accountantMenuAnchorPreflight_(),old=accountantMenuAnchorSnapshot_(sh);
    if(JSON.stringify(old)!==JSON.stringify(snapshot))throw Error('העוגן השתנה מאז פתיחת החלון; לא שונה מידע.');
    const now=new Date();if(!Number.isFinite(value)||!Number.isSafeInteger(Math.round(value*100))||Math.abs(value*100-Math.round(value*100))>0.00001||!isValidDate_(observedAt)||dayKey_(observedAt)!==dayKey_(now)||observedAt.getTime()>now.getTime()||observedAt.getTime()<=old[2])throw Error('מועד העוגן חייב להיות חדש יותר, מהיום ולא בעתיד.');
    const next=[value,'עוגן נמסר ואושר על ידי המשתמש; כולל תנועות בנק הידועות במועד הצפייה; אומדן קליטה מאוחרת אינו אימות בנק',observedAt.getTime()];
    const j={version:1,target:V56.SPREADSHEET_ID,old,next},store=syncRecoveryStore_();
    store.setProperty(ACCOUNTANT_MENU_ANCHOR_KEY_,JSON.stringify(j));
    if(JSON.stringify(accountantMenuReadJournal_())!==JSON.stringify(j))throw Error('MENU_ANCHOR_JOURNAL_READBACK_FAILED');
    try{
      setSyncQaState_('PENDING');accountantMenuWriteAnchor_(sh,next);
      const result=accountantMenuVerifyAnchor_(sh,next,true);
      setSyncQaState_('READY');accountantMenuVerifyAnchor_(sh,next,false);
      store.deleteProperty(ACCOUNTANT_MENU_ANCHOR_KEY_);
      if(accountantMenuReadJournal_())throw Error('MENU_ANCHOR_JOURNAL_NOT_CLEARED');
      return result;
    }catch(e){
      try{accountantMenuRestoreAnchor_(sh,j);}catch(rollback){try{if(readSyncQaState_()==='READY')setSyncQaState_('PENDING');}catch(gateError){}throw Error('MENU_ANCHOR_RECOVERY_REQUIRED: אין להפעיל סנכרון או רענון עד בדיקת דורון.');}
      throw Error('MENU_ANCHOR_ROLLED_BACK: '+String(e.message||e));
    }
  }finally{lock.releaseLock();}
}
function accountantMenuBankAnchor(){
  assertCoreBoundTarget_();const sh=accountantMenuAnchorPreflight_(),snapshot=accountantMenuAnchorSnapshot_(sh),ui=SpreadsheetApp.getUi();
  const a=ui.prompt('עדכון יתרת עו״ש','הזן יתרה שראית בבנק, מספר שלילי למינוס. אין להזין יתרה חזויה.',ui.ButtonSet.OK_CANCEL);
  if(a.getSelectedButton()!==ui.Button.OK)return;
  const value=accountantMenuParseAmount_(a.getResponseText());
  const b=ui.prompt('מועד צפייה ביתרה','הזן את המועד האמיתי שבו צפית ביתרה היום (DD/MM/YYYY HH:mm), לפי שעון ישראל.',ui.ButtonSet.OK_CANCEL);
  if(b.getSelectedButton()!==ui.Button.OK)return;
  const observedAt=accountantMenuParseTime_(b.getResponseText(),new Date());
  if(ui.alert('אישור עדכון עוגן','יתרה: '+formatMoney_(value)+'\nמועד צפייה: '+formatDateTime_(observedAt)+'\nאני מאשר שזו יתרה מהבנק הכוללת את תנועות הבנק הידועות במועד הצפייה. יתרה מחושבת לאחר מכן היא אומדן, וקליטה מאוחרת דורשת אימות.',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
  const result=accountantMenuCommitAnchor_(snapshot,value,observedAt);
  ui.alert('עוגן נשמר ואומת בגיליון','היתרה המחושבת: '+formatMoney_(result.calculatedBalance)+'\nהנתון נמסר על ידך; לא אומת ישירות מול הבנק.',ui.ButtonSet.OK);
  return result;
}
// Deliberate recovery only, never exposed in the five-item menu.
function accountantMenuRecoverAnchor(){
  assertCoreBoundTarget_();const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('MENU_LOCK_BUSY');
  try{const j=accountantMenuReadJournal_();if(!j)throw Error('MENU_NO_ANCHOR_RECOVERY');accountantMenuRestoreAnchor_(accountantMenuAnchorFormulaCheck_(),j);return {status:'ROLLED_BACK'};}
  finally{lock.releaseLock();}
}
