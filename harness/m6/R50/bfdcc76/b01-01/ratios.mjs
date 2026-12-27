// Read-only supplement to the two study reports. Each call has its own denominators.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const read=file=>readFileSync(new URL(file,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const ratio=(x,n)=>n ? x+'/'+n+'（'+(100*x/n).toFixed(x>0&&x/n<0.001?5:2)+'%）' : '无样本';
const sum=(entries,field)=>entries.reduce((total,item)=>total+(item?.[field]??0),0);
const out=['# B01 分母补表','',
    '两个队列分别统计。比例均保留分子和分母。自然、分章与长局中同一种子会重复出现，事件量不用作独立人数。',''];
const row=values=>out.push('|'+values.join('|')+'|');

function supplement(name,dir,target,n){
    const root=dir+'/studies/',input=JSON.parse(read(root+'inventory.json'));
    const get=key=>{
        const raw=key+'.json',f=Object.hasOwn(input.files,raw)?raw:raw+'.gz';
        const stored=read(root+f),entry=input.files[f];
        assert.equal(sha(stored),entry.storedHash,f);
        const content=f===raw?stored:gunzipSync(stored);
        assert.equal(sha(content),entry.sha256,f);
        return JSON.parse(content);
    };
    const manifest=get('manifest'),idx=get('index');
    assert.equal(manifest.source,target);
    assert.equal(manifest.sourceManifest,sha(read(dir+'/manifest.json')));
    assert.equal(idx.source,target);
    assert.equal(idx.study,manifest.study);
    assert.equal(idx.n,n);
    const choices=get('choices'),people=get('noMember'),examples=get('examples');
    const eco=Object.values(get('economy')).map(x=>x.totals);
    const assessed=sum(eco,'assessments');
    assert.equal(eco.length,45);
    out.push('## ['+name+']('+dir+'/study.md)','',
        '已决公开机会中，无人报价 '+ratio(sum(eco,'noBids'),assessed)+'，无中标者 '+ratio(sum(eco,'noWinner'),assessed)+'。两项可以重叠。','',
        '### 同前缀单项变动','',
        '每项按最早合格主机会取一次。无机会和不可比各除以全部请求。后四列只用双方合法且有结果的配对。失标指基准中标、变动后落标，反向翻转单列。','');
    row(['改动','无机会','不可比','翻转','改后失标','改后中标且原来落标','改后降分']);
    row(['---','---:','---:','---:','---:','---:','---:']);
    for(const [id,label] of Object.entries({style:'定位',price:'报价',answer:'答辩扩大范围',team:'加成员'})){
        const x=choices[id];
        assert.equal(x.requested,n);
        assert.equal(x.n+x.invalid+x.noOpportunity,n);
        assert.ok(0<=x.worse&&x.worse<=x.flipped&&x.flipped<=x.n);
        row([label,ratio(x.noOpportunity,n),ratio(x.invalid,n),ratio(x.flipped,x.n),
            ratio(x.worse,x.n),ratio(x.flipped-x.worse,x.n),ratio(x.lower,x.n)]);
    }
    out.push('','### 缺席与替换','',
        '第二、三列以全部已决公开机会为分母。第四列只看决标时尚未招募该成员的机会，分子为玩家中标数。没有这类机会时不报告胜率。角色间缺席可以重叠。同槽招募单列，不并入尚未招募。','',
        '最后两列引用固定替换样本的种子。同一机会和答辩人下，按胜负、同胜负的分数、质量、费用、工时与用量依次取首个可用维度。只有标为胜负的条目改变中标结果。详见各轮研究。','');
    row(['角色','尚未招募','同槽招募','未招募时中标','本人更优','替换更优']);
    row(['---','---:','---:','---:','---:','---:']);
    const ids=[...new Set(Object.keys(people).map(k=>k.split('/').at(-1)))].sort();
    assert.equal(ids.length,12);
    for(const id of ids){
        const records=Object.entries(people).filter(([key])=>key.endsWith('/'+id)).map(([,r])=>r);
        const counts=(k,f='assessed')=>sum(records.map(r=>r['decision/'+k]),f);
        const absent=counts('notRecruited'),recent=counts('sameSlotHire');
        assert.equal(sum(records.map(r=>r.all),'assessed'),assessed);
        assert.equal(absent+recent+counts('onRoster'),assessed);
        const changed=direction=>{
            for(const [k,kind] of Object.entries({outcome:'分数',quality:'质量',fees:'费用',speed:'工时',consumption:'用量'})){
                const x=examples[id]?.[k+direction];
                if(!x)continue;
                assert.equal(x.actor.id,id);
                assert.equal(Math.sign(x.difference),direction==='Better'?1:-1);
                const reason=k==='outcome'&&x.actor.won!==x.replacement.won?'胜负':kind;
                return x.seed+' / '+x.replacement.id+' / '+reason;
            }
            return '无实例';
        };
        row([id,ratio(absent,assessed),ratio(recent,assessed),ratio(counts('notRecruited','wins'),absent),
            changed('Better'),changed('Worse')]);
    }
    out.push('');
}

supplement('首轮','../../56eec4a/formal-01','56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12',1000);
supplement('独立复验','../replication-01','bfdcc760efb5905677b207a93efb49228dfd0b83',1100);
console.log(out.join('\n').trimEnd());
