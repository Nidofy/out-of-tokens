import assert from 'node:assert/strict';
import {assertLayout,screenshot} from '../m7/lab.mjs';

const sizes=[[390,844],[560,800],[768,1024],[844,390],[1280,720]];
const settle=async p=>{
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(210);
};
async function resize(p,[width,height]){
    await p.setViewportSize({width,height});
    await p.mouse.move(3,3);
    await settle(p);
}
export async function center(locator){
    await locator.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
    await settle(locator.page());
}
const overflow=p=>p.locator('.stage-hub[open] .stage-hub-body').evaluate(e=>e.scrollWidth-e.clientWidth);
export async function studioLayout(p){
    const measurements=[];
    for(const size of sizes){
        await resize(p,size);
        const tech=await overflow(p);
        assert.equal(tech,0,'tech overflow at '+size);
        const tree=await p.locator('.ui4-tech-constellation').evaluate(root=>{
            const rects=sel=>Array.from(root.querySelectorAll(sel),e=>e.getBoundingClientRect());
            const nodes=rects('[data-sw-node]'),labels=rects('.ui4-node-caption');
            const intersections=items=>items.flatMap((r,i)=>items.slice(i+1).flatMap((s,j)=>
                r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom?[[i,i+j+1]]:[]));
            const lines=[...root.querySelectorAll('svg.ui4-constellation-rails line')];
            const matrix=root.querySelector('svg.ui4-constellation-rails').getScreenCTM();
            const offsets=lines.flatMap(line=>[1,2].map(i=>{
                const pt=new DOMPoint(line['x'+i].baseVal.value,line['y'+i].baseVal.value).matrixTransform(line.getScreenCTM());
                return Math.min(...nodes.map(r=>Math.hypot(pt.x-r.x-r.width/2,pt.y-r.y-r.height/2)));
            }));
            return {nodes:nodes.length,labels:labels.length,intersections:[intersections(nodes),intersections(labels)],
                visible:[...nodes,...labels].every(r=>r.width>0&&r.height>0),lines:lines.length,maxOffset:Math.max(...offsets),
                scale:[Math.hypot(matrix.a,matrix.b),Math.hypot(matrix.c,matrix.d)]};
        });
        assert.deepEqual([tree.nodes,tree.labels,tree.visible,tree.intersections],[21,21,true,[[],[]]]);
        assert.ok(tree.lines>0&&tree.maxOffset<2&&Math.abs(tree.scale[0]-tree.scale[1])<0.001,JSON.stringify(tree));
        const buttons=p.locator('.ui2-hw-card button.primary:enabled'),prices=[];
        for(const btn of await buttons.all()){
            await center(btn);
            const info=await btn.evaluate(el=>{
                const b=el.getBoundingClientRect(),range=new Range();
                range.selectNodeContents(el);
                const t=range.getBoundingClientRect(),a=el.closest('.stage-hub-body').getBoundingClientRect();
                const x=b.x+b.width/2,y=b.y+b.height/2;
                return {text:el.innerText,margin:Math.min(t.left-Math.max(a.left,0),Math.min(a.right,innerWidth)-t.right,
                    t.top-Math.max(a.top,0),Math.min(a.bottom,innerHeight)-t.bottom),hit:el.contains(document.elementFromPoint(x,y))};
            });
            assert.match(info.text,/(升级|Upgrade)\s*¥[\d,]+/);
            assert.ok(info.hit&&info.margin>=0,JSON.stringify({size,info}));
            prices.push(info);
        }
        assert.ok(prices.some(r=>r.text.includes('600'))&&prices.some(r=>r.text.includes('4500')));
        await p.locator('.m7-tabs button').nth(4).click();
        await p.locator('.ui4-duty-card').first().waitFor();
        await settle(p);
        const duty=await overflow(p);
        assert.equal(duty,0,'duty overflow at '+size);
        await assertLayout(p);
        await p.locator('.m7-tabs button').first().click();
        await p.locator('[data-sw-node]').first().waitFor();
        measurements.push({size,tech,duty,prices,tree});
    }
    return measurements;
}

export async function rosterLayout(p,cap,english){
    const seats=p.locator('.ui4-standee-slot'),filled=p.locator('[data-squad-actor]');
    await seats.first().waitFor();
    assert.equal(await seats.count(),cap);
    const summary=p.locator('.commission-heading .ui3-kpi-pill[data-tip],.ui3-seat-pill');
    const hints=await summary.evaluateAll(items=>items.map(e=>[e.tabIndex,e.dataset.tip]));
    assert.ok(hints.length>=5&&hints.every(([index,tip])=>index===0&&tip),JSON.stringify(hints));
    await summary.first().focus();
    await p.keyboard.press('Tab');
    assert.ok(await summary.nth(1).evaluate(e=>e===document.activeElement));
    if(cap===4)assert.match(hints.at(-1)[1],english?/Multi-agent teams/i:/多智能体协同/);
    for(let i=await filled.count();i<cap;i++)await p.locator('.ui3-roster-chip:not(.is-selected):enabled').first().click();
    const actors=await filled.evaluateAll(list=>list.map(e=>e.dataset.squadActor));
    assert.equal(actors.length,cap);
    const result={actors,sizes:[]};
    for(const size of sizes){
        await resize(p,size);
        const measure=await filled.evaluateAll(async cards=>{
            const misses=[],clipped=[];
            let hits=0;
            for(const card of cards){
                for(const label of card.querySelectorAll('.ui4-standee-name,.ui4-standee-vitals')){
                    if(!label.innerText.trim()||parseFloat(getComputedStyle(label).fontSize)<12||
                        label.clientWidth===0||label.scrollWidth>label.clientWidth||label.scrollHeight>label.clientHeight)
                        clipped.push([label.innerText,label.clientWidth,label.scrollWidth]);
                }
                for(const b of card.querySelectorAll('button')){
                    b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
                    await new Promise(r=>requestAnimationFrame(r));
                    const {x,y,width:w,height:h}=b.getBoundingClientRect();
                    for(const [dx,dy] of [[w/2,h/2],[6,6],[6,h-6],[w-6,6],[w-6,h-6]]){
                        const hit=document.elementFromPoint(x+dx,y+dy);
                        if(b.contains(hit))hits++;
                        else misses.push([b.ariaLabel,dx,dy,hit?.className]);
                    }
                }
            }
            return {hits,misses,clipped,names:cards.map(e=>e.querySelector('.ui4-standee-name').innerText)};
        });
        assert.deepEqual(measure.misses,[],'hit areas '+size);
        assert.equal(measure.hits,cap*3*5);
        assert.deepEqual(measure.clipped,[],'labels '+size);
        assert.ok(measure.names.every(Boolean));
        if(english)assert.doesNotMatch(await p.locator('.commission-workspace').innerText(),/\p{Script=Han}/u);
        if(size[0]===768&&cap===6&&english)await screenshot(p,'crew-6-en');
        result.sizes.push({size,...measure});
    }
    return result;
}

