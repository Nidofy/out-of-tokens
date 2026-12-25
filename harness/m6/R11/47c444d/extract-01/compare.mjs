// Compare before and after extraction using only public package entries.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const require=createRequire(resolve('apps/sim-cli/package.json'));
const core=require('oot-core');
const content=require('oot-content').loadFullContent();
content.events=[];
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const slot of [0,1,2,3,27])for(const quota of [0,1,40,90,300])for(const work of [0.01,6,40]){
    const s=core.createInitialState(content,41);
    Object.assign(s,{absoluteSlot:slot,quota,purchased:quota===40?20:0,localCapacity:quota});
    s.campaign.software=['prompt','mcp','search','rag','autotest'];
    s.campaign.duos=['bluewhale-qwen'];
    const j=s.jobs[0];
    Object.assign(j,{status:'working',work,deadline:50,defects:2,team:s.actors.map(({id},i)=>({
        character:id,role:['worker','planner','tool','reviewer'][i],mode:i<2?'cloud':'local'
    }))});
    if(slot%4>=2)s.overtime=['bluewhale','qwen'];
    core.reserveOffice(s,content);
    const before=digest(s),period=core.previewPeriod(s,content),forecast=core.forecastAssignment(s,content,j);
    const view=core.getViewModel(s,content);
    const result=core.advanceSlot(s,content);
    assert.equal(result.error,null);
    assert.equal(digest(s),before);
    console.log(JSON.stringify({slot,quota,work,period:digest(period),forecast:digest(forecast),view:digest(view),
        resources:result.state.resources,state:digest(result.state),events:digest(result.events)}));
}
