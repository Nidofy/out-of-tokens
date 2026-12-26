# R51m · 园区、算力城回退和切档确认的键盘循环

目标 fc9f623f7d8963ff2ddbafc1e6e4efa7027923ff，父提交 185d94faec116282c3321c05c53e64e6e50d5f59。

原六项失焦反例转绿。Chrome 159 十组中英弹窗和四操作的切档确认均能双向循环。地图、周报、布局和 0.16.0 / 0.16.4 迁移、冲突、六日轮换复测均无未捕获异常。全检 947 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/focus.mjs
    node harness/m6/scenarios/metro/directory.mjs
    node harness/m6/scenarios/metro/life.mjs
    node harness/m6/scenarios/metro/layout.mjs
    node harness/m6/qualification/migration.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
