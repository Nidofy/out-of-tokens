// Full archive for measurement or independent review. Private tree, no checkout or user files.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const [ref,name]=process.argv.slice(2)
assert.equal(process.argv.length,4)
assert.match(ref,/^[0-9a-f]{7,40}$/)
assert.match(name,/^[a-z0-9-]{3,32}$/)
const run=(command,...args)=>execFileSync(command,args,{encoding:'utf8',maxBuffer:32*1024**2})
const sha=run('git','rev-parse','--verify',ref+'^{commit}').trim()
const root=resolve('../artifacts',name), tree=join(root,'tree'), archive=join(root,sha+'.zip')
mkdirSync(resolve('../artifacts'),{recursive:true})
mkdirSync(root)
mkdirSync(tree)
run('git','archive','--format=zip','-0','--output='+archive,sha)
// Windows bsdtar can discard UTF-8 paths. .NET decodes the ZIP's UTF-8 names directly.
if(process.platform==='win32')execFileSync('pwsh',['-NoProfile','-NonInteractive','-Command',
  '[IO.Compression.ZipFile]::ExtractToDirectory($env:OOT_ARCHIVE, $env:OOT_TREE, [Text.Encoding]::UTF8)'],
  {env:{...process.env,OOT_ARCHIVE:archive,OOT_TREE:tree}})
else run('unzip','-q',archive,'-d',tree)
const digest=createHash('sha256')
for await(const b of createReadStream(archive))digest.update(b)
const entries=run('git','ls-tree','-r','-z',sha).split('\0').filter(Boolean)
const sums=[],product=createHash('sha256')
let productCount=0
for (const row of entries){
  const [fields,file]=row.split('\t')
  const [,type,id]=fields.split(' ')
  assert.equal(type,'blob')
  const data=readFileSync(join(tree,file))
  assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),id,file)
  const line=createHash('sha256').update(data).digest('hex')+'  '+file+'\n'
  sums.push(line)
  if(/^(apps|packages|content|art|scripts)\//.test(file)||!file.includes('/')&&!['README.md','AGENTS.md'].includes(file)){
    product.update(line)
    productCount++
  }
}
assert.equal(readdirSync(tree,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).length,entries.length)
const index=sums.join('')
writeFileSync(join(root,'SHA256SUMS'),index,{flag:'wx'})
const info={sha,path:'../artifacts/'+name+'/tree',archiveSha256:digest.digest('hex'),files:entries.length,
  indexSha256:createHash('sha256').update(index).digest('hex'),productFiles:productCount,productSha256:product.digest('hex')}
writeFileSync(join(root,'snapshot.json'),JSON.stringify(info,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(info,null,2))
