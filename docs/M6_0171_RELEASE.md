# 算力城 · Out of Tokens 0.17.1 质量与体验收口补丁

2026-12-27　**`0.17.1` 质量与体验收口补丁完成本地工程验证与实机浏览器复验。**

本补丁针对 M6（`0.17.0`）独立全量代码与实机审查中发现的 P1 / P2 / P3 问题进行集中修复，同时完整保留 `0.17.0` 正式封板基线（`56eec4ad`、`artifacts/0.17.0/`、`harness/m6/frozen-candidate.json`、`harness/m6/replication-candidate.json` 与 `harness/m6/R50/*`、`harness/m6/openings/*` 均未改动）。

## 交付身份

| 项目 | 值 |
|---|---|
| 交付范围 | 本地 Web 质量收口包（未推送、未部署到远端） |
| 产品提交 | `7886b12255f4ebd5a2592a7a4562ee3449560fa8` |
| 引擎 / 内容 | `0.17.1` / `office-2-city-v5.1` |
| 缓存键 | `oot-alpha-b33f73776f7e` |
| 核心 / 延后体积 | `5,696,726 B`（5.43 MiB ≤ 8 MiB 硬线） / `11,799,174 B` |
| Web 摘要（`webHash`） | `0c5c4da6937a9cb4d745876e1926e177d4cb7b43c74c36a8367ff9a9443d6db2` |
| 本地包路径 | `../artifacts/0.17.1/Out-of-Tokens-0.17.1-web-preview.zip`（与展开目录） |
| ZIP 体积与条目 | `15,781,141 B`，展开 532 份文件（366 份 Web 文件校验 0 差异） |
| ZIP SHA-256 | `38c07c1ff3abf27d0abde881ed0b7e76408f9970d0788f3759d1cc1ec015ec45` |

## 本轮修复清单

### P1 修复（6 项全部关闭）

1. **CI / GitHub Pages 浅克隆导致构建失败（`M6-REV-01`）**：`.github/workflows/ci.yml` 与 `.github/workflows/pages.yml` 的 `actions/checkout@v4` 补齐 `fetch-depth: 0`，确保 `compileLegacy` 始终可读取 `0.16.0` 与 `0.16.4` 历史提交。
2. **周边界延迟直签 100% 过期且永久消耗来源资格（`M6-REV-02`）**：`packages/oot-core/src/city/client-state.ts` 改为仅在实际发出直签邀请（`issue()`）时置位 `source.directIssued = true`；队列中按 `sourceId` 去重，并将延迟直签有效期设为 `slot + 56`，被本周救火/分包占槽后可于下周正常补发且仍严格单次消费。
3. **嵌套弹窗关闭丢失焦点与 `openMetro` 返回失效触发器（`M6-REV-03`）**：`apps/web/src/dialog.tsx` 抽出并修正 `restoreDialogFocus()`，仅在新替代弹窗已持焦点时跳过恢复，关闭嵌套弹窗后优先恢复父弹窗触发器或回落至顶层打开弹窗标题；`apps/web/src/alpha-app.tsx` 的 `openMetro()` 改用 `commissionReturnFocus()`，避免指向已关闭且 `inert` 的委托面板内部按钮。
4. **Service Worker 根路径 `/` 在线未命中缓存与 `?vcr4Retry` 绕过缓存/跨代桥接（`M6-REV-04`）**：`apps/web/build/offline-worker.js` 对作用域根路径导航优先命中已缓存 `index.html`，对 `?vcr4Retry=N` 在查询当前缓存与 `oot-previous-*` 跨代桥接前剥离重试参数，并在后台延后预热时要求 `r.status === 200` 防止缓存 206 片段。
5. **`BrowserSaves.list()` 跨 9 个独立 IDB 事务非原子读（`M6-REV-05`）**：`packages/oot-platform/src/storage.ts` 改为单 `readonly` 事务一次读取全部 9 个槽位，消除自动档轮换与 `ProtectOriginal` 检查之间的跨事务撕裂窗口。
6. **DSH 弹窗在检查点失败时困死用户且断连提示不可见（`M6-REV-06`）**：`apps/dsh/src/client.ts` 在 `checkpoint()` 失败后展示二次「强制关闭（未保存更改可能丢失）」按钮，并在断连点击启动时可见打开状态提示面板。

