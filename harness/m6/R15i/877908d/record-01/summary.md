# R15i · 旧标签可在升级后首次离线启动共享模块

目标 877908d96ba690060d4bd8161a2a94f0980a4d9d，父提交 92d52fc02fc9047d32a899833f89f016677458ad。

模拟后继版从另一标签激活，旧页首次导入、签约、派工时已断网。两类 Worker 成功回包，派工评估 176 案。新页无法读回 26 份旧 JS，关页后旧缓存已回收。保留探针修复前后记录，正式复核在无探针的生产脚本上完成。三代隔离、双标签与旧版升级通过。严格编译通过，全检 950 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/module-workers.mjs chrome ../artifacts/new-successor
    node harness/m6/qualification/three-versions.mjs
    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist
    node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig --resolveJsonModule --lib ES2022,DOM,DOM.Iterable --jsx react-jsx --jsxImportSource preact apps/web/node_modules/vite/client.d.ts apps/web/offline-vary.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
