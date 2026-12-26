# R50ad · 独立复验队列与完整性保护

目标 26bebc44fefff1f1487aeec138efe5f14094f2fe，父提交 ce59abf12792d9e86058a7fb3d675e8fc23425be。

104 个测试文件、956 项全检通过。10 项队列与冻结测试及 19 项报告、归档和历史保护检查通过。封存中的复验组尚未生成任何命令。原始六项产品构建与 56eec4a 逐文件摘要一致。本次新摘要仅涉及测量工具。

复核命令

    pnpm check
    node --test harness/m6/studies/source-check.mjs harness/m6/qualification/bankruptcy-check.mjs harness/m6/qualification/ready-check.mjs harness/m6/qualification/replication-coverage-check.mjs harness/m6/qualification/study-report-check.mjs harness/m6/qualification/replay-audit-check.mjs
    pnpm exec vitest run apps/sim-cli/city-freeze.test.ts apps/sim-cli/city-seeds.test.ts
    node apps/sim-cli/dist/city.js seeds
    node harness/m6/qualification/records.mjs harness/m6/R50/56eec4a/formal-01

独立复核另列。真人 P01、P02 按 D082 豁免。