### P2 修复与规格澄清（12 项）

- **情报报告过期保留已核实约束（`M6-REV-08`）**：对齐 `M6_BALANCE_PROTOCOL.md §1`（“倾向有效到 `min(观察后 4 槽, 截标)`，已核实约束随标有效”）。`packages/oot-platform/src/experience-projection.ts` 与 `apps/web/src/city-desk.tsx` 在 4 槽后隐藏倾向标签与预算区间，但保留已核实约束、风险说明与 `tech-dd` 能力证明直至截标槽。
- **全本地城市合同推荐算法预过滤（`M6-REV-09`）**：`packages/oot-platform/src/suggestions.ts` 对 `cityTerms.localOnly` 合同预先过滤 `cloud` 模式，并在未研发 `mcp` 时跳过 `tool` 岗位，避免浪费 256 案评估预算。
- **`.metro-report` 样式冲突修复（`M6-REV-10`）**：`apps/web/src/city.css` 将周报折叠样式收窄至 `details.metro-report`，恢复尽调情报卡片 `<aside class="metro-report">` 的鼠尾草绿底色与左边框强调。
- **`CityDesk` 草稿清理与错误提示收口（`M6-REV-11` / `M6-REV-12`）**：命令提交成功后立即清理 `drafts[tenderId]`，关闭/切园区确认仅检查仍在活动中的标书草稿；在 `apps/web/src/experience-ui-copy.ts` 补齐 21 个城市错误码双语映射，城市命令失败时在 `CityDesk` 局部精确显示原因并清理全局 toast。
- **`CommissionWorkbench` 全本地模式与草稿生命周期（`M6-REV-13`）**：推荐载入与「沿用上次队伍」尊重 `localOnly`（双模伙伴自动切本地、纯云伙伴跳过）；移出 `setTeam` updater 内的 `onSaveDraft` 副作用；关闭委托枢纽、派遣或拒绝时同步清理 `draftTeams`。
- **移动端 `CommissionLog`（`<= 679px`）返回列表与验收跳转同步（`M6-REV-14`）**：`apps/web/src/commission-log.tsx` 随 `selected` 同步 `detail` 与 `category`；`apps/web/src/alpha-app.tsx` 监听 `matchMedia('(max-width:679px)')` 动态响应视口变化。
- **保存编码 Worker 容错补齐（`M6-REV-15`）**：`apps/web/src/save-encoder-host.ts` 补齐 `onmessageerror`、出错即 `terminate()`、`postMessage` 异常回退主线程编码与 `disposed` 防护。
- **`requestLoad` 重入防护与 `ProtectOriginal` 文案泛化（`M6-REV-16`）**：`apps/web/src/use-game.ts` 为 `requestLoad` 与保护确认回调加锁并将 `SyntaxError` 映射为 `BAD_JSON`；`apps/web/src/legacy-panel.tsx` 根据源档版本动态生成导出按钮与文件名（保留 `0.16` 精确措辞）。
- **`office-scene` 暂停寻路保护与后台标签页休眠（`M6-REV-17`）**：`apps/web/src/office-scene.ts` 在弹窗暂停时不再清空角色 A* 路径，并监听 `visibilitychange` 在页面不可见时停止 PixiJS ticker。
- **本地启动器安全头、驱动器根目录路径与退出码（`M6-REV-18`）**：`scripts/city/start.mjs` 增加 Node >= 24 检查、修复 Windows 驱动器根目录双反斜杠判定、支持 `--port` 参数，并添加 `X-Frame-Options: DENY` 与 `Content-Security-Policy`（含 `connect-src 'self' data: blob:` 兼容 PixiJS v8 探测）；`scripts/city/package.mjs` 在 `start.cmd` 的 `pause` 前保存真实退出码。
- **规格对齐说明（`M6-REV-07`）**：核对既有测试 `packages/oot-content/city-phases.test.ts` 与 `packages/oot-content/city-market.test.ts` 后确认，4 WP 等局部接力单（`rescue`/`subcontract`）刻意设为 `major: false`（防止用极小接力单绕过第 3 章重大合作目标，而完成两单分包可解锁 `major: true` 的完整直签），代码维持不变并在本说明中明确记录。

