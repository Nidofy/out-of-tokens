# M6 Revision 2 · R01 二轮修订定点复审包

2026-12-15。**本轮请定点复核契约，G0 仍为 HOLD。** 6.3 Astra Persistent 可用于持续准备，未启动 M6 产品开发。T0 的复核不能签成独立结论。

| 依据 | 固定快照与范围 |
|---|---|
| 产品基线 | `2f865162d9c7c657378afb3b7ce6739c87f127a2`，0.16.0 / office-2。[GDD](../../docs/GDD-v0.1.md) §2、3、6–11、14、16、18 及 [M0.7 协议](../../docs/M0.7_PROTOCOL.md) 未改 |
| 上轮规划 | `bdaeda08211c9824ef90437bd0f8ee0a6cb74625`，[上轮审查包](m6-r2-bdaeda0-packet.md) 提交 `101c80e7ac4409690e03e8f72bbb75fde97e1eee` |
| 本轮规划 | `d4c49e96878dcac5994a985854d982f255b84a22`。相对 101c80e 仅 docs/M6_*.md 十份、STATUS、ROADMAP、DECISIONS 和 harness/build-log.md。14 文件，新增 349 行，删除 86 行 |
| 入口 | [决策记录 §6](../../docs/M6_DECISIONS.md)、[执行范围](../../docs/M6_ROADMAP.md)、[任务与独立审查](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)、[验收](../../docs/M6_ACCEPTANCE.md) |

## 需要裁决的反例

1. **Web 旧档 P1**。[系统 §8](../../docs/M6_SYSTEM_DESIGN.md) 选择随新版发布的独立验证 Worker。新 SW 清掉旧缓存，预热前断网、预热后冷开、验证失败、跨标签与恢复应各怎样处理。对照 R13/R15、A11、X04，核查旧规则与现版依赖图隔离、版本定位、原档不被覆盖和观察线超出决策。以槽 55 继承到 56 复核周费、旧债、交付证据。
2. **执行量与保底**。从 postedJob 和 accept 的模板赋值追到首次激活、返工、换期与 deadline。核对两笔异价救援模板的分、百分之一 WP 与 Job.work。追踪 fallback 的宿主、克隆、投影、旧 ID、窗界自然单、读档和 v2 重建。特别检查第 3 章日刷与危机条件。
3. **平衡**。[公式与夹具](../../docs/M6_BALANCE_PROTOCOL.md) 和 [首单时序](../../docs/M6_GAMEPLAY_AND_CONTENT.md) 覆盖上午/下午、59/60 精力、双人贡献、满载临界、分期峰值和 M6.3 低价。旧稿变体中同时将 low 出价、评标报价改为 850‰ 并让 C 扣 15，短片 Qwen 主定位覆盖达到 100%。本轮核查公开价格档不依赖隐藏偏好，同时检查卷王选择率和竞争力。四家中性短片对照从 31.48% 降到 19.25%，需保留首玩和实战复核责任。
4. **界面**。[城镇规范](../../docs/M6_UX_FLOW.md) 中的 S4–S7 从名册到签约。核对四处旧地标、候选快捷入口、无图与键盘、压力可见性、证明状态、预付反馈。色值是在实色背景计算，入口矩形和真机均未实测，三张可选图未制作。G1 包含 E01 与 X04 抽检。
5. **边界**。请对决策表 13 个新增编号逐项给出已解决、部分解决、未解决或新增风险，并确认前 32 项无回退。R00 仍缺 Phase 2 固定通过 SHA、早期 5–10 人外部盲测、M05-03 正式裁决和当前美术适用范围 VF5 及双侧各 ≥600 秒长驻。R01 的定点结论不自动打开 G0。

## 复现范围

遵循 [固定快照协议](../../docs/REVIEW_PROTOCOL.md)。从有历史的仓库先比较差异，再在独立 detached 工作树或解压到空目录的完整归档中核验。包含根文件、AGENTS.md、apps、packages、content、art、scripts、docs 和 harness，不能只复制 docs。下方最后一行供选择归档方式时使用。

