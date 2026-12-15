// Run from a trusted checkout root after pnpm check. Executes four reviewed JS examples
// from the planning documents. Based on harness/reviews/m6-r2-d4c49e9-packet.md.
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {firstProbe} from './a01-delta.mjs'
const dir='docs/'
const files=readdirSync(dir).filter(f=>/^M6_.*\.md$/.test(f))
const doc=k=>readFileSync(dir+'M6_'+k+'.md','utf8').replaceAll('\r','')
assert.equal(files.length,10)
let links=0
for(const f of files){
  const s=doc(f.slice(3,-3))
  assert(s.endsWith('\n')&&!/[\u00a4\ufffd\u0000]/.test(s),f)
  assert.equal((s.match(/^\x60{3}/gm)||[]).length%2,0,f)
  let width=0
  for(const [i,l] of s.split('\n').entries()){
    if(!l.startsWith('|'))width=0
    else {width||=l.split('|').length;assert.equal(l.split('|').length,width,f+' '+(i+1))}
    assert.equal(l.trimEnd(),l)
  }
  for(const [,url] of s.matchAll(/\]\(([^)]+)\)/g)){
    assert(statSync(dir+url).isFile(),url)
    links++
  }
}
const tasks=doc('CODEX_IMPLEMENTATION_TASKS')
const cards=tasks.split('## 四份')[0].split(/^### (R\d\d)[　 ]/m)
const ids=cards.filter((_,i)=>i%2===1)
assert.equal(ids.length,18)
assert.equal(new Set(ids).size,18)
assert.deepEqual(new Set(ids),new Set(doc('ROADMAP').match(/R\d\d/g)))
for(let i=2;i<cards.length;i+=2)
  for(const f of ['目标与依赖','修改与禁止','接口与验收','并行与失败','检查点'])
    assert(cards[i].includes('**'+f+'**'),cards[i-1]+f)
assert.equal(tasks.match(/^\x60{3}text/gm).length,4)
const accept=doc('ACCEPTANCE'),dec=doc('DECISIONS')
const tests=[...accept.matchAll(/^(?:\| |\*\*)([AEUXPB]\d\d) /gm)].map(x=>x[1])
const original=[...dec.matchAll(/^\| ([ABCD]\d\d) \|/gm)].map(x=>x[1])
const issues=[...dec.matchAll(/M6R2-(?:T4-)?\d\d(?= P\d)/g)].map(x=>x[0])
for(const [a,n] of [[tests,29],[original,63],[issues,32]]){
  assert.equal(a.length,n);assert.equal(new Set(a).size,n)
}
for(const [prefix,n] of [['M6R2-T4-',8],['M6R2-',24]])
  for(let k=1;k<=n;k++)assert(issues.includes(prefix+String(k).padStart(2,'0')))
const problems=dec.match(/M6R2-(?:BDA|OPUS-R2)-\d\d(?= P\d)/g)
assert.equal(problems.length,13)
for(const [prefix,n] of [['M6R2-BDA-',3],['M6R2-OPUS-R2-',10]])
  for(let k=1;k<=n;k++)assert(problems.includes(prefix+String(k).padStart(2,'0')))
for(const view of ['S4','S5','S6','S7'])assert(doc('UX_FLOW').includes('| '+view+' '))
for(const id of ['E01','X04','A01'])assert(accept.split('\n').find(l=>l.startsWith('| G1 ')).includes(id))
console.log({links,cards:ids.length,tests:tests.length,original:original.length,reviews:issues.length,second:problems.length})
for(const [path,re,txt] of [[dir,/^《Out of Tokens》M6/,doc('BASELINE')],
  ['../docs/',/^M6_R2_0835896_(T4_INDEPENDENT|OPUS55_T4)_REVIEW\.md$/,dec],
  ['../docs/',/^M6_(R2_BDAEDA0_(T4|OPUS55_T4)_REREVIEW|SILICON_METRO_UI_ART_PRELIMINARY_DESIGN)\.md$/,dec]]){
  if(!existsSync(path))continue
  for(const f of readdirSync(path).filter(x=>re.test(x))){
    const hash=createHash('sha256').update(readFileSync(path+f)).digest('hex')
    assert(txt.includes(hash),f)
    console.log(f,hash)
  }
}
const g=doc('GAMEPLAY_AND_CONTENT')
const weights=[...g.matchAll(/\| ((?:\d+\/){4}\d+) \|/g)].map(x=>x[1])
assert.equal(weights.length,6)
for(const w of weights)assert.equal(w.split('/').reduce((a,b)=>a+Number(b),0),100)
for(const [,w] of g.matchAll(/\[(0\.\d+,[\d.,]+)\]/g))
  assert(Math.abs(w.split(',').reduce((a,b)=>a+Number(b),0)-1)<1e-9)
for(const [k,n] of [['BASELINE',3],['BALANCE_PROTOCOL',1]]){
  const src=doc(k)
  const js=[...src.matchAll(/^\x60{3}js\n([\s\S]*?)^\x60{3}\n/gm)]
  assert.equal(js.length,n)
  for(const m of js){
    const expected=src.slice(m.index+m[0].length).match(/^\x60{3}text\n([\s\S]*?)^\x60{3}/m)[1]
    const r=spawnSync(process.execPath,['--input-type=module'],{cwd:'apps/sim-cli',input:m[1],encoding:'utf8'})
    assert.equal(r.status,0,r.stderr)
    const target=k==='BASELINE' && m===js[0] ? firstProbe(expected) : expected
    console.log(k,'actual\n'+r.stdout.replaceAll('\r',''))
    assert.equal(r.stdout.replaceAll('\r',''),target)
    console.log(k,'matched lines',expected.trimEnd().split('\n').length)
  }
}
const prompt=readFileSync(dir+'PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md','utf8').replaceAll('\r','')
let promptLinks=0
for(const [,url] of prompt.matchAll(/\]\(([^)]+)\)/g)){
  assert(statSync(dir+url).isFile(),url)
  promptLinks++
}
const gateRows=[
  [accept,'| G0 '],
  [doc('ROADMAP'),'| R00 '],
  [tasks.split('### R00')[1].split('### R01')[0],'- **接口与验收**']
]
for(const [source,prefix] of gateRows){
  const row=source.split('\n').find(l=>l.startsWith(prefix))
  assert(row && row.includes('M05-03') && row.includes('VF5') && row.includes('600'),prefix)
  assert.doesNotMatch(row,/盲测|早期外部|早期人测/)
}
for(const src of [prompt,accept,doc('ROADMAP'),doc('BASELINE'),tasks]){
  assert.match(src,/第 0–1 章.*外部盲测.*延期/)
}
assert.match(accept,/\| G1 .*P01/)
assert.match(accept,/\| G5 .*P02/)
console.log({promptLinks, earlyPlaytest:'deferred', laterPlaytests:['P01','P02']})
