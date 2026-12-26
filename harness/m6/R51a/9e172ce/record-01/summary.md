# R51a · 引擎、继承目标与完整回放切换 0.17.0

目标 9e172ce90049f3afd54b6ccbfc90d49950d5ef1e，父提交 a9bf1b84af354bf14696aa8b1e2b0049d46df044。

921 项通过。0.16.0、0.16.4 与开发版直接读取拒绝。原版 0.16.4 经隔离验证器转换，五档复验等值，四路 114 个命令在 Node、Chrome 159、WebKit 26.5 中逐步一致。此为候选前置证据，X01 正式千种子另验。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/browser.mjs
    node harness/m6/scenarios/browser.mjs webkit

独立复核另列。真人 P01、P02 按 D082 豁免。
