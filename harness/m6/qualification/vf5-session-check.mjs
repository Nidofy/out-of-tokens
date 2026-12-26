// Archived inputs are arithmetic controls only. No browser or formal samples.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {checkSession} from './vf5-session.mjs';

const bytes=file=>readFileSync('harness/m07/vf5-ed296d3d8df470052d52/'+file+'.json');
const read=file=>JSON.parse(bytes(file));
const digest=createHash('sha256').update(bytes('protocol')).digest('hex');
const {environment}=read('protocol').frozen;
test('archived short and both long runs bind to the same protocol and their own preflights',()=>{
    for(const stage of ['first','long-current','long-c68541d']){
        const rows=Array.from({length:stage==='first'?36:1},(_,i)=>read(stage+'/'+(i+1)));
        checkSession(read,stage,digest,environment,rows);
    }
});
test('wrong long-run protocol, missing qualification, drift and detached browser records are rejected',()=>{
    const stage='long-current',start=read(stage+'/start'),rows=[read(stage+'/1')];
    const alter=(file,change)=>key=>key===file?change(read(key)):read(key);
    const reject=load=>assert.throws(()=>checkSession(load,stage,digest,environment,rows));
    reject(alter(stage+'/start',s=>({...s,protocol:'wrong'})));
    reject(alter(stage+'/start',s=>({...s,preflight:'other'})));
    reject(alter(stage+'/start',s=>({...s,env:{...s.env,browser:'different'}})));
    reject(alter(start.preflight,()=>{throw Error('absent')}));
    reject(alter(start.preflight,s=>({...s,failure:'not qualified'})));
    reject(alter(start.id+'-cleanup',s=>({...s,closedPort:s.closedPort+1})));
    const row=rows[0];
    assert.throws(()=>checkSession(read,stage,digest,environment,[{...row,env:{...row.env,browser:'other'}}]));
    assert.throws(()=>checkSession(read,stage,digest,environment,[{...row,url:row.url.replace('127.0.0.1','localhost')}]));
});