```powershell
git diff --stat 101c80e d4c49e96878dcac5994a985854d982f255b84a22
git diff --check 101c80e d4c49e96878dcac5994a985854d982f255b84a22
git diff --exit-code 2f86516 d4c49e96878dcac5994a985854d982f255b84a22 -- apps packages content art scripts package.json pnpm-lock.yaml
git archive --format=zip --output=../m6-d4c49e9-review.zip d4c49e96878dcac5994a985854d982f255b84a22
```

在独立快照的仓库根用 Node 24 和 pnpm 11.25.0，按锁文件准备依赖并运行 `pnpm check`。构建会写 dist。若环境不能构建，注明哪些结论缺乏独立证据。两份原始计划、四份审查与一份城镇设计均为未入库输入，文件名和哈希见[基线](../../docs/M6_BASELINE.md)和决策记录。脚本仅比对本机存在的原件，缺失须列未测。

T0 两次 check 均为 59 个测试文件、541 项通过。第二次关键输出如下。

```text
$ pnpm typecheck && pnpm lint && pnpm test && pnpm build
$ tsc -b --pretty false
$ eslint packages apps
$ pnpm build && vitest run
$ pnpm build:core && pnpm --filter oot-web build && pnpm --filter oot-dsh build
$ tsc -b
$ vite build
$ node build.mjs
 RUN  v4.1.8 <repo>
 Test Files  59 passed (59)
      Tests  541 passed (541)
   Start at  11:09:02
   Duration  18.32s (transform 7.76s, setup 0ms, import 31.47s, tests 51.02s, environment 5ms)
$ pnpm build:core && pnpm --filter oot-web build && pnpm --filter oot-dsh build
$ tsc -b
$ vite build
$ node build.mjs
```

## 文档与设计复算

在完整快照根执行。先审阅下面及各页 JS。PowerShell 5.1 请显式设置 UTF-8，以下方式仅改变当前进程。将下方 JS 内容放入单引号 here-string 的两行标记之间，保留换行。也可用该代码块的 UTF-8 原文经标准输入传给 Node。

```powershell
$OutputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=$OutputEncoding
@'
// 在这里替换为下方 JavaScript 原文
'@ | node --input-type=module
```

