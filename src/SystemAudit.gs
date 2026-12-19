/** #21. One read-only report. No refresh, installer, log append or financial mutation.
 * Only use the rolling CORE build after separate deployment approval.
 */
function runFullSystemAudit() {
  return auditCenter21_(false);
}

function runProductionValidation() {
  return auditCenter21_(true);
}

function auditCenter21_(productionOnly) {
  const isCore = V56.RUNTIME_PROFILE === 'rolling-qa59-core';
  const rows = [];
  function add(level, name, text) { rows.push({level,name,text}); }
  function check(name, fallback, read) {
    try {
      const result = read();
      if (!result || !['ok','warn','error'].includes(result[0]) || !result[1]) throw Error();
      add(result[0],name,result[1]);
    } catch (_) { add('error',name,'הבדיקה לא הושלמה. '+fallback); }
  }
  let lock;
  let held = false;
  try {
    if ((!isCore && V56.RUNTIME_PROFILE!=='rolling-qa59-dev') || (productionOnly && !isCore)) throw Error('CORE only');
    const ss = isCore ? assertCoreBoundTarget_() : assertDevBoundTarget_();
    if (!ss || ss.getId() !== V56.SPREADSHEET_ID ||
        SpreadsheetApp.getActiveSpreadsheet().getId() !== ss.getId()) throw Error('target');
    lock = LockService.getScriptLock();
    held = lock.tryLock(1000);
    if (!held) add('warn','בדיקה ממתינה','פעולה אחרת מתבצעת כעת. נסו שוב בסיומה.');
    else auditRead21_(check,productionOnly);
  } catch (_) {
    add('error','סביבת הבדיקה','הבדיקה נעצרה. יש לוודא שהקוד מותאם לגיליון ולסביבה שנבחרה.');
  } finally {
    if (held) lock.releaseLock();
  }
  const report = auditReport21_(rows,productionOnly,isCore);
  const html = HtmlService.createHtmlOutput(auditHtml21_(report)).setWidth(580).setHeight(570);
  SpreadsheetApp.getUi().showModalDialog(html,productionOnly?'אימות לאחר התקנה':'בדיקת מערכת מלאה');
  return report;
}

