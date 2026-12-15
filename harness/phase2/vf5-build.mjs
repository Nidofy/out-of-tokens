// The production directory is verified before and after the separate instrumented build.
import {readFileSync,readdirSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {resolve,relative,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const [id,tag]=process.argv.slice(2)
assert.equal(process.argv.length,4)
for(const x of [id,tag])assert.match(x,/^[a-z0-9-]{3,32}$/)
const root=resolve('../artifacts',id),meta=JSON.parse(readFileSync(join(root,'snapshot.json'),'utf8'))
const tree=resolve(meta.path)
assert.equal(tree,join(root,'tree'))
const sha=x=>createHash('sha256').update(x).digest('hex')
const sums=readFileSync(join(root,'SHA256SUMS'),'utf8')
assert.equal(sha(sums),meta.indexSha256)
for(const line of sums.trimEnd().split('\n')){
  const p=line.slice(66)
  if(/^(apps|packages|content|art|scripts)\//.test(p)||!p.includes('/'))
    assert.equal(sha(readFileSync(join(tree,p))),line.slice(0,64),p)
}
const web=join(tree,'apps/web'),require=createRequire(join(web,'package.json'))
const {build,version}=await import(pathToFileURL(require.resolve('vite')))
const out=join(root,tag)
mkdirSync(out)
const probe=readFileSync(new URL('./vf5-probe.js',import.meta.url),'utf8').replaceAll('\r\n','\n')
const attachment=String.raw`
  globalThis.__phase2render=()=>app.renderer.render(app.stage)
  globalThis.__phase2scene=(detail)=>{
    if(dead||!latest)return
    const people=[...walkers.values()], furniture=[...objects.values()]
    const actorMounted=w=>!!((w.rig??w.paper)?.root?.parent===w.root)
    const layerMounted=(o,k)=>o[k==='back'?'hasBack':'hasFront']===false||
      (('hasBack' in o)?o[k+'Sprite']?.parent===o[k]:o[k].children.some(c=>!!c.texture))
    const layers=o=>layerMounted(o,'back')&&layerMounted(o,'front')
    const background=host.style.backgroundImage
    const count=people.length
    const ready=Boolean(app.canvas.isConnected&&background&&count&&people.every(actorMounted)&&
      (latest.office?.items??[]).filter(i=>i.slot).length===furniture.length&&furniture.length&&
      furniture.every(layers)&&requested.size&&[...requested].every(k=>textures.has(k)))
    if(!detail)return {ready,count,background}
    return {ready,count,background,scene:latest.campaign?.scene,english,paused:typeof paused!=='undefined'&&paused,
      isFixed:Number.isFinite(fixed),slot:latest.absoluteSlot,actors:people.map(w=>({id:w.id,visible:w.root.visible,
        mounted:actorMounted(w),rig:w.rig?.data?.renderer??(w.paper?'paper':'adapter'),
        poseKeys:Object.keys(w.rig?.textures??{}),expected:Object.keys({...w.rig?.data?.poses,...w.rig?.data?.optionalPoses})})),
      requested:[...requested],loaded:[...textures.keys()],objects:furniture.map(o=>[o.kind,layers(o),o.hasBack??true,o.hasFront??true]),
      renderer:app.renderer.name??app.renderer.type,webgl:!!app.renderer.gl}
  }
`
const inventory=dir=>Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(f=>{
  const p=join(f.parentPath,f.name),bytes=readFileSync(p)
  return [relative(dir,p).replaceAll('\\','/'),[bytes.length,sha(bytes)]]
}).sort(([a],[b])=>a<b?-1:a>b?1:0))
const instrument={name:'phase2-vf5-local',enforce:'pre',transformIndexHtml:{order:'pre',handler(html){
  assert(html.includes('<head>'))
  return html.replace('<head>','<head><script>'+probe+'</script>')
}},transform(code,id){
  if(!id.replaceAll('\\','/').endsWith('/src/office-scene.ts'))return
  const entry=/return\s*\{\s*update\(view:GameView/g
  const tick=/(function tick\(ms:number\)\{if\(!latest\)return;const still=[^;]+;)/g
  assert.equal([...code.matchAll(entry)].length,1)
  assert.equal([...code.matchAll(tick)].length,1)
  patched++
  const next=code.replace(tick,'$1globalThis.__phase2still=still;').replace(entry,x=>attachment+x)
  assert.equal(next.replace(attachment,'').replace('globalThis.__phase2still=still;',''),code)
  return {code:next,map:null}
}}
let patched=0
process.chdir(web)
const options={logLevel:'error',build:{minify:true}}
await build({...options,mode:'production'})
const before=inventory('dist')
const production=JSON.parse(readFileSync('dist/offline-assets.json','utf8'))
await build({...options,mode:'visual-review',plugins:[instrument],build:{...options.build,outDir:out,emptyOutDir:false}})
assert.deepEqual(inventory('dist'),before)
assert.equal(patched,1)
const files=inventory(out)
for(const file in before){
  if(file.startsWith('art/'))assert.deepEqual(files[file],before[file])
  if(file.endsWith('.js')||file==='index.html')assert(!readFileSync('dist/'+file,'utf8').includes('__phase2'))
}
assert(readFileSync(join(out,'index.html'),'utf8').includes('__phase2'))
assert(Object.keys(files).some(f=>f.endsWith('.js')&&readFileSync(join(out,f),'utf8').includes('__phase2scene')))
console.log(JSON.stringify({meta,tag,version,probe:sha(probe),attachment:sha(attachment),builder:sha(readFileSync(new URL(import.meta.url))),
  productionKey:production.key,productionHash:sha(JSON.stringify(before)),instrumentedHash:sha(JSON.stringify(files)),
  scene:sha(readFileSync('src/office-scene.ts')),lab:sha(readFileSync('src/office-lab.ts')),productionFiles:before,files},null,2))
