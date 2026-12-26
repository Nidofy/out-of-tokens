import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='harness/m6/R50/3b8fb33/train-02',dst=process.argv[2];
assert.ok(dst,'Supply an unused folder for disposable fixtures');
fs.mkdirSync(dst);
for(const [name,f,match] of [['row','runs.csv.gz','runs.csv'],['journal','journal.jsonl','journal.jsonl'],['sample','260001-chapter2-intel.json.gz','260001-chapter2-intel.json.gz']]){
 const dir=path.join(dst,name);
 fs.cpSync(p,dir,{recursive:true,force:false,errorOnExist:true});
 const file=path.join(dir,f),gzip=f.endsWith('.gz'),data=fs.readFileSync(file);
 const change=gzip?gunzipSync(data):data;
 const index=change.indexOf('260001');
 assert.ok(index>=0);
 change[index+5]=50;
 fs.writeFileSync(file,gzip?gzipSync(change):change);
 let status='UNEXPECTED_PASS';
 try{execFileSync(process.execPath,['harness/m6/qualification/records.mjs',dir],{stdio:'pipe'})}catch(e){
   const msg=e.stderr.toString();
   assert.ok(msg.includes('ERR_ASSERTION')&&msg.includes(match),msg.slice(0,250));
   status=match+' rejected';
 }
 console.log(name,status);assert.notEqual(status,'UNEXPECTED_PASS');
}
