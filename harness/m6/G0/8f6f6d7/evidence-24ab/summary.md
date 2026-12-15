# M6 G0 裁决依据 · 2026-12-15

**T0 裁决 R01 PASS、G0 PASS。** 受审对象为 [8f6f6d7](../../../../reviews/m6-r01-8f6f6d7-packet.md)。[首评](../../../../reviews/m6-r01-4463d0e-t4.md)对 4463d0e 的 FAIL 保留。[复审](../../../../reviews/m6-r01-8f6f6d7-t4.md)已确认 01–05 的规划和复现缺口闭环，无相关 P0/P1。第 06 项 P2 进入 R13 启用前台账。[D064](../../../../../docs/DECISIONS.md)只签收开发前提。R10 由[开工单](../../../../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)交接，须核对后置包与 G0 目标 SHA。本轮没有开始 R10。

| 阶段 | 结论 | 证据及适用边界 |
|---|---|---|
| Phase 2 | PASS | [签收](../../../../reviews/phase2-close-572bb80-packet.md)绑定 3f9dd43。经济片四主门四专项与当前美术适用 Web VF5、双侧 605 秒通过。非完整战役平衡结论 |
| R00 | PASS | [A01](../../../../reviews/m6-r00-b43179d-packet.md)含版本差异、完整内容、生产图、核心 5,941,975 B 和延期资源。6 MB 观察线尚余 58,025 B，8 MiB 硬线尚余 2,446,633 B |
| R01 | PASS | 原轨迹及 A03 原件/预期分列。首评授权冲突修正后用新目标独审，7 件原件、两轮 32+13 项逐项回查。旧 Worker、Job.work、保底为设计条件 |
| G0 | PASS | 上游同版，T4 原件与独立报告齐备，首个 P1 修订并闭环。已验证的范围和待履行条件依[分项记录](../../../../../docs/M6_DECISIONS.md) |
| R10 | READY，未开工 | 后续仅允许按开工单从旧基线立红测。预计算的 0.17.0-dev.r10 哈希不是开发版实测 |
| G1–G5 | 未测、HOLD | 原版迁移与离线诊断不能证明未来城市上线。G1 前须隔离验证、核原档、双路竞标分流、受控可玩切片及 P01。G5 的 P02、B01、真机、完整动态和系统字号留后卡 |
| 真实 DSH、整体视觉 | HOLD | 现版构建与本轮适用 Web 之外另验，不签发布 |

## T0 复验范围

