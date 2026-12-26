# R15e · 两版旧档验证资源的断网与更新竞态

目标 a308082003cf9bba40bf7e9bcb5eb01f9341d67f，父提交 62bfabaab6b1e9ba65dbf9c41ebfdf21e64ecfb9。

两份匹配清单分别走 VERIFIER_UNAVAILABLE、LEGACY_RESOURCE_MISMATCH、MIGRATION_STALE。显式重试后两份资源摘要相符，两次拒绝写入后旧档逐槽不变。Chrome 159 无页面异常。全检 936 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/legacy-retry.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
