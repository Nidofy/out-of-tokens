# R15f · 现版迁移、原文和跨日保护

目标 b0cc0f8a2f3434e12f752133063c026c3dcd738c，父提交 954cc4b9db6007f65bbf157ed940e459bd37823e。

0.16.0 和 0.16.4 的两份模拟 loss 档转换为相同游戏状态 0446723b，各自原件摘要独立。浏览器继续推进 24 条命令，CLI 核对槽 150、哈希 c7b7bda8。历史用例包含不再兼容的开发版输入，仅保留作拒绝对照。首轮失焦后原脚本 6.5 秒超时，改为显式激活操作页面，不调整超时。全检 945 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/migration.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
