# R50l · 同一机会的调查、报价与替换对照

目标 99bd570478bcd640c2fe3a36be2704732c0e88e6，父提交 ab472ebdd35834644563bdab1741d46450ec7727。

开发 41 在首次训练策略下独立重建 4 条消融、6 个调查分支和 33 个合法试验终态。primary 与分层样本按用途去重。未以开发输入代签 B01。附带报告脚本复核金额、分母和分层。全检 924 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/studies/development.mjs ../artifacts/new-development
    node harness/m6/studies/run.mjs <已完成同版矩阵> <新目录> 8
    node harness/m6/studies/report.mjs <已完成同版矩阵> <对照目录> <新目录>

独立复核另列。真人 P01、P02 按 D082 豁免。
