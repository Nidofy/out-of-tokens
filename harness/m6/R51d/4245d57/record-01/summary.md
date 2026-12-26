# R51d · 固定性能输入和服务计时

目标 4245d5701674b07645039664e0ae728ebbf8e9e8，父提交 2f1e9bb4767033795b416fbe313cf9b11868a5c1。

核心合成输入 8 组，含待选结槽。历史长档 962 条命令，命令摘要 eb980244 与原始记录一致。城市长局取开发 41、首轮 intel 的第二章及第四章轨迹。保存仅在隔离服务测量，不代表完整页面或 Host。正式数据另计。全检 924 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/core-performance.mjs <新目录> prepare
    node harness/m6/qualification/save-inputs.mjs <输入目录>
    node harness/m6/qualification/save-performance.mjs <输入目录> <输出目录> setup

独立复核另列。真人 P01、P02 按 D082 豁免。
