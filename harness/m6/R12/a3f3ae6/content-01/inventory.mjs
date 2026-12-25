// Run at the repository root with node --import tsx after pnpm check.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {loadCitySlice,loadFullContent} from '../../../../../packages/oot-content/dist/index.js';
import {validateCitySlice,cityFingerprints} from '../../../../../packages/oot-content/dist/browser.js';
import {content as webBase} from '../../../../../apps/web/src/content.ts';
import {displays,bookCard,teaCard,bids} from '../../../../../apps/web/city-displays.fixture.ts';

const read=f=>readFileSync(f,'utf8').replaceAll('\r','');
const json=f=>JSON.parse(read(f));
const files=['city','commissions-city','city-i18n'].map(n=>'content/campaign/'+n+'-v1.json');
const [rules,templates,texts]=files.map(json);
const raw={rules,templates,texts};
const node=loadCitySlice();
const web=validateCitySlice(raw,webBase);
const dsh=validateCitySlice(raw,json('apps/dsh/dist/content.json'));
const hashes=await cityFingerprints(node);
for(const other of [web,dsh]){
    assert.deepEqual(other,node);
    assert.deepEqual(await cityFingerprints(other),hashes);
}
assert.equal(loadFullContent().campaign.city,undefined);
const active=loadFullContent().commissions;
assert.equal(active.length,114);
const cards=[bookCard,teaCard];
for(const [i,card] of cards.entries()){
    const job=node.commissions[i],notice=rules.tenders[i];
    assert.equal(card.orgId,rules.organizations[i].id);
    assert.equal(card.templateId,job.id);
    assert.equal(card.deliverableKey,job.id+'.brief');
    assert.equal(card.major,notice.major);
    assert.equal(card.minTeamSize,notice.minTeamSize);
    assert.deepEqual(card.phaseWP,[job.workload]);
    assert.equal(card.rawRewardCents,job.reward*100);
    assert.equal(card.ruleFactorPermille,rules.evaluation.rewardScalePermille);
    assert.deepEqual(card.priceRangePermille,notice.softPermille);
    assert.equal(card.publicLowPermille,rules.publicLowPermille);
    assert.deepEqual(card.publicTags,[notice.tag,notice.sample]);
    assert.deepEqual(card.hardLines,[notice.localOnly?'local-only':'cloud-or-local','max-'+notice.maxPermille]);
    assert.equal(card.closeSlot-card.postedAt,rules.cadence.noticeSlots);
    assert.equal(card.lastSubmitSlot,card.closeSlot-1);
}
for(const bid of bids){
    const card=cards.find(c=>c.tenderId===bid.tenderId);
    assert.equal(bid.expectedVersion,card.tenderVersion);
    assert.ok(rules.styles.includes(bid.style)&&rules.pricesPermille.includes(bid.pricePermille));
    assert.ok(bid.team.every(m=>m.role===rules.demo.role&&(!card.hardLines.includes('local-only')||m.mode==='local')));
}
for(const f of node.commissions){
    assert.ok(f.offerOnly && active.every(a=>a.id!==f.id));
}
const sha=x=>createHash('sha256').update(x).digest('hex');
const sign=x=>sha(JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v));
assert.equal(hashes.rulesHash,sign({rules,templates}));
assert.equal(hashes.textHash,sign(texts));
for(const test of [s=>s.rules.actions.pop(),s=>s.rules.tenders[1].proof.anyOf.pop(),s=>s.templates[2].workSlots++]){
    const changed=structuredClone(node);
    test(changed);
    const h=await cityFingerprints(changed);
    assert.notEqual(h.rulesHash,hashes.rulesHash);
    assert.equal(h.textHash,hashes.textHash);
}
const examples={zh:displays('zh',false),en:displays('en',false)};
const inventory={
    ...hashes,lfNormalizedSHA256:Object.fromEntries(files.map(f=>[f,sha(read(f))])),
    compared:['Node loadCitySlice','Web content module + validateCitySlice','DSH content.json + validateCitySlice'],
    active:{version:webBase.version,templates:active.length,stagedTemplatesActive:0},
    staged:{clients:rules.organizations.filter(o=>o.kind==='enterprise').map(o=>o.id),rivals:rules.rivals.map(p=>p.id),
        styles:rules.styles,scout:rules.scout.id,questionBank:rules.hearing.prompts,rounds:rules.hearing.rounds,
        texts:Object.keys(texts).length,displayHash:sign(examples),
        templates:node.commissions.map(({id,title,titleEn,workload,phases,workSlots,reward,offerOnly})=>
            ({id,title,titleEn,workload,phases,workSlots,reward,offerOnly}))}
};
if(process.argv.includes('--cards')){
    console.log('# R12 · S4–S7 双语文字样例\n');
    console.log('以下是独立的公开投影示例。两张委托、不同答辩结果和救火报价分别取样，金额由 DTO 提供。图片不可用时仍保留全部文字和操作。\n');
    const headings={S4:'S4 名册',book:'S5 书目',tea:'S5 橱窗',plans:'S5 调查与人槽',quotes:'S5 报价草稿',report:'S5 报告有效期',pending:'S5 预计',verified:'S5 完工',
        S6:'S6 单轮答辩',lost:'S7 落标',selected:'S7 获选',offer:'S7 原单待签',signed:'S7 签约成功',rescue:'S7 独立救火算例'};
    for(const [key,heading] of Object.entries(headings)){
        console.log('## '+heading+'\n');
        for(const locale of ['zh','en']){
            const lines=examples[locale][key];
            console.log((lines.lines??lines).map(line=>'- '+line).join('\n')+'\n');
        }
    }
}else console.log(JSON.stringify(inventory,null,2));
