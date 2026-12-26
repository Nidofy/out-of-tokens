# 算力城当前入口

从仓库根执行 pnpm check 后，使用下列命令开始第 2 章或核对四条跨端轨迹。原 R14 根目录 JSON 用于旧版拒绝测试，当前版本的测试档单独存入 metro/。原始 0.16.4 输入先通过旧版 Worker 完整重演。

    pnpm sim:city play --profile full --file harness/m6/scenarios/metro/start.json
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/browser.mjs
    node harness/m6/scenarios/market.mjs

命令行可用 scout city:1:1 qwen coffee-chat 或 scout city:1:1 qwen market-research。两种调查都只占一次白天时段。用 city 查看当前公告、合同来源与预付。未经过当前验证的开发版本不能直接载入。下方为原版记录。

# R14 完整战役命令行

在仓库根使用 Node 24 与工作区锁定的 pnpm。先运行 `pnpm check` 可同时生成离线复验所需的两个旧版 Worker。正常游玩和回放只用 Node 与现版内容。

```text
pnpm sim:city --help
pnpm sim:city play --profile full --seed 41
pnpm sim:city play --profile full --file harness/m6/scenarios/start.json
pnpm sim:city replay --profile full --file harness/m6/scenarios/success.json
```

新局从第 0 章开始。要直接体验城市，可从上面的 `start.json` 开始。该文件由 0.16.4 的 [loss 合成档](../../../tools/m6-legacy-export/fixtures.json) 经原版验证生成，种子 2，绝对槽 126，未继承胜标。使用 `office-2-city-v2`。原始旧档和其他内容版本会被拒绝。

## 在命令行试玩

```text
advance
advance
scout city:1:1 qwen
advance
city
preview demo city:1:1 {"style":"technical"}
start-demo city:1:1 technical kimi:local
save saves/first-demo.json
load saves/first-demo.json
status
quit
```

- `status` 查看工作台和本章目标，`view` 查看公开战役数据，`city` 查看城市公告、答辩、回执和合同。首公告开放前城市视图为空。输入 `help` 查看指令。每行也可直接输入一个 JSON 命令。
- 完整战役的 `assign` 简写支持研发 `multiagent` 后派遣五至六人，普通战役初始上限四人。
- 文本命令使用当前公告版本和答辩轮次。可用 `标的编号@版本` 指定预期版本。预览、查看、保存、加载和被拒命令均不进入命令日志。
- `save [新文件]` 默认写入 `saves/city-manual.json`，只新建文件。再次保存请另选文件名。`load [文件]` 默认读最近保存或加载的文件。失败时保留当前会话。载入后会保留迁移起点和原有命令前缀。
- `--out 新文件` 启动前检查路径，在正常退出或读完输入时独占新建。管道中有错误时进程返回 1，不自动写出。命令流中主动执行的 `save` 仍可保存成功步骤。回放成功会打印 `REPLAY_OK`、状态哈希、时段、内容、种子、命令数和迁移版本。

## 四条可重演路线

| 输入 | 存档 | 命令数 | 终槽 | 核对点 |
|---|---|---|---|---|
| [交付](success.txt) | [success](success.json) | 31 | 149 | 80 分获选，签约一次预付 49800 分，槽 141 处理事件后继续，按期交付信任 +8 |
| [落标](failure.txt) | [failure](failure.json) | 18 | 140 | 78 比 79，未收预付，未创建正式委托 |
| [拒签](decline.txt) | [decline](decline.json) | 19 | 140 | 先获选再拒绝，未收预付，未创建正式委托 |
| [违约](breach.txt) | [breach](breach.json) | 42 | 163 | 签约后不派人，自动违约，信任 −12 |

在 PowerShell 中从相同起点重做交付。输出文件需为新路径。

```powershell
Get-Content -LiteralPath harness/m6/scenarios/success.txt | pnpm sim:city play --profile full --file harness/m6/scenarios/start.json --out saves/first-run.json
pnpm sim:city replay --profile full --file saves/first-run.json
```

`node harness/m6/scenarios/browser.mjs` 用仓库的隔离 Chrome 测试环境和内存构建，复核起点来自固定旧档，比较四份日志的每个命令前缀、最终重存和错误内容拒绝。它只读取这里的测试档。历史 `sim:play`、`sim:replay`、`sim:batch` 继续使用各自原有内容和策略。城市批量模拟另按后续任务卡实施。

## R50 经济队列

先执行 `pnpm sim:city seeds` 查看队列状态。训练与开发验证使用登记的闭区间，允许另建目录复验。正式仅在另行冻结后启用一次。保留既有 sim:batch 的五条策略。以下示例会在首次执行时启用训练队列。

    pnpm sim:city batch --profile full --scenario matrix --seeds 260001..260300 --days 60 --policies all --workers 8 --out ../artifacts/m6-train-r01

可单选 natural、chapter2、chapter3、chapter4 或 stress。stress 单选须指定 120 天。matrix 指定 60 天，另含 B2 起点的 120 天长局。多线程按种子分包，分析依种子升序。请从干净的已提交构建执行。输出目录必须不存在，失败后保留该目录。独立文件的用途如下。

- manifest.json 记录目标、内容与代码摘要和运行环境。journal.jsonl 每个种子追加一次完成记录和压缩包 SHA-256。
- seeds/*.json.gz 内含原始种子、真实现金路线公共命令、各章前缀长度、起点槽、状态摘要、各策略命令和终局摘要。无起点的行保留原因。完整命令为 prefix 的前 origin.prefix 条后接本行 commands。
- runs.csv 每次尝试一行。货币为分，购入 T 用百分之一 T，保留分摊产生的半分。event-trace.jsonl 含角色、城市事件、项目贡献、救火来源、FIFO、调查以及损失恢复。连续两次落标的恢复时长为随后首次已结槽净偿付资金超过两败时与零两者较大值所用槽数。
- summary.json 保留未达、破产和零投标。pairs.csv 的差值方向为 a 减 b，缺失不填零，未入选场景保留空比较。verified.json 列出已重新执行的首例、最差和破产代表。可用 `pnpm sim:city replay --profile full --file PATH` 复查 replays 中的游戏存档。带 diagnostic 后缀的是失败命令记录，不能当作成功存档。

## 双浏览器重放

运行 node harness/m6/scenarios/browser.mjs 可在本机 Chrome 中重放。附加 webkit 参数可在 Playwright 的 WebKit 中复验同一命令。PHASE2_PLAYWRIGHT 指向 Playwright 包目录，PLAYWRIGHT_BROWSERS_PATH 可指定已安装的浏览器目录。两项均为桌面引擎抽检。

runs.csv 的 first、next 是从各自起点计入的前两笔终交绝对槽，来源 firstKind、nextKind 区分普通、项目、保底与城市。cityFirst、cityNext 仅计城市终交。分期合同以末期通过为终交。各笔实际到账另在账本追踪。
