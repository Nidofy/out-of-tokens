import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash,restore} from '../../../packages/oot-persistence/dist/index.js';

// Same input and button sequence in the minimal offline cache and extracted package.
export async function signPractice(page,shot=async()=>{},activate=element=>element.click()){
    const click=sel=>activate(page.locator(sel).first());
    const show=sel=>page.locator(sel).first().waitFor({state:'visible'});
    const cmd=action=>click('[data-act="'+action+'"]');
    const advance=async count=>{for(let i=0;i<count;i++)await cmd('advance')};
    const field=async(key,value)=>{
        const option=page.locator('[data-field="'+key+'"] [data-option="'+value+'"]');
        if(await option.count())return activate(option.first());
        return page.selectOption('select[data-field="'+key+'"]',value);
    };
    await click('[data-tender="city:1:1"]');
    await advance(2);await field('scout','qwen');await cmd('scout');await advance(1);
    await show('[data-report]');await field('first','kimi');
    await cmd('start-demo');await advance(5);await cmd('submit-bid');await advance(6);
    await field('speaker','qwen');await shot('hearing');
    await click('[data-answer="accept-scope"]');await show('[data-answer=show-proof]');
    await click('[data-answer=written]');await show('[data-result=selected]');
    assert.match(await page.locator('[data-result]').innerText(),/¥0/);
    await cmd('confirm-contract');await show('[data-result=signed]');
    await shot('signed');
    await show('.ui2-hud-save-pill[data-save-kind=saved]');
}

export function verifyPractice(doc){
    const expected=JSON.parse(readFileSync('harness/m6/scenarios/metro/success.json','utf8'));
    const index=expected.commands.findIndex(k=>k.action==='confirm-contract');
    assert.ok(index>=0);
    assert.deepEqual(doc.commands,expected.commands.slice(0,index+1));
    assert.equal(hash(restore(loadCityCandidate(),JSON.stringify(doc)).state),doc.stateHash);
    return expected;
}
