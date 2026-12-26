# R50n · 第二轮普通经营策略预登记

目标 25c505bb49d6de3a663da4b1b7789fa7799a61be，父提交 6b2eb71fdcb7890ca2b05b83b2eae6efc58a027b。

全检 930 项通过。训练段的 900 行原型诊断只跑普通委托到第 4 章，不计城市分支或完整 60 日。现金、低压各用首版原型，冒险用二版。二版只改冒险加班条件。首轮负例仍在 8d3ced4。正式样本未开。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-market-policy.test.ts apps/sim-cli/city-episode.test.ts apps/sim-cli/city-accounts.test.ts apps/sim-cli/city-panel.test.ts apps/sim-cli/city-freeze.test.ts --maxWorkers=2

独立复核另列。真人 P01、P02 按 D082 豁免。

普通诊断原件按种子升序归档，文件名为 ordinary-策略名.jsonl。evaluate.mjs 在仓库根目录启动，脚本和 candidate.mts 置于独立空目录。首版原型用 prototype-first.mts，参数依次为 85 cash 10 1、215 cash 10 86、300 warm 10 1。二版原型用本提交 apps/sim-cli/src/city-work-policy.ts，参数为 300 risk 10 1。工人数只影响耗时与落盘顺序。只可用于已登记的训练资料。
