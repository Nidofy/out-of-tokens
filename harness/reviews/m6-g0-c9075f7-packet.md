# M6 G0 · T0 裁决与 R10 交接

**G0 PASS · R10 READY，未开工。** 2026-12-15，[正式指令](../../docs/PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md)止于交接。[D064](../../docs/DECISIONS.md)及[验收依据](../../harness/m6/G0/8f6f6d7/evidence-24ab/summary.md)只签开发前提。当前引擎 0.16.4，尚无 M6 产品写入、生产内容或新资产。无推送、部署或发布。

| 关口 | 固定输入与裁决 |
|---|---|
| G0 | 唯一目标 `c9075f7df644222d39292dabd894723f03facf58`，父提交 `2bcf0d860c63a66bab3b0be99972ae13ad46979e`。本包在紧随其后的记录提交登记。使用含本包的记录提交核对 [T1 开工单](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)中的 G0 行 |
| R01 | [目标](m6-r01-8f6f6d7-packet.md) `8f6f6d7df73c112dd1613ef11f1a78af546d7940`。[独立 T4 原文](m6-r01-8f6f6d7-t4.md)，报告 SHA-256 `683f9e6eb100e9beabb9ae87b3dee6219743ea85989ffcbc673b3da3d9c2b1c7`。首评[4463d0e FAIL](m6-r01-4463d0e-t4.md)保留。修订后五项闭环，无相关 P0/P1，06 为 R13 前 P2 |
| R00 | [目标](m6-r00-b43179d-packet.md) `b43179dac0bfc1e19d14231c4815e04d916065d4`。A01 核两引擎、双内容、三端构建和 8 MiB 硬线。原规划 `d4c49e96878dcac5994a985854d982f255b84a22` |
| Phase 2 | [签收](phase2-close-572bb80-packet.md) `572bb80db6e57b6904eaee4c59d71a627ad6adec`，产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`。原产品 `2f865162d9c7c657378afb3b7ce6739c87f127a2`，既有产品 21 项路径变化[逐项列出](../../harness/m6/G0/c9075f7/record-24ab/gate-integrity/product-paths.log) |

## 给 T1 的执行入口

下一实施轮先读根与受影响包的 AGENTS、[STATUS](../../docs/STATUS.md)、[当前任务与依赖](../../docs/M6_ROADMAP.md)、[R10 任务卡与开工单](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)、[系统契约](../../docs/M6_SYSTEM_DESIGN.md)、[验收](../../docs/M6_ACCEPTANCE.md)、[原版证据](../../docs/M6_BASELINE.md)。任务卡中的路径表、合流和回退条件具有约束力。先核定来源及命令可用性，不从历史分支回退开发。

1. **路径。** T1 只改 R10 明列的 9 个 Core、4 个 Platform 和 1 个 CLI 模块及指定测试。仅扩展原 experience-activity.test.ts 的清单断言。T0 串行处理 fixtures/assert-natural.ts 的版本哈希与记录。T2 仅在真实类型错误时按卡核定。R10 不接入交易、存档继承、UI、规则数据、正式队列或运行时依赖。
2. **先写失败用例。** A01 保留 17/26 原键分类，严验 18/28 与 10 项城市动作。A02 同版 1,033 个状态和四流逐步核对，开发版全哈希及只去版本的投影并存。A04 验非法载荷、关闭态、全局锁与原子失败。A09 验公开白名单、clarifyRng、流水及深层引用。当前已见的缺口由新卡先红后绿，[证据副本上的检查](../../harness/m6/G0/8f6f6d7/evidence-24ab/portable-2/result.json)不能代替产品测试。
3. **停止条件。** 未申明的轨迹差异、串流、可变引用、私有信息泄漏、打开新动作、跨版误读、内容不一致或写入越界均拒绝合流。保留首个失败，回到最后通过的小步修复。依任务卡做 K、版本标记、命令重放、完整测试和本地双提交。不得覆盖旧期望、削弱对照、使用正式样本或自行签 R11/R12。

## 固定检查和再现

GDD §2–12、14–18，D057–064。见[本轮提交顺序](../../harness/m6/G0/c9075f7/record-24ab/gate-integrity/history.log)、[本目标路径](../../harness/m6/G0/c9075f7/record-24ab/refs/paths.log)、[十份规划的受审段落](../../harness/m6/G0/8f6f6d7/evidence-24ab/contract-1/result.json)、[独立报告绑定](../../harness/m6/G0/8f6f6d7/evidence-24ab/binding-1/result.json)。本次只更新门禁、交接、报告、记录链接和证据。[预提交全检](../../harness/m6/G0/8f6f6d7/evidence-24ab/final/commands.log) 17 条命令成功，[11 项结果一致](../../harness/m6/G0/8f6f6d7/evidence-24ab/agreement-1/result.json)。早先的汇集路径错误与构建日志五处相对链接错误见[台账](../../harness/m6/G0/8f6f6d7/evidence-24ab/summary.md)，修正后[本目标 553 处增量链接](../../harness/m6/G0/c9075f7/record-24ab/gate-integrity/links.json)无失效。

- [完整 Git 快照](../../harness/m6/G0/c9075f7/record-24ab/snapshot/snapshot.json)位于工作区 `artifacts/m6-g0-c9075f7-24ab/tree`。7,997 个对象核过，ZIP SHA-256 `95b1e7ef5e07b834da0380e3b55583a792dd915951d13720040c3460031d591a`，索引 `e4268f4dab0a915b67747f38ba3697e1b1c2c317644197bba653835ee0c9fabd`，1,427 个产品文件摘要 `de7f5019f0d7716e7d2819c84b8a017e0ca2151e5063770503f4429caf9a7aec`。这是 G0 的 T0 复验，R01 独审使用另一个固定完整树。
- [归档命令](../../harness/m6/G0/c9075f7/record-24ab/verify/commands.log)与[核对结果](../../harness/m6/G0/c9075f7/record-24ab/archive-match/result.json)。62 文件 574 测试、类型、lint、构建、三段探针及算例通过。10 份规划、314 处链接、18 卡、29 项验收、63 原案、32+13 项回查。九份 JSON 全等。850‰ 反例保留原业务断言，堆栈仅换工作目录。G0 [证据清单](../../harness/m6/G0/8f6f6d7/evidence-24ab/manifest.json)及[复核](../../harness/m6/G0/c9075f7/record-24ab/verify/full-refs.json)为 118 件、22 份 gzip 原件、14 项引用。
- [历史比较](../../harness/m6/G0/c9075f7/record-24ab/gate-integrity/commands.log)中针对 572bb80 的全 harness/m07 与 harness/phase2 比较退出 1。[逐项核查](../../harness/m6/G0/c9075f7/record-24ab/history-1/result.json)只见记录提交 2f2c5a2 添加的 74 个复验证据及工具，无修改或删除。原 1,645,575 字节 stdout 为 [phase2.log.gz](../../harness/m6/G0/c9075f7/record-24ab/gate-integrity/phase2.log.gz)。针对已签正式样本、冻结报表、VF5 的比较退出 0。从 2f2c5a2 到本目标，两目录全部不变。

PowerShell 7、Node 24.16.0、pnpm 11.25.0。在源库检验 `git diff --exit-code 3f9dd43 c9075f7 -- apps packages content art scripts package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json eslint.config.js`，需要重新导出时用 `node harness/phase2/snapshot.mjs c9075f7df644222d39292dabd894723f03facf58 <全新小写短名>`。在归档根按锁定离线依赖安装。下面仅运行当前 0.16.4 记录核对与受控测试，旧版 A01 校验不能改写成 R10 的预期。

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$PSNativeCommandUseErrorActionPreference = $true
$ErrorActionPreference = 'Stop'
$g = 'harness/m6/G0/8f6f6d7/evidence-24ab'
$run = 'harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe'
Get-Content -Raw -Encoding utf8 -LiteralPath "$g/portable-2-input.txt" | node --input-type=module
Get-Content -Raw -Encoding utf8 -LiteralPath "$g/binding-1-input.txt" | node --input-type=module
pnpm build:core
pnpm check
node harness/phase2/verify-planning.mjs
pnpm exec tsx harness/phase2/manifest.mjs
node harness/phase2/traces.mjs "$run/w3-check/traces.json"
Get-Content -Raw -Encoding utf8 -LiteralPath "$g/old-bid-1-input.txt" | node --input-type=module
```

## 保留事项

- [正式经营](../../docs/PHASE2_LEDGER.md)仅签 m0.6-1。价值策略槽 56 净偿付 78.2%，随机 60 天破产 50.4%，加班增幅 +5.7011%，严格小费拒绝 117/377。贷款救回 0、额外破产 7、单人定位 0，原 P2 仍未通过。office-2 只证程序与所列回放。7001–8000 含 7001–7200 已一次使用并关闭。
- Web VF5 同一产品首批 36/36，最大 +5.814%，未开确认批。两侧各 605 秒。系统 reduce、游戏 full、候选实际 full、旧基线实际 still。不能外推至全部动态环境。旧产品失败与本次批次均已关闭。核心 5,941,975 B，比 6 MB 观察线少 58,025 B，比 8 MiB 硬线少 2,446,633 B。
- [T4-R01-06](../../docs/M6_DECISIONS.md)在 R13 启用前落实手账页签关闭与 CLI 新旧夹具分流。G1–G5 未测，真实迁移 Worker、P01/P02、M6 平衡、真机触控、系统 200%、整体 Visual Freeze 和真实 DSH 均未签。D057 的第 0–1 章外部盲测延期、非阻塞、未执行。
