# R51p · 三端回放与经营原始记录的离线核验

目标 2816aaae063384c26ebef2906386e8688a3ae074，父提交 e8b0cdda9b8f1b7f5ea9b1a507fa4ae74ffccbbf。

核对开发 41 的两种归档读取方式，三端 1,486 条命令与 180 个状态窗口一致。三项专测含错误摘要、换种子、前缀缺失和错误回退。全检 947 项通过。正式 1,000 个种子的核对在单次启封后独立归档。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/replay-audit-check.mjs
    node harness/m6/qualification/replay-audit.mjs harness/m6/R51l/e1aa1aa/record-01/replay development
    node harness/m6/qualification/replay-audit.mjs harness/m6/R51l/e1aa1aa/record-01/replay development ../artifacts/m6-017-r51l-node

独立复核另列。真人 P01、P02 按 D082 豁免。
