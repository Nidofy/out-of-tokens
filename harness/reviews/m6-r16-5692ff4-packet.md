# R16 独立审查修订与分段按钮实装 · 固定复核包

目标 `5692ff4577363e4355b8d19379b9013b3637220f`。上游 R16 基线 `7b2199c5ca4a9fc018b83656798e89b0208f86d1`（对应已落盘正式独立 T4 审查报告 [m6-r16-7b2199c-t4.md](m6-r16-7b2199c-t4.md)）。沿用引擎 `0.17.0-dev.r10` 与独立 Web / CLI `--profile full` 内容 `office-2-city-v2`（宿主与默认基线隔离保持 `office-2`）。受保护目录（`packages/**`、`content/**`、`art/**`、`apps/dsh/**`、`apps/sim-cli/**`、`tools/**`、`apps/web/public/art/**`）相对 `2c0fc67` 与 `7b2199c` 均保持 **0 diff**。

## 建议复核顺序

1. **纯 LF 与独立快照可复现性（`R16-T4-01`）**：从 `5692ff4` 建立独立分离工作树，检查 `git ls-files --eol`（`w/crlf = 0`、`w/mixed = 0`、`docs/M0.7_PROTOCOL.md = 3,925 B`），执行离线安装、`pnpm check` 与 `harness/m6/R16/7b2199c/followup-01/verify.mjs`（主仓与独立分离快照均已实测通过）。
2. **S5 分段按钮与选择器升级**：核查 [city-desk.tsx](../../apps/web/src/city-desk.tsx) 与 [city.css](../../apps/web/src/city.css) 中 S5 方案定位（`style`）与 S5/投标报价（`price`）的 `<fieldset data-field>` + `role="group"` + `data-option` + `aria-pressed` 分段按钮组，以及 [surface.mjs](../m6/R15/4d521b0/web-01/surface.mjs) 升级后的双兼容 `field(k, v)` 选择器；验证点击切换、跨语言切换保留草稿与最终命令载荷一致。
3. **预热前 404 回退核心头像与防节点污染（`R16-T4-02`）**：验证拦截 `**/art/portraits/expressions/*bluewhale*` 返回 404 时，`CrewPortrait` 自动回退至 `coreAssets` 内 `./art/portraits/avatars/bluewhale.webp`；全量 404 时干净卸载零残留破图；切选 `qwen` 立即正常渲染，无命令式 `.hidden = true` 跨状态污染。
4. **S5 纯云端自动模式与单槽双人预警（`R16-T4-03`）**：验证 `tea-window` 下选纯云端伙伴（如 `GPT`）自动切换 `cloud` 且 `start-demo` 立即可用，`book-offline` 下报本地化全本地约束；验证 `.metro-estimate` 条件证明文案与 `qwen + mistral` 单槽抢跑 0 产出预警（切换 `qwen + kimi` 2 人槽后预警自动消失）。
5. **S6/S7 表现收口与窄屏单行顶栏（`R16-T4-04` / `R16-T4-05`）**：验证 S6 命中已验证证据路由 `happy` 表情（危机/负余量路由 `flustered`）、S7 表扬回执渲染实际履约伙伴（`Kimi`）与动态合同页头（`50 WP`）、落印动效仅在实时签约时单次触发、`390×844` 中英详情顶栏单行 `57px` 且 108 格布局/对比度（最小 `5.91∶1`）与 36 格 4/12 人布局全过。
6. **X04 离线包与旧引擎隔离**：`coreAssets` 184 文件 `6,194,194 B`（较 `7b2199c` 仅 `+3,230 B` JS/CSS，距 `8 MiB` 硬线余 `2,194,414 B`，维持 `6 MB` 观察项）；`deferredAssets` 178 文件 `11,799,198 B`（新增美术 **`+0 B`**）；两套旧版验证器闭包共 `933,056 B` 全在 `deferred`（对核心贡献 `0 B`）。

[修订证据](../m6/R16/7b2199c/followup-01/summary.md)、[T4 原审查报告](m6-r16-7b2199c-t4.md) 与 [P01 工程对照](../m6/R16/36069f2/integration-01/summary.md)。固定目标检出后从仓库根使用 Node 24 与离线锁定依赖复验：

```text
git diff --check 7b2199c5ca4a9fc018b83656798e89b0208f86d1 5692ff4577363e4355b8d19379b9013b3637220f
git diff --name-only 2c0fc67f590c3b1635e8c5063a5f1d66744504ec 5692ff4577363e4355b8d19379b9013b3637220f -- packages content art apps/dsh apps/sim-cli tools apps/web/public/art
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/finale.test.ts apps/sim-cli/finale-replay.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts packages/oot-content/city-slice.test.ts packages/oot-content/city-transactions.test.ts packages/oot-content/city-vectors.test.ts packages/oot-core/city-contract.test.ts apps/web/city-displays.test.ts --resolveJsonModule --lib ES2022,DOM packages/oot-platform/city-attendance.test.ts apps/sim-cli/city-cli.test.ts apps/sim-cli/cli.test.ts
pnpm --dir apps/web exec tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --resolveJsonModule --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types 'node,vite/client' --jsx react-jsx --jsxImportSource preact --verbatimModuleSyntax --ignoreConfig --lib 'ES2022,DOM,DOM.Iterable' city-web.test.ts
node harness/m6/R16/7b2199c/followup-01/verify.mjs
node harness/m6/R16/7b2199c/followup-01/adversarial.mjs
node harness/m6/R16/7b2199c/followup-01/visual-audit.mjs
node harness/m6/R15/2683cf9/followup-01/adversarial.mjs
node harness/m6/R15/4d521b0/web-01/browser.mjs
node harness/m6/R15/4d521b0/web-01/layout.mjs
node harness/m6/R15/4d521b0/web-01/sizes.mjs
node harness/m6/R15/4d521b0/web-01/migration.mjs
node harness/m6/R15/4d521b0/web-01/upgrade.mjs
node harness/m6/R15/4d521b0/web-01/journal.mjs
node harness/m6/R13/5c2a8e3/migration-02/offline.mjs
node harness/m6/R15/4d521b0/web-01/development.mjs
node harness/m6/R15/4d521b0/web-01/graph.mjs
node harness/m6/R15/4d521b0/web-01/links.mjs
node harness/m6/R16/36069f2/integration-01/p01-controls.mjs
```

本包不代替 `5692ff4` 的独立 T4 定点复核、真人 P01 内部盲测或真机/200% 字号/读屏/正式 VF5/真实 DSH 结论；`G1` 仍维持 `HOLD`。
