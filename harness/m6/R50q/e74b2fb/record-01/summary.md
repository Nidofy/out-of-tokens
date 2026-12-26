# R50q · 逐种子重放对照研究

目标 e74b2fbfa81d18b09f33b3ae7573aa67612eb510，父提交 963966c92fd1f3aec01cef049a4c2badf9dc53c5。

开发 41 完成 45 行，4 个消融、6 个调查分支和 27 个合法替换均可重放。4 项定向测试覆盖缺组、替换引用、改金额、改分叉边界、抹去机会、改成本，以及改金额后同步更新压缩包和日志摘要。全检 931 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/studies/development.mjs ../artifacts/m6-017-r50q-dev
    node harness/m6/studies/check.mjs ../artifacts/m6-017-r50q-dev

独立复核另列。真人 P01、P02 按 D082 豁免。
