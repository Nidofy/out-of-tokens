# R50ab · 未到章时显示缺失分母和诊断提示

目标 9786911d5c4cb1312481d2ec88b8fc7998b91c8e，父提交 d35a9c20860c729f1a2d66a18ab1058bae28ca12。

用训练 01 复算的真实数据验证了 13,500 个请求、1,935 个未达的缺失提示。训练 02 和 03 的完整报告逐字不变。8 项报告和冻结前提检查、949 项全检通过。未为训练 01 新做对照研究。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/study-report-check.mjs harness/m6/qualification/ready-check.mjs
    node harness/m6/qualification/study-report.mjs harness/m6/R50/8ab4175/train-03
    node harness/m6/R50aa/ba7f1ef/record-01/unpack.mjs ../artifacts/new-train-audit
    node harness/m6/R50ab/9786911/record-01/coverage.mjs ../artifacts/new-train-audit

独立复核另列。真人 P01、P02 按 D082 豁免。
