# Phase 2 W2 声音准备与新物料注册

目标 ba23fc9baa82a284e3eefaff51f3eda7c1072a2a，基准 5ef45fc31243565b11aada9a63ced060bf6a84ef，上一产品 a0810db。D058 经营计算完全保留，D059 仅 Web 手势首次初始化路径。范围为 apps/web/src 的 alpha-app.tsx、audio-foley.ts、phase2-audio 测试和验证工具、证据、文档。未变更 GDD、角色、资源、动效设置、核心门槛和指针计时。上一产品已用完两批，失败保存在 [W1 台账](../../docs/PHASE2_LEDGER.md)。

[完整导出](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-ba23fc9-24ab/snapshot.json)与[等价](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-w2-proof/equal.json)覆盖 5,804 个 Git 文件，1,426 个产品输入。产品摘要 07a0b9d30ebb46043c8b0a92e30b14481d18e06fb4c2bbc2e1e4c0f76e2d0d89。独立快照 [离线安装与检查](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-ba23fc9-24ab-local-store/commands.log) 61 文件 570 测试、[Web/Node/DSH](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-ba23fc9-24ab-local-store/manifest.json)、A01–A03 零意外差异。[生产包离线](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-offline-5/verdict.json)和[音效](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-audio-verification-3/run.log)在一次性配置上验证。

[归因复测](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-ba23fc9-input-cost/summary.json)为诊断。无额外交互的首次打开中位耗时四人 18.1 → 11.7 ms，十二人 18.9 → 11.4 ms。24 次均先无声准备，手势后出现样本播放。不能签硬件听感。[前台预检](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-w2/run.log)、[注册协议](../../harness/m07/vf5-fd322063950467ad6687/protocol.json)绑定同两条基线，各自生产包输入与探针哈希见清单。系统 reduce、游戏 full，当前实际 full，双基线实际 still，不等价于真实 no-preference。

独立完整快照根目录只读复核。不要开启正式种子、性能、真实档或系统设置操作。按 ID | P0–P3 | SHA | file:line | 复现 | 影响 | 最小修复 | 阻塞依赖 报告。

```powershell
pnpm check
node harness/phase2/verify-planning.mjs
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json
pnpm exec tsx harness/phase2/m07-report.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver
node harness/phase2/vf5-read.mjs harness/m07/vf5-203b08367655dc9e47cb
```

当前产品的正式统计另在含登记记录的后续固定包执行只读复算。