function auditRead21_(check,productionOnly) {
  const stamp = d => Utilities.formatDate(d,'Asia/Jerusalem','dd/MM/yyyy HH:mm');
  const good = text => ['ok',text], warn = text => ['warn',text], bad = text => ['error',text];
  check('בקרות המערכת','בדקו את גיליון בקרת תקינות.',()=>{
    const h = healthCheckV56_(false);
    if (!h.centralQa || h.errors.length || h.status==='ERROR')
      return bad('יש לפתוח את בקרת התקינות ולבדוק חסמים ומבנה גיליונות.');
    if (h.status!=='SUCCESS' || h.warnings.length || h.centralQa.warn)
      return warn('יש לבדוק את האזהרות בבקרת התקינות ובהגדרות המערכת.');
    return h.ok!==false && h.centralQa.pass===V56.QA_CHECK_COUNT && h.centralQa.block===0
      ? good('כל '+V56.QA_CHECK_COUNT+' הבקרות המרכזיות עברו.') : bad('בדקו את מספר הבקרות ותוצאותיהן.');
  });
  check('התאוששות מסנכרון','בדקו את יומן השחזור.',()=>{
    const recovery=getSyncRecoveryStatusV5(), q=readCentralQa_(false);
    if (recovery.pending!==false || q.recoveryState!=='READY' || q.errors.length)
      return bad('בדקו את מצב השחזור והחסמים לפני סנכרון נוסף. אין לאפס ידנית.');
    return good('אין סנכרון שממתין לשחזור.');
  });
  check('סנכרון רייזאפ','בדקו את הכותרות ואת ניסיון הסנכרון האחרון.',()=>{
    const sheet=getSheet_('SYNC_LOG'), last=sheet.getLastRow(), width=sheet.getLastColumn();
    if (last<2) return warn('אין תיעוד סנכרון. בדקו את יומן הסנכרון.');
    const fields=sheet.getRange(1,1,1,width).getValues()[0];
    const top=Math.max(2,last-99);
    const values=sheet.getRange(top,1,last-top+1,width).getValues();
    return auditSync21_(fields,values,Date.now(),V56.SYNC_STALE_HOURS,stamp);
  });
  check('הפעלה אוטומטית','בדקו הרשאות לצפייה בטריגרים.',()=>{
    const triggers=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='syncRiseUpV5');
    if (!triggers.length) return warn('לא נמצא טריגר סנכרון בחשבון הנוכחי. בדקו אצל בעל הגיליון.');
    if (triggers.length!==1 || triggers[0].getEventType()!==ScriptApp.EventType.CLOCK)
      return bad('יש לבדוק את מספר טריגרי הסנכרון וסוג ההפעלה.');
    return good('נמצא טריגר מתוזמן אחד בחשבון הנוכחי. התדירות בפועל לא נבדקה.');
  });
  check('יתרת העו״ש','בדקו את תאריך האימות ואת נוסחת היתרה.',()=>{
    const d=getConfigParam_('תאריך ושעת יתרת עו״ש');
    const a=findConfigRow_('יתרת עו״ש נוכחית ידנית',false);
    const b=findConfigRow_('תאריך ושעת יתרת עו״ש',false);
    const c=findConfigRow_('יתרת עו״ש מחושבת אוטומטית',false);
    if (!a || !b || !c || !isValidDate_(d) || d.getTime()>Date.now() ||
        !Number.isFinite(getConfigParam_('יתרת עו״ש נוכחית ידנית')) ||
        !Number.isFinite(getConfigParam_('יתרת עו״ש מחושבת אוטומטית')) ||
        getSheet_('CONFIG').getRange(c,2).getFormula()!==bankBalanceFormula_('B'+a,'B'+b))
      return bad('יש לבדוק את מקור היתרה, המועד והנוסחה בהגדרות.');
    const cells=getSheet_('CASHFLOW').getRange('C2:D2').getFormulas()[0];
    if (bankAnchorParityPlan_(cells).some((f,i)=>f!==cells[i])) return bad('יש לבדוק התאמה בין התזרים ליתרת הפתיחה.');
    return good('נוסחאות תואמות. מועד היתרה המדווחת '+stamp(d)+'.');
  });
  check('תנועות וכפילויות','בדקו את גיליון התנועות.',()=>{
    const sh=getSheet_('TRANSACTIONS'), n=sh.getLastRow()-1;
    if (n<1) return warn('אין תנועות לבדיקה. בדקו את הסנכרון.');
    const x=auditTransactions_(sh.getRange(2,1,n,21).getValues());
    if (![x.duplicates,x.invalid,x.noId,x.missingMonth,x.legacySeen].every(n=>Number.isInteger(n) && n>=0)) throw Error('Missing counts');
    if (x.duplicates || x.invalid) return bad('נמצאו '+x.duplicates+' כפילויות ו־'+x.invalid+' תנועות לא תקינות. בדקו את התנועות לפני חישוב.');
    if (x.noId || x.missingMonth || x.legacySeen) return warn('בדקו מזהים, חודשי שיוך ומועדי קליטה חסרים.');
    return good('לא נמצאו כפילויות לפי מזהה התנועה.');
  });
  check('התאמת תשלומים','בדקו את התזרים המתוכנן מול התנועות.',()=>{
    const r=getPlannedReconciliationV59_();
    if (!r.eligible) return warn('אין תשלומים חד־פעמיים מתאימים לבדיקה. ודאו שהכיסוי צפוי.');
    const matched=r.rows.filter(x=>x.highConfidence && x.best).map(x=>x.best.row);
    if (r.matched!==r.eligible || matched.length!==r.eligible || new Set(matched).size!==matched.length ||
        r.formulaDisagreements || r.review || r.unmatched)
      return warn('בדקו תשלומים חד־פעמיים שלא הותאמו או שיש לגביהם פער מול הנוסחאות.');
    return good('נבדקו '+r.eligible+' תשלומים חד־פעמיים. תשלומים מחזוריים אינם נכללים.');
  });
  check('נתונים לאימות','בדקו את רשימת האימות.',()=>{
    const s=getSheet_('VERIFICATION'), n=s.getLastRow()-1;
    if (n<1) return warn('רשימת האימות ריקה. בדקו אם חסרים פריטים.');
    const x=summarizeVerification_(s.getRange(2,1,n,9).getDisplayValues());
    if (!x.total) return warn('לא זוהו רשומות אימות. בדקו את מבנה הרשימה.');
    return x.active ? warn('יש לבדוק '+x.active+' פריטים פעילים בגיליון אימות נתונים.') : good('אין פריטי אימות פעילים ברשימה.');
  });
  check('הגנת נוסחאות','בדקו את זמינות מנגנון ההגנה.',()=>{
    const result=runSyncFormulaGuardTests();
    return result.failed===0 && result.passed===9
      ? good('מנגנון הזיהוי עבר תשעה מקרי בדיקה מדומים.')
      : bad('בדקו את זיהוי השינויים בנוסחאות לפני סנכרון נוסף.');
  });
  check('תחזית ולוח מחוונים','בדקו את טווח התחזית ואת גיליון לוח המחוונים.',()=>{
    const w=getForecast30DayMetrics_(), sh=getSheet_('DASHBOARD');
    if (w.covered!==30 || !Number.isFinite(w.minimum)) return bad('יש להשלים כיסוי של 30 ימים רצופים.');
    const [low,dates,zone,days,interest,zoneInterest]=sh.getRange('Z19:Z24').getValues().map(r=>r[0]);
    if (![low,days,interest,zoneInterest].every(Number.isFinite) || !dates || !zone ||
        days<1 || days>30 || Math.round(low*100)!==Math.round(w.minimum*100))
      return bad('בדקו את השפל, התאריכים והריבית בלוח מול התחזית.');
    return good('השפל בלוח תואם לחישוב ל־30 ימים.');
  });
  check('גרסאות','בדקו את מזהי המערכת ולוח המחוונים.',()=>{
    if (DASHBOARD_V56.SPREADSHEET_ID!==V56.SPREADSHEET_ID ||
        getConfigParam_('גרסת מערכת')!==V56.VERSION ||
        getConfigParam_('גרסת דשבורד')!==V56.DASHBOARD_VERSION ||
        DASHBOARD_V56.VERSION!==V56.DASHBOARD_VERSION ||
        getConfigParam_('Legacy Build ID — Dashboard')!==DASHBOARD_V56.LEGACY_BUILD_ID)
      return bad('השוו את הגדרות הגיליון לקוד המותקן לפני עדכון גרסה.');
    return good('מזהי הגרסאות בגיליון ובקוד תואמים.');
  });
  if (productionOnly) check('בדיקה לאחר התקנה','בדקו את רכיבי השחזור המותקנים.',()=>{
    const p=checkCoreBankAnchorParityReadOnly();
    return p.status==='CORE_ANCHOR_PREFLIGHT_PASS' && p.migrationNeeded===false
      ? good('נוסחאות היתרה עברו את בדיקת ההתקנה.') : bad('בדקו את התאמת נוסחאות היתרה לגרסה המותקנת.');
  });
}

