/** #45: manual, explicitly estimated, parallel snapshot. Does not replace Core, install triggers or promote release. */
function buildCashDateParallelAnnual_(input,calculate){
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

function publishCashDateParallel(){
 const ss=SpreadsheetApp.getActiveSpreadsheet(),id="1a172bDSpW5L4gDXgrZDmh82NBgB2eOM2dUNiyCl1dbM";
 if(!ss||ss.getId()!==id)throw Error("Run only from the financial source spreadsheet");
 const get=n=>{const s=ss.getSheetByName(n);if(!s)throw Error("Missing sheet "+n);return s;};
 const p=get("תזרים מתוכנן").getRange("A2:M200").getValues(),b=get("תקציב יעד 2027").getRange("B14:B20").getValues().flat();
 const cents=x=>{if(typeof x!=="number"||!Number.isFinite(x))throw Error("Invalid amount");return Math.round(x*100);};
 const find=n=>{const r=p.filter(x=>x[2]===n&&x[8]===true);if(r.length!==1)throw Error("Missing or duplicate "+n);return r[0];};
 const fmt=(v,f)=>Utilities.formatDate(v,"Asia/Jerusalem",f);
 const car=find("שלמה מימון — החזר חודשי"),saving=find("מיטב דש גמל — הוראת חיסכון"),building=find("ועד בית — הוראת קבע"),jan=find("רולדין — משכורת ראשונה חלקית"),salary=find("רולדין — משכורת מלאה"),benefit=find("ביטוח לאומי — קצבה חודשית");
 for(const [r,d] of [[car,10],[saving,15],[building,28],[jan,9],[salary,9],[benefit,28]])if(Number(fmt(r[0],"d"))!==d)throw Error("Unexpected date "+r[2]);
 const oneOffs=p.filter(x=>x[8]===true&&x[12]===1&&x[0] instanceof Date&&fmt(x[0],"yyyy")==="2027"&&x!==jan&&x[5]==="חד-פעמי").map((x,i)=>{if(!["הכנסה","הוצאה"].includes(x[1]))throw Error("Unsupported event "+x[2]);return {id:"oneoff:"+i,month:fmt(x[0],"yyyy-MM"),day:Number(fmt(x[0],"d")),cents:cents(x[3]),kind:x[1]==="הכנסה"?"income":"expense"};});
 const base={openingCents:cents(get("גאנט תזרים שנתי").getRange("B4").getValue()),baseBudgetCents:cents(b[0])+cents(b[1]),reserveCents:cents(b[2]),carCents:cents(b[6]),savingCents:cents(saving[3]),buildingCents:cents(building[3]),firstSalaryCents:cents(jan[3]),salaryCents:cents(salary[3]),benefitCents:cents(benefit[3]),oneOffs};
 const tests=runCashDateForecastTests();if(tests.passed!==14)throw Error("Engine tests failed");
 const scenarios=[true,false].map(includeReserve=>buildCashDateParallelAnnual_({...base,includeReserve},forecastCashDates));
 if(scenarios.some(s=>s.length!==12||s.reduce((a,m)=>a+m.rows.length,0)!==365))throw Error("Annual coverage failed");
 const rows=[["תרחיש בלבד — לא תחזית מאומתת","יתרת תקציב ב-15; ועד בית בתוך התקציב כהנחה; חיובים חריגים וחידושי ביטוח לא אומתו; תמונת מצב להרצה בלבד","","","","","",""],["Reserve","Month","Day","Opening","Income","Outflow","Closing","Estimated amount"]];
 scenarios.forEach((months,i)=>months.forEach(m=>m.rows.forEach(r=>rows.push([i===0?"WITH":"WITHOUT",m.month,r.day,r.opening/100,r.income/100,r.outflow/100,r.closing/100,r.estimated/100]))));
 const name="תרחיש תזרים 2027 — אומדן";if(ss.getSheetByName(name))throw Error("DEV sheet already exists; preserve previous test");
 const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('System busy');let sh;try{sh=ss.insertSheet(name);sh.getRange(3,2,rows.length-2,1).setNumberFormat("@");sh.getRange(1,1,rows.length,8).setValues(rows);SpreadsheetApp.flush();const actual=sh.getRange(3,1,rows.length-2,8).getValues();for(let i=0;i<actual.length;i++)for(let j=0;j<8;j++){const expected=rows[i+2][j],got=actual[i][j];const equal=typeof expected==="number"?typeof got==="number"&&Number.isFinite(got)&&Math.abs(got-expected)<0.0000001:got===expected;if(!equal)throw Error("Readback mismatch at row "+(i+3)+", column "+(j+1)+" | expected "+String(expected)+" ("+typeof expected+") | got "+String(got)+" ("+typeof got+")");}sh.setFrozenRows(2);sh.getRange(3,4,rows.length-2,5).setNumberFormat("#,##0.00");Logger.log("PARALLEL PASS: 14 engine tests, 24 monthly reconciliations, 730 daily rows, readback verified. Core forecasts unchanged.");}catch(err){if(sh)ss.deleteSheet(sh);throw err;}finally{lock.releaseLock();}
}
