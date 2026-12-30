// Compare the build's reduced-motion panels to the public halftime results.
// The release ZIP still has to pass its own independent browser runs.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';

const root='harness/m7/0210/';
const file=root+'built-panels.json';
const read=key=>JSON.parse(readFileSync(root+key+'.json'));
const sizes=[[320,568],[360,640],[390,844],[540,740],[541,740],[560,800],
    [568,320],[667,375],[768,1024],[840,560],[841,560],[844,390],[1280,720]];
const pair=[[390,844],[1280,720]];
const channels=['chrome','msedge'];
const keys=['panels-dist','panels-dist-matrix'];

export function panelReport(write=false){
    const data=write?channels.map(channel=>keys.map(k=>read('.scratch/panels-'+channel+'/'+k))):
        JSON.parse(gunzipSync(readFileSync(file+'.gz')));
    const source=read('playable-examples'),launcher=read('launcher');
    const examples=source.results.filter(r=>r.move);
    assert.equal(examples.length,6);
    assert.equal(data.length,2);
    const reports=[];
    for(const [host,suites] of data.entries()){
        assert.equal(suites.length,2);
        for(const [index,suite] of suites.entries()){
            const {key,browser,channel,zipSHA256,total,failed,rows}=suite;
            assert.equal(key,launcher.cacheKey);
            assert.equal(channel,channels[host]);
            assert.ok(browser);
            const viewports=index?sizes:pair;
            assert.deepEqual([zipSHA256,total,failed,rows.length],[null,viewports.length*12,0,total]);
            const cases=new Set();
            let margin=Infinity,glyphMargin=Infinity,ribbonMargin=Infinity;
            for(const row of rows){
                const {width,height,english,dark,frames,sample}=row;
                assert.ok(row.check&&viewports.some(([w,h])=>w===width&&h===height));
                assert.equal(typeof english,'boolean');
                assert.equal(dark,(width<500)===english);
                assert.deepEqual(frames.map(f=>f.beat),['start','cut','receipt']);
                assert.deepEqual(frames.map(f=>f.labels.length),[2,1,1]);
                assert.deepEqual(frames.map(f=>f.text.length),[0,2,0]);
                const expected=examples.find(e=>e.file==='examples/'+sample+'.json');
                assert.ok(expected);
                assert.equal(row.stateHash,expected.settled);
                const test=sample+'/'+width+'/'+english;
                assert.ok(!cases.has(test));
                cases.add(test);
                for(const frame of frames){
                    for(const label of frame.labels){
                        assert.ok(label.label.trim());
                        margin=Math.min(margin,label.margin);
                        glyphMargin=Math.min(glyphMargin,label.glyphBox);
                    }
                    for(const part of frame.text){
                        assert.ok(part.label.trim());
                        ribbonMargin=Math.min(ribbonMargin,part.margin);
                    }
                }
            }
            assert.ok(Math.min(margin,glyphMargin,ribbonMargin)>=0);
            reports.push({channel,browser,suite:keys[index],total,failed,margin,glyphMargin,ribbonMargin});
        }
    }
    const output={key:launcher.cacheKey,webHash:launcher.webHash,examples:hash(source),rowsHash:hash(data),reports};
    if(write){
        writeFileSync(file,JSON.stringify(output,null,2)+'\n');
        writeFileSync(file+'.gz',gzipSync(JSON.stringify(data),{level:9}));
    }else assert.deepEqual(output,JSON.parse(readFileSync(file)));
    return output;
}
if(import.meta.main){
    const write=process.argv.includes('--write');
    assert.deepEqual(process.argv.slice(2),write?['--write']:[]);
    const {rowsHash,reports}=panelReport(write);
    console.table(reports);
    console.log('Built panels',rowsHash);
}
