import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]);
const base='http://127.0.0.1:4200/';
const launcher=spawn(process.execPath,[join(dir,'start.mjs')],{cwd:dir,windowsHide:true,stdio:['ignore','pipe','pipe']});
const stopped=once(launcher,'close');
const timer=setTimeout(()=>launcher.kill(),30000);
let text='',error='';
launcher.stderr.on('data',b=>error+=b);
try{
 for await(const chunk of launcher.stdout){
  text+=chunk.toString();
  if(text.includes(base))break;
 }
 assert.ok(text.includes(base),error||text);
 const checks=[];
 for(const file of ['index.html','offline-assets.json','sw.js','art/ui5/catalog.json']){
   const r=await fetch(base+(file==='index.html'?'':file),{redirect:'error',signal:AbortSignal.timeout(5000)});
   assert.equal(r.status,200);
   assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
   const bytes=Buffer.from(await r.arrayBuffer());
   assert.ok(bytes.equals(readFileSync(join(dir,'web',file))));
   checks.push({file,status:r.status,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 console.log(JSON.stringify({url:base,checks},null,2));
}finally{
 clearTimeout(timer);
 if(launcher.exitCode===null&&launcher.signalCode===null)launcher.kill();
 await stopped;
}
