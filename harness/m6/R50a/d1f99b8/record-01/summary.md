# R50a · 九策略预登记与种子互斥

目标 d1f99b849fab8da1517d8fc3eb97101b55359561，父提交 ddecef3e17f5270be4bc5f00288af9dfab8767af。

906 项通过。5 项专项含临时副本重复启封拒绝、部分正式段拒绝、手动保留段拒绝和越段检查。未启用任何队列。后续 batch 执行在独立卡接入。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/seed-scan.mjs ddecef3
    node apps/sim-cli/dist/city.js seeds
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-seeds.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