### P3 视觉与体验抛光

- 修复 Chromium 下 `<select>` 双下拉箭头（`▼ ⌄`），补齐 `-webkit-appearance: none; appearance: none;` 与 `select::picker-icon { display: none; }`；
- 归档标书列表显示发布槽位（如 `老街书社 · 槽 89` / `槽 145`），区分同名过期标书；
- `data-kit-grade` 精准定位未满足的研发项、专长证明或原始质量条件（如「未研发 RAG 知识库」）；
- `CityDesk` 确认放弃/关闭按钮采用高对比危险按钮层级；
- 修复英文单复数（`1 person-slot`、`1 slot left`、`1 phase delivered`、`Minimum 1 person`）、设置页英文页脚 `AI Village Chibi Art`、移除 `apps/web/index.html` 重复 `theme-color`、`StageHubShell` Tab 循环纳入 `<summary>`、`updates.ts` 处理 `redundant` Worker、`LeadMessage` 失败重置挂起焦点、`intelligence.ts` 校验研发归属、`rival-economy.ts` 公开低价连贯过滤、`preview.ts` 补齐 `building`/`STALE_ROUND` 处理、`activity-preview.ts` 补齐 `VERSION_MISMATCH`、`migration-v2.ts` 初始化 `challengeWeek`/`endlessAt`。

## 验证与兼容性

- **全量工程检查**：`VITEST_MAX_WORKERS=4 pnpm check` 全部通过（`tsc -b`、`seeds` 登记校验、`eslint` 0 错误 0 警告、**104 个测试文件 / 966 项测试全绿**、Web 与 DSH 双端生产构建通过、`git diff --check` 0 问题）。
- **基础战役确定性向量**：新增 [vectors-0.17.1.json](../harness/m6/scenarios/vectors-0.17.1.json)，在 `apps/sim-cli/city-trajectory.test.ts` 与 `apps/sim-cli/fixtures/assert-natural.ts` 中同时保持对 `0.16.0`、`0.16.4`、`0.17.0-dev.r10`、`0.17.0` 与 `0.17.1` 五代投影的逐命令一致性校验。
- **本地包完整性**：`node start.mjs --check` 通过（`0.17.1 office-2-city-v5.1 366 files verified`），ZIP 532 条目逐字节 SHA-256 核对 0 差异。
- **实机浏览器复验**：在独立本机端口完成 `chapter-4.json`、`first-tender.json`（完整 S5 → S6 → S7 → 委托工作台）、移动端 `390×844` 返回列表、懒加载弹窗与根路径重载验证；最终包实测 **0 控制台错误、0 CSP 违规、0 失败请求（31/31 HTTP 200）**。
- **存档兼容性**：
  - `0.17.1` 存档与 `examples/*.json`、`harness/m6/scenarios/metro/*.json` 可直接载入与回放；
  - 原版 `0.16.0` / `0.16.4` 完整战役存档继续支持通过「存档与备份 → 跨版本继承导入」在隔离 Worker 中重演验证并迁移至空手动槽；
  - `0.17.0` 与早期开发版存档因引擎版本严格校验将被拒绝（`INCOMPATIBLE_SAVE`），不直接兼容。
  - 真机触控、系统 200% 字号、真实 DSH 宿主适配与真人 P01/P02 试玩仍保持原有未测范围边界。
