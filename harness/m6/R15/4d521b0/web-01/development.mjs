import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=resolve('apps/web');
const {createServer}=await import(pathToFileURL(createRequire(root+'/package.json').resolve('vite')));
const {legacy}=JSON.parse(readFileSync(root+'/dist/offline-assets.json'));
process.chdir(root);
const app=await createServer({root,server:{host:'127.0.0.1',port:0,strictPort:false},logLevel:'error',optimizeDeps:{noDiscovery:true}});
try{
 await app.listen();
 const url='http://127.0.0.1:'+app.httpServer.address().port+'/';
 for(const asset of legacy){
  const response=await fetch(url+asset.path);
  assert.equal(response.status,200);
  const bytes=await response.arrayBuffer();
  assert.equal(createHash('sha256').update(new Uint8Array(bytes)).digest('hex'),asset.hash);
  console.log('development verifier matches build',asset.sourceEngine,bytes.byteLength);
 }
}finally{await app.close()}
