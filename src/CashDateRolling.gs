/** #45. Side-effect-free comparison. Dates are local YYYY-MM-DD, amounts integer agorot.
 * The input is the COMPLETE rolling A:I model, already net of actuals, not raw purchases.
 * An override redistributes an existing bucket; it never silently adds an obligation.
 */
function compareCashDates45_(data) {
  const check = (ok, msg) => { if (!ok) throw Error(msg); };
  const int = n => { check(Number.isSafeInteger(n), 'Unsafe amount'); return n; };
  const money = n => { check(int(n) >= 0, 'Negative allocation'); return n; };
  const iso = t => new Date(t).toISOString().slice(0,10);
  const date = s => {
    check(typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      Number.isFinite(Date.parse(s)) && iso(Date.parse(s)) === s, 'Invalid date');
    return s;
  };
  const {rows, reserve, finalCarDate, car, overrides, settledIds} = data;
  check(rows.length && rows[0][0].endsWith('-01'), 'Incomplete start');
  date(finalCarDate);
  money(car); money(reserve);
  const start = Date.parse(date(rows[0][0]));
  const end = iso(start + rows.length * 86400000);
  check(end.endsWith('-01'), 'Incomplete end');
  const byDate = new Map(), months = new Map(), warnings = new Set();
  const key = s => {check(typeof s === 'string' && s.trim() && s === s.trim(), 'Invalid ID'); return s;};
  const seen = new Set(settledIds.map(key)), cycles = new Set();
  const slots = ['salary','benefit','budget','receipt','expense'];
  let previous = int(rows[0][1]);
  for (const [d,opening,c,b,e,f,g,net,closing] of rows) {
    check(date(d) === iso(start + byDate.size * 86400000), 'Date gap or overlap');
    check(int(opening) === previous && int(net) === int(c+b+f-e-g) &&
      int(closing) === int(opening+net), 'Source reconciliation');
    previous = closing;
    const month = d.slice(0,7);
    if (!months.has(month)) months.set(month,{month,baseline:0,base:0,withReserve:0,shift:0});
    const left = [c,b,e,f,g].map(money);
    const item = {d, left, incoming:0, outgoing:0, reserve:0, original:closing};
    if (d.endsWith('-10')) check(e === (d <= finalCarDate ? car : 0), 'Car schedule drift');
    if (d.endsWith('-15')) {
      left[2] = money(e-reserve);
      item.reserve = reserve;
    }
    byDate.set(d,item);
  }
  const used = new Set();
  for (const x of overrides) {
    const id = key(x.id), source = byDate.get(date(x.from)), col = slots.indexOf(x.slot);
    check(!used.has(id) && !seen.has(id) && source && col >= 0, 'Duplicate, settled or missing source');
    seen.add(id);
    check(x.settled === false && x.inBaseline === true && x.purchaseDateOnly !== true,
      'Require reconciled, unsettled bank schedule');
    check(['verified','estimated','unknown'].includes(x.evidence), 'Date evidence');
    if (x.slot === 'budget') check(x.from.endsWith('-15'), 'Protected fixed expense');
    if (x.type === 'card') {
      check(col === 2 && x.cycle === x.from.slice(0,7) && /^\d{4}-(0[1-9]|1[0-2])$/.test(x.cycle), 'Card mapping');
      const cycle = JSON.stringify([key(x.account),x.cycle]);
      check(!cycles.has(cycle),'Duplicate card cycle');
      cycles.add(cycle);
    } else if (x.type === 'redemption') {
      check(col === 3 && money(x.gross)-money(x.withheld) === x.amount,'Net receipt mismatch');
    } else check(x.type === 'obligation' && [2,4].includes(col) ||
                 x.type === 'income' && [0,1,3].includes(col), 'Invalid allocation type');
    check(Array.isArray(x.refs) && x.refs.length, 'Source references required');
    for (const ref of x.refs) {
      check(!used.has(key(ref)) && (ref === id || !seen.has(ref)), 'Source already counted');
      used.add(ref);
    }
    const amount = money(x.amount);
    const target = x.evidence === 'unknown' ? x.from : date(x.bankDate);
    check(byDate.has(target),'Outside horizon');
    if (x.evidence !== 'verified') warnings.add('estimated-date');
    const dest = byDate.get(target), income = [0,1,3].includes(col);
    source.left[col] = money(source.left[col]-amount);
    const field = income ? 'incoming' : 'outgoing';
    dest[field] = int(dest[field]+amount);
    const delta = income ? amount : -amount;
    const origin = months.get(x.from.slice(0,7)), arrival = months.get(target.slice(0,7));
    origin.shift = int(origin.shift-delta);
    arrival.shift = int(arrival.shift+delta);
  }
  let base = rows[0][1], full = base, old = base;
  const daily = [];
  for (const row of byDate.values()) {
    const [c,b,e,f,g] = row.left, month = months.get(row.d.slice(0,7));
    const residual = row.d.endsWith('-15') ? e : 0;
    if (residual) warnings.add('unmapped-budget-on-15');
    const incoming = int(c+b+f+row.incoming), outgoing = int(e+g+row.outgoing);
    const net = int(incoming-outgoing), low = int(base-outgoing);
    base = int(base+net); full = int(full+net-row.reserve);
    month.baseline = int(month.baseline+row.original-old);
    month.base = int(month.base+net);
    month.withReserve = int(month.withReserve+net-row.reserve);
    old = row.original;
    daily.push({date:row.d,original:old,base,withReserve:full,incoming,outgoing,
      conservativeLow:low,residual});
  }
  for (const m of months.values()) {
    check(m.withReserve === int(m.baseline+m.shift) && m.base === int(m.withReserve+reserve),
      'Monthly reconciliation');
  }
  check(full === old, 'Horizon reconciliation');
  return {daily,months:Array.from(months.values()),warnings:Array.from(warnings),estimated:true};
}

