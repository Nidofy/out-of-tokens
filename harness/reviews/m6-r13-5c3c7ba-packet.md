# R13 第三步 Web 旧竞标入口 · 固定复核包

目标 `5c3c7ba8ebcc1f23a81562642e77a6a69c164da3`。本提交可单独回退。检查中英文、键盘 4、残留选择、即刻点击、独立手账和刷新。临时 Chrome 使用专用测试包，SW 单独验证。

[本地证据](../m6/R13/c3a494e/web-gate-03/summary.md)和[命令明细](../m6/R13/c3a494e/web-gate-03/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check 5c3c7ba8ebcc1f23a81562642e77a6a69c164da3^ 5c3c7ba8ebcc1f23a81562642e77a6a69c164da3
pnpm check
node harness/m6/R13/c3a494e/web-gate-03/journal.mjs
node harness/m6/R13/c3a494e/web-gate-03/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
