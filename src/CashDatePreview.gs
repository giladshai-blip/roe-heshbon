/** Issue #45: read-only preview, scoped to Jan–Mar 2027. Assumptions explicit; does not install or alter formulas. */
function previewCashDateForecast(){
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 const get=n=>{const s=ss.getSheetByName(n);if(!s)throw Error("Missing sheet: "+n);return s;};
 const annual=get("גאנט תזרים שנתי"),budget=get("תקציב יעד 2027"),planned=get("תזרים מתוכנן"),config=get("הגדרות");
 const a=annual.getRange("A3:G9").getValues(),p=planned.getRange("A2:M200").getValues(),b=budget.getRange("B14:B20").getValues().map(r=>r[0]);
 const cents=x=>{if(typeof x!=="number"||!Number.isFinite(x))throw Error("Invalid numeric source");return Math.round(x*100);};
 const find=(label)=>{const r=p.filter(x=>x[2]===label&&x[8]===true);if(r.length!==1)throw Error("Missing/duplicate plan: "+label);return r[0];};
 const day=r=>Number(Utilities.formatDate(r[0],"Asia/Jerusalem","d"));
 const car=find("שלמה מימון — החזר חודשי"),saving=find("מיטב דש גמל — הוראת חיסכון"),building=find("ועד בית — הוראת קבע"),jan=find("רולדין — משכורת ראשונה חלקית"),salary=find("רולדין — משכורת מלאה"),benefit=find("ביטוח לאומי — קצבה חודשית"),settlement=find("גמר חשבון של ביסקוטי");
 if(day(car)!==10||day(saving)!==15||day(building)!==28||day(salary)!==9||day(benefit)!==28)throw Error("Approved dates changed; review assumptions");
 const total=cents(b[0])+cents(b[1])+cents(b[2]),reserve=cents(b[2]),opening=cents(a[1][1]);
 const ev=(id,r,kind,inBudget,amount)=>({id,day:day(r),cents:amount===undefined?cents(r[3]):amount,kind,inBudget,certainty:"estimated",settled:false});
 const lines=["PREVIEW ONLY | January–March 2027","Sync: "+config.getRange("B11").getDisplayValue()+" | Bank anchor: "+config.getRange("B12").getDisplayValue(),"Residual expenses and reserve assumed on day 15; no card totals added separately. Car uses budget amount; plan discrepancy flagged."];
 if(cents(car[3])!==cents(b[6]))lines.push("Car plan vs budget: "+car[3]+" / "+b[6]+" NIS");
 for(const includeReserve of [true,false]){
 let balance=opening;lines.push(includeReserve?"WITH RESERVE":"WITHOUT RESERVE");
 for(let m=1;m<=3;m++){
 const month="2027-0"+m,events=[ev("salary",m===1?jan:salary,"income",false),ev("benefit",benefit,"income",false),ev("car",car,"expense",true,cents(b[6])),ev("saving",saving,"expense",true),ev("building",building,"expense",true)];
 if(m===2)events.push(ev("settlement",settlement,"income",false));
 const input=buildCashDateScenarioFromSheetRows({month,openingCents:balance,totalBudgetCents:total,reserveCents:reserve,bankEvents:events,cardAggregates:[],assumedResidualDay:15,assumedReserveDay:15,includeReserve});
 const result=forecastMonthlyCashScenario(input,forecastCashDates);
 lines.push(month+" | old low "+a[1][m+3]+" | new low "+result.closingLowCents/100+" | intraday stress "+result.conservativeIntradayLowCents/100+" | close "+result.closingCents/100+" | residual "+result.unallocatedBudgetCents/100);
 balance=result.closingCents;
 }}
 Logger.log(lines.join("\n"));return lines;
}
