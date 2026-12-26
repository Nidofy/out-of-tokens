import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {recruitment} from './recruitment.mjs';
import {c} from './shared.mjs';
const roster=[...new Set(c.versions.map(v=>v.character))].sort();

test('hire and posting order are not guessed for a tie, exact demo command order remains visible',()=>{
    const who='glm',id='case';
    const hire={type:'campaign',action:'recruit',id:who};
    const demo={type:'city',action:'start-demo',tenderId:id};
    const score={from:10,to:30,details:{roles:{glm:{slots:10}},events:[[25,'BidEvaluated',id]]}};
    const classify=(commands,posted)=>recruitment({commands,score},roster)({id,posted},who);
    assert.deepEqual(classify([demo,hire],20),{posting:'sameSlotHire',decision:'onRoster',atDemo:'unhired',contributing:false});
    assert.equal(classify([hire,demo],20).atDemo,'noProduction');
    assert.equal(classify([hire],19).posting,'notRecruited');
    assert.equal(classify([hire],21).posting,'onRoster');
    assert.throws(()=>classify([],19),/INCOMPLETE_HIRE_TIMELINE/);
});
test('development 41 records two pre-recruit assessments and three after GLM joined',()=>{
    const p=JSON.parse(gunzipSync(readFileSync(process.argv[2])));
    assert.equal(p.seed,41);
    const status=recruitment(p,roster);
    assert.equal(p.score.to-p.score.details.roles.glm.slots,153);
    const offers=p.score.details.tenders.filter(t=>t.kind==='public'&&t.assessed);
    assert.deepEqual(offers.map(t=>status(t,'glm').decision),['notRecruited','notRecruited','onRoster','onRoster','onRoster']);
    assert.ok(offers.every(t=>status(t,'bluewhale').decision==='onRoster'));
});