function auditSync21_(headers,values,now,maxHours,stamp) {
  const [time,action,status,state,count,added,updated,duplicates]=
    ['זמן','פעולה','סטטוס','מצב סנכרון','מספר רשומות','חדשות','עודכנו','כפילויות'].map(name=>{
      const i=headers.indexOf(name);
      if (i<0 || headers.lastIndexOf(name)!==i) throw Error('Header');
      return i;
    });
  const rows=values.filter(r=>/^RiseUp Sync( |$)/.test(String(r[action])));
  if (!rows.length) return ['warn','לא נמצא סנכרון רגיל במאה הרשומות האחרונות. בדקו את היומן.'];
  if (rows.some(r=>!(r[time] instanceof Date) || !Number.isFinite(r[time].getTime()) || r[time].getTime()>now))
    return ['error','יש לבדוק תאריכים חריגים ביומן הסנכרון.'];
  const r=rows.sort((a,b)=>b[time]-a[time])[0];
  if (rows.length>1 && +r[time]===+rows[1][time]) return ['warn','יש שתי רשומות באותו מועד. בדקו את היומן.'];
  if (r[status]==='ERROR') return ['error','ניסיון הסנכרון נכשל. בדקו הרשאות ואת יומן הסנכרון.'];
  if (r[status]!=='SUCCESS' || !['UPDATED','SKIPPED_UNCHANGED'].includes(r[state]))
    return ['warn','אין אישור להצלחת הניסיון האחרון. בדקו את יומן הסנכרון.'];
  if (![count,added,updated,duplicates].every(i=>Number.isSafeInteger(r[i]) && r[i]>=0) ||
      r[added]+r[updated]>r[count] || r[duplicates]>0)
    return ['warn','בדקו את הספירות והכפילויות ביומן לפני הסתמכות על הנתונים.'];
  if (!(maxHours>0) || now-r[time].getTime()>maxHours*3600000)
    return ['warn','הסנכרון האחרון מ־'+stamp(r[time])+'. בדקו את התזמון.'];
  return ['ok','לפי היומן, הסנכרון הצליח ב־'+stamp(r[time])+'.'];
}

