# R51f · 受控三版本性能审查工具

目标 d6fd2d23cf57c654c3fe6cf01beb4b2a5c6651b0，父提交 41c7027ba172c862ffeb898036754bc24a18fefd。

历史 3f9dd43、1745653、c68541d 各 362、233、223 个插桩文件按字节相符。原版生产清单摘要复核。当前脚本 4 份语法检查通过。城市开关路径在无界面配置走通，未作计时证据，未占 VF5 登记。全检 931 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/vf5-recalc.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-w3
    node --check harness/m6/qualification/vf5-control.mjs
    node --check harness/m6/qualification/vf5-round.mjs
    node --check harness/m6/qualification/vf5-city.mjs
    node --check harness/m6/qualification/vf5-recalc.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
