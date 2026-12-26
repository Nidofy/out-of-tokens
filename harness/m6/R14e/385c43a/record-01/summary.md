# R14e · 会话谱系类型和存储替身对齐真实接口

目标 385c43a18a5614bf9a01a9f7a32968c1de80ce3c，父提交 1e18de529438fa6c426cf130bb1f4d282d0500f5。

扩展的严格编译在隔离副本最初报 23 处，清除旧方法后另暴露 2 处回调缺失，一并保留诊断。主树工作台与存储用例严格编译通过。定向 22 项、全量 947 项通过。前后 session.js 的 SHA-256 均为 e46bf7ee5e5affe4ffcc88e6610f4c991b5d6ac3f4fc3baba6966f76d2a4ccec。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig --resolveJsonModule --lib ES2022,DOM,DOM.Iterable --jsx react-jsx --jsxImportSource preact apps/web/node_modules/vite/client.d.ts apps/sim-cli/experience-ui.test.ts apps/web/city-web.test.ts
    pnpm exec vitest run apps/sim-cli/experience-ui.test.ts
    Get-FileHash packages/oot-platform/dist/session.js

独立复核另列。真人 P01、P02 按 D082 豁免。
