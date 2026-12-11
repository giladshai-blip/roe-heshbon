/** #45: acceptance check for live annual formula integration. Refreshes existing Core views; does not deploy or replace short-term formulas. */
function runCashDateCoreAcceptance(){
 throw Error('CORE_CANDIDATE_NOT_RELEASED — legacy operation disabled');
 if(typeof V56!=='undefined'&&V56.RUNTIME_PROFILE==='rolling-qa59-dev')throw Error('Legacy CORE-only operation is disabled in DEV');
 const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss||ss.getId()!=="1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM")throw Error("Wrong spreadsheet");
 const tests=runCashDateForecastTests();if(tests.passed!==14)throw Error("Engine test failed");
 refreshForecastsV5();SpreadsheetApp.flush();
 const s=getFinancialSnapshotV510_(),errors=[];validateCoreKpiViewParityV510_(s,errors);
 if(s.coveredDays!==30||!Number.isFinite(s.low30)||!Number.isFinite(s.monthEnd))errors.push("Incomplete forecast");
 const sh=ss.getSheetByName("גאנט תזרים שנתי"),rows=sh.getRange("A16:I380").getValues(),f=sh.getRange("E16:E380").getFormulas();const cents=x=>Math.round(x*100);
 for(let i=0;i<rows.length;i++){const r=rows[i];if(!(r[0] instanceof Date)||!r.slice(1).every(Number.isFinite)||cents(r[1]+r[2]+r[3]+r[5]-r[4]-r[6])!==cents(r[8])||!f[i][0].includes("DAY("))errors.push("Annual row "+(i+16));if(i&&cents(rows[i-1][8])!==cents(r[1]))errors.push("Opening mismatch "+(i+16));}
 if(errors.length)throw Error(errors.join("\n"));Logger.log("CORE VIEW PASS: 14 engine tests, 365 annual rows, 30-day coverage, dashboard/budget KPI parity. Existing short-term calculation retained.");
}
