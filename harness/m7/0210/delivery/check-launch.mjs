import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]);
const base='http://127.0.0.1:4200/';
const results=[];
for(const name of ['start.mjs','start.cmd']){
const cmd=name==='start.cmd';
const launcher=spawn(cmd?process.env.ComSpec:process.execPath,
 cmd?['/d','/c','start.cmd','--no-open']:[join(dir,name),'--no-open'],
 {cwd:dir,windowsHide:true,stdio:['pipe','pipe','pipe']});
const stopped=once(launcher,'close');
const timer=setTimeout(()=>launcher.stdin.end(),30000);
let text='',error='';
launcher.stderr.on('data',b=>error+=b);
try{
 for await(const chunk of launcher.stdout){
  text+=chunk.toString();
  if(text.includes(base))break;
 }
 assert.ok(text.includes(base),error||text);
 const checks=[];
 const tracks=['jade_canal','midnight_rhodes','agi_pulse','daylight_lofi'].map(id=>'art/ui5/audio/'+id+'.opus');
 for(const file of ['index.html','offline-assets.json','sw.js','art/ui5/catalog.json',...tracks]){
   const r=await fetch(base+(file==='index.html'?'':file),{redirect:'error',signal:AbortSignal.timeout(5000)});
   assert.equal(r.status,200);
   const mime=r.headers.get('content-type');
   if(file.endsWith('.opus'))assert.equal(mime,'audio/ogg; codecs=opus');
   assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
   const bytes=Buffer.from(await r.arrayBuffer());
   assert.ok(bytes.equals(readFileSync(join(dir,'web',file))));
   checks.push({file,status:r.status,mime,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 results.push({name,url:base,checks});
}finally{
 clearTimeout(timer);
 launcher.stdin.end();
 assert.equal((await stopped)[0],0,error);
}
 }
assert.deepEqual(results[0].checks,results[1].checks);
console.log(JSON.stringify(results,null,2));
