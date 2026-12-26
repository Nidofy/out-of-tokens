# R51q · 把弹窗初始焦点放在标题或重试按钮

目标 53efc4cb14b0d6df9a1a953c5b1cbb2272929f36，父提交 ef94f4db2449b38ce2fd05e286e22d8bed14566a。

独立 8ab4175 构建复现中英文四项焦点在容器的反例。修正后全部十组初焦点及正反向 Tab 通过，另验切档确认、迁移冲突、无图回退、跨宽布局和周报只读。全检 947 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/focus.mjs
    node harness/m6/scenarios/metro/layout.mjs
    node harness/m6/scenarios/metro/life.mjs
    node harness/m6/scenarios/metro/directory.mjs
    node harness/m6/qualification/migration.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