function auditReport21_(rows,productionOnly,isCore) {
  const order={error:0,warn:1,ok:2};
  rows.sort((a,b)=>order[a.level]-order[b.level]);
  const errors=rows.filter(r=>r.level==='error').map(r=>r.name);
  const warnings=rows.filter(r=>r.level==='warn').map(r=>r.name);
  const status=errors.length?'ERROR':warnings.length?'WARNING':'SUCCESS';
  const summary=errors.length?'נמצאו תקלות':warnings.length?'יש נושאים לבדיקה':'הבדיקות עברו';
  return {status,ok:status==='SUCCESS',errors,warnings,summary,rows,productionOnly,
    environment:isCore?'ייצור':'פיתוח',time:Utilities.formatDate(new Date(),'Asia/Jerusalem','dd/MM/yyyy HH:mm')};
}

function auditHtml21_(report) {
  const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const labels={ok:'תקין',warn:'לבדיקה',error:'תקלה'};
  const list=rows=>rows.map(r=>'<article><span class="'+r.level+'">'+labels[r.level]+'</span><b>'+
    escape(r.name)+'</b><p>'+escape(r.text)+'</p></article>').join('');
  const ok=report.rows.filter(r=>r.level==='ok'), attention=report.rows.filter(r=>r.level!=='ok');
  return '<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><style>'+
    'body{color:#142f42;font:15px/1.5 Arial;margin:12px 18px;overflow-wrap:anywhere}header{background:#123348;color:white;border-radius:14px;padding:16px 20px}'+
    'h2{font-size:24px;margin:4px 0}small{color:#c4edef}article{padding:13px 3px;border-bottom:1px solid #e0e7eb}'+
    'span{float:left;font-size:13px;padding:2px 10px;border-radius:10px;font-weight:bold}.ok{background:#daf5ea;color:#09553e}'+
    '.warn{background:#fff0cd;color:#733d00}.error{background:#ffeaed;color:#982036}p{clear:both;margin:3px 0;color:#435868}'+
    'summary{cursor:pointer;color:#126055;font-weight:bold;padding:12px 0}footer{color:#536b78;font-size:13px;margin-top:12px}</style>'+
    '<header><small>'+report.environment+' · <bdi>'+report.time+'</bdi> · שעון ישראל</small><h2>'+report.summary+'</h2>'+
    report.errors.length+' תקלות &nbsp; · &nbsp; '+report.warnings.length+' אזהרות &nbsp; · &nbsp; '+ok.length+' בדיקות תקינות</header>'+
    list(attention)+(ok.length?'<details'+(attention.length?'':' open')+'><summary>בדיקות שעברו ('+ok.length+')</summary>'+list(ok)+'</details>':'')+
    '<footer>בדיקה לקריאה בלבד. לא הופעל סנכרון ולא שונו נתונים. הדוח אינו מאמת חיבור חי לבנק או שחזור מלא.</footer></html>';
}
