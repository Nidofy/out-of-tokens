import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {legacySources} from '../../packages/oot-persistence/dist/browser.js';

// Shared unmodified source bytes for the Node and browser inheritance gates.
export function inheritanceCases(){
    const read=file=>readFileSync(file,'utf8');
    const originals=JSON.parse(read('tools/m6-legacy-export/fixtures.json'));
    const cases=Object.entries(originals).flatMap(([v,rows])=>
        Object.entries(rows).map(([name,data])=>[v+'/'+name,JSON.stringify(data)]));
    for(const path of [
        ...legacySources.filter(r=>r.mapping===3).map(r=>'source-'+r.sourceEngine+'.json'),
        '0175/source-review.json','0180/source-retainer.json','0190/duty-0185.json',
        ...['computer','training','review','two-upgrades'].map(k=>'0185/migration/'+k+'-source.json')
    ])cases.push([path,read('harness/m7/'+path)]);
    if(cases.length!==21)throw Error('INCOMPLETE_HISTORICAL_SET');
    const native=JSON.parse(gunzipSync(readFileSync('harness/m7/0210/native-sources.json.gz')));
    for(const source of legacySources.filter(r=>r.mapping===4)){
        const names=native.filter(([key])=>key.startsWith(source.sourceEngine+'/')).map(([key])=>key.split('/')[1]);
        const expected={'0.19.0':22,'0.19.1':22,'0.20.0':4,'0.20.1':12}[source.sourceEngine];
        if(source.targetEngine!=='0.21.0'||names.length!==expected||new Set(names).size!==expected)throw Error('INCOMPLETE_NATIVE_SET');
    }
    if(native.length!==60||new Set(native.map(([name])=>name)).size!==60)throw Error('INVALID_NATIVE_SET');
    return [...cases,...native];
}
