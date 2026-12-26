# R50r · 校验受控条件与准确执行时点

目标 4cbe7c394dd9c7684fa0104b9bbc1ce35a08a6b7，父提交 4dc121c1ad3763fa43b0b3db0bec81f3fcbe85fa。

主树用未改的固定记录 41 通过 4/6/27。独审曾将用了 3 次复用的支放到禁用组，报价从槽 184 移到 183，标准样机改为深验并改写成绩 87 到 89。完整三份反例用各自匹配的摘要送进报告重放均拒绝。专项 8 项、全检 936 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/studies/controls-check.mjs ../artifacts/m6-017-r50r-guards
    node harness/m6/studies/development.mjs ../artifacts/m6-017-r50q-dev
    node harness/m6/studies/check.mjs ../artifacts/m6-017-r50q-dev

独立复核另列。真人 P01、P02 按 D082 豁免。
