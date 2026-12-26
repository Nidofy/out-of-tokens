# R14b · 边界存档只回放一次

目标 12d9e9f99517706352526a7e89367f8854dde0fc，父提交 0395323f6da0a24fdc49af9d2060169280f2f167。

原快照 0395323 和修订版各 6 档 × 2 写法 × 5 预热 + 30 正式。相同输入在原生 IndexedDB 落盘与 Node 全部字节相符，最长档边界 p95 从 715.1 降至 451.8 ms。保留旧版单次预跑 1,126 ms。涉及 Web 保存服务，不能推断 DSH 或整页耗时。全检 925 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/save-inputs.mjs <新输入目录>
    node harness/m6/qualification/save-performance.mjs <输入目录> <新输出目录>
    node node_modules/vitest/vitest.mjs run apps/sim-cli/experience-checkpoint.test.ts apps/sim-cli/city-cli.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
