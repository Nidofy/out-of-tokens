# R15j · 派单 Worker 首次加载失败时恢复当前建议

目标 ffe8043189f8c1cc2968e5beb32083b258411f67，父提交 2b813876b559a2c6b9f70385898b9b61457abb8a。

全检 954 项，其中存储与派工 26 项，独立严格编译通过。断网前移除临时缓存的派工入口，首次打开即同步评估 176 案并可填入草稿，保存 Worker 正常。模拟另一标签升级后，无需本地补算。Chrome 断网及 WebKit 子路径均收到有效回复。核心 5,689,689 B，延后 11,799,174 B。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    pnpm exec vitest run apps/sim-cli/experience-ui.test.ts
    node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig --resolveJsonModule --lib ES2022,DOM,DOM.Iterable --jsx react-jsx --jsxImportSource preact apps/web/node_modules/vite/client.d.ts apps/web/city-workers.test.ts apps/web/city-web.test.ts apps/sim-cli/experience-ui.test.ts
    node harness/m6/qualification/module-workers.mjs chrome --missing-advice
    node harness/m6/qualification/module-workers.mjs chrome ../artifacts/new-update
    node harness/m6/qualification/module-workers.mjs chrome
    node harness/m6/qualification/module-workers.mjs webkit
    node harness/m6/R15/4d521b0/web-01/graph.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
