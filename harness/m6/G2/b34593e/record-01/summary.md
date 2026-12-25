# G2 · 六客户、四同行与三街区

目标 b34593e52dc42a9ac22a5bcedd97faafc11f74ae，父提交 70dd31e4d81836745e58e6c346ae4d4b307bbd4b。

T4 于 91ab3f4 给出 PASS、491684f 为 CONDITIONAL PASS。T0 补验 R21-T4-01~03 的名册去重、机构焦点、取消焦点和茶饮文案，126 格与 805 项通过。保留开发版本 P2 负例。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/directory.mjs
    node harness/m6/scenarios/metro/layout.mjs
    node harness/m6/scenarios/metro/browser.mjs
    node harness/m6/R15/4d521b0/web-01/graph.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
