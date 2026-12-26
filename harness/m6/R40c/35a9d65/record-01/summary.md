# R40c · 落标留证、有限复用和签约扣次

目标 35a9d656beb4aab2486df7f8e1dabd20ebe534e4，父提交 81e2ab98fbe60ef46182d266c3a64557175651d8。

88 文件 880 项通过。9 个资产测试验证两族落标留证、同源防刷、撤回、拒签、过期、违约，12→10 WP 停工不扣，40→42 WP 签约扣次，署约时再验耗尽。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run packages/oot-content/city-assets.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
