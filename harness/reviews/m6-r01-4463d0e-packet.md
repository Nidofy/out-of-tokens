# M6 R01 · 独立定点复核包

**唯一评审目标为 `4463d0e46f59c02bbc554ee6a14280dc2c57a044`。** T0 已交候选，G0 待 T4 结论和 T0 裁决。包随下一次记录提交保存，评审对象不含此包。对照父提交 `ab617796a2481ae901855157d9148b9e9640dde9`、[R00](m6-r00-b43179d-packet.md) `b43179dac0bfc1e19d14231c4815e04d916065d4`、[Phase 2](phase2-close-572bb80-packet.md) `572bb80db6e57b6904eaee4c59d71a627ad6adec`、产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`、[二轮规划](m6-r2-d4c49e9-packet.md) `d4c49e96878dcac5994a985854d982f255b84a22`。D057–062，GDD §2–12、14–18。落点为十份 docs/M6_*、DECISIONS、STATUS、build-log 和 R01 证据，[完整路径](../../harness/m6/R01/4463d0e/record-24ab/refs/paths.log)。不改 GDD、源码、配置、原始来稿、发布包、协议或旧证据。

## 固定输入和证据边界

- 同一目标单独导出 [T0 归档](../../harness/m6/R01/4463d0e/record-24ab/snapshot/snapshot.json)与 [T4 归档](../../harness/m6/R01/4463d0e/record-24ab/independent/snapshot.json)。工作区下 `artifacts/t4-m6-r01-4463d0e-24ab/tree` 为 T4 独立根目录，平级有 SHA256SUMS、snapshot.json 和完整 ZIP。7,588 个 Git blob 与 Git 对象逐一核验。ZIP SHA-256 `ad304c99969ae8fcee656d482b560c75a6939de8496a40981b229258d0430e27`，索引 `a6cdae1d807d2cec07c72d9134d2b627de64516d8ad17f7964c4190732a7f87b`。跨平台重导以目标树与索引为准。T4 目录只预装本机离线锁定依赖，T0 不在其中取代评审者运行验收。
- [1,427 个产品文件摘要](../../harness/m6/R01/4463d0e/record-24ab/verify/equivalence.json) `de7f5019f0d7716e7d2819c84b8a017e0ca2151e5063770503f4429caf9a7aec`，同 R00 与 Phase 2。工作树 CRLF 差异另记，Web 逐资源、DSH 构建、双内容指纹、命令轨迹相符。源库可用 `git diff --exit-code 3f9dd43 4463d0e -- apps packages content art scripts package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json eslint.config.js`。评审不依赖主工作树。
- [本次汇总](../../harness/m6/R01/b43179d/contract-24ab/summary.md)、[清单](../../harness/m6/R01/b43179d/contract-24ab/manifest.json)与[复核](../../harness/m6/R01/4463d0e/record-24ab/refs/result.json)覆盖 90 个文件、18 份原始字节和 7 个引用。T0 [提交前](../../harness/m6/R01/b43179d/contract-24ab/final/commands.log)与[独立导出后的全检](../../harness/m6/R01/4463d0e/record-24ab/verify/commands.log)均为 62 文件 574 项。A01 核 10 份、247 处链接、18 卡、4 个提示、29 个验收、63 条原案、32+13 编号和 12/21/14/44 行。T0 只证明所列事实。
- 七份外部原件不入归档。文件名、指纹及每个 ID 原件行号见[逐项来源](../../harness/m6/R01/b43179d/contract-24ab/sources-1/result.json)。从 `ai-game` 工作区分别只读 `out-of-tokens/docs` 内列出的两份未跟踪原计划、`docs` 内列出的五份审查与设计。仅这七件走外部路径，其余文件从目标归档读取。缺任何原件明确记录，不静默跳过。
- 原版功能与后卡验收分列。保留 [850‰ 反例](../../harness/m6/R01/b43179d/contract-24ab/old-850/result.json)中真实的子命令断言失败、[旧引用与预期标签](../../harness/m6/R01/b43179d/contract-24ab/projection-1/result.json)及[私有字段反例](../../harness/m6/R01/b43179d/contract-24ab/boundaries-1/result.json)。七位旧哈希在文档内仅供定位。R10 开工单为草案。
- 7001–8000 五策略全段及 7001–7200 同批专项均已消费，禁止重启、复算模拟或启用 M6 队列。VF5 各批与长驻已关闭。**只读原始结果**，不要运行采样或训练命令。D057 的第 0–1 章早期外测延期、非阻塞、未执行。不要提前调用 P01 或 P02。

## 从独立完整归档根目录复验

PowerShell 7、Node 24.16.0、pnpm 11.25.0。若重建，源仓库用 `node harness/phase2/snapshot.mjs 4463d0e46f59c02bbc554ee6a14280dc2c57a044 <全新小写短名>` 导出 ZIP 并核文件。新树用 `pnpm install --offline --frozen-lockfile --store-dir "D:\.pnpm-store"`。5.1 下若只复核编码，管道前设置如下，完整工具链实际使用 7。命令逐条检查退出码，缺项或失败原样保留。脚本不写产品，测试与构建使用临时档、归档自己的 dist 和局部回环服务。

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$e = 'harness/m6/R01/b43179d/contract-24ab'
$run = 'harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe'
pnpm build:core
pnpm check
node harness/phase2/verify-planning.mjs
pnpm exec tsx harness/phase2/manifest.mjs
node harness/phase2/traces.mjs "$run/traces-entry.json"
$env:M6_USER_INPUTS = 'D:\Documents\FeiyangChen\devApps\ai-game\out-of-tokens\docs'
$env:M6_REVIEW_INPUTS = 'D:\Documents\FeiyangChen\devApps\ai-game\docs'
foreach ($name in 'sources-1','historic-1','boundaries-1','projection-1','terms-1','arithmetic-1','old-850') {
  Get-Content -Raw -Encoding utf8 -LiteralPath "$e/$name-input.txt" | node --input-type=module
  if ($LASTEXITCODE -ne 0) { throw "Review $name failed $LASTEXITCODE" }
}
node harness/phase2/m07-audit.mjs harness/m07/phase2-7001-8000 "$run/m07-formal-1/summary.json"
node harness/phase2/vf5-read.mjs harness/m07/vf5-ed296d3d8df470052d52
```

