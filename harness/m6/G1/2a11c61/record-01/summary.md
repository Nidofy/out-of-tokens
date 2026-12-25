# G1 · 真人豁免、固定点复核与首次可玩裁决

目标 2a11c61683de2dc333190b8176a3ed1570d4aa0c，父提交 04748e11a746e3f818912776523521e9f3eba378。

依据 [5692ff4 独审](../../../../reviews/m6-r16-5692ff4-t4.md) 与 D082，G1 工程 PASS。P0/P1 为零，新增 1 项 P2、2 项 P3，报价回显归 R31、头像重试归 R21、对比度记录已校正。进入 R20。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/R16/7b2199c/followup-01/verify.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
