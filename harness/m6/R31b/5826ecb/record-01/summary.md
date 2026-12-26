# R31b · 按期对账与合计

目标 5826ecb2b2fe9f8a1eedc98fadf8468f93004f31，父提交 a173571cd460f9f304d2538df608b70b7decaefb。

练习单预付 498 元，约定尾款 1,162 元，实际结算 1,411 元含 249 元调整，本期实收 1,909 元。违约档扣 996 元，抵回已收预付后净支 498 元。按逐项账本核对，未减项目成本。Chrome 中英文覆盖双期、等待、次期验收、首期违约和取消余期。回放与 CLI 相符，页面异常 0。全检 945 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-experience.test.ts
    node harness/m6/scenarios/metro/negotiation.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
