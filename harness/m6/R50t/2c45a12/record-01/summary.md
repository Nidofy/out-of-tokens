# R50t · 单份重放复核样本位置与原始清单

目标 2c45a12d665490f16d3b77f78706a9c9aea7cc72，父提交 e892f9444cec6c41390d25995358b084f6d1aa6f。

独立反例把位置 0 的成员组改成普通位置，省略两种替换，原单份入口会接受。现在清单不全直接拒绝，伪造精简支无法代替成员支。训练 02 排名 48 与 49 的完整记录分别用两种口径核对。只读回放，不重新运行实验。九项定向和全检 945 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/studies/development.mjs ../artifacts/m6-017-r50q-dev
    node harness/m6/studies/check.mjs ../artifacts/m6-017-r50q-dev
    node harness/m6/studies/replay.mjs ../artifacts/m6-017-train-r02 ../artifacts/m6-017-train-r02-studies 260048
    node harness/m6/studies/replay.mjs ../artifacts/m6-017-train-r02 ../artifacts/m6-017-train-r02-studies 260049

独立复核另列。真人 P01、P02 按 D082 豁免。
