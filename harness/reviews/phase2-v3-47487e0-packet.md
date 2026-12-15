# Phase 2 固定审查包 · VF5 结果与正式验证驱动

目标 47487e0b7bad504988712b861b4ea8103f86b586，父提交 dbac0ece9321ed4b7220c572a651f7e3a7de4e10。产品 3f9dd438aef11a2e8460ff457692a301e8172c32，声明范围为 Phase 2 原协议。仅增加 harness 的读数与验证入口、原件和台账。未修改经济策略、规则、产品源码、构建配置或资产。对比父提交用 `git diff --name-only dbac0ec 47487e0b7bad504988712b861b4ea8103f86b586 -- apps packages content art scripts`，应为空。

- Web [原始 36 样本](../../harness/m07/vf5-ed296d3d8df470052d52/first/verdict.json)、[候选 605 秒](../../harness/m07/vf5-ed296d3d8df470052d52/long-current/verdict.json)、[指定基线 605 秒](../../harness/m07/vf5-ed296d3d8df470052d52/long-c68541d/verdict.json)与[只读复算](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-3f9dd43-proof/proof.log)一致。两场景对双基线的最大相对退化 +5.814%。确认未用，禁止重启。系统 reduce，当前实际 full，旧版实际 still。真实系统 no-preference 与整体 Visual Freeze 等仍待独立验收。
- [校准](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/summary.json)、[独立整数复核](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-v3-check/audit.json)、[负用例](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-v3-check/guard.json)、[全量检查](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-v3-check/commands.log)通过。没有正式经营结论。P2 另计。
- 本记录提交附[冻结文件](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-freeze/seal.json)，SHA-256 为 4e8705419142a448327614a9c9345452269040e60980e3e6cc72a75d968e960b。它引用上面的目标 SHA。28 项源码与协议、24 项执行文件、产品输入与 Web 原件聚合、训练门槛、历史种子、输出路径及失败策略均已绑定。上一产品两批失败不变。完整预案见 [P2-V3](../../docs/PHASE2_LEDGER.md)。

在 47487e0b7bad504988712b861b4ea8103f86b586 归档根目录离线安装与构建后只读复查。只交报告，按 ID、严重度、SHA、路径和行号、反例、影响、最小修复、阻塞项列出。严禁运行 vault 的写操作、批测、模拟正式种子、读真实档或修改输入。下列 arithmetic 命令只读已固定的训练或性能原件。

```powershell
pnpm check
node harness/phase2/verify-planning.mjs
node harness/phase2/vf5-read.mjs harness/m07/vf5-ed296d3d8df470052d52
node harness/phase2/m07-selftest.mjs
pnpm exec tsx harness/phase2/m07-report.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver
node harness/phase2/m07-audit.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/summary.json
```

此包不代替 R01 独立复核。启动正式验证需 T0 另行提交启封记录。若复核时已存在后续启封或正式目录，只查已生成记录，绝对禁止重复执行。
