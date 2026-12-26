# R51c · 跨端逐命令与窗口账本对齐

目标 4758fecfe409aa4066462fa9d4d5b8725160e5f2，父提交 a5f1438a7e7ed16f86be28de49a22b6827762d9b。

开发 41 在 Node、Chrome 159、WebKit 26.5 三端的 1,139 步与 74 个窗口相符。正式 X01 仍需同版 1000 个种子，移动硬件另记。全检 924 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/node-replay.mjs <development 输出> <node 新目录> 1 development
    node harness/m6/qualification/browser-replay.mjs <node 目录> <chrome 新目录> chrome
    node harness/m6/qualification/browser-replay.mjs <node 目录> <webkit 新目录> webkit

独立复核另列。真人 P01、P02 按 D082 豁免。
