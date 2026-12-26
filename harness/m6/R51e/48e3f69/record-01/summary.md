# R51e · 完整拒签窗口与最早差异

目标 48e3f696fc3783958823c456bc94e8598d25aaec，父提交 3b8fb33baaeef08b50497e61673dbedc803a1cd1。

全检 930 项，3 项专测。开发种子 41 的 1,139 步从 74 增加到 110 个校验窗口，Node、Chrome 159、WebKit 26.5 完全一致。补测第 20 条拒签后仍有命令、自动过期、缺行、多重差异和初态。T4 复验另计。正式样本与真移动均未计入。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/trace-check.mjs
    node harness/m6/qualification/node-replay.mjs ../artifacts/m6-017-r50l-3 ../artifacts/m6-017-r51e-node 1 development
    node harness/m6/qualification/browser-replay.mjs ../artifacts/m6-017-r51e-node ../artifacts/m6-017-r51e-chrome chrome 1
    node harness/m6/qualification/browser-replay.mjs ../artifacts/m6-017-r51e-node ../artifacts/m6-017-r51e-webkit webkit 1

独立复核另列。真人 P01、P02 按 D082 豁免。
