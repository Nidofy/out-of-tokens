# D065 契约补遗复核包 · 2026-12-25

基线 `9ab411f6dce3a1f71bf569154d09710a0a1e97ee`，签收目标 `005c0d9193594124104aeaf8218bfbd30fac1a25`。T0 复核，未另行 T4 签审。原 G0 证据不变。R10 READY，未开工。

[签收表与来源哈希](../../docs/M6_DECISIONS.md)第 10 节、[任务卡](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)、[验收矩阵](../../docs/M6_ACCEPTANCE.md)和[系统设计](../../docs/M6_SYSTEM_DESIGN.md)为本次实施依据。S6 只留后续商业线索，本合同仍为 40 WP，答辩 +1。旧档保护和跨端开关按各卡实施再验。

## 复核方法

在目标提交、项目指定的 Node 24 与 pnpm 环境中，从仓库根运行下列命令。原稿在仓库外时，另对照签收表逐字节核 SHA-256。

```powershell
git diff --check 9ab411f 005c0d9
git diff --name-only 9ab411f 005c0d9
pnpm check
node harness/phase2/verify-planning.mjs
node harness/m6/D065/verify.mjs
```

- 提交前全检通过，62 个测试文件、574 项通过，类型、ESLint、Web 与 DSH 构建成功。提交后核 13 个路径，仅 11 份文档、构建日志及一份规划复算脚本。两份用户原稿未纳入。差异检查通过。
- 固定提交复验通过。规划检查核 343 个链接、18 张卡、29 个验收编号。基线三段输出分别匹配 12、21、14 行，平衡算例 44 行。两份来源摘要匹配。
- [规划复算](../m6/D065/verify.mjs)在 TypeScript 6.0.3 严格模式下将文档 DTO 与真实平台 Fact、RevisionIdentity 合编，不输出文件。四种 Draft 仅代入共有身份字段，未验未来的候选载荷。核对只读约束、S6 余量、S7 分币、A10-W1/W2 和正负半入。

## 保留范围

以上只验证现版回归与规划一致性。实现后仍须逐卡验证解析、状态隔离、真实交易、Worker、离线、轮换保护与 Web 交互。未启用城市、升级引擎、采集正式样本或签收 G1–G5。后续实施须另获授权。
