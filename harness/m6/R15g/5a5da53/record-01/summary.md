# R15g · 文件失效时保留进度并提示重新选择

目标 5a5da5350d2ac1f9c3cfc4a211b81ced7cbfee8a，父提交 a4d387457fd65deaf6bdf8630c2724e5248b17ae。

单测覆盖两条路径的空文件、失效和超限与 8 MB 边界。临时 Chrome 复验中英两种语言下的普通空文件与两条路径的失效文件，重试成功。失败期间自动档、手动档和备份无变化。保留初次未见 8 MB 提示和等待短时成功通知超时的记录，复测最终落盘与可恢复进度。严格编译和 948 项全检通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig --resolveJsonModule --lib ES2022,DOM,DOM.Iterable --jsx react-jsx --jsxImportSource preact apps/web/node_modules/vite/client.d.ts apps/web/city-web.test.ts
    node harness/m6/qualification/file-import.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
