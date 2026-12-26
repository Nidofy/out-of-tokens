# R50ag · 核对普通及压缩 CSV 的种子列

目标 c2e1b6111d3f2b7f2c599b0c452d9ac8e0a912e4，父提交 82e2142b0f16710d87e36cdbfa3bb9d8472c9791。

两项合成反例和完整检查通过。相同 26bebc4 快照的 118,595 个字段与 T4 独立统计一致。保留两份独立命令日志，启用前重查新增记录。

复核命令

    $env:VITEST_MAX_WORKERS='4'; pnpm check
    node --test harness/m6/scenarios/seed-scan-check.mjs
    node harness/m6/scenarios/seed-scan.mjs 26bebc44fefff1f1487aeec138efe5f14094f2fe ../artifacts/new-scan-control.json --replication

独立复核另列。真人 P01、P02 按 D082 豁免。
