# R50k2 · 未达章的整组前缀重放

目标 26b122e9c42262cea1b235613780b17b748d67f4，父提交 8d3ced40a6629749ef340f500c732320f6dbe968。

校验整组缺失时的真实结束条件，保留训练前 T4 反例和复验。首轮专项重复变量名已纠正，3 项复跑通过。重负载下首次全检 4 项超时，详见超时记录。矩阵 Worker 退出后原设置集成全检 924 项通过（含随后单独提交的 1 项离线回归）。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-batch.test.ts apps/sim-cli/city-panel.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
