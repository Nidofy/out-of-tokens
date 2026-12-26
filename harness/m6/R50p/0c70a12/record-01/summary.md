# R50p · 招募时间、样机贡献与原型停工重计

目标 0c70a12d516afc2acdea27c936366d1b0cc9540f，父提交 9e685e2fdc3b8d128a05b027ec921f55cd2e155a。

全检 931 项，2 项定向。相同 900 行普通活动复算扣除计时与停工列后逐字段相符。归档原列和更正值。主矩阵从首轮即按 OutOfTokens 统计，未动原门槛。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/studies/recruitment-check.mjs ../artifacts/m6-017-r50o-probe/single/41.json.gz
    node harness/m6/studies/retally.mjs cash ../artifacts/m6-017-r50p-cash
    node harness/m6/studies/retally.mjs warm ../artifacts/m6-017-r50p-warm
    node harness/m6/studies/retally.mjs risk ../artifacts/m6-017-r50p-risk

独立复核另列。真人 P01、P02 按 D082 豁免。
