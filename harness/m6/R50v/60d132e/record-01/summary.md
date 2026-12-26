# R50v · 启封历史和冻结前的完整矩阵核验

目标 60d132ef613f12f33c895fde8d52b0f14336d2b4，父提交 cd15a1b6d8ad209847cd0dc7293e0e29bebd0fb3。

四项前置负例与完整归档检查通过，另用临时 Git 分支验证回到没有凭据的旧树仍拒绝历史消费。用训练 02、验证 01 自身的历史清单逐项核对 13,500 与 9,000 局，后者 14 个重新归档文件完全一致。全检 946 项。旧清单不充当新版本冻结凭据。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/ready-check.mjs
    pnpm exec vitest run apps/sim-cli/city-freeze.test.ts
    node harness/m6/qualification/archive.mjs ../artifacts/m6-017-r50v-copy/validation-01 ../artifacts/m6-017-validation-r01 ../artifacts/m6-017-validation-r01-audit
    node harness/m6/qualification/records.mjs harness/m6/R50/85a20c2/validation-01 ../artifacts/m6-017-validation-r01

独立复核另列。真人 P01、P02 按 D082 豁免。
