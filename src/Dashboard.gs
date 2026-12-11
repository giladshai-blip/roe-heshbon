/**
 * ============================================================
 * רואה חשבון — Dashboard | Release dev-3.0.1 | Legacy Build V5.10.0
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
  SPREADSHEET_ID: '1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM',
  DASHBOARD_SHEET_NAME: 'לוח מחוונים',
  VERSION: 'candidate-core-runtime-20261211',
  LEGACY_BUILD_ID: 'V5.10.0',
  HELPER_START_COL: 25,
  HELPER_END_COL: 26
};

function installDashboardV5100() { return installDashboardV56(); }
function refreshDashboardV5100() { return installDashboardV56(); }
function installDashboardV510() { return installDashboardV56(); }
function refreshDashboardV510() { return installDashboardV56(); }

function installDashboardV56() {
  assertCoreCandidateNotReleased_();
  activateDashboardV510CoreVersion_();
  const ss = getSpreadsheet_();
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
  assertCoreCandidateNotReleased_();
  activateDashboardV510CoreVersion_();
  const ss = getSpreadsheet_();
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
  throw Error('CORE_CANDIDATE_NOT_RELEASED — dashboard installation disabled');
  if(typeof V56==='undefined'||!V56||typeof getFinancialSnapshotV510_!=='function')throw Error('Dashboard Core missing');
  if(V56.DASHBOARD_VERSION!==DASHBOARD_V56.VERSION)throw Error('Dashboard release mismatch');
  if(V56.SPREADSHEET_ID!==DASHBOARD_V56.SPREADSHEET_ID)throw Error('Dashboard spreadsheet target mismatch');
  if(V56.RUNTIME_PROFILE!=='rolling-qa59-core-candidate')throw Error('Dashboard requires CORE candidate');
  getSpreadsheet_();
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
  assertCoreCandidateNotReleased_();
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
  const ss=getSpreadsheet_();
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
