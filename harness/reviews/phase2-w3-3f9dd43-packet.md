# Phase 2 W3 舞台与正式 Web 资格

固定产品 3f9dd438aef11a2e8460ff457692a301e8172c32，父提交 28a1b91f11e0ee3ceb15b191e031bce411707e7b，规划参照 d4c49e96878dcac5994a985854d982f255b84a22。W2 的两个正式失败保留在 [封账记录](../../docs/PHASE2_LEDGER.md)。W3 是新产品。仅 [D060](../../docs/DECISIONS.md) 的场景、气泡、相机和标签路径改变，另有对应测试、诊断、台账和证据。没有更新资产、内容、经济规则、探针、输入、帧选择或门槛。

[归档](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-3f9dd43-24ab/snapshot.json)含 6,138 文件，[产品等价检查](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-w3-proof/equal.json)含 1,427 输入，摘要 de7f5019f0d7716e7d2819c84b8a017e0ca2151e5063770503f4429caf9a7aec。[独立离线完整检查](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-3f9dd43-24ab-local-store/commands.log) 62 文件 574 测试、[三端清单](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-3f9dd43-24ab-local-store/manifest.json)、A01 和 A02/A03 对应输出一致。Web [生产离线](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-offline/verdict.json)和[声音](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-audio/run.log)仅临时页面。核心 5,941,975 B。注意 [固定画面](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-pixel-audit/summary.json)直接逐像素 6/8 完全相等，余下两图各一个边缘像素在同版旧包结果范围内。没有整体 Visual Freeze 结论。

[预检](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-w3/run.log)全部合格。[登记](../../harness/m07/vf5-ed296d3d8df470052d52/protocol.json)绑定 [独立物料清单](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-w3/current.json)和两条基线同目录清单。系统 reduce、游戏 full，候选 full，双基线 still。物料目录按生产哈希 ed296d3d8df470052d52008c6cf958eebda4da27e052346f0a748187a3ede748 唯一，协议指纹 3a5c9073dfef0e01b19f0a71e707f1d1df688055a61d1a88bf2c8891c3eadbf5。此处仅注册，运行结果另行固定，不能从资格推出通过。

在完整独立产品快照中只读复查，严禁正式队列、重跑性能、读真实档及改系统设置。按 ID | P0–P3 | SHA | file:line | 复现 | 影响 | 最小修复 | 依赖 报告。仅 T0 在含登记的后续包执行 VF5 读数。

```powershell
pnpm check
node harness/phase2/verify-planning.mjs
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json
pnpm exec tsx harness/phase2/m07-report.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver
node harness/phase2/scene-audit.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe
node harness/phase2/vf5-read.mjs harness/m07/vf5-fd322063950467ad6687
```
