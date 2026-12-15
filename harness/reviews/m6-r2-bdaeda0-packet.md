# M6 Revision 2 · R01 规划返修复审包

2026-12-15。**待独立复审，G0 HOLD。** 本包只记录 T0 复核、设计选择与复验入口。请从目标 SHA 检查返修，勿将 0835896 的审查算成当前签审。

| 基准 | SHA 与范围 |
|---|---|
| 产品 | `2f865162d9c7c657378afb3b7ce6739c87f127a2`，Engine 0.16.0 / office-2。原 [GDD](../../docs/GDD-v0.1.md) §2、3、6–11、14、16、18 与 [M0.7](../../docs/M0.7_PROTOCOL.md) 不变 |
| 送审原稿 | `08358961d8f0d52d36787d1434b80b3aada4fa47`，[原包](m6-r2-0835896-packet.md) 记录提交 `ba911c8d3ed9250b8219c07c1d6646fa76453745` |
| 本次目标 | `bdaeda08211c9824ef90437bd0f8ee0a6cb74625`，前一记录提交至本目标只改 10 份 docs/M6_*.md、docs/STATUS.md、docs/ROADMAP.md、docs/DECISIONS.md 和 harness/build-log.md。14 文件，新增 454 行、删除 111 行 |
| 阅读顺序 | [返修入口](../../docs/M6_PRODUCT_SPEC.md) → [两份审查共 32 项的取舍](../../docs/M6_DECISIONS.md) → [基线与 R00](../../docs/M6_BASELINE.md) → [系统](../../docs/M6_SYSTEM_DESIGN.md) → [平衡及夹具](../../docs/M6_BALANCE_PROTOCOL.md) → [任务与 T4 提示](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md) → [验收](../../docs/M6_ACCEPTANCE.md) |

## 固定快照与复现

按 [复审协议](../../docs/REVIEW_PROTOCOL.md) 使用独立 detached 工作树或完整 git archive。快照必须包含根文件、AGENTS.md、apps、packages、content、art、scripts、docs、harness 和构建输入。**不要仅导出 docs**，跨目录源码链接和构建都依赖全树。从带历史的源仓库先核差异。采用归档时可用下列最后一行，不传路径过滤，压缩包放空的临时审查目录之外。

```powershell
git diff --stat ba911c8 bdaeda08211c9824ef90437bd0f8ee0a6cb74625
git diff --check ba911c8 bdaeda08211c9824ef90437bd0f8ee0a6cb74625
git diff --exit-code 2f86516 bdaeda08211c9824ef90437bd0f8ee0a6cb74625 -- apps packages content art scripts package.json pnpm-lock.yaml
git archive --format=zip --output=../m6-bdaeda0-review.zip bdaeda08211c9824ef90437bd0f8ee0a6cb74625
```

下列步骤在**解压后的仓库根或独立工作树根**运行。Node 24，pnpm 11.25.0。按锁文件安装依赖，再运行 `pnpm check`。构建会生成 dist，仅写隔离快照。环境缺依赖或禁止写构建输出时报告未测。原始两份计划和两份报告未入库，若有原件可按基线和决策表中的 SHA-256 另核对。没有原件时不声明完成输入指纹独立核验。

主线程在规划修改前后各通过一次 check。沙箱内 Corepack 查询遇到网络失败，获准环境复跑退出码均为 0。末次节选如下，路径已缩写。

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
   Start at  10:24:23
   Duration  19.87s (transform 9.00s, setup 0ms, import 33.53s, tests 61.80s, environment 5ms)
$ pnpm build:core && pnpm --filter oot-web build && pnpm --filter oot-dsh build
$ tsc -b
$ vite build
$ node build.mjs
```

以下 JS 在同一仓库根用 `node --input-type=module` 从标准输入执行。先核对两页所列的三个只读片段，再执行检查。PowerShell 7 可将整段放在单引号 here-string 内传给 Node。各片段分别在 apps/sim-cli 新进程中运行，内存夹具不写存档。脚本不调用城市批处理或真实用户数据。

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
console.log({links,cards:ids.length,tests:tests.length,original:original.length,reviews:issues.length})
for(const [path,re,txt] of [[dir,/^《Out of Tokens》M6/,doc('BASELINE')],
  ['../docs/',/^M6_R2_0835896_(T4_INDEPENDENT|OPUS55_T4)_REVIEW\.md$/,dec]]){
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
for(const [k,n] of [['BASELINE',2],['BALANCE_PROTOCOL',1]]){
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

T0 实际复核结果如下。首次核查中重复计入 A11 明细标题，改为括号引用后复核通过。输入指纹在本地主目录另验，未在独立审查者名下登记结果。

```text
{ links: 132, cards: 18, tests: 29, original: 63, reviews: 32 }
BASELINE matched lines 12
BASELINE matched lines 21
BALANCE_PROTOCOL matched lines 24
```

## 优先找反例

1. 旧版同规则严格重演、v2 摘要、目标初态三者是否能区分。追踪已购桌、未摆家具、incubator、群聊、旧胜标、工位锁、教学板重发、贷款与未清预付。仅摘要时不继承经济是明确取舍。关注旧档历史本就缺失、负净额、版本漂移与重复导入。
2. 对 40 WP 整单、4 WP 分包、10 WP 救火及异价救援模板复算金额。逐分核对 143.18 的半入、合同软件锁定、危机 40→50、换期、返工、事故、自动违约、拒签和重复确认。检查能否绕过同一有效条款。
3. 只改客户私有排序验证同行上下文不变。对照真实版本能力、双人出勤、C 的零槽与截断。复算预算人格和精品低毛利向量，查初始阵容和强专长是否仍有可改变结果的决策。设计夹具的分支权重不能当作实战胜率。
4. 覆盖 pending、外派及现场出席的恢复、茶歇、正式单优先、停工预览、深拷贝。复算第 3 章保底窗口和危机准入，检查 R11/R13/R14/R15/R20/R21/R30 的每个写入落点。
5. 检查训练段扩展、正式启封保护与主比较。6 MB 优化线和 8 MiB 硬门分开，检查各 Worker、核心离线与可选显示依赖。复核 G1 模拟移动与 G5 真实设备的证据界限。

请按原问题编号给出已解决、部分解决、未解决或新增，以及严重度、目标 SHA、文件与行号、复现、影响、最小修正、阻塞范围。R01 可给契约意见。Phase 2 固定 SHA、5–10 人盲测、M05-03、当前美术 VF5 和长驻未齐，即使文档复核通过 G0 也保持 HOLD。G1–G4 未测，G5 各范围分别记录。禁止开启 R10、复跑封存样本、修改产品或将主线程自检当独立验收。
