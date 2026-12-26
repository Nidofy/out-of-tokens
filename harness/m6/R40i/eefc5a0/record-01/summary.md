# R40i · 跨周人物与库存不足提示

目标 eefc5a02af895304827166216382b6d89f66778b，父提交 c4f6ccb6e5a61399173422a4c79e1db61c71b324。

91 文件 900 项。原始 multi2、stock 回归通过。规则 3190f955db57148b324e0057f4c72912d87fd310d4527d61b2fcf52f98337c10。Node 与浏览器恢复入口拒绝旧 v5 共 10 次，Chrome 159 四条 114 步通过，另跑留言、周报、双人、复用、保底和尺寸。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/R40f/e7e9411/t4-01/multi2.mjs
    node harness/m6/R40f/e7e9411/t4-01/stock.mjs
    node harness/m6/scenarios/browser.mjs
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/metro/kits.mjs
    node harness/m6/scenarios/metro/life.mjs
    node harness/m6/scenarios/metro/sizes.mjs
    node harness/m6/scenarios/metro/browser.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
