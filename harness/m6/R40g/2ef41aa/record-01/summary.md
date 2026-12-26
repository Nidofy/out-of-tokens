# R40g · 千问留言与工作室周报

目标 2ef41aa31f27b75f03cc851e30dca378c60eb918，父提交 cc8ca3296d245d92115a90a04195d71944604611。

91 文件 899 项。Chrome 159 留言三分支刷新后逐步核对 51/47/48 步，320/390/1280、双语、图像降级和键盘焦点通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/life.mjs
    node harness/m6/scenarios/metro/layout.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