/** Read-only adapter. No changes to the source, existing KPI or refresh triggers.
 * context.cards maps account hashes to overrides with cycle, amount, from, refs and evidence.
 * Unmapped cards may only be included under an explicit scenario assumption.
 */
function previewRollingCashDates45_(context) {
  const cents = v => {
    if (typeof v !== 'number' || !Number.isSafeInteger(Math.round(v*100)) ||
        Math.abs(v*100-Math.round(v*100)) > 0.00001) throw Error('Invalid sheet amount');
    return Math.round(v*100);
  };
  const get = (sheet,range) => getSheet_(sheet).getRange(range).getValues();
  const raw = get('תחזית מתגלגלת','A16:I381');
  if (raw.length===366 && raw[365].every(v=>v==='')) raw.pop();
  if (![365,366].includes(raw.length)) throw Error('Incomplete rolling horizon');
  if (raw.some(r=>r.length!==9)) throw Error('Invalid source width');
  const rows = raw.map(r=>[dayKey_(r[0]),...r.slice(1).map(cents)]);
  const cash = get('תזרים','A2:G32').filter(r=>r[0]!=='');
  if (!cash.length || addDaysKey_(dayKey_(cash[cash.length-1][0]),1)!==rows[0][0] ||
      cents(cash[cash.length-1][6])!==rows[0][1]) throw Error('Opening balance drift');
  for (let i=0;i<cash.length;i++) {
    const d = dayKey_(cash[i][0]);
    if (!d || (i>0 && (addDaysKey_(dayKey_(cash[i-1][0]),1)!==d ||
        cents(cash[i-1][6])!==cents(cash[i][1])))) throw Error('Short-term gap');
  }
  const params = get('תחזית מתגלגלת','B8:B13');
  if (context.overrides.some(x=>x.type==='card')) throw Error('Use card schedules only');
  const overrides = context.overrides.slice(), unmatched = [], found = new Set();
  const cardSheet = getSheet_('כרטיסי אשראי');
  const cards = cardSheet.getRange(2,1,Math.max(1,cardSheet.getLastRow()-1),6).getValues();
  for (const [account,,,,amount,billing] of cards) {
    if (!account && amount==='' && billing==='') continue;
    if (typeof account!=='string' || !account.trim() || found.has(account)) throw Error('Card identity');
    found.add(account);
    const scheduled = context.cards.filter(x=>x.account===account);
    if (scheduled.length) {
      for (const x of scheduled) overrides.push({...x,type:'card'});
      continue;
    }
    const d = dayKey_(billing);
    if (context.assumeInBudget !== true || !d || d<rows[0][0] || d>rows[rows.length-1][0] ||
        amount==='' || cents(amount)<0) { unmatched.push(account); continue; }
    const cycle = d.slice(0,7), id = 'card:'+account+':'+cycle;
    overrides.push({id,type:'card',account,cycle,from:cycle+'-15',slot:'budget',
      amount:cents(amount),refs:[id],bankDate:d,evidence:'estimated',inBaseline:true,settled:false});
  }
  if (context.cards.some(x=>!found.has(x.account))) throw Error('Unmapped card');
  const result = compareCashDates45_({rows,overrides,settledIds:context.settledIds,
    car:cents(params[1][0]),finalCarDate:dayKey_(params[5][0]),
    reserve:cents(get('תקציב יעד 2027','B16')[0][0])});
  if (unmatched.length) result.warnings.push('unassigned-card-schedules');
  const window = field => forecastWindow_(cash,raw.map((r,i)=>{
    const copy = r.slice(); copy[8] = result.daily[i][field]/100; return copy;
  }),context.asOf);
  const windows = {original:window('original'),base:window('base'),withReserve:window('withReserve')};
  if (Object.values(windows).some(w=>w.covered!==30 || !Number.isFinite(w.minimum)))
    throw Error('Incomplete window');
  return {...result,windows};
}

/** Editor-only dry run. No account details or monetary values in logs. */
function checkCashDateCandidate45_() {
  const asOf = new Date();
  const result = previewRollingCashDates45_({asOf,assumeInBudget:true,
    overrides:[],cards:[],settledIds:[]});
  const summary = {
    scenarioOnly:true, months:result.months.length, days:result.daily.length,
    changedDays:result.daily.filter(x=>x.withReserve!==x.original).length,
    lowChanged:result.windows.original.minimum!==result.windows.withReserve.minimum,
    coverage:result.windows.withReserve.covered, warnings:result.warnings
  };
  console.log(JSON.stringify(summary));
  return summary;
}
