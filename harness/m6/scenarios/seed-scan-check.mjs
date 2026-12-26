// Disposable CSV data, no game calls or seed claims.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {gzipSync} from 'node:zlib';

const scan=fileURLToPath(new URL('./seed-scan.mjs',import.meta.url));
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_/i.test(k)));
function fixture(table){
    const cwd=mkdtempSync(join(tmpdir(),'oot-m6-seed-column-'));
    const git=(...args)=>execFileSync('git',['-c','user.name=Fixture','-c','user.email=fixture@localhost',
        '-c','commit.gpgsign=false',...args],{cwd,env,encoding:'utf8'});
    git('init','--quiet','--template=','-b','fixture');
    writeFileSync(join(cwd,'a.csv'),table);
    writeFileSync(join(cwd,'b.csv.gz'),gzipSync(table));
    writeFileSync(join(cwd,'upper.CsV.GZ'),gzipSync(table));
    git('add','--','a.csv','b.csv.gz','upper.CsV.GZ');
    git('commit','--quiet','-m','synthetic CSV');
    return (mode=[])=>{
        const file=mode.length?'scoped.json':'all.json';
        execFileSync(process.execPath,[scan,'HEAD',file,...mode],{cwd,env,stdio:'pipe'});
        return JSON.parse(readFileSync(join(cwd,file),'utf8'));
    };
}
test('quoted CSV and gzip use the same seed column even far from the header',()=>{
    const data=['\ufeff"memo","Seed",tail','"one, two",41,not-a-seed','"'+('a'.repeat(101))+'""x\r\ny","280099",x',
        '"next","270044",none','"last","281100",none','"outside","281101",280001'].join('\r\n');
    const run=fixture(data),all=run(),scoped=run(['--replication']);
    assert.equal(scoped.compressed,2);
    assert.equal(scoped.files,3);
    for(const name of ['a.csv','b.csv.gz','upper.CsV.GZ']){
        const seeds=r=>r.hits.filter(([f,row])=>f===name&&String(row).startsWith('row ')).map(x=>x[2]);
        assert.deepEqual(seeds(all),[280099,270044,281100]);
        assert.deepEqual(seeds(scoped),[280099,281100]);
        assert.equal(scoped.tables.find(x=>x.name===name).values,5);
    }
});
test('malformed or ambiguous input cannot silently remove a seed',()=>{
    for(const [line,reason] of [['"unclosed,1','UNCLOSED_CSV_FIELD'],['short','CSV_WIDTH'],['x,bad','INVALID_SEED_FIELD']]){
        const run=fixture('memo,seed\n'+line);
        assert.throws(()=>run(),e=>String(e.stderr).includes(reason));
    }
});
