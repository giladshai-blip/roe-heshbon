// node --test tests/cash-date-45.cjs ; no network, synthetic amounts in agorot
const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../src/CashDateRolling.gs'),'utf8');
const env={}; vm.runInNewContext(code,env);
const calc=env.compareCashDates45_;
function sample(){
  let balance=-1000;
  const rows=Array.from({length:91},(_,i)=>{
    const d=new Date(Date.UTC(2027,11,1+i)).toISOString().slice(0,10);
    const c=d.endsWith('-09')?900:0,b=d.endsWith('-28')?100:0;
    const e=d.endsWith('-15')?1100:d==='2027-12-10'?50:0;
    const f=d==='2027-12-20'?170:0,g=d==='2027-12-25'?25:0;
    const net=c+b-e+f-g,opening=balance;
    balance+=net;return [d,opening,c,b,e,f,g,net,balance];
  });
  return {rows,reserve:100,car:50,finalCarDate:'2027-12-10',overrides:[],settledIds:[]};
}
const card={id:'a',account:'A',cycle:'2027-12',type:'card',slot:'budget',from:'2027-12-15',
  amount:700,bankDate:'2027-12-09',evidence:'verified',inBaseline:true,settled:false,refs:['txn1']};
const run=(...overrides)=>calc({...sample(),overrides});
test('opening, reserve, scheduled spend and monthly parity',()=>{
 const r=run(card), day=r.daily[8];
 assert.equal(day.conservativeLow,-1700); assert.equal(day.base,-800);
 assert.equal(r.daily[14].residual,300); assert.equal(r.daily[14].outgoing,300);
 assert.equal(r.daily[14].withReserve,-1250);
 assert.equal(r.months[0].baseline,-5); assert.equal(r.months[0].base,95);
 assert.equal(r.daily.at(-1).base-r.daily.at(-1).original,300);
 assert.equal(r.daily.at(-1).date,'2028-02-29');
 assert.equal(r.daily[40].outgoing,0);
});
test('two cards on distinct dates, refund netted in aggregate',()=>{
 const b={...card,account:'B',id:'b',refs:['txn2','refund'],amount:350-50,bankDate:'2027-12-31'};
 const r=run(card,b);assert.equal(r.daily[30].outgoing,300);assert.equal(r.daily[14].residual,0);
});
test('cross-year move carries only the explicit monthly difference',()=>{
 const r=run({...card,bankDate:'2028-01-01'});
 assert.equal(r.months[0].shift,700);assert.equal(r.months[1].shift,-700);
 assert.equal(r.daily[31].outgoing,700);assert.equal(r.daily[31].withReserve,r.daily[31].original);
});
test('two distinct net redemptions replace, never supplement, the original receipt',()=>{
 const x={...card,type:'redemption',slot:'receipt',from:'2027-12-20',gross:100,withheld:10,amount:90};
 const r=run(x,{...x,id:'b',refs:['txn2'],bankDate:'2027-12-21',withheld:20,amount:80});
 assert.equal(r.daily[8].incoming,990);assert.equal(r.daily[19].incoming,0);assert.equal(r.daily[20].incoming,80);
 assert.throws(()=>run({...x,amount:100}),/Net receipt/);
});
test('salary and one-off expense both move once',()=>{
 const r=run({...card,type:'income',slot:'salary',from:'2027-12-09',bankDate:'2027-12-08',amount:900},
 {...card,id:'b',refs:['txn2'],type:'obligation',slot:'expense',from:'2027-12-25',amount:25});
 assert.equal(r.daily[7].incoming,900);assert.equal(r.daily[8].incoming,0);
 assert.equal(r.daily[8].outgoing,25);assert.equal(r.daily[24].outgoing,0);
});
test('missing schedule leaves original date and warning',()=>{
 const r=run({...card,evidence:'unknown',bankDate:null});
 assert.ok(r.warnings.includes('estimated-date'));assert.equal(r.daily[14].outgoing,1000);
});
test('idempotent without mutation',()=>{
 const x={...sample(),overrides:[card]},copy=JSON.stringify(x);
 assert.deepEqual(calc(x),calc(x));assert.equal(JSON.stringify(x),copy);
});
for(const [name,patch] of Object.entries({
 purchase:{purchaseDateOnly:true},settled:{settled:true},unmapped:{inBaseline:false},
 overallocated:{amount:1001},fraction:{amount:.01},negative:{amount:-1},
 invalid:{bankDate:'2028-02-30'},outside:{bankDate:'2028-03-01'},
 fixed:{from:'2027-12-10'},missing:{refs:[]},badCycle:{cycle:'2027-11'}
})) test('reject '+name,()=>assert.throws(()=>run({...card,...patch})));
test('reject duplicate aggregate or overlapping purchase IDs',()=>{
 assert.throws(()=>run(card,{...card,id:'b',refs:['txn2']}),/Duplicate card cycle/);
 assert.throws(()=>run(card,{...card,id:'b',account:'B'}),/already counted/);
 assert.throws(()=>calc({...sample(),overrides:[card],settledIds:['txn1']}),/already counted/);
});
test('reject source gaps, totals drift and incorrect car cutoff',()=>{
 for(const alter of [x=>x.rows.splice(20,1),x=>x.rows[5][8]++,x=>x.finalCarDate='2028-01-31']){
   const x=sample();alter(x);assert.throws(()=>calc(x));
 }
});
function adapter(){
 const rows=Array.from({length:365},(_,i)=>{
   const d=new Date(Date.UTC(2027,0,1+i,12)).toISOString().slice(0,10);
   const opening=-11*(Number(d.slice(5,7))-1+(d.slice(-2)>'15'?1:0));
   const e=d.endsWith('-15')?11:0;
   return [d,opening,0,0,e,0,0,-e,opening-e];
 });
 const sheets={'A16:I381':rows,'A2:G32':[['2026-12-31',0,0,0,0,0,0]],
   'B8:B13':[[11],[0],[0],[0],['estimate'],['2027-03-10']],B16:[[1]],
   cards:[['A','','','',7,'2027-01-03']]};
 const mock={getSheet_:()=>({getRange:k=>({getValues:()=>sheets[k]||sheets.cards}),getLastRow:()=>2}),
   dayKey_:x=>x,addDaysKey_:()=>rows[0][0],forecastWindow_:(c,r)=>({covered:30,minimum:Math.min(...r.slice(0,29).map(x=>x[8]))})};
 vm.runInNewContext(code,mock);
 return {sheets,mock,read:opts=>mock.previewRollingCashDates45_({overrides:[],settledIds:[],cards:[],...opts})};
}
test('read-only adapter: no automatic allocation until explicitly assumed',()=>{
 const {read,sheets}=adapter(),before=JSON.stringify(sheets);
 assert.equal(read({}).daily[2].outgoing,0);
 const r=read({assumeInBudget:true});
 assert.equal(r.daily[2].outgoing,700);assert.ok(r.warnings.includes('estimated-date'));
 assert.equal(JSON.stringify(sheets),before);
});
test('verified schedule takes precedence over billingDate',()=>{
 const {read}=adapter();
 const r=read({assumeInBudget:true,cards:[{...card,from:'2027-01-15',cycle:'2027-01',bankDate:'2027-01-05'}]});
 assert.equal(r.daily[2].outgoing,0);assert.equal(r.daily[4].outgoing,700);
 assert.equal(r.daily[14].outgoing,300);
});
test('bad opening, short window or missing card identity cannot pass',()=>{
 const {read,sheets,mock}=adapter();
 sheets['A2:G32'][0][6]=1;assert.throws(()=>read({}),/Opening/);
 sheets['A2:G32'][0][6]=0;assert.throws(()=>read({cards:[{account:'B'}]}),/Unmapped/);
 mock.forecastWindow_=()=>({covered:29,minimum:0});assert.throws(()=>read({}),/window/);
});