T0 另在隔离浏览器用现版园区做了 22 个布局对照，详见 [map-1](../../harness/m6/R01/b43179d/contract-24ab/map-1/result.json)，不要求重跑。清旧缓存、严格跨版拒绝、恢复与备份的 [v1 浏览器边界](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/verdict.json)不能证明未来的迁移 Worker。关于原件、git 归档 LF、报告字节和只读复算的差异按 Phase 2 包核对。

## T4 独立 Prompt

在当前 Codex + Astra 内作为未参与起草和实施的 T4，只在上述固定归档读源、执行检查。遵守 [协议](../../docs/REVIEW_PROTOCOL.md)与[任务卡文末 T4 原文](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)。读 [执行指令](../../docs/PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md)与[十份文档索引](../../docs/M6_PRODUCT_SPEC.md)。不合流、不写主树、不动真实档、不改系统或对外操作。请主动寻找能推翻结论的最小反例。

1. 核定上游身份与 Phase 2 适用边界。分别复算 A01、A02 1,033 个状态和 A03 两条旧投标及无 bids 的成绩、旧项目、工位、债务与时钟。核七个原件及 32 项无回退，逐项给二轮 13 项结论。
2. 走通两版旧规 Worker 隔离、清旧缓存与坏字节、初次离线缺件至联机重试、目标槽事务冲突和备份保护的契约。核 8 MiB 和 6 MB、G1 的 E01/X04。追踪实际 Job.work、两份异价模板、错期、危机准入、预付和 +28/+56 保底。
3. 检查同行私有信息隔离、Qwen 与 Kimi 的节律、精力、六流和报价及满载边界。验证三街区只读入口、S4–S7 无图与键盘路径、P01/P02 分期。核 R10 白名单、测试、回退可执行性。指出任何跨页不一致。
4. 仅交报告。列完整 SHA、原始输入与环境、命令及结果、ID、P0/P1/P2/P3、file:line、最小复现、影响、最小修复和阻塞依赖。分别给 R01、G0 建议与 G1–G5 的 PASS/FAIL/HOLD/未测。严格分开规划充分性、已证实行为与未来验收。相关 P0/P1 需新目标再次独立复核。
