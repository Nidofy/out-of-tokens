# R40k · 上次样机队伍预填与入口失效回退

目标 ac9d81c734c3bc6d48ec44c5a5237036c7b7ad72，父提交 30f03731d7b910b55a7b793bfabe1cb73f0e14ba。

901 项全检，严格类型测试文件单查通过。Chrome 159 忙碌时保留原草稿，合法时只改人选与模式，71/73 条命令的存档与预填前一致。两种复用路线、真实搭档、周报和键盘通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/kits.mjs
    node harness/m6/scenarios/metro/life.mjs
    node harness/m6/scenarios/metro/layout.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
