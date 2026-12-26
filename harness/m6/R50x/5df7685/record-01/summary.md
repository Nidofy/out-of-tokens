# R50x · 从归档还原调查与项目成本报告

目标 5df7685c23bfee5513fd1e50f483de7eb125a9f8，父提交 53cf2f10621d2742c0b32af2109fcfe52705e9c9。

训练 02 的 90 个代表记录、4 个压缩回放和 16 份研究表通过离线复核，报告可由原件逐字节恢复。首轮测试误读 Markdown 行尾空列，修正断言后逐项核对购入成本和公开项目损失、贡献、调查分母及禁止覆写。全检 947 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/study-report-check.mjs
    node harness/m6/qualification/study-report.mjs harness/m6/R50/3b8fb33/train-02
    node harness/m6/qualification/records.mjs harness/m6/R50/3b8fb33/train-02

独立复核另列。真人 P01、P02 按 D082 豁免。
