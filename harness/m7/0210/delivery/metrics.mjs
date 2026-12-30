// Rebuild the reader's tables directly from the validated M8 evidence.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../../../packages/oot-persistence/dist/index.js';

const here=import.meta.dirname,base=join(here,'..');
const read=id=>JSON.parse(readFileSync(join(base,id+'.json')));
const b=id=>read('balance/'+id);
const list=Object.entries;
const yuan=cents=>(cents/100).toFixed(2);
const pct=(n,d)=>d?(n/d*100).toFixed(2)+'%':'—';
const wl=(x,y,z)=>[x,y,z].join(' / ');
const net=x=>yuan(x.meanDeltaCents??x.meanLiquidDeltaCents);
const sorted=rows=>list(rows).sort(([k],[l])=>k.localeCompare(l,'en'));

export function metrics(){
    const vector=read('vectors-0.21.0'),strategy=read('strategy-reversals'),ref=read('referral-control');
    assert.equal(ref.contentHash,vector.contentHash);
    const lines=['# M8 合流版平衡明细','','[发行复核](../../../reviews/m8-0210-release-packet.md) · [实验摘要和压缩原始记录](../balance/) · [生成脚本](metrics.mjs)',''];
    const p=s=>lines.push(s,'');
    const title=s=>p('## '+s);
    function table(header,rows){
        const fields=header.split('|');
        const line=values=>{
            assert.equal(values.length,fields.length);
            assert.ok(values.every(x=>x!==undefined&&!Number.isNaN(x)&&!String(x).includes('NaN')),JSON.stringify(values));
            lines.push('| '+values.join(' | ')+' |');
        };
        line(fields);
        line(fields.map((_,i)=>i?'---:':'---'));
        for(const r of rows)line(r);
        lines.push('');
    }
    const ids=readdirSync(join(base,'balance')).filter(f=>f.endsWith('.json')).map(x=>x.slice(0,-5));
    assert.equal(ids.length,25);
    for(const id of ids){
        const meta=b(id);
        assert.equal(meta.contentHash,vector.contentHash,id);
        assert.equal(meta.rowsHash,hash(JSON.parse(gunzipSync(readFileSync(join(base,'balance',id+'.json.gz'))))),id);
    }
    p('引擎 0.21.0，内容 m8-living-world。内容指纹为 \u0060'+vector.contentHash+'\u0060。25 份实验摘要逐项核对原始记录，金额统一换算为元。所有胜负均限于各自样本，同一起点的分叉共享状态。');
    title('旗舰项目、连续经营与交接委托');
    const projects=b('flagship-routes'),careers=read('flagship-careers');
    const routes=projects.cases.filter(x=>x.accounting);
    const handover=projects.cases.filter(x=>!x.accounting);
    assert.deepEqual([routes.length,handover.length,careers.careers.length],[7,24,8]);
    assert.equal(careers.contentHash,vector.contentHash);
    p('种子 '+projects.seed+'。六条项目路线独立分叉，另保留一组违约重试。净额逐步计算，扣除电费、付费 Token 成本与重试费，未扣全工作室共享账单。付费 Token 一列是消耗量。');
    table('项目与路线|起止时段|逐步质量|回款|付费 Token|电费|重试费|净额',
        routes.map(({name,start,end,steps,accounting:a})=>[name,start+'–'+end,steps.map(x=>x.quality).join(' / '),a.receipts,a.purchased,a.electricity,
            a.retries,yuan(steps.reduce((n,x)=>n+x.net,0)-Math.round(a.retries*100))]));
    p('下列每条生涯从开局连续走完三项，再选独立结局并毕业。结局余额会受到其间接单和周账单的影响。详见[三端逐段读回](../flagship-careers.json)。');
    table('路线组合|三项完成时段|结局时段|结局余额|声望|研发点|九步最低质量|指令数',
        careers.careers.map(({name,marks,projects,count})=>{
            const end=marks[3],attempts=projects.flatMap(x=>x.attempts);
            assert.equal(end.label,'independent');
            assert.equal(attempts.length,9);
            return [name,marks.slice(0,3).map(x=>x.slot).join(' / '),end.slot,end.liquid,end.reputation,end.research,Math.min(...attempts.map(x=>x.quality)),count];
        }));
    p('两轮交接实际交付如下。排雷的后缀是遗留质量，抢救的后缀是性能瓶颈。净额含实际取得的悬赏。');
    table('委托与情形|起止时段|质量|提速倍数|悬赏|净额',
        sorted(Object.fromEntries(handover.map(r=>[r.name,r]))).map(([name,{start,end,steps:[x]}])=>
            [name,start+'–'+end,x.quality,x.speedup??'—',x.bounty,yuan(x.netWithBounty)]));
    title('九种经营策略');
    p('每个起点各经营 240 时段。可支配现金扣除欠款本金和在途预付，未扣除未结电费或未来工资。休息按人次与时段累计。固定组用两个毕业前缀，扩展组与复测组分别使用另外 32 个种子，各配五起源和两种模式。');
    const groups=[['固定','origins-after',strategy.original],['扩展','rotation-business',strategy.fresh],['复测','rotation-replication',strategy.replication]];
    const policies=[];
    for(const [name,key,s] of groups){
        const data=b(key);
        assert.equal(data.scenarios,s.scenarios);
        for(const [k,m] of list(data.byPolicy)){
            const rank=s.summary[k];
            policies.push([name+' · '+k,m.n,net(m),rank.first,rank.tiedTop,m.chapter4,m.bankrupt,m.meanRest,m.meanFulfilled,m.meanRelays]);
        }
    }
    table('组别与策略|局数|平均现金增量|独占第一|并列第一|第 4 章|破产|平均休息|平均履约|平均救火与分包曝光',policies);
    p('下表按左侧策略相对右侧的胜 / 负 / 平列出所有配对。两边都至少有一次严格胜出才算互有胜场。');
    const pairs=groups.map(([, ,s])=>new Map(s.pairs.map(r=>[r.left+' · '+r.right,wl(r.higher,r.lower,r.tied)])));
    assert.ok(pairs.every(x=>x.size===36));
    table('左 · 右|固定组|扩展组|复测组',[...pairs[0].keys()].map(k=>[k,...pairs.map(x=>x.get(k))]));
    const integration=read('delivery/integration');
    assert.equal(integration.integrated.content,vector.contentHash);
    p('### 同一毕业起点在合流前后的变化');
    p('以下比较内核分支 ad6f9bd2 和本次集成版本。对两批各 2,880 局逐局核对起点、策略、指令和终态。现金差是温暖小店减现金路线。下表列出胜负改变的所有起点。');
    const panels=groups.slice(1).map(([group,id])=>{
        const r=integration.panels[id],v=ref.panels[id].enabled;
        assert.deepEqual([r.trials,r.counts.startHash,r.wins],[v.scenarios*9,0,v.wins]);
        return [group,r];
    });
    table('样本|局数|指令改变|终态改变|现金增量改变|升章结果改变|破产结果改变|合流前小店胜|合流后小店胜',
        panels.map(([group,r])=>[group,r.trials,r.counts.commandHash,r.counts.endHash,r.counts.delta,r.counts.chapter,r.counts.bankrupt,r.priorWins,r.wins]));
    table('样本与起点|合流前现金差|合流后现金差',
        panels.flatMap(([group,r])=>r.reversals.map(t=>[group+' · '+t.key,yuan(t.beforeCents),yuan(t.afterCents)])));
    p('温暖小店相对现金路线的扩展组分层。起源、模式和种子是同一批样本的三个切面。末列只在账面移除双方推荐金，没有重新决策。');
    table('分层|起点|胜 / 负 / 平|平均差|中位差|最小差|最大差|扣除推荐金后胜场',
        ['byOrigin','byMode','bySeed'].flatMap(k=>list(strategy.stratified[k]).map(([id,r])=>
            [id,r.n,wl(r.wins,r.losses,r.ties),yuan(r.meanDeltaCents),yuan(r.medianDeltaCents),yuan(r.low.differenceCents),yuan(r.high.differenceCents),r.beforeReceiptsWins])));
    title('推荐金的影响');
    p('从同一毕业起点独立重跑，在对照组将推荐金比例从 30% 调到 0。决策可随现金改变。温暖小店相对现金路线的结果如下。');
    const outcomes=[],effects=[];
    for(const [panel,r] of list(ref.panels)){
        const name=panel==='rotation-business'?'扩展':'复测';
        assert.equal(r.onHash,b(panel).rowsHash);
        for(const [label,o] of [['30%',r.enabled],['0%',r.disabled]]){
            outcomes.push([name+' · '+label,wl(o.wins,o.losses,o.ties),o.first,o.average.toFixed(2),o.shop.toFixed(2),o.gap.toFixed(2),o.reversals]);
        }
        for(const [k,v] of list({...r.effects,'全策略':r.overall})){
            effects.push([name+' · '+k,v.n,v.paid,v.changed,wl(v.positive,v.negative,v.same),yuan(v.meanEffectCents),yuan(v.meanExtraCents),yuan(v.lowest.change),yuan(v.highest.change)]);
        }
    }
    table('样本与比例|胜 / 负 / 平|小店独占第一|九策略均值|小店均值|均值差|互有胜场的配对',outcomes);
    p('下表按有推荐金相对零推荐金计算。额外变化是现金差扣除推荐金后的余额，包含后续决策的影响。');
    table('样本与策略|局数|有推荐金|指令变化|增 / 减 / 平|平均现金差|平均额外变化|最差|最好',effects);
    table('样本与策略|平均推荐金|平均取得周数|未取得的局数',
        groups.slice(1).flatMap(([name,key])=>list(b(key).paid).map(([id,r])=>
            [name+' · '+id,yuan(r.meanReferralsCents),r.meanWeeks,r.noPayment])));
    const examples=read('referral-examples');
    assert.equal(examples.controlHash,ref.controlHash);
    assert.equal(examples.examples.filter(r=>r.change<0).length,examples.losses);
    p('[成对指令与流水](../referral-examples.json.gz)保留两组中的全部 '+examples.losses+' 个净额降低案例和策略极值，去重后共 '+examples.cases+' 对。指令从 0 编号，未分叉表示指令始终相同。');
    table('样本与起点|策略|推荐金|开启时现金增量|关闭时现金增量|差额|首处分叉指令|分叉时段',
        examples.examples.map(e=>[(e.panel==='rotation-business'?'扩展':'复测')+' · '+e.key,e.policy,
            yuan(e.referrals),yuan(e.on),yuan(e.off),yuan(e.change),e.divergence?.on.step??'—',e.divergence?.on.at??'—']));
    title('城市同行、救火和分包');
    p('每个窗口 112 时段。三策略是九策略的子集。平均曝光整体目标为 1.8 至 3 次，零曝光比例不高于 15%，同行违约率按已结算笔数计算，上限 22%。分层逐行保留超界项，避免整体均值掩盖早期章节和策略差异。');
    function city(label,r){
        const done=r.rivalDelivered+r.rivalFailed;
        const out=[r.mean<1.8||r.mean>3?'曝光':'',r.zero/r.n>.15?'零曝光':'',r.rivalFailed/done>.22?'违约':''].filter(Boolean);
        return [label,r.n,r.mean,r.zero,pct(r.zero,r.n),r.rescue,r.subcontract,r.rivalDelivered,r.rivalFailed,pct(r.rivalFailed,done),r.noBid,out.join('、')||'—'];
    }
    const header='样本|窗口|平均曝光|零曝光|零曝光率|救火|分包|同行履约|同行违约|违约率|无人投标|超界';
    for(const [label,key] of [['三策略','city-after'],['九策略','city-panel-after']]){
        const r=b(key);
        p('### '+label);
        table(header,[city('全部',r.all),...['byChapter','byPolicy','bySplit'].flatMap(k=>list(r[k]).map(([id,m])=>city(k==='byChapter'?'第 '+id+' 章':id,m)))]);
    }
    const cells=b('city-panel-after').byCell;
    assert.equal(Object.keys(cells).length,54);
    p('### 每个训练组和验证组的章节与策略');
    table(header,sorted(cells).map(([k,m])=>city(k,m)));
    const relays=read('relays');
    table('已收到的接力单|总数|使用|结清|履约|失败|拒绝|过期|已签待结|待选择|平均工作量|平均延迟',
        [['三策略',relays.after],['九策略',relays.panel]].flatMap(([label,r])=>list({'全部':r.all,...r.byKind}).map(([id,x])=>
            [label+' · '+id,x.n,x.used,x.closed,x.fulfilled,x.failed,x.declined,x.expired,x.signed,x.offered,x.meanWP,x.meanDelay])));
    title('周转借款与后续经营');
    p('短窗为 112 时段。可借样本从同一现金危机分叉，救回指不借会破产但借后存活，受损指相反。自然组和压力组是首组的两个子集，追加压力组另计。');
    const credit=b('credit-after'),panel=b('credit-panel-after'),follow=b('credit-follow');
    table('样本|局数|危机|可借|二次危机|全部破产|配对不借破产|借后破产|救回|受损|净值降低|平均利息',
        [['首组合计',credit.all],['自然',credit.natural],['压力',credit.stress],...list(credit.groups).map(([k,r])=>['首组 · '+k,r]),
            ['追加压力',panel.all],...list(panel.groups).map(([k,r])=>['追加 · '+k,r])].map(([k,x])=>
            [k,x.n,x.crisis,x.borrowable,x.second,x.bankrupt,x.pairedBankrupt,x.loanBankrupt,x.rescued,x.harmed,x.lowerNet,yuan(x.meanInterestCents)]));
    p('仅跟踪追加压力组可借的 '+follow.all.n+' 对分支到 240 时段。持有与还款分别和不借分支配对，净值比较限于双方存活的样本。');
    table('样本与策略|不借破产|借后破产|救回|受损|双方存活|净值低|净值高|净值相同|实际还款|平均利息',
        list({'全部':follow.all,...follow.bySplit,...follow.groups}).flatMap(([id,r])=>
            [['持续持有',r.held],['尝试还款',r.repaid]].map(([k,x])=>
            [id+' · '+k,r.bankrupt,x.bankrupt,x.rescued,x.harmed,x.bothAlive,x.lowerNet,x.higherNet,x.bothAlive-x.lowerNet-x.higherNet,x.repaid,yuan(x.meanInterestCents)])));

    title('单人回款、写作与班次');
    const solo=b('solo'),writing=b('writing'),night=b('evening');
    p('各组各运行 1,000 局、每局 60 天。已回款交付是完成交付且实际收到正回款，不能把仅收预付的单子也计算进去。');
    table('排班|破产局|取得回款交付的局数|单人派工|已回款交付|违约|未结|Mistral 回款交付|Llama 回款交付|Llama 占比',
        list(solo.all).map(([id,x])=>{
            const paid=who=>list(x.pairs).filter(([k])=>k.startsWith(who+'/')).reduce((n,[,v])=>n+v.paidDelivery,0);
            assert.equal(paid('llama')+paid('mistral'),x.paidDelivery);
            return [id,x.bankrupt,x.gamesWithPaidDelivery,x.solo,x.paidDelivery,x.breached,x.open,paid('mistral'),paid('llama'),pct(paid('llama'),x.paidDelivery)];
        }));
    table('同单换人|分支对|双方全额|仅 Llama|仅 Mistral|都未全额|双方全额时 Llama 胜 / 负 / 平',
        list(writing.all).map(([id,x])=>[id,x.n,x.fullyPaidBoth,x.llamaOnly,x.mistralOnly,x.neither,wl(x.bothLlamaHigher,x.bothMistralHigher,x.bothTied)]));
    table('班次|双方交付|Llama 胜|Mistral 胜|平手',
        list(night.bothDelivered).map(([id,x])=>[id,x.n,x.llamaWins,x.mistralWins,x.ties]));
    title('26 人替换与审查');
    const cast=b('cast'),m8=b('m8');
    p(cast.boards+' 张任务板，'+cast.arms+' 条派遣分支，'+cast.directedPairs+' 个有方向的对照。胜负见证要求同板、同部署、双方都能交付。每行最后一列只列一位有双向见证的对手。');
    table('伙伴|可用|配对|净胜|净负|净平|双方交付净胜|双方交付净负|质量胜|质量负|互胜对手数|对手举例',
        cast.coverage.map(x=>[x.id,x.eligible,x.matched,x.netWins,x.netLosses,x.netTies,x.winsBothDelivered,x.lossesBothDelivered,x.qualityWins,x.qualityLosses,x.reversingOpponents,x.other]));
    p('审查对照共 '+m8.comparisons+' 组。预估下限抬升与实际净收益分开记录。'+m8.ranges.n+' 条预估中有 '+m8.ranges.below+' 条低于下限、'+m8.ranges.above+' 条高于上限，其中 '+m8.ranges.aboveWithDecision+' 条伴随后续决策。助教首次有效指导的经验差为 +'+m8.aideXP+'。');
    table('类型与伙伴|样本|预估下限较高|下限平均增幅|质量升|质量降|双方回款|少深扫|省时|费时|净额升|净额降|平均电费变化',
        list(m8.reviewers).map(([k,x])=>[k,x.n,x.forecastHigher,x.meanFloorGain,x.qualityHigher,x.qualityLower,x.paidBoth,x.fewerScans,x.fewerSlots,x.moreSlots,x.netHigher,x.netLower,yuan(x.meanElectricityDeltaCents)]));

    title('范围磋商、事件、付费推进与样机');
    const s=b('scope').all,events=b('events'),rate=b('rate-limit'),styles=b('styles');
    const noWinner=s.n-Object.values(s.options).reduce((n,x)=>n+x.uniqueNetWins,0);
    p('同一任务和派工下比较三种范围。共 '+s.n+' 组，其中 '+noWinner+' 组没有唯一净额胜者。');
    table('范围|唯一净胜|交付|交付率|平均净额|平均时段|平均工作量',
        list(s.options).map(([k,x])=>[k,x.uniqueNetWins,x.delivered,pct(x.delivered,s.n),yuan(x.meanCents),x.meanSlots,x.meanEffort]));
    const witness=b('witnesses');
    p('同一委托只换人时，满足三种范围各自有独胜见证的委托如下。严格列还要求各个见证里三种范围都交付。');
    table('样本|委托|三种范围各能独胜|严格见证',
        list(witness.scope.switches).map(([id,r])=>[id,r.n,r.all,r.allDelivered]));
    p('事件共 '+events.n+' 组，其中 '+events.paidOrMoodCost+' 组选择第二项需要更多开销或心情代价。这一子集的净额升 '+events.netWins+'、降 '+events.netLosses+'、平 '+(events.paidOrMoodCost-events.netWins-events.netLosses)+'。下表为全部事件第二项相对第一项的分项对照。');
    table('事件|样本|净额升|净额降|更早|质量升|即刻多做|心情少|开支高',
        list(events.byCard).map(([k,x])=>[k,x.n,x.netHigher,x.netLower,x.earlier,x.betterQuality,x.immediateMoreWork,x.lessMood,x.moreExpense]));
    p('限流试验共 '+rate.exposure+' 次尝试，其中 '+rate.triggered+' 次遇到限流。同单可多次触发，下表按实际决策点计。');
    table('付费对等待|比较数|净胜|净负|净平|更快|救回|立即多做|等待解锁|付费解锁',
        list({'全部':rate.all,...rate.bySplit}).map(([id,x])=>[id,x.n,x.wins,x.losses,x.ties,x.faster,x.saved,x.extraWP,x.waitUnlocked,x.paidUnlocked]));
    table('城市样机|同单对照|有翻转|体验唯一胜|技术唯一胜|在地唯一胜',
        list({'全部':styles.all,...styles.byTemplate}).map(([id,x])=>[id,x.matched,x.flips,x.styles.experience.alone,x.styles.technical.alone,x.styles.local.alone]));

    title('经典合同、轮换与五杯');
    table('合同|净额胜方|负方|胜方净额|负方净额|本版差额|上版差额',b('classics').tests.map(x=>
        [x.key,x.winner,x.loser,yuan(x.winCents),yuan(x.loseCents),yuan(x.delta),yuan(x.priorDelta)]));
    const rotated=b('rotation'),fixed=b('combined'),arena=b('arena');
    p('固定组与岗位轮换组的后续任务从第 '+rotated.postAt+' 时段开始。扩展组 '+rotated.trials+' 局中有 '+rotated.unavailable+' 局未进入后续比较，保留分母。');
    const manuals=[];
    for(const [id,r] of [['固定',fixed],['轮换',rotated]]){
        for(const [brief,j] of list(r.all.jobs)){
            const book=brief.startsWith('book');
            manuals.push([id+' · '+brief,r.all.seats,book?'审计 / 重写':'换人 / 保留',book?j.audit:j.swap,book?j.rewrite:j.keep,j.noUniqueWin,j.bothDelivered,j.neitherDelivered]);
        }
    }
    table('组别与任务|对照数|选项顺序|首项胜|次项胜|无唯一胜者|都交付|都未交付',manuals);
    p('按交接模板分开看同一批决策。只有成功交付且净额严格更高才计胜。固定组复用同一起点的不同岗位，轮换组按各自可达起点出发。');
    table('组别与委托|对照数|起点|选项顺序|首项胜|次项胜|无唯一胜者|都交付|都未交付',
        [['固定',fixed],['轮换',rotated]].flatMap(([group,r])=>sorted(r.byBrief).map(([key,k])=>{
            const book=Object.keys(k.variants).some(name=>name.startsWith('book'));
            const w=k.wins,a=(book?w.audit:w.swap)??0,b=(book?w.rewrite:w.keep)??0,c=w.noUniqueWin??0;
            assert.equal(a+b+c,k.n);
            return [group+' · '+key,k.n,k.starts,book?'审计 / 重写':'换人 / 保留',a,b,c,k.both,k.neither];
        })));
    p('独立杯赛 '+arena.forks+' 组，'+arena.outcomes+' 个结果，另有 '+arena.unavailable+' 组不可达。先比评级变化（BT），再看各杯的名次、积分差或先手判定，最后比比分差或剩余体力。只有严格领先另两项才算唯一最优。同组最优仍可能输掉比赛。最后两列是经营后续的另两批样本。');
    const cups=[];
    for(const [cup,r] of list(arena.byCup))for(const [move,x] of list(r.stats)){
        const same=witness.bt[cup][move];
        assert.deepEqual([same.won,same.n],[x.won,r.n]);
        cups.push([cup+' · '+move,r.n,x.first,x.behind,x.won,same.draw,same.higher,same.lower,fixed.all.cups[cup]?.[move]??0,rotated.all.cups[cup]?.[move]??0]);
    }
    table('杯赛与选择|独立组|唯一最优|落后于其他选择|实际取胜|实战平手|BT 严格最高|BT 未达最高|固定唯一最优|轮换唯一最优',cups);
    p('表中两个 BT 栏仅比较评级增减，不计后续判定项。独立杯赛分支中有 '+arena.armorBreaks+' 次出现破甲帧。[选项见证](../balance/witnesses.json)另用 '+witness.prefixes+' 条前缀、'+witness.forks+' 个分叉和 '+witness.branches+' 条分支核对人员替换、磋商、付费与心情的得失。');
    p('下表单列经营后续各组的总对照数和并列结果。范围每个岗位比较三次，各杯每个岗位比较一次。');
    table('组别|起点|岗位|范围无唯一胜|原范围胜|缩单胜|分期胜|五杯无唯一胜（首领 / 造桥 / 足球 / 光轮 / 战棋）',
        [['固定',fixed.all],['轮换',rotated.all]].map(([k,r])=>[k,r.starts,r.seats,r.scopes.noUniqueWin,r.scopes.original,r.scopes.small,r.scopes.phased,
            ['boss','bridge','soccer','tron','tactics'].map(cup=>r.cups[cup].noUniqueWin??0).join(' / ')]));
    const wardrobe=b('wardrobe');
    p('衣橱长档执行 '+wardrobe.commands+' 条指令到时段 '+wardrobe.slot+'，覆盖 '+wardrobe.outfits+' 个服装选择、'+wardrobe.accessories+' 个配饰、'+wardrobe.themes+' 个布置选项与 '+wardrobe.tracks+' 个音乐选项。含自动选项的选择数和独立素材文件数分开计算。');
    const endurance=b('endurance');
    table('长局种子|指令|时段|公开招标|接力|分包|快照|后半段仍中标的同行',
        endurance.routes.map(x=>[x.seed,x.commands,x.to,x.public,x.relays,x.subcontract,x.snapshots,x.rivals.filter(r=>r.awardsInLastHalf>0).length]));
    title('原始证据索引');
    p('每行的摘要链接包含实验分组与边界数据，压缩链接保留原始回放或观测。复核命令为 \u0060node harness/m7/0210/delivery/metrics.mjs\u0060。');
    table('实验|原始记录|记录摘要 SHA-256',ids.map(id=>['['+id+'](../balance/'+id+'.json)','[JSON.gz](../balance/'+id+'.json.gz)','\u0060'+b(id).rowsHash+'\u0060']));
    return lines.join('\n');
}
if(import.meta.main){
    const file=join(here,'balance-metrics.md'),body=metrics();
    if(process.argv.includes('--write'))writeFileSync(file,body);
    else assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),body);
    console.log('M8 balance tables',Buffer.byteLength(body),'bytes');
}
