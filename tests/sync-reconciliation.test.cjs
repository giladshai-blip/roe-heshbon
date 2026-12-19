const { test } = require('node:test')
const assert = require('node:assert/strict')
const doc = require('node:fs').readFileSync(require('node:path').join(__dirname,'../agents/family-cfo-agent/QUERY-PLANNER.md'),'utf8')
function table(header) {
  const block = doc.split('| ' + header + ' |')[1].split('\n\n')[0]
  return block.split('\n').slice(2).map(line=>line.split('|').slice(1,-1).map(v=>v.trim()))
}
for (const header of ['Complete','Unique posted match']) {
  const rows = table(header)
  for(let mask=0;mask<8;mask++){
    const flags = [1,2,4].map(bit=>Boolean(mask&bit))
    const [a,b,c] = flags
    const expected = header==='Complete'
      ? !a?'blocked':!b?'review':c?'new':'zero'
      : a&&!b?'actual-only':!a&&b&&c?'planned-only':'review'
    test(header+' '+flags.join('/')+' '+expected,()=>{
      const matches = rows.filter(row=>flags.every((v,i)=>row[i]==='-'||row[i]===(v?'yes':'no')))
      assert.deepEqual(matches.map(r=>r[3]),[expected])
    })
  }
}
test('bank and spending views remain separate',()=>{
  for(const clause of ['only this occurrence','only the underlying purchases','both legs are confirmed','already reflected in the opening balance','one-to-one matching','K:M']) assert.ok(doc.includes(clause))
})
test('legacy budget flag is not evidence of no new transactions',()=>{
  assert.ok(doc.includes('Never infer zero inserts'))
  assert.ok(doc.includes('firstSeenAt'))
  assert.ok(doc.includes('Apply the RiseUp table'))
})
