# R15h · 让两个生产 Worker 与页面共用离线模块

目标 0c039dbe5bc1c9f146d5707c859b5c66f2d53593，父提交 a76f5a34a6469fd8109ebcb60a55971afaa2f35e。

全检 949 项与扩展严格编译通过。核心由 6,342,105 B 减至 5,689,517 B，减少 652,588 B，延后仍为 11,799,174 B。重复的城市数据模块估算量由 27,721 B 降为 0。隔离副本首探未签练习单便寻找派工卡而超时，改为走完实际签约。生产子路径下 Chrome 断网与 WebKit 均收到编码回包并评估 176 案。Vite 开发环境、旧版升级、断网重试及六组存档准备验证通过。准备验证不作正式计时。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig --resolveJsonModule --lib ES2022,DOM,DOM.Iterable --jsx react-jsx --jsxImportSource preact apps/web/node_modules/vite/client.d.ts apps/web/city-workers.test.ts apps/web/city-web.test.ts apps/sim-cli/experience-ui.test.ts
    node harness/m6/R15/4d521b0/web-01/graph.mjs
    node harness/m6/qualification/module-workers.mjs chrome
    node harness/m6/qualification/module-workers.mjs webkit
    node harness/m6/R15h/0c039db/record-01/dev.mjs
    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist
    node harness/m6/qualification/legacy-retry.mjs
    node harness/m6/qualification/save-performance.mjs ../artifacts/m6-017-r51e-2 ../artifacts/new-save-setup setup

独立复核另列。真人 P01、P02 按 D082 豁免。