```js
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir='docs/'
const files=readdirSync(dir).filter(f=>/^M6_.*\.md$/.test(f))
const doc=k=>readFileSync(dir+'M6_'+k+'.md','utf8').replaceAll('\r','')
assert.equal(files.length,10)
let links=0
for(const f of files){
  const s=doc(f.slice(3,-3))
  assert(s.endsWith('\n')&&!/[\u00a4\ufffd\u0000]/.test(s),f)
  assert.equal((s.match(/^\x60{3}/gm)||[]).length%2,0,f)
  let width=0
  for(const [i,l] of s.split('\n').entries()){
    if(!l.startsWith('|'))width=0
    else {width||=l.split('|').length;assert.equal(l.split('|').length,width,f+' '+(i+1))}
    assert.equal(l.trimEnd(),l)
  }
  for(const [,url] of s.matchAll(/\]\(([^)]+)\)/g)){
    assert(statSync(dir+url).isFile(),url)
    links++
  }
}
const tasks=doc('CODEX_IMPLEMENTATION_TASKS')
const cards=tasks.split('## 四份')[0].split(/^### (R\d\d)[　 ]/m)
const ids=cards.filter((_,i)=>i%2===1)
assert.equal(ids.length,18)
assert.equal(new Set(ids).size,18)
assert.deepEqual(new Set(ids),new Set(doc('ROADMAP').match(/R\d\d/g)))
for(let i=2;i<cards.length;i+=2)
  for(const f of ['目标与依赖','修改与禁止','接口与验收','并行与失败','检查点'])
    assert(cards[i].includes('**'+f+'**'),cards[i-1]+f)
assert.equal(tasks.match(/^\x60{3}text/gm).length,4)
const accept=doc('ACCEPTANCE'),dec=doc('DECISIONS')
const tests=[...accept.matchAll(/^(?:\| |\*\*)([AEUXPB]\d\d) /gm)].map(x=>x[1])
const original=[...dec.matchAll(/^\| ([ABCD]\d\d) \|/gm)].map(x=>x[1])
const issues=[...dec.matchAll(/M6R2-(?:T4-)?\d\d(?= P\d)/g)].map(x=>x[0])
for(const [a,n] of [[tests,29],[original,63],[issues,32]]){
  assert.equal(a.length,n);assert.equal(new Set(a).size,n)
}
for(const [prefix,n] of [['M6R2-T4-',8],['M6R2-',24]])
  for(let k=1;k<=n;k++)assert(issues.includes(prefix+String(k).padStart(2,'0')))
const problems=dec.match(/M6R2-(?:BDA|OPUS-R2)-\d\d(?= P\d)/g)
assert.equal(problems.length,13)
for(const [prefix,n] of [['M6R2-BDA-',3],['M6R2-OPUS-R2-',10]])
  for(let k=1;k<=n;k++)assert(problems.includes(prefix+String(k).padStart(2,'0')))
for(const view of ['S4','S5','S6','S7'])assert(doc('UX_FLOW').includes('| '+view+' '))
for(const id of ['E01','X04','A01'])assert(accept.split('\n').find(l=>l.startsWith('| G1 ')).includes(id))
console.log({links,cards:ids.length,tests:tests.length,original:original.length,reviews:issues.length,second:problems.length})
for(const [path,re,txt] of [[dir,/^《Out of Tokens》M6/,doc('BASELINE')],
  ['../docs/',/^M6_R2_0835896_(T4_INDEPENDENT|OPUS55_T4)_REVIEW\.md$/,dec],
  ['../docs/',/^M6_(R2_BDAEDA0_(T4|OPUS55_T4)_REREVIEW|SILICON_METRO_UI_ART_PRELIMINARY_DESIGN)\.md$/,dec]]){
  if(!existsSync(path))continue
  for(const f of readdirSync(path).filter(x=>re.test(x))){
    const hash=createHash('sha256').update(readFileSync(path+f)).digest('hex')
    assert(txt.includes(hash),f)
    console.log(f,hash)
  }
}
const g=doc('GAMEPLAY_AND_CONTENT')
const weights=[...g.matchAll(/\| ((?:\d+\/){4}\d+) \|/g)].map(x=>x[1])
assert.equal(weights.length,6)
for(const w of weights)assert.equal(w.split('/').reduce((a,b)=>a+Number(b),0),100)
for(const [,w] of g.matchAll(/\[(0\.\d+,[\d.,]+)\]/g))
  assert(Math.abs(w.split(',').reduce((a,b)=>a+Number(b),0)-1)<1e-9)
for(const [k,n] of [['BASELINE',3],['BALANCE_PROTOCOL',1]]){
  const src=doc(k)
  const js=[...src.matchAll(/^\x60{3}js\n([\s\S]*?)^\x60{3}\n/gm)]
  assert.equal(js.length,n)
  for(const m of js){
    const expected=src.slice(m.index+m[0].length).match(/^\x60{3}text\n([\s\S]*?)^\x60{3}/m)[1]
    const r=spawnSync(process.execPath,['--input-type=module'],{cwd:'apps/sim-cli',input:m[1],encoding:'utf8'})
    assert.equal(r.status,0,r.stderr)
    assert.equal(r.stdout.replaceAll('\r',''),expected)
    console.log(k,'matched lines',expected.trimEnd().split('\n').length)
  }
}
```

主线程在 PowerShell 7 与 Windows PowerShell 5.1 复算通过，核对 10 页、151 个链接、18 张卡、4 份启动提示、29 个验收编号、63 条原案决策、32 个首轮与 13 个复审编号、7 份输入哈希。四段输出分别匹配 12、21、14、44 行。以上仅为基线和规划证据。

请按 ID、严重度、目标 SHA、文件与行号、最小复现、影响、修订建议及阻塞范围回报。分别裁决 R01、G0 和 G1–G5。不得用自测代签、改产品、读取真实档、启封保留样本、重跑已用尽确认批的 VF5 或对未测宿主签通过。