Windows 11，PowerShell 7.7，Node 24.16.0，pnpm 11.25.0。固定产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`，经济签收及 Web 共同目标 `572bb80db6e57b6904eaee4c59d71a627ad6adec`，R00 `b43179dac0bfc1e19d14231c4815e04d916065d4`，首评目标 `4463d0e46f59c02bbc554ee6a14280dc2c57a044`，修订目标 `8f6f6d7df73c112dd1613ef11f1a78af546d7940`，后置提交 `2bcf0d860c63a66bab3b0be99972ae13ad46979e`。本目录按修订目标归档。各组命令、标准输出和错误均保留在同名目录，清单记录摘要及另存的原始字节。G0 自身的固定 SHA 和包由下一记录提交登记。

| 用例 | 目标 SHA | 输入及环境 | 期望 | 实测 | 证据相对路径 | 判定 | 责任人与复验条件 |
|---|---|---|---|---|---|---|---|
| 产品与依据 | 3f9dd43 至 2bcf0d8 | 13 个连续提交及 Git 原始对象 | 产品保持、正式输入不变、目标先于记录 | 全程 1,427 个产品对象一致。自签收起 1,003 个正式输入、51 个本版 VF5 文件和 7 个冻结及正式报表文件等值。四个包均在各自目标的下一提交 | [upstream-1](upstream-1/result.json) | PASS | T0，产品、协议、驱动、数据任一变化先界定影响 |
| 证据完整性 | 2bcf0d8 | 上游六份独立清单 | 每个文件、引用与压缩原件匹配 | 449 个路径、31 个引用、92 个压缩原件通过，七份外部输入另核。原始 Git 行摘要与逐文件 SHA-256 聚合各按固定算法计算 | [上游核对](upstream-1/commands.log)、[外部输入](../../../R01/b43179d/contract-24ab/sources-1/result.json) | PASS | T0，不得以文档 SHA 更新正式批次余额 |
| 复验路径首试 | 8f6f6d7 | 只读 JSON 汇集 | 读取 R00 的构建清单 | 索引误取 R00 记录目录的 verify/build.json，文件不存在。原始 stderr 保留 | [portable-1](portable-1/result.json.stderr.log) | FAIL | T0 已更正至 R00 证据的 final/build.json |
| 可移植复验 | 8f6f6d7 | 直接读已归档数据，禁引入游戏引擎 | 构建、旧轨迹、原门、历史不利结果均能对照 | 还原三组清单和旧版价差反例，四主门四专项与双侧长驻均与归档相符。贷款和单人不利结果仍保留。另对 3 条轨迹分别改动 8 种已保存字段，均识别首差。对原 43 个分类项逐项做缺失、换名与改类对照 | [portable-2](portable-2/result.json) | PASS | T0，仅证实比较程序与现版证据，不能代替 R10 红绿测试 |
| 开工前命令 | 3f9dd43 | 当前锁定产品、同版 W3 作为基线 | 命令能执行，逐状态与构建等值 | typecheck、build、CLI 47 文件 495 项、三条轨迹、manifest、规划校验和 diff 通过。1,033 个同版状态零差异。旧版 0.16.0 对应比较仅版本影响完整哈希 | [t1-start](t1-start/commands.log)、[三条记录](old-bid-1/result.json) | PASS | T0，仅试跑开工前命令，未写 M6 源码 |
| 旧竞标可达性 | 3f9dd43 | 两个 CLI 文件、源码及正常 Web 构建 | 查实当前旧按钮及依赖 | 原 9 项测试通过，包含在 495 中。alpha-app 加载 JournalHub，主入口和异步块分别有页签和 ¥60 旧操作。独立 FinalePanel 文件留有旧操作，但未进入本次生产模块图 | [旧测试](t1-start/bid-controls.log)、[路径及产物哈希](old-bid-1/result.json) | PASS | T0 核历史事实。新规则禁用及隐藏留给 R13，在启用前与 A03 配对验收 |
| 记录链接首试 | 2bcf0d8 | 从入场至修订记录的 Markdown 增量 | 新链接都能定位 | build-log 五处误从自身目录再找 harness，原件实际存在 | [原错误](links-before/links.json) | FAIL | T0，保留原提交，当前日志修正相对路径 |
| 记录链接复核 | 2bcf0d8 加链接修订 | 同上，含文件夹 | 不缺位置，目标已跟踪 | 原 478 处链接指向 255 个不同路径，失效 0 | [复验](links-after/links.json) | PASS | T0，最终新增材料在暂存区和提交后再查 |

## 复验方式

在完整树根的 PowerShell 7 中执行。第一条核 Git 历史，需要源仓库。第二条可在完整归档中直接运行，不读 Git、真实存档或运行时代码。第三条需要本版正常构建。工作区路径不同导致的 stderr 栈路径差异单列，原业务断言及哈希不放宽。

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$PSNativeCommandUseErrorActionPreference = $true
$ErrorActionPreference = 'Stop'
$g = 'harness/m6/G0/8f6f6d7/evidence-24ab'
Get-Content -Raw -Encoding utf8 -LiteralPath "$g/upstream-1-input.txt" | node --input-type=module
Get-Content -Raw -Encoding utf8 -LiteralPath "$g/portable-2-input.txt" | node --input-type=module
pnpm check
Get-Content -Raw -Encoding utf8 -LiteralPath "$g/old-bid-1-input.txt" | node --input-type=module
node harness/phase2/verify-planning.mjs
```

留存的 7001–8000（含 7001–7200）与旧产品失败批、3f9dd43 已过批和双侧长驻均不重开。不运行 M6 队列。P01 与 P02 未测，第 0–1 章外部盲测按 D057 延期、非阻塞、未执行。
