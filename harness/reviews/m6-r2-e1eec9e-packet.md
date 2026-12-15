# Phase 2 与 M6 开发准备 · D057 后独立复核包

2026-12-15，T0 交接。**Phase 2 未收口，G0 HOLD，R10 未开启。** 本页不构成 T4 签审。

| 项目 | 复核范围 |
|---|---|
| 固定目标 | `e1eec9e108b89b07f0fa5029848475a5b83ac39a`，自 `44bd30de3ff4b5a3d56e2f60d89acf72b45755c3` 起 14 个文件。README、docs 下的 Prompt 与现行台账、harness 下的训练结果、两份检查工具和 build-log |
| 产品参照 | `2f865162d9c7c657378afb3b7ce6739c87f127a2`，0.16.0 / office-2。产品、GDD、规则和冻结协议未变。沿用 [GDD](../../docs/GDD-v0.1.md) §2、3、6–11、14、16、18 和 [M0.7 协议](../../docs/M0.7_PROTOCOL.md) |
| 契约参照 | `d4c49e96878dcac5994a985854d982f255b84a22` 的[上轮复核包](m6-r2-d4c49e9-packet.md)与[决策 32+13 项](../../docs/M6_DECISIONS.md)。本次保留技术复核要求，依 [D057](../../docs/DECISIONS.md) 取消第 0–1 章 5–10 人外部盲测前置。此项延期、非阻塞、未执行，不能作为缺项或通过证据。后续 P01、P02 仍在原阶段 |
| 交接 | [完整执行 Prompt](../../docs/PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md)、[检查日志](../build-log.md)、[训练明细](../m07/phase2-2f86516-training.json)、[验收矩阵](../../docs/M6_ACCEPTANCE.md) |

## 可直接转交的 T4 指令

```text
在 Codex + Astra 作为独立 T4，只读复核 e1eec9e108b89b07f0fa5029848475a5b83ac39a。读 AGENTS、docs/REVIEW_PROTOCOL.md、M6_CODEX_IMPLEMENTATION_TASKS.md 的 T4 约定及本包。先在有历史的仓库查目标范围，再从目标提交创建独立完整 git archive 快照，在快照根目录验证。不得在主树取代固定快照、改产品、运行正式队列或性能批、操作真实存档或推送。D057 已移除第 0–1 章早期外部盲测条件。独立裁决 R01 和 G0，区分规划缺陷、实现待验与 Phase 2 未完成。覆盖本包复现及 d4c49e9 包的技术反例。报告给出 ID、P0–P3、目标 SHA、file:line、最小复现和证据、影响、最小修复、阻塞范围及复验条件。分别列出实测、引用和未测，只交报告。
```

## 复现顺序

在含 Git 历史的仓库运行前两条。取完整归档，解压到独立空目录，使用 Node 24、指定 pnpm 以及冻结锁文件。以下检查与训练在该副本中执行。构建和临时输出仅落副本。原计划和外部复审材料不在 Git 中，缺少时按来源指纹单列未复验，禁止用文档子集代替完整快照。

```powershell
git diff --stat 44bd30d e1eec9e108b89b07f0fa5029848475a5b83ac39a
git diff --exit-code 2f86516 e1eec9e108b89b07f0fa5029848475a5b83ac39a -- apps packages content art scripts package.json pnpm-lock.yaml
```

```powershell
pnpm check
node harness/phase2/verify-planning.mjs
pnpm exec tsx harness/phase2/training.mjs
pnpm exec tsx apps/sim-cli/src/batch.ts 100 60 1 harness/artifacts/t4-training-01 --enforce
```

- 主线程前后两次 check 均为 59 文件、541 测试和 Web/DSH 构建通过。规划工具核对十页 161 个链接与 Prompt 24 个链接，18 卡、29 例、63 决策、32+13 编号，现场 7 份指纹。三段基线输出 12/21/14 行，平衡 44 行。工具执行文档中的四段 JS，运行前可先查源码。
- 仅使用 1–100 训练集。训练工具退出 0 两次输出相同。标准 CLI 完成 500 局与 12 项诊断回放后因 `randomRisk=false` 退出 1。两工具的五策略摘要逐项相同，random 破产 33/100。核对旧经济 `loadContent()` 与完整战役的范围。小费在 choose 结槽后另推 28 槽，种子 9、槽 28、工单 28-1 需由平局更正为接受胜。按心情分桶，拒绝/接受/平分别为 0/0/24、3/4/58、15/8/4。合计拒绝胜 18/116，低于 25%。原 M5 结果文件未被覆盖。确认旧容差与严格胜出区分，训练不签正式结果。
- 定点复核浏览器 Worker 与 SW 失效场景、旧债和时钟、部分合同 Job.work、危机期保底、公开信息、满载、报价、首玩、S4–S7 和包预算。检查 R00/R01 证据归属与 A01–A03 差异。G0 仍缺正式经营验证、当前美术适用分支 VF5 和双侧长驻、固定产品证据与独立签审。G1–G5 不提前签。旧 SHA 的人测、性能与签审结论均不借用。
