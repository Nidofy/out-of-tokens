// Verify the live tree and an exported, built archive against a specific product.
// No untracked paths or user input documents are read.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [snapshot, reference, candidate, refTraces, candidateTraces] = process.argv.slice(2)
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const meta=read(snapshot)
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024}).trimEnd()
const digest=b=>createHash('sha256').update(b).digest('hex')
const rows=sha=>git('ls-tree','-r','-z',sha).split('\0').filter(Boolean).filter(row=>{
  const p=row.split('\t')[1]
  return /^(apps|packages|content|art|scripts)\//.test(p)||!p.includes('/')&&!['README.md','AGENTS.md'].includes(p)
})
const product=rows(meta.sha)
assert.deepEqual(product,rows('HEAD'))
const crlf=[],inputs=[]
for(const row of product){
  const path=row.split('\t')[1], data=readFileSync(join(meta.path,path)),local=readFileSync(path)
  assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),row.split('\t')[0].split(' ')[2])
  if(!data.equals(local)){
    assert(!local.includes(0)&&Buffer.from(local.toString('utf8').replaceAll('\r\n','\n')).equals(data),path)
    crlf.push(path)
  }
  inputs.push(digest(data)+'  '+path+'\n')
}
const productSha256=digest(inputs.join(''))
assert.equal(productSha256,meta.productSha256)
const a=read(reference),b=read(candidate)
for(const key of ['offline','dsh','economic','full','engineVersion','verifiedAgainst'])assert.deepEqual(a[key],b[key],key)
for(const [p,v] of Object.entries(b.sources)) {
  assert.equal(digest(readFileSync(join(meta.path,p))),v.sha256)
  assert.equal(digest(readFileSync(p,'utf8').replaceAll('\r\n','\n')),v.sha256,p)
}
if(refTraces||candidateTraces)assert.deepEqual(read(refTraces),read(candidateTraces))
console.log(JSON.stringify({product:meta.sha,head:git('rev-parse','HEAD'),files:product.length,productSha256,crlf,
  manifest:b.offline.manifestHash,full:b.full,economic:b.economic,commandsChecked:!!refTraces},null,2))
