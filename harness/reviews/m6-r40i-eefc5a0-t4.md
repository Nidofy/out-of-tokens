# R40i 领域与平台独立复验 · PASS

授权子代理 t4_r16 独立只读复验。基线 e7e941153d5b3093f7919330311ad3ec30c8fc5b，目标 eefc5a02af895304827166216382b6d89f66778b。上一轮 P2 与 P3 均闭环，未发现新增 P0/P1。[日志和探针](../m6/R40i/eefc5a0/t4-01/)按同名归档，主线程只换算目录。

- weekly.ts 第 48–54、71、83 行。末周千问署名，金额 106240 分。上周、下周、零产出和其他项目记录不产生该项目故事。
- preview.ts 第 238–242 行与 experience-contract.ts 第 109–110 行。ASSET_EMPTY、ASSET_MISMATCH、ASSET_ALREADY_USED 的公开预览、约束、条款及实际拒绝一致，无状态变更。
- life.ts 第 42 行与 legacy-export.ts 第 10 行。五条 v5 与 v5.1 轨迹剔除内容版本后等值，双端 20 次跨读拒绝，5 次失败导入保留会话。0.16.0、0.16.4 胜负共 4 例在第 126 槽显式转换。restoreBrowser 在 Node 调用。
- 8 文件 81 项全部通过，6 个原始探针均通过。首次 boundaries 漏计千问现场答辩，退出 1。修正预期另存 boundaries2。首次安装未找到 Corepack 缓存，改用本机缓存离线复用 168 包。

复现时用 Node 24.16.0，在目标树 pnpm install --offline --frozen-lockfile 并 pnpm build，在 dist-review/e7e9411 另建对应旧版构建。在根目录执行以下命令。

    node node_modules/vitest/vitest.mjs run packages/oot-content/city-life.test.ts packages/oot-content/city-assets.test.ts packages/oot-content/city-week.test.ts apps/sim-cli/city-routes.test.ts apps/sim-cli/city-cli.test.ts apps/sim-cli/city-isolation.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts
    foreach ($name in 'multi2','stock','grant5','lead','early','crisis') { node "harness/m6/R40f/e7e9411/t4-01/$name.mjs" }
    node harness/m6/R40i/eefc5a0/t4-01/isolation.mjs
    node harness/m6/R40i/eefc5a0/t4-01/boundaries2.mjs

独立 Web、真人、正式种子或 G5 均不在此轮范围。