export async function portraitLayout(p){
    const frames=[];
    for(const size of [sizes[0],sizes[3]]){
        await resize(p,size);
        await p.locator('.stage-hub-body').evaluate(e=>e.scrollTop=0);
        const img=p.locator('.ui3-profile-stage-hero .ui2-stage-art img').first();
        const frame=await img.evaluate(async el=>{
            await el.decode();
            const r=el.getBoundingClientRect();
            let top=0,bottom=innerHeight;
            for(let n=el.parentElement;n;n=n.parentElement)if(getComputedStyle(n).overflowY!=='visible'){
                const b=n.getBoundingClientRect();
                top=Math.max(top,b.top);
                bottom=Math.min(bottom,b.bottom);
            }
            return {height:r.height,visible:Math.min(bottom,r.bottom)-Math.max(top,r.top),
                head:Math.min(bottom,r.top+r.height*.3)-Math.max(top,r.top)};
        });
        assert.ok(frame.head>0&&frame.visible>0,JSON.stringify({size,frame}));
        frames.push({size,...frame});
        await screenshot(p,'portrait-'+size[0]);
    }
    return frames;
}

export async function bookLayout(p){
    const rows=[];
    for(const tab of ['chronicle','ledger','expedition']){
        await p.locator('[data-tab-id='+tab+']').click();
        await settle(p);
        const spread=await p.locator('.ui4-journal-book-shell[data-two-page=true]').evaluate(el=>{
            const spine=el.querySelector('.ui4-book-spine').getBoundingClientRect();
            const mid=spine.left+spine.width/2;
            const cards=[...el.querySelectorAll('.ui2-card,.ui2-kpi-card,.ui2-outcome-card,.arena-invite,.ui2-world-item,.ui2-challenge-card')]
                .filter(e=>e.getClientRects().length);
            const crossing=cards.filter(e=>{
                const r=e.getBoundingClientRect();
                return r.left<mid&&mid<r.right;
            }).map(e=>e.className);
            return {mid,spine:spine.width,cards:cards.length,crossing};
        });
        assert.ok(spread.spine>0&&spread.cards>0);
        assert.deepEqual(spread.crossing,[],tab);
        if(tab==='ledger')await screenshot(p,'ledger');
        rows.push({tab,...spread});
    }
    return rows;
}

export async function metroLayout(p){
    const results=[];
    for(const size of sizes.slice(0,4)){
        await resize(p,size);
        const result=await p.locator('.ui3-metro-panorama').evaluate(el=>{
            const map=el.getBoundingClientRect(),header=el.querySelector('.ui3-metro-topbar').getBoundingClientRect();
            const pins=[...el.querySelectorAll('[data-org-pin],.ui3-landmark-envelope')].map(e=>e.getBoundingClientRect());
            const gaps=pins.flatMap((a,i)=>pins.slice(i+1).map(b=>Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom)));
            return {ids:[...el.querySelectorAll('[data-org-pin]')].map(n=>n.dataset.orgPin).sort(),gap:Math.min(...gaps),
                header:Math.min(...pins.map(r=>r.top-header.bottom)),
                margin:Math.min(...pins.flatMap(r=>[r.left-map.left,map.right-r.right,map.bottom-r.bottom]))};
        });
        // Nine painted landmarks plus the collective's live directory entry.
        assert.deepEqual(result.ids,['book-house','boutique','budget','collective','commons','infra','launch','museum','tea-chain','wrapper']);
        assert.ok(result.gap>=0&&result.header>=0&&result.margin>0,JSON.stringify({size,result}));
        results.push({size,...result});
        if(size[0]===390)await screenshot(p,'metro-390');
    }
    return results;
}

export async function ringLayout(p){
    const ring=p.locator('.ui3-radial-ring');
    await ring.waitFor();
    await settle(p);
    const result=await ring.evaluate(el=>{
        const center=e=>{const r=e.getBoundingClientRect();return r.x+r.width/2;};
        const name=el.querySelector('.ui4-radial-actor-pill');
        const labels=Array.from(el.querySelectorAll('.ui4-radial-label'),e=>{
            const range=new Range();
            range.selectNodeContents(e);
            return [e.innerText,range.getClientRects().length];
        });
        return {offset:Math.abs(center(el)-center(name)),name:name.innerText,labels};
    });
    assert.equal(result.name,'Mistral');
    assert.ok(result.offset<2);
    assert.equal(result.labels.length,3);
    assert.ok(result.labels.every(([text,lines])=>text.length===2&&lines===1));
    return result;
}
