# R50u · 矩阵与分支证据的离线复核

目标 b2ef9f6230231a5ff688675aaaabcb4f43a83465，父提交 6e4199b0c62b6e962c2c64c8d624b0057ea2b545。

训练 01 保留 1,935 个未达。训练 02 全 300 份种子包和 300 份分支包、原值、完整事件日志、90 份代表回放、16 类研究报告与归档摘要相符。单独改动表格、种子日志与压缩样例，均被识别。运行归档检查不会调用跑批或打开新的队列。全检 945 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/records.mjs harness/m6/R50/8d3ced4/train-01
    node harness/m6/qualification/records.mjs harness/m6/R50/3b8fb33/train-02 ../artifacts/m6-017-train-r02
    node harness/m6/qualification/records-check.mjs ../artifacts/m6-017-r50u-corruption

独立复核另列。真人 P01、P02 按 D082 豁免。
