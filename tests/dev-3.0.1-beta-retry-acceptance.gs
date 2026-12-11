/** Focused native synthetic retry test only. Private beta rehearsal workbook; no real API, financial writes, properties or trigger changes. */
function runBetaRetryAcceptance(){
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

  // Record an unformatted native write/read probe, then match the financial source's explicit column types.
  const probeRow=normalizeTransaction_(withCashflowMonth_([synthetic],month)[0],new Date());
  const txSheet=getSheet_('TRANSACTIONS');
  txSheet.getRange(2,1,1,21).setValues([probeRow]);SpreadsheetApp.flush();
  const probeRead=txSheet.getRange(2,1,1,21).getValues()[0];
  const type=v=>v instanceof Date?'Date':typeof v;
  const mismatch=(a,b)=>Array.from({length:19},(_,i)=>i).filter(i=>!rowsEquivalent_([a[i]],[b[i]],1)).map(i=>({column:V56.TRANSACTION_HEADERS[i],storedType:type(a[i]),expectedType:type(b[i]),storedSynthetic:String(a[i]),expectedSynthetic:String(b[i])}));
  Logger.log(JSON.stringify({test:'unformatted native round-trip',mismatches:mismatch(probeRead,probeRow)}));
  txSheet.getRange('A2:U2').clearContent();
  txSheet.getRange('A2:U2').clearFormat();
  // Explicit schema mirrors the working CORE transaction and budget column formats.
  for(const col of ['A','C','K','Q'])txSheet.getRange(col+'2:'+col).setNumberFormat('@');
  for(const col of ['B','L'])txSheet.getRange(col+'2:'+col).setNumberFormat('dd/MM/yyyy');
  for(const col of ['T','U'])txSheet.getRange(col+'2:'+col).setNumberFormat('dd/MM/yyyy HH:mm');
  txSheet.getRange('F2:F').setNumberFormat('#,##0.00 ₪');
  const budgetSheet=getSheet_('BUDGET');
  for(const col of ['A','B','H'])budgetSheet.getRange(col+'2:'+col).setNumberFormat('@');
  for(const col of ['F','G'])budgetSheet.getRange(col+'2:'+col).setNumberFormat('dd/MM/yyyy HH:mm');
  budgetSheet.getRange('D2:E').setNumberFormat('#,##0.00 ₪');
  txSheet.getRange(2,1,1,21).setValues([probeRow]);SpreadsheetApp.flush();
  const typedRead=txSheet.getRange(2,1,1,21).getValues()[0];
  const typedDiff=mismatch(typedRead,probeRow);
  Logger.log(JSON.stringify({test:'CORE-format native round-trip',mismatches:typedDiff}));
  check('CORE-format transaction survives round-trip unchanged',typedDiff.length===0);
  txSheet.getRange('A2:U2').clearContent();
  SpreadsheetApp.flush();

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
  const savedBeforeRetry=getSheet_('TRANSACTIONS').getRange('A2:U2').getValues()[0];
  const expectedBeforeRetry=normalizeTransaction_(withCashflowMonth_([synthetic],month)[0],new Date());
  Logger.log(JSON.stringify({test:'retry input readback',rowCount:txCount(),mismatches:mismatch(savedBeforeRetry,expectedBeforeRetry)}));
  const replay=syncRiseUpV5();
  Logger.log(JSON.stringify({test:'retry outcome',success:replay.success,inserted:replay.metrics.inserted,updated:replay.metrics.updated,unchanged:replay.metrics.unchanged,duplicates:replay.metrics.duplicates,rowCount:txCount(),amountMatches:Math.abs(txValue()-12.34)<0.001,qa:qa()}));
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
  outcome={status:'BETA_RETRY_ACCEPTANCE_PASS',source:'510fb9d1c13119b52a0762e473afb909b4f32cab',fixture:'CORE column formats with round-trip diagnostics',checks:results.length,nativeSyntheticSheets:true,realRiseUpCalled:false,realFinancialTabsChanged:false,realJournalChanged:false,productionPromoted:false};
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

