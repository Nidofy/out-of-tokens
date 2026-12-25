# R16 零字节美术与视觉收口、集成与 P01 工程对照证据（基线 36069f2）

## 一、本轮交付范围（零领域规则改动、零新增美术字节）

1. **T2 零字节既有美术复用与紧凑顶栏收口**（仅限 `apps/web/src/` 及展示测试，不改动任何核心/内容/持久化/平台规则或美术文件）：
   - **S4/S5 机构圆章与同行徽章**：复用已入库的 `client-book-zhou.webp`、`client-tea-lin.webp`、`rival-budget.webp`、`rival-boutique.webp`，挂载至机构名册列表、待办标书、详情页头及回执获选方行，并在 `/art/**` 返回 404 时通过 `onError` 自动隐藏、保持 100% 文本等价降级。
   - **S5/S6 36 情绪差分与搭档头像**：`CrewPortrait` 按状态路由 `focused` / `flustered`（筹备缺资源/约束冲突、样机停工、危机听证）/ `happy`（准时交付表扬回执）；S6 听证页补全搭档（`lead`）头像。
   - **S7 火漆印章与正向回执**：`signed` / `fulfilled` 印章复用 `stamp-seal-crest.webp` 搭配浅米章心与朱砂印文，新增遵守 `[data-motion=still]` 与 `prefers-reduced-motion` 的 `180ms` 落印反馈，正式签约时触发单次 `stamp` 盖章音效（遵守静音与防重放）；准时交付表扬信配松绿边条高亮卡片，迟交保持中性签收文案。
   - **紧凑双层顶栏与矢量图标**：压缩 `.dialog-head` / `.metro-bar` / `.metro-hero` 纵向高度，在 `.metro-bar` 接入 `periodText` 人类可读时段（如“第32天 · 晚上 槽 126”）与迷你资源条（现金 / 本地容量 / 云端余额），全页引入 `icons.tsx` 矢量图标并保留 `.metro-language` 契约与 `>=44×44px` 热区。
   - **次级视觉收口**：`LegacyPanel` 审核标题可读化（保留内部版本号副注）；`ui2.css` 修复 `.ui2-map-pin small` 历史 `11px → 12px`（VF-04），并增加深色模式下园区地图底图轻度压暗与深色路牌卡片适配。

2. **T0 R16 集成、P01 工程对照与视觉实拍**（见 [p01-controls.json](p01-controls.json)、[visual-metrics.json](visual-metrics.json) 与 `shots/*.png`）：

| 用例 | 实测结果 | 证据路径 | 结论 |
|---|---|---|---|
| **P01-1 两单初始四人路径** | `book-offline`：初始四人零招募（图书馆与 Qwen 共学 +2RP → 训练 `recall 6→7` → `qwen` 本地技术样机 1000‰ + 接受范围）**80 vs 79 获选**，由 `qwen + bluewhale` 交付 **`fulfilled`**；`tea-window`：`qwen + bluewhale` 体验 1000‰ + 免费书面维持 **69 vs 64 获选**并交付 **`fulfilled`** | [p01-controls.mjs](p01-controls.mjs) / [p01-controls.json](p01-controls.json) | **PASS（工程对照）** |
| **P01-2 两单专长阵容路径** | `book-offline`（`kimi` 本地技术 1000‰，**80 vs 79**）与 `tea-window`（`kimi` 云端体验 1000‰，**66 vs 64**）均获选并 **`fulfilled`** | [p01-controls.json](p01-controls.json) | **PASS（工程对照）** |
| **P01-3 同阵容单决策翻转** | `book-offline` 同前缀同 `kimi` 阵容：`technical @ 1000‰` 胜（80），仅改定位 `local @ 1000‰` 负（76），仅改报价 `900‰` 负（76）；`tea-window` 同前缀同 `kimi` 阵容：`experience @ 1000‰` 胜（66），仅改报价 `1100‰` 负（61），仅改定位 `technical @ 1000‰` 负（61） | [p01-controls.json](p01-controls.json) | **PASS（工程对照）** |
| **P01-4 Kimi 单人 vs Kimi+Qwen vs 初始双人对照** | `kimi` 单人（80 分，56 U，2 槽，0 空挂）；`kimi+qwen`（81 分，40.6+15.4 U，1 槽，0 空挂，获双人可信度加成）；`qwen+llama`（75 分，13.58+24.24 U，1 槽，0 空挂，质量稀释）；`qwen+mistral`（69 分，`mistral` 24 U / `qwen` **0 U 空挂**，诚实记录高速单槽抢跑现象） | [p01-controls.json](p01-controls.json) | **PASS（含诚实反例）** |
| **P01-5 落标归因与 CLI 同局重放** | 全部 4 条落标轨迹均输出 6 项分值、`winner` 对比与 `actionableKeys`；全部 9 条 P01 轨迹经 `apps/sim-cli/dist/city.js replay --profile full` 逐条 `REPLAY_OK` | [p01-controls.json](p01-controls.json) | **PASS** |
| **U01–U03 视觉与无图实拍（16 张）** | 覆盖 S4/S5/S6/S7、明暗双主题、中英双语、`1280×720`/`844×390`/`390×844`、有图/无图 404 及深色园区地图：全图 `overflow=0`、有图徽章与火漆 100% 加载、无图 404 100% 隐藏降级、路牌字号 `>=12px`；并目检修正名册展开行双 `＋` 号瑕疵 | [visual-audit.mjs](visual-audit.mjs) / [visual-metrics.json](visual-metrics.json) / `shots/` | **PASS** |
| **全套自动化与包体门禁（X04）** | `pnpm check`（79 文件 **768/768**）、两组严格 `tsc`、`adversarial.mjs`、`browser.mjs`、`layout.mjs`（108 格，最小对比度 5.91∶1）、`sizes.mjs`（36 格+E06）、`migration.mjs`、`journal.mjs`、`upgrade.mjs`、`offline.mjs`、`development.mjs`、`graph.mjs`、`links.mjs`、`verify.mjs` 全部通过；`deferred` 美术字节较 R15 修订 **+0 B**，旧验证器入核心 **0 B**，`coreAssets <= 8 MiB` | [verify.mjs](verify.mjs) / [manifest.json](manifest.json) | **PASS** |

## 二、未测与 G1 放行边界声明（严格诚实标注）

以下范围**尚未完成**，本轮不代替其结论，**G1 裁决仍维持待审**：
1. **真人 P01 内部盲测**：本目录 `p01-controls.mjs` 仅为工程对照与自动化验证，**不能替代真人试玩原话、首次理解与自主复玩记录**。
2. **T4 独立只读复审**：本轮全部测试由主线程/实施侧自测完成，尚需 T4 对固定新 SHA 在独立只读快照中复验 R15 修订（含 `R15-T4-01`~`06`）与 R16 集成。
3. **G5 专项边界**：真机触控、系统 200% 字号、语音读屏、渐变/叠色对比度全量、受控窗口正式 VF5 性能及真实 DSH 宿主安装均不在本轮签收范围内。
