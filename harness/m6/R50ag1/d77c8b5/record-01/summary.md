# R50ag1 · 统一压缩文件后缀判断

目标 d77c8b5b8071ae12dfc851211dad91f65c2001fa，父提交 814c499842168726bbd12b3f0fe3eddc2748ac02。

两项合成测试含混合大小写压缩文件，959 项项目回归通过。26bebc4 复扫与前次列修复一致，原件见 R50ag。

复核命令

    $env:VITEST_MAX_WORKERS='4'; pnpm check
    node --test harness/m6/scenarios/seed-scan-check.mjs
    node harness/m6/scenarios/seed-scan.mjs 26bebc44fefff1f1487aeec138efe5f14094f2fe ../artifacts/new-scan-upper.json --replication

独立复核另列。真人 P01、P02 按 D082 豁免。
