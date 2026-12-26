# R50i · 分批执行与完整证据输出

目标 6abf080e44642352407c59bed9e1d468093aaf10，父提交 39e81adb92acae02bd46ff0a7158e24423ea069d。

921 项通过。开发种子 41 用内部执行器独立试跑矩阵共 45 局，模拟 42678 ms，含全部 45 份存档复演与汇总 62550 ms。初次 Worker 启动失败未执行模拟。封存段仍未动。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-batch.test.ts apps/sim-cli/city-seeds.test.ts
    node apps/sim-cli/dist/city.js seeds

独立复核另列。真人 P01、P02 按 D082 豁免。
