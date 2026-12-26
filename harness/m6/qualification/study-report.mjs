// Render only from an offline archive. The original command packs stay in
// their recorded directory. By default compare without modifying a report.
import {amount,coverageWarning} from './summary-table.mjs';
import {replicationCoverage,replicationText} from './replication-coverage.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,basename,resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';

const [pathRoot,out]=process.argv.slice(2);
assert.ok(pathRoot&&process.argv.length<=4,'study-report.mjs <archive> [new Markdown output file]');
const json=f=>JSON.parse(readFileSync(f,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const folder=join(pathRoot,'studies');
const inventory=json(join(folder,'inventory.json'));
const pack=inventory.branch;
const input=json(join(pathRoot,'manifest.json'));
const audit=json(join(pathRoot,'audit.json'));
assert.equal(audit.candidate,input.candidate);
assert.deepEqual(Object.keys(audit.hashes).sort(),['manifest.json','completion.json','summary.json','runs.csv','pairs.csv'].sort());
assert.deepEqual(audit.range,[input.request.first,input.request.last]);
for(const [file,sum] of Object.entries(audit.hashes)){
    assert.ok(['manifest.json','completion.json','summary.json','runs.csv','pairs.csv'].includes(file));
    const data=file==='runs.csv'?gunzipSync(readFileSync(join(pathRoot,file+'.gz'))):readFileSync(join(pathRoot,file));
    assert.equal(sha(data),sum,file);
}
const warning=coverageWarning(audit,json(join(pathRoot,'summary.json')),json(join(pathRoot,'completion.json')));
if(input.request.use==='replication'){
    const check=replicationCoverage(pathRoot);
    assert.deepEqual(check,json(join(pathRoot,'coverage.json')));
    warning.splice(0,warning.length,...replicationText(check));
}
const get=k=>{
    const raw=k+'.json',entry=inventory.files[raw]?raw:raw+'.gz';
    const expected=inventory.files[entry];
    const b=readFileSync(join(folder,entry));
    assert.equal(sha(b),expected.storedHash,entry);
    const data=entry===raw?b:gunzipSync(b);
    assert.equal(sha(data),expected.sha256,raw);
    return JSON.parse(data);
};
const meta=get('manifest');
assert.equal(meta.source,input.candidate);
assert.equal(meta.sourceManifest,audit.hashes['manifest.json']);
const stage=basename(resolve(pathRoot)).replace(/^train-/,'训练 ').replace(/^formal-/,'正式 ').replace(/^replication-/,'独立复验 ').replace(/^validation-/,'验证 ');
const {counts}=inventory,idx=get('index'),n=idx.n,market=get('markets'),eco=get('economy'),roles=get('roles');
assert.equal(idx.source,input.candidate);
assert.equal(idx.study,meta.study);
assert.equal(n*45,audit.rows);
const ex=get('examples'),ctrl=get('controls'),counter=get('counterExamples'),member=get('noMember');
const choice=get('choices'),availability=get('availability'),scouts=get('informed');
const labels={cash:'普通单',blind:'盲投',lean:'节约',tech:'技术',intel:'调查',risk:'冒险',trust:'关系',open:'本地',warm:'低压'};
const region={natural:'自然开局',chapter2:'第 2 章',chapter3:'第 3 章',chapter4:'第 4 章',stress:'120 日压力'};
const lines=['# '+stage+' · 经营与对照研究','',...warning,
    '主矩阵 '+input.candidate+'，对照研究 '+meta.study+'。使用同一套策略、规则与内容。','',
    '总计 '+audit.rows+' 条主轨迹，含 '+audit.missing+' 条未到达。对照从现金策略真实前缀出发，共重放 '+counts.controls+' 条消融、'+counts.forks+' 条调查分支、'+counts.swaps+' 条合法动作或替换及 '+counts.unavailable+' 条不可比较分支。','',
    '[主矩阵](summary.json) · [逐局原值](runs.csv.gz) · [配对比较](pairs.csv) · [独立统计复算](audit.json) · [研究原件索引](studies/inventory.json)',''];
const table=(heads,rows)=>lines.push('|'+heads.join('|')+'|','|'+heads.map(()=>'---').join('|')+'|',...rows.map(r=>'|'+r.join('|')+'|'),'');
const p=(x,y)=>y>0?((x??0)*100/y).toFixed(x>0&&x*100/y<0.05?4:1)+'%':'—';
const round=x=>Number.isFinite(x)?x.toFixed(2):'—';
const sum=(rows,k)=>rows.reduce((s,x)=>s+(x?.[k]??0),0);
const group=(scene,policy)=>scene+'/'+policy;
const split=k=>k.split('/').pop();
const byId=(source,id)=>Object.entries(source).filter(([key])=>split(key)===id).map(([,x])=>x);

const band={wide:'宽',narrow:'窄'},terms={close:'决标边界',28:'28 槽',end:'期末'};

const cash=Object.values(eco).map(x=>x.totals);
const pool=Object.entries(eco);
lines.push('## 配对核对与风险','',
 '按每个场景、种子核对全部策略的起点哈希、槽、前缀和资金。逐局表独立复原 45 组分布、108 项两两比较的配对数量、10,000 次重采样区间和 100,000 次置换。在 Holm 校正后拒绝 '+audit.holmRejected+' 项零假设。主指标为期末可支配资金相对起点的变动，以元显示。','',
 '逐策略检查五场景的净变动均值、存活比例与平均恢复人槽。所有条件同时不低于所有其他路线，且有主比较显著占优时才列为待查。'+(audit.complete?(audit.alerts.length?'待查 '+audit.alerts.join('、')+'。':'没有路线同时满足。'):'本批有缺失，无全量判断。')+'该方向检查未设非劣界，不能推断等价或严格支配。','',
 '## 经营分布','',
 '到章和破产列均为实际起跑数中的计数。每个场景每策略请求 '+n+' 局，未达起点另列。首次和后续交付、精确到章槽及其分布见主矩阵。非自然场景可能从后期开始，不能推导此前的晋级速度。','');
for(const [scene,text] of Object.entries(region)){
    lines.push('### '+text,'');
    table(['策略','起跑','未达','到第 4 章','破产','净增 p10','净增中位','每局恢复人槽','停工均次','零投标'],Object.entries(labels).map(([policy,name])=>{
        const key=group(scene,policy),r=audit.measures[key],e=eco[key];
        return [name,r.n,r.missing,r.reach.at(-1).n,e?.totals.bankrupt??0,amount(e?.distributions.delta.p10),
            amount(e?.distributions.delta.median),round(r.rest),round(e?.distributions.stops.mean),p(e?.totals.zeroBids,r.n)];
    }));
}
const natural=Object.keys(labels).map(k=>audit.measures['natural/'+k]);
lines.push('自然路线按 4 槽一天计已用天数。括号内为实际到达样本的中位，未到达保留在总分母。','');
table(['策略','第 1 章','第 2 章','第 3 章','第 4 章'],natural.map((r,i)=>[Object.values(labels)[i],
    ...r.reach.map(s=>s.n+'/'+n+'（'+(s.n?round(s.median/4):'—')+'）')]));
lines.push('## 决标与履约','',
 '五个场景分别起跑，同一批种子会重复出现。以下合计是事件量。签约可能包括非公开机会和起点已有邀约。','',
 '已决公开机会中 '+sum(cash,'noBids')+'/'+sum(cash,'assessments')+' 无报价，'+sum(cash,'noWinner')+' 无中标者。共履约 '+sum(cash,'fulfilled')+' 笔，失败 '+sum(cash,'failed')+' 笔，期末仍有 '+sum(cash,'pending')+' 笔。','');
const all=policy=>pool.filter(([k])=>split(k)===policy).map(([,x])=>x);
table(['策略','投标','获选','签约','履约失败','听证','跳过比例','连续两次落标','未恢复','恢复均槽'],Object.entries(labels).map(([policy,label])=>{
    const e=all(policy),v=e.map(x=>x.totals);
    const rec=e.map(x=>x.distributions.afterTwoLosses).filter(Boolean);
    return [label,...['bids','wins','signs','failed','hearings'].map(k=>sum(v,k)),p(sum(v,'skipped'),sum(v,'hearings')),
        sum(v,'twoLosses'),sum(v,'unrecovered'),round(rec.reduce((s,x)=>s+x.mean*x.n,0)/sum(rec,'n'))];
}));
if(cash.some(x=>x.settledWins!=null||x.settledLosses!=null)){
    lines.push('玩家投标按是否已有决标回执分组。未决保留在投标总数里。','');
    table(['策略','已投','已决获选','已决未获选','未决'],Object.entries(labels).map(([policy,label])=>{
        const v=all(policy).map(x=>x.totals);
        const counts=['bids','settledWins','settledLosses','unresolvedBids'].map(k=>sum(v,k));
        assert.equal(counts[0],counts[1]+counts[2]+counts[3]);
        return [label,...counts];
    }));
}
lines.push('同一串连续落标中只在第二次登记一次。登记后，直到净偿付资金超过当时值且为正才算恢复。未恢复单列，不能作零耗时。项目贡献扣除实际消耗的购入 T 和计提电费。全局账本已包含购买与周结，两种归因不重复相加。逐类项目、零收入损失和毛利见研究原件。','');
const costs=get('costs');
lines.push('### 项目归因与风险','',
 '下列为全部起点的项目记录，含落标成本与期末未决。零收入项毛利率记为 NA，损失栏列其负贡献的绝对值总和。金额为元，费用归因按原始精度加总后再四舍五入。购入消耗量每 0.01 T 折 0.5 分。','');
const costTags={public:'公开',direct:'直邀',rescue:'救火',subcontract:'分包',existing:'已有项目'};
table(['机会','项目记录','预付','净结','购入 T 消耗成本','应计电费','贡献','零收入','零收入损失'],
 [...new Set(Object.keys(costs).map(split))].sort().map(id=>{
    const v=byId(costs,id).map(x=>x.totals);
    const cost=sum(v,'purchased')*0.5;
    const income=['earned','returned','breach','incident','event'].reduce((total,k)=>total+sum(v,k),0);
    assert.equal(income-cost-sum(v,'power'),sum(v,'contribution'),id);
    return [costTags[id]??id,sum(v,'projects'),amount(sum(v,'advance')),amount(sum(v,'net')),amount(cost),
        amount(sum(v,'power')),amount(sum(v,'contribution')),sum(v,'zeroEarned'),amount(-sum(v,'absoluteLoss'))];
}));
lines.push('总计 '+sum(cash,'crises')+' 次现金危机、'+sum(cash,'bankrupt')+' 局破产、'+sum(cash,'stops')+' 次缺 T 停工事件。停工按事件条数计，可在同一局多次发生。听证跳过按任一轮选用书面答复计，共 '+sum(cash,'skipped')+'/'+sum(cash,'hearings')+' 次。','',
 '### 全程调查策略','',
 '比较脚本拿到报告前后的决定，各列只用该决定已知的记录。放弃指查后截至公告关闭仍未投该项。策略只主动调查宽区间，窄区间需单看同前缀三分叉。','');
table(['公告','报告','定位调整','报价调整','截止未投','仍未截止且未投'],Object.entries(band).map(([key,label])=>{
    const v=Object.entries(scouts).filter(([k])=>k.endsWith('/intel/'+key)).map(([,x])=>x.totals);
    const n=sum(v,'reports');
    // Reconstruct from disjoint observable states even for the earlier record,
    // which treated unsubmitted open notices as resolved non-abstentions.
    const known=sum(v,'repricedKnown')+sum(v,'abstained');
    assert.ok(known<=n);
    if(v.some(x=>x.awaitingClose!=null)){
        assert.equal(sum(v,'abstainedKnown'),known);
        assert.equal(sum(v,'awaitingClose'),n-known);
    }
    return [label,n,...['switched','repriced','abstained'].map(k=>{
        const total=k==='abstained'?known:sum(v,k+'Known');
        return total?sum(v,k)+'/'+total+'（'+p(sum(v,k),total)+'）':'—';
    }),n-known];
}));

lines.push('## 同一机会的单变量比较','',
 '分母只用最早合格主机会、相同首轮答辩人、双方合法且有结果的配对。翻转指一方中标、另一方落标。分数变低和输掉中标机会分别统计。','');
const vars={style:'改定位',price:'改报价',answer:'扩大范围',team:'加成员'};
table(['变量','无机会','不可比','有效','翻转','改后失标','改后降分','平分'],Object.entries(vars).map(([k,title])=>{
    const r=choice[k];
    assert.equal((r.n??0)+(r.invalid??0)+(r.noOpportunity??0),n);
    return [title,r.noOpportunity??0,r.invalid??0,r.n??0,(r.flipped??0)+' · '+p(r.flipped,r.n),
        (r.worse??0)+' · '+p(r.worse,r.n),p(r.lower,r.n),p(r.tied,r.n)];
}));
for(const [key,row] of Object.entries(counter).filter(([k])=>k.includes('/better')||k.includes('/worse'))){
    const [kind]=key.split('/');
    lines.push('- '+vars[kind]+'，种子 '+row.seed+'，'+row.tender+'，槽 '+row.slot+'。'+row.base.score+' 分'+(row.base.won?'中标':'落标')+' → '+row.other.score+' 分'+(row.other.won?'中标':'落标')+'。');
}
lines.push('','## 调查与消融','',
 '金额为每个自然前缀的配对差，正数有利于调查或启用机制。95% 区间按种子重采样，仅作诊断。等时组也消耗一个槽。','');
const titles={'ablation/noIntel':'调查策略减去关调查','ablation/noTrust':'关系策略减去关关系',
'ablation/noReuse':'盲投减去关复用','ablation/staticRivals':'盲投减去同行不适应'};
const pretty=k=>{const [b,t,d]=k.split('/');return titles[k]??band[b]+' · '+terms[t]+' · 减'+(d==='vsDelay'?'等时':'立即')};
table(['对照','有效','缺失','均值','中位','95% 区间','正数','负数'],Object.entries(ctrl).map(([key,r])=>
 [pretty(key),r.n,r.missing,amount(r.mean),amount(r.median),amount(r.low)+' 至 '+amount(r.high),r.positive,r.negative]));
for(const [k,label] of Object.entries(band)){
    const v=scouts['controlled/'+k]?.totals??{};
    lines.push(label+'区间。有效 '+(v.n??0)+'，调查后跳过样机制作 '+(v.skipped??0)+'，已决未投 '+((v.informed_assessed??0)-(v.informed_participated??0))+'，未决 '+((v.n??0)-(v.informed_assessed??0))+'。与等时不查相比，定位改变 '+(v.styleChanged??0)+'/'+(v.styleKnown??0)+'，报价改变 '+(v.priceChanged??0)+'/'+(v.priceKnown??0)+'，参与改变 '+(v.participatedChanged??0)+'/'+(v.participatedKnown??0)+'。','');
    for(const sign of ['informed','immediate']){
        const row=counter[k+'/end/'+sign];
        if(row)lines.push('- 期末案例，种子 '+row.seed+'，'+row.tender+'，槽 '+row.slot+'。调查、立即、等时的净变动依次为 '+[row.informed,row.immediate,row.delay].map(x=>amount(x.delta)).join('、')+' 元。');
    }
    lines.push('');
}
lines.push('## 角色覆盖与替换','',
 '按招募后的可用人槽加总，统计五个场景中的工作、有效报告、有效答辩与恢复。时间相同的活动只归属一次。决标时尚未招募、同槽被招募、已在队的贡献分开核对。','');
const ids=[...new Set(Object.keys(roles).map(split))].sort();
table(['成员','可用槽','工作','有效报告','有效答辩','恢复','未招募决标','同槽招募','未招募时中标','已在队无样机出力'],
 ids.map(id=>{
    const group=byId(roles,id),v=byId(member,id),slots=sum(group,'slots');
    const select=key=>v.map(x=>x[key]);
    return [id,slots,...['work','report','defense','recovery'].map(k=>p(sum(group,k),slots)),
        sum(select('decision/notRecruited'),'assessed'),sum(select('decision/sameSlotHire'),'assessed'),
        sum(select('decision/notRecruited'),'wins'),sum(select('demo/noProduction'),'assessed')];
 }));
lines.push('角色替换仅取前 48 个位置上可比的本地与可上云机会。分数与胜负优先，缺少这类反例时列出资源、工时或质量的差异，不能作为胜率证明。','');
const fields={outcome:['score','分'],quality:['quality','质量分'],fees:['cost','分费用'],
speed:['slots','人槽'],consumption:['units','百分单位']};
const adverse=[];
function example(id,verb){
    for(const [k,[key,unit]] of Object.entries(fields)){
        const r=ex[id]?.[k+verb];
        if(!r)continue;
        const display=x=>k==='outcome'?x.score+' 分'+(x.won?'中标':'落标'):k==='fees'?amount(x.cost)+' 元':
            k==='consumption'?round(x.units/100)+' 单位':x[key]+' '+unit;
        return r.seed+'，'+r.tender+'，'+r.slot+' 槽。'+display(r.actor)+'，替换为 '+r.replacement.id+' 后 '+display(r.replacement);
    }
    adverse.push(id+'/'+verb);return '无可比实例';
}
table(['成员','相对优势','替换后更好'],ids.map(id=>[id,example(id,'Better'),example(id,'Worse')]));
lines.push('## 市场与疲劳','',
 '从各局起点切出完整的 112 槽窗口。尾窗不混入均值。相邻间隔在同一局内计算。事件量的设计观察带为每窗 2 至 4 次。','');
table(['场景','窗口','救火均次','分包均次','全零窗','类型均数','重复来源均次','间隔均槽','尾窗事件'],Object.entries(region).map(([scene,text])=>{
    const data=Object.entries(market).filter(([k])=>k.startsWith(scene+'/')).map(([,x])=>x);
    const v=data.map(x=>x.totals),windows=sum(v,'windows');
    const avg=k=>{
        const rows=data.map(x=>x.distributions[k]).filter(Boolean);
        return rows.reduce((s,x)=>s+x.mean*x.n,0)/sum(rows,'n');
    };
    return [text,windows,round(avg('rescue')),round(avg('subcontract')),p(sum(v,'zero_all'),windows),
        round(avg('kinds')),round(avg('all')-avg('sources')),round(avg('gap')),sum(v,'partialEvents')];
}));
table(['场景','三轮听证数','三轮均槽','普通单数','普通单均槽','跳过听证'],Object.entries(region).map(([scene,text])=>{
    const data=pool.filter(([k])=>k.startsWith(scene+'/')).map(([,x])=>x),v=data.map(x=>x.totals);
    const sample=k=>{
        const rows=data.map(x=>x.distributions[k]).filter(Boolean),n=sum(rows,'n');
        return [n,round(rows.reduce((s,x)=>s+x.mean*x.n,0)/n)];
    };
    return [text,...sample('completeHearingSlots'),...sample('ordinarySlots'),p(sum(v,'skipped'),sum(v,'hearings'))];
}));
lines.push('只有实际承接公开项目的同行出现符合条件的剩余工作、客户冷却结束且来源未发过接力时才可发出。低频时保留可见性风险。','');


lines.push('时间为游戏槽。真人操作时长、玩家理解和复玩意愿未测。救火或分包没有按配额补齐。','',
 '按初始财力、客户与公告宽度的分层记录、无中标者、无特定成员、各角色和成本明细均在研究索引下。较大文件为 gzip 压缩的 JSON，摘要分列压缩前和压缩后。原始完整命令包保留在 '+pack+'，仅允许重放已记录的命令。','');
const markdown=lines.join('\n').trimEnd()+'\n';
if(out)writeFileSync(out,markdown,{flag:'wx'});
else assert.equal(readFileSync(join(pathRoot,'study.md'),'utf8').replaceAll('\r',''),markdown,'REPORT_DRIFT');
console.log(stage,meta.source,'actors',ids.length,'missing examples',adverse,'coverage',availability);
