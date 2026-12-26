# R50z · 矩阵简报和研究报告统一按分取整

目标 9468ff826d82cb9e667e3aa28cd544b940c92b45，父提交 2f1f8b2a3929e3bd5ed93c8d6fe7607de7ad6e6f。

训练三轮与验证首轮中位显示分别校正 12、8、8、12 格。180 行与各原始分布一致，训练 03 研究报告按原样还原，正负半分和异常输入专测 3 项通过。全检 947 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/study-report-check.mjs
    node harness/m6/qualification/study-report.mjs harness/m6/R50/8ab4175/train-03
    node harness/m6/qualification/summary-table.mjs harness/m6/R50/8ab4175/train-03 harness/reviews/m6-train-03-8ab4175-packet.md

独立复核另列。真人 P01、P02 按 D082 豁免。
