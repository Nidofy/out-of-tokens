import {readFileSync} from 'node:fs';
import {expect,test} from 'vitest';
import {createInitialState,getViewModel} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {GameSession,observeDecisions} from 'oot-platform';
import {hash,restore} from 'oot-persistence';

const c=loadCityCandidate();
test('B01 · decisions before the city see the same public job board',()=>{
    const s=createInitialState(c,41),o=observeDecisions(s,c,0);
    expect(o.view).toEqual(getViewModel(s,c));
    expect(o.city).toBeNull();
    expect(o).not.toHaveProperty('state');
});
test('B01 · active cards, costs, history and legal public previews match standalone play',async()=>{
    for(const name of ['start','success','failure','breach','decline']){
        const text=readFileSync(new URL('../../harness/m7/scenarios/metro/'+name+'.json',import.meta.url),'utf8');
        const game=new GameSession(c);
        await game.importSave(text);
        const s=restore(c,text).state,initial=hash(s);
        const {view,city,preview}=observeDecisions(s,c,game.getCityView()!.revision);
        const all=game.view;
        expect(view).toEqual({...all,jobs:all.jobs.filter(j=>!['delivered','breached'].includes(j.status))});
        expect(city).toEqual({...game.getCityView(),lineageId:'simulation'});
        expect(JSON.stringify({view,city})).not.toMatch(/"(?:\w*[Rr]ng|draws|preferences|idealPricePermille|sealedRivals|privateTags|pressure|cashCents|scoreReceipt|cityTerms|windowHadNatural)"/);
        const t=city!.tenders[0]!;
        const draft={tenderId:t.tenderId,expectedVersion:t.tenderVersion,draftKey:'test',
            tier:'deep',style:'technical',team:[{character:'qwen',mode:'local',role:'worker'}]} as const;
        expect(preview('demo',draft)).toEqual({...game.previewDemoBid(draft),lineageId:'simulation'});
        Reflect.set(t,'status','impossible');
        view.jobs[0]!.work=0;view.actors[0]!.energy=-1;
        expect(hash(s)).toBe(initial);
    }
});
