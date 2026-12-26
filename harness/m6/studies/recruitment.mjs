// Separate recruitment from absence or a team member with zero production.
// In a natural campaign actors never leave. Each available elapsed slot after
// recruitment is counted by the meter, even on a day off. Same-slot hires are
// not ordered against a posting by that fact alone. Demo order is exact.
import assert from 'node:assert/strict';
export function recruitment(trial,roster){
    const {commands,score:{from,to,details:{roles}}}=trial;
    const hires=new Map(),demos=new Map();
    for(const [index,cmd] of commands.entries()){
        if(cmd.type==='campaign'&&cmd.action==='recruit'){
            assert.ok(roster.includes(cmd.id)&&!hires.has(cmd.id),'INVALID_HIRE');
            hires.set(cmd.id,{index,slot:to-(roles[cmd.id]?.slots??0)});
        }
        if(cmd.type==='city'&&cmd.action==='start-demo')demos.set(cmd.tenderId,index);
    }
    for(const [id,role] of Object.entries(roles)){
        assert.ok(roster.includes(id));
        assert.ok(role.slots>0&&role.slots<=to-from);
        if(role.slots<to-from)assert.ok(hires.has(id),'INCOMPLETE_HIRE_TIMELINE');
    }
    const decisions=new Map(trial.score.details.events.filter(e=>e[1]==='BidEvaluated')
        .map(([slot,,id])=>[id,slot]));
    return (t,id)=>{
        const hire=hires.get(id),initial=!!roles[id]&&!hire,demo=demos.get(t.id);
        const at=slot=>slot===undefined||slot<from?'carried':
            initial||hire&&hire.slot<slot?'onRoster':
            hire?.slot===slot?'sameSlotHire':'notRecruited';
        const posting=at(t.posted),decision=at(decisions.get(t.id));
        const joined=initial||hire&&hire.index<demo;
        const contributing=t.crew?.includes(id)??false;
        if(demo!==undefined&&contributing)assert.ok(joined,'CONTRIBUTED_BEFORE_RECRUIT');
        const atDemo=demo===undefined?'noDemo':!joined?'unhired':contributing?'produced':'noProduction';
        return {posting,decision,atDemo,contributing};
    };
}
