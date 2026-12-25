# R11 纯提取 · b95eed3

输入 47c444d631f9de057ec953c4e0e45d71a1409cc5，目标 b95eed3625d8e8c3515542f953f20121f3051fcf。T0 在接入城市占用前单独提交。没有启用城市命令。

[对照说明](../m6/R11/47c444d/extract-01/summary.md)、[构建清单](../m6/R11/47c444d/extract-01/manifest.json)、[执行记录](../m6/R11/47c444d/extract-01/commands.log)。75 组的流水、投影、状态及事件全部相同。1,033 个旧状态与 R10 完全一致，605 项通过。核心较 47c444d 减少 812 B。审查重点为支持位预留、原舍入顺序、抽样边界及实际耗用者集合。

## 复现

在完整目标树根目录使用 Node 24.16.0、pnpm 11.25.0。命令兼容 PowerShell 7 和 Windows PowerShell 5.1。脚本由 Node 直接按 UTF-8 读盘。

```powershell
git diff --check 47c444d b95eed3
pnpm.cmd check
node harness/m6/R11/47c444d/extract-01/compare.mjs
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/traces.json
pnpm.cmd exec tsx harness/phase2/manifest.mjs
```

依次对照 after.log、R10 的 df87a9f/traces.json 和本目标 manifest.json。统一换行并去掉首尾空白。对 47c444d 的构建运行同一份 compare.mjs 可复算 before.log。无外部签审、开城、迁移或性能结论。
