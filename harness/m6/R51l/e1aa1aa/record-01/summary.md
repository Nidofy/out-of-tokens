# R51l · 逐命令核对待选事件指向的工作

目标 e1aa1aa1cc6e463e266c31b397b73fafffa02e6c，父提交 28c05708bf9bb7154a756c6454748c2cd69c191c。

四项反例通过。开发种子 41 的 1,486 条命令、180 个状态窗口在 Node、Chrome 159 和 WebKit 26.5 完全一致，全检 947 项通过。正式矩阵和真机移动另列。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/trace-check.mjs
    node harness/m6/qualification/node-replay.mjs ../artifacts/m6-017-r50w-dev ../artifacts/x01-check 1 development
    node harness/m6/qualification/browser-replay.mjs ../artifacts/x01-check ../artifacts/x01-check-chrome chrome 1
    node harness/m6/qualification/browser-replay.mjs ../artifacts/x01-check ../artifacts/x01-check-webkit webkit 1

独立复核另列。真人 P01、P02 按 D082 豁免。
