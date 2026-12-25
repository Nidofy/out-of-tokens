import {expect,test} from 'vitest';
import {report,reportLines,bids,answers,bookCard,directory,displays,hearing,lost,offer,pending,plans,ready,rescue,scout,selected,signed,teaCard} from './city-displays.fixture.js';

test('S4 · preserve the public roster order, first deadline and text when art is unavailable',()=>{
    expect(directory.orgs.map(o=>o.districtId+'/'+o.orgId)).toEqual([
        'old-street/book-house','old-street/tea-chain','workshop-row/boutique','workshop-row/budget'
    ]);
    for(const lang of ['zh','en'] as const){
        const withArt=displays(lang,true), without=displays(lang,false);
        expect(withArt.S4.decorativeBadges).toHaveLength(4);
        expect({...withArt,S4:{...withArt.S4,decorativeBadges:[]}}).toEqual(without);
        expect(without.S4.lines[2]).toContain(lang==='zh'?'截止槽 11 · 提交投标':'Due slot 11 · Submit bid');
        expect(without.S4.lines.at(-1)).toContain(lang==='zh'?'负载未公布':'Load unpublished');
    }
});
test('S5 · two bilingual cards and estimates, separate submission after actual proof',()=>{
    const zh=displays('zh',false),en=displays('en',false);
    expect(zh.book[0]).toBe('老街书社 · 断网书目台 · 40 WP');
    expect(en.book[0]).toBe('Old Street Books · Offline Catalog · 40 WP');
    expect(zh.tea[0]).toBe('林记茶饮 · 橱窗里的夏天 · 30 WP');
    expect(en.tea[0]).toBe('Lin’s Tea · Summer on Display · 30 WP');
    expect(en.book[2]).toContain('Local only');
    expect(en.tea[2]).toContain('Cloud or local');
    expect(en.tea[3]).toContain('850–1050‰');
    expect(en.plans[0]).toContain('Report slot 1');
    expect(en.plans[1]).toContain('8.32 WP');
    expect(zh.plans[2]).toContain('2 人槽');
    expect(zh.pending.join(' ')).toContain('预计可取得证明');
    expect(en.pending.join(' ')).toContain('Evidence pending');
    expect(en.pending.join(' ')).not.toMatch(/Verified|Submit bid/);
    expect(zh.verified.join(' ')).toContain('已验证');
    expect(en.verified.join(' ')).toContain('Verified · 8/8 WP · 1 actor-slot · 56 U · ¥5.60');
    expect(en.verified.at(-1)).toBe('Submit bid');
    expect(JSON.stringify(en)).not.toMatch(/[\u3400-\u9fff]/);
});
test('S6 · crisis cap blocks 50 WP, follow-up only keeps 40 WP and writing is always available',()=>{
    const [accept,later,hold,written]=answers;
    expect(accept).toMatchObject({legal:false,signability:{firstPhaseWP:50,totalWP:50,scoreDelta:3,reason:'CRISIS_WP_CAP'}});
    expect(later).toMatchObject({legal:true,signability:{firstPhaseWP:40,totalWP:40,scoreDelta:1,slackAfter:1}});
    expect(hold!.signability?.scoreDelta).toBe(-1);
    expect(written).toMatchObject({legal:true,costs:[],signability:{scoreDelta:0,totalWP:40}});
    const zh=displays('zh',false),en=displays('en',false);
    expect(zh.S6[2]).toContain('首期 40 → 50 WP · 合计 40 → 50 WP · 余量 1 → −1 槽 · D +3 · 危机上限 40 WP · 超出危机上限，不可签');
    expect(en.S6[4]).toContain('D −1');
    expect(zh.S6[3]).toContain('只保留后续商业线索');
    expect(en.S6[3]).toContain('follow-up lead only');
    expect(en.S6.at(-1)).toContain('Keep terms in writing');
    expect(en.S6[1]).toContain('slot 16');
});
test('S7 · first reason, only public winner score, selected vs signed and the separate rescue offer',()=>{
    const en=displays('en',false),zh=displays('zh',false);
    expect(en.lost.slice(0,2)).toEqual(['Not selected','Less than one slot of slack']);
    expect(en.lost.slice(3,11)).toEqual(['Your score 82','Q 28/35','F 22.5/25','P 15/15','T 7.5/15','C 8/10','D 1/3','Artisan Geek Lab 83']);
    expect(Object.keys(lost.winner!)).toEqual(['orgId','total']);
    expect(en.selected.at(-1)).toBe('Advance received ¥0.00');
    expect(en.signed.at(-1)).toBe('Advance received ¥498.00');
    expect(zh.signed.slice(0,2)).toEqual(['已签约','派人']);
    expect(en.offer[3]).toContain('¥1,162.00');
    expect(en.rescue[0]).toContain('Rescue · city:1:1 · 10/40 WP · 1150‰');
    expect(zh.rescue.slice(1,7)).toEqual(['合同总额 ¥477.25','约定预付 ¥143.18','正常尾款 ¥334.07','违约退还 ¥143.18','另罚 ¥124.50','返工 2 WP']);
    expect(en.rescue.slice(1,7)).toEqual(['Contract total ¥477.25','Advance on signing ¥143.18','Normal final payment ¥334.07',
        'Breach refund ¥143.18','Additional penalty ¥124.50','Rework 2 WP']);
});
test('A09 · no private fields or raw hundredth-WP amounts in the examples',()=>{
    const inputs=[report,bids,directory,bookCard,teaCard,scout,plans,pending,ready,hearing,answers,lost,selected,signed,offer,rescue];
    JSON.stringify(inputs,(k,v)=>{
        expect(k).not.toMatch(/pressure|sealedRivals|preference|idealPrice|rng|cursor|draws|cashCents|capacity|projects|scoreReceipt|riskFlags|factorNum|factorDen|shareNum|shareDen|penaltyBaseCents|frozenWorkWP|^extraWork$|cityTerms|fallback|windowHadNatural/i);
        if(k.endsWith('WP')&&typeof v==='number')expect(v).toBeLessThanOrEqual(50);
        if(k.endsWith('Cents'))expect(Number.isSafeInteger(v)).toBe(true);
        return v;
    });
});

test('S5 · public reports expire, draft quotes cover both cards and three styles',()=>{
    expect(reportLines(report,'en')).toContain('Published range 900–1100‰');
    expect(reportLines({...report,expired:true},'zh').slice(1)).toEqual(['报告已过期']);
    expect(bids.map(x=>x.style)).toEqual(['technical','local','experience']);
    expect(displays('en',false).quotes[0]).toContain('Qwen Local · Draft quote 1000‰');
    expect(displays('zh',false).quotes[2]).toContain('Qwen 云端 · 报价草稿 1100‰');
});
