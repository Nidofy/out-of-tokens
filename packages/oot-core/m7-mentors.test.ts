import {expect,it} from 'vitest';
import {fixture,formal,worker} from './city-fixture.js';
import {effectiveVersion} from './src/campaign.js';
import {startDuty,defectStudy,lessonOutput,lessonWork,hiddenCost,matchFloor} from './src/staff.js';

function classroom(){
    const {s,c,p,actor}=fixture();
    startDuty(s);
    const pair=(student:string,mentor:string)=>{
        p.duty!.lessons[student]={teacher:mentor,known:[mentor],count:1,until:28};
        return worker(student);
    };
    const j=formal(s,c);
    const template=c.commissions.find(t=>t.id===j.template)!;
    return {s,c,p,actor,pair,j,template};
}
it('chooses only one of three spectra and scopes defect protection to code',()=>{
    const {s,c,pair,j,template}=classroom();
    const id='gemini_hydrogen',m=pair(id,'gemini_neon');
    template.category='media';
    expect(defectStudy(s,id,'code')).toBe(.8);
    expect(defectStudy(s,id,'media')).toBe(1);
    expect(defectStudy(s,id,undefined)).toBe(1);
    const base=j.qualityBonus;
    lessonWork(s,c,j,m);
    expect(j.qualityBonus).toBe(base);
    pair(id,'gemini');
    expect(defectStudy(s,id,'code')).toBe(1);
    expect(lessonOutput(s,id,0)).toBe(1);
    lessonWork(s,c,j,m);lessonWork(s,c,j,m);
    expect(j.qualityBonus).toBe(base+4);
    pair(id,'gemini_helium');
    expect(lessonOutput(s,id,0)).toBe(1.15);
    expect(lessonOutput(s,id,1)).toBe(1);
    const other={...j,mediaLesson:false,qualityBonus:0};
    lessonWork(s,c,other,m);expect(other.qualityBonus).toBe(0);
    s.absoluteSlot=28;expect(lessonOutput(s,id,0)).toBe(1);
});
it('waives precisely one hidden requirement only on a code job the student worked',()=>{
    const {s,c,pair,j,template}=classroom();
    const m=pair('qwen_coder','qwen');
    j.hidden=2;
    template.category='media';lessonWork(s,c,j,m);
    expect(hiddenCost(j)).toBe(16);
    template.category='code';lessonWork(s,c,j,{...m,role:'reviewer'});
    expect(hiddenCost(j)).toBe(16);
    lessonWork(s,c,j,m);lessonWork(s,c,j,m);expect(hiddenCost(j)).toBe(8);
    s.absoluteSlot=30;expect(hiddenCost(j)).toBe(8);
    expect(hiddenCost({...j,hidden:0})).toBe(0);
});
it('keeps context, match floor and morning output perks on the correct rows and time window',()=>{
    const {s,c,pair,actor}=classroom();
    const k2={...actor('kimi'),id:'kimi_k2'};
    const context=()=>effectiveVersion(s,c,k2).context;
    const base=context();pair(k2.id,'kimi');expect(context()).toBe(base+2);
    pair('gpt_sol','gpt');
    expect(matchFloor(s,{work:45},'gpt_sol',.4)).toBeCloseTo(.45);
    expect(matchFloor(s,{work:45},'gpt_sol',.88)).toBe(.90);
    expect(matchFloor(s,{work:45},'gpt_sol',.93)).toBe(.93);
    expect(matchFloor(s,{work:46},'gpt_sol',.4)).toBe(.4);
    pair('mistral','mistral_large');
    expect(lessonOutput(s,'mistral',12)*1.2).toBeCloseTo(1.28);
    s.absoluteSlot=1;expect(lessonOutput(s,'mistral',0)).toBe(1);
    s.absoluteSlot=28;expect(context()).toBe(base);expect(lessonOutput(s,'mistral',0)).toBe(1);
});
