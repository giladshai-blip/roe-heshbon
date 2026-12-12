function runCompactMenuMock(source){
 const results=[];
 function check(name,f){try{if(f()!==true)throw Error("assertion false");results.push({name,status:"PASS"});}catch(e){results.push({name,status:"FAIL",error:String(e.message||e)});}}
 const now=Date.UTC(2026,11,12,17),previous=now-3600000,observed=now-60000;
 class FixedDate extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const format=d=>{const t=new Date(d.getTime()+7200000);const p=n=>String(n).padStart(2,"0");return p(t.getUTCDate())+"/"+p(t.getUTCMonth()+1)+"/"+t.getUTCFullYear()+" "+p(t.getUTCHours())+":"+p(t.getUTCMinutes());};
 const util={parseDate:s=>{const m=s.match(/^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)$/);if(!m)return new FixedDate(NaN);return new FixedDate(Date.UTC(+m[3],+m[2]-1,+m[1],+m[4]-2,+m[5]));},formatDate:(d,tz,fmt)=>fmt==="yyyy-MM-dd"?new Date(d.getTime()+7200000).toISOString().slice(0,10):format(d)};
 let activeId,items,alerts,answers,confirm,created,refreshes,healthCalls,props,gate,vals,fail,conflict,locked,lockBusy,releases,logRows,logHeaders;
 const expectedOld=[-1000,"old mode",previous];
 const ui={Button:{OK:"OK",YES:"YES"},ButtonSet:{OK:"OK",YES_NO:"YES_NO",OK_CANCEL:"OK_CANCEL"},createMenu:name=>{created=name;return {addItem(label,handler){items.push([label,handler]);return this;},addToUi(){}};},alert:(...args)=>{alerts.push(args);return confirm;},prompt:()=>{const a=answers.shift()||["CANCEL",""];return {getSelectedButton:()=>a[0],getResponseText:()=>a[1]};}};
 const ss={getId:()=>activeId,getSpreadsheetTimeZone:()=>"Asia/Jerusalem"};
 const app={getActiveSpreadsheet:()=>ss,getUi:()=>ui,flush:()=>{}};
 const lock={tryLock:()=>{if(lockBusy)return false;locked=true;return true;},releaseLock:()=>{locked=false;releases++;}};
 const store={getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v;},deleteProperty:k=>{delete props[k];}};
 const sh={getRange:a=>({getFormula:()=>"",getValue:()=>a==="B12"?new FixedDate(vals[a]):vals[a],setValue:v=>{if(!locked)throw Error("unlocked write");if(gate!=="PENDING")throw Error("unguarded write");vals[a]=a==="B12"?v.getTime():v;if(fail==="write"&&a==="D9"){fail=null;throw Error("injected write failure");}}})};
 const log={getLastRow:()=>logRows.length+1,getLastColumn:()=>logHeaders.length,getRange:(r,c,n,m)=>({getDisplayValues:()=>r===1?[logHeaders]:logRows.slice(r-2,r-2+n).map(x=>x.slice(c-1,c-1+m))})};
 const env={store,sh,log,refresh:()=>{refreshes++;return "refresh";},health:()=>{healthCalls++;return "health";},getGate:()=>gate,setGate:s=>{gate=s;},snapshot:()=>[vals.B9,vals.D9,vals.B12],verify:(sheet,snapshot,pending)=>{
   if(JSON.stringify(env.snapshot())!==JSON.stringify(snapshot)||gate!==(pending?"PENDING":"READY"))throw Error("mock parity failure");
   if(fail==="verify"&&snapshot[0]!==expectedOld[0]){fail=null;if(conflict)vals.B9=999;throw Error("injected verify failure");}
   return {calculatedBalance:snapshot[0],qa:{pass:50,warn:9,block:0}};
 }};
 const inject=[
 "syncRecoveryStore_=()=>env.store;",
 "getSheet_=k=>k==='SYNC_LOG'?env.log:env.sh;",
 "getConfigParam_=()=>new Date(Date.now()-30000);",
 "readSyncRecovery_=()=>null;",
 "readSyncQaState_=()=>env.getGate();",
 "setSyncQaState_=s=>env.setGate(s);",
 "accountantMenuAnchorPreflight_=()=>{accountantMenuAssertIdle_();if(readSyncQaState_()!=='READY')throw Error('QA not ready');return env.sh;};",
 "accountantMenuAnchorFormulaCheck_=()=>env.sh;",
 "accountantMenuVerifyAnchor_=env.verify;",
 "refreshForecastsV5=env.refresh;healthCheckV5=env.health;",
 "return {id:V56.SPREADSHEET_ID,headers:V56.LOG_HEADERS,open:onOpen,bank:accountantMenuBankAnchor,refresh:accountantMenuRefreshForecasts,health:accountantMenuHealth,last:accountantMenuLastSync,parseAmount:accountantMenuParseAmount_,parseTime:accountantMenuParseTime_,commit:accountantMenuCommitAnchor_,recover:accountantMenuRecoverAnchor,idle:accountantMenuAssertIdle_,journal:accountantMenuReadJournal_,handlers:[typeof runV5Now,typeof accountantMenuBankAnchor,typeof accountantMenuRefreshForecasts,typeof accountantMenuHealth,typeof accountantMenuLastSync]};"].join("\n");
 const api=new Function("SpreadsheetApp","LockService","Utilities","Date","env",source+"\n"+inject)(app,{getScriptLock:()=>lock},util,FixedDate,env);
 function reset(){activeId=api.id;items=[];alerts=[];answers=[];confirm="YES";created=null;refreshes=healthCalls=0;props={};gate="READY";vals={B9:expectedOld[0],D9:expectedOld[1],B12:expectedOld[2]};fail=null;conflict=false;locked=false;lockBusy=false;releases=0;logHeaders=api.headers.slice();logRows=[["time1","RiseUp Sync V5.10.1","WARNING","20","","","","UPDATED"],["time2","Forecast Refresh V5.10.1","SUCCESS","0","","","","FORECAST_REFRESH"]];}
 function throws(f,re){try{f();return false;}catch(e){return re.test(String(e.message||e));}}
 const unchanged=()=>JSON.stringify(env.snapshot())===JSON.stringify(expectedOld)&&gate==="READY"&&!api.journal();
 reset();check("five menu items and callable handlers",()=>{api.open();return created==="💼 רואה חשבון"&&items.length===5&&new Set(items.map(x=>x[1])).size===5&&api.handlers.every(x=>x==="function")&&unchanged();});
 reset();check("foreign project blocks menu",()=>{activeId="foreign";return throws(api.open,/BOUND_TARGET_MISMATCH/)&&items.length===0;});
 reset();check("foreign project blocks anchor",()=>{activeId="foreign";return throws(api.bank,/BOUND_TARGET_MISMATCH/);});
 reset();check("valid signed grouped cents",()=>api.parseAmount("-19,017.85")===-19017.85&&api.parseAmount("0")===0);
 reset();check("invalid grouping and fractional cents",()=>["1,2","1e3","1.001","NaN",""].every(s=>throws(()=>api.parseAmount(s),/תקין/)));
 reset();check("actual observation timestamp accepted",()=>api.parseTime(format(new FixedDate(observed)),new FixedDate(now)).getTime()===observed);
 reset();check("future and invalid date rejected",()=>throws(()=>api.parseTime(format(new FixedDate(now+60000)),new FixedDate(now)),/מועד/)&&throws(()=>api.parseTime("31/02/2026 12:00",new FixedDate(now)),/מועד/));
 reset();check("first prompt cancellation no writes",()=>{api.bank();return unchanged();});
 reset();check("second prompt cancellation no writes",()=>{answers=[["OK","-900"],["CANCEL",""]];api.bank();return unchanged();});
 reset();check("final confirmation cancellation no writes",()=>{answers=[["OK","-900"],["OK",format(new FixedDate(observed))]];confirm="NO";api.bank();return unchanged();});
 reset();check("confirmed anchor writes only three cells and releases lock",()=>{answers=[["OK","-900"],["OK",format(new FixedDate(observed))]];const r=api.bank();return r.calculatedBalance===-900&&vals.B9===-900&&vals.B12===observed&&gate==="READY"&&!api.journal()&&releases===1&&Object.keys(vals).length===3;});
 reset();check("lock contention does not write",()=>{lockBusy=true;return throws(()=>api.commit(expectedOld,-900,new FixedDate(observed)),/סנכרון פעיל/)&&unchanged();});
 reset();check("changed snapshot requires fresh confirmation",()=>{vals.B9=-1100;return throws(()=>api.commit(expectedOld,-900,new FixedDate(observed)),/העוגן השתנה/)&&vals.B9===-1100&&!api.journal()&&releases===1;});
 reset();check("stale observation rejected",()=>throws(()=>api.commit(expectedOld,-900,new FixedDate(previous)),/מועד העוגן/)&&unchanged());
 reset();check("fractional cents rejected even in direct commit",()=>throws(()=>api.commit(expectedOld,1.001,new FixedDate(observed)),/מועד העוגן/)&&unchanged());
 reset();check("partial cell-write failure rolls back",()=>{fail="write";return throws(()=>api.commit(expectedOld,-900,new FixedDate(observed)),/ROLLED_BACK/)&&unchanged()&&releases===1;});
 reset();check("verification failure rolls back",()=>{fail="verify";return throws(()=>api.commit(expectedOld,-900,new FixedDate(observed)),/ROLLED_BACK/)&&unchanged();});
 reset();check("unfamiliar concurrent edit preserves data and blocks",()=>{fail="verify";conflict=true;return throws(()=>api.commit(expectedOld,-900,new FixedDate(observed)),/RECOVERY_REQUIRED/)&&vals.B9===999&&gate==="PENDING"&&!!api.journal()&&throws(api.idle,/RECOVERY_PENDING/);});
 reset();check("explicit recovery of known partial write",()=>{props.ACCOUNTANT_MENU_ANCHOR_UPDATE_V1=JSON.stringify({version:1,target:api.id,old:expectedOld,next:[-900,"new",observed]});vals.B9=-900;gate="PENDING";return api.recover().status==="ROLLED_BACK"&&unchanged();});
 reset();check("refresh requires confirmation",()=>{confirm="NO";api.refresh();return refreshes===0;});
 reset();check("refresh delegates once",()=>api.refresh()==="refresh"&&refreshes===1);
 reset();check("health delegates once",()=>api.health()==="health"&&healthCalls===1);
 reset();check("last sync skips forecast-refresh log",()=>{const r=api.last();return r.attempt==="time1"&&r.status==="WARNING"&&r.state==="UPDATED"&&unchanged();});
 reset();check("last sync empty log truthful",()=>{logRows=[];return api.last()===null&&unchanged();});
 reset();check("last sync rejects unfamiliar schema",()=>{logHeaders[0]="unknown";return throws(api.last,/SCHEMA_CHANGED/);});
 return results;
}
if(typeof module!=='undefined')module.exports={runCompactMenuMock};
