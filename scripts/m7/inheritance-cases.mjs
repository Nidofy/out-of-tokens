import {readFileSync} from 'node:fs';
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
    return cases;
}
