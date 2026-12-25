# R16 独立审查修订证据（基线 `7b2199c`，针对来件 `R16-T4-01` 至 `R16-T4-05` 及分段按钮实装）

## 一、修订范围与处置对照

本修订基于 R16 提交 `7b2199c5ca4a9fc018b83656798e89b0208f86d1` 与正式归档的独立 T4 审查报告 [m6-r16-7b2199c-t4.md](../../../../reviews/m6-r16-7b2199c-t4.md)，逐项关闭全部 3 项 P2 与 2 项 P3 问题，并按用户裁决实装 S5 方案定位/报价分段按钮且同步升级共享测试选择器。全过程保持零领域规则改动、零新增美术字节、`packages/**` / `content/**` / `art/**` / `apps/dsh/**` / `apps/sim-cli/**` / `tools/**` 零差异。

| 编号 | 级别 | 修订文件 | 修订内容 | 复验方式 |
|---|---|---|---|---|
| **R16-T4-01** | **P2** | 主工作树 114 份 `i/lf w/mixed` 跟踪文件与本目录 `manifest.json` / `verify.mjs` | 将主工作树全部 114 份残留 `i/lf w/mixed` 跟踪文件（含 `docs/M0.7_PROTOCOL.md`）按索引精确 LF 字节重写，保留 7 份未跟踪原稿不变；全仓达成 `w/crlf = 0`、`w/mixed = 0`（`M0.7_PROTOCOL.md = 3,925 B`），并基于纯 LF 工作树重新生成 `manifest.json` | `git ls-files --eol`（0 CRLF、0 mixed）+ 主工作树与独立分离工作树双跑 [verify.mjs](verify.mjs) PASS |
| **R16-T4-02** | **P2** | `apps/web/src/city-desk.tsx`、`apps/web/city-web.test.ts` | 新增 `crewPortraitChain` 与受控 `SafeImg`：`CrewPortrait` 按 `deferred` 表情 → `core` 默认头像 → `null`（纯文字姓名）链式回退，所有 `<img>` 改用受控失败状态并附 `key={src}`，彻底移除命令式 `e.currentTarget.hidden = true` | `city-web.test.ts` 单测 + [adversarial.mjs](adversarial.mjs) 探针 2（拦截 `expressions/*bluewhale*` 404 时回退 `avatars/bluewhale.webp` 且切换 `qwen` 立即恢复；全量 404 干净卸载且切 `qwen` 正常加载） |
| **R16-T4-03** | **P2** | `apps/web/src/city-desk.tsx`、`apps/web/city-web.test.ts` | ① S5 复用 `defaultMemberMode(actor.modes, localOnly)` 自动初始化与同步 `first`/`second`/`pair` 部署模式，纯云端伙伴（如 `GPT`）投非本地标书直接合法，投全本地标书精确报本地化 `HARD_CONSTRAINT`；② 将 `.metro-estimate` 硬编码证明文案改为条件说明（`>0 WP`），并新增 `preemptedPairMember` 在双人 `actorSlots === 1` 时醒目预警字典序靠后伙伴可能 0 产出且不计入证明 | `city-web.test.ts` 单测 + [adversarial.mjs](adversarial.mjs) 探针 3（`book-offline` 下 `qwen+mistral` 显示 `Qwen` 0 产出预警、`qwen+kimi` 消失、`gpt` 自动 `cloud` 报本地化全本地约束；`tea-window` 下 `gpt` 自动 `cloud` 且 `start-demo` 立即可用） |
| **R16-T4-04** | **P3** | `apps/web/src/city-desk.tsx`、`apps/web/src/city.css`、`apps/web/city-web.test.ts` | ① 新增 `pickFulfilledActor`：S7 准时表扬头像按实际执行合同团队 → 合同流水 → 样机流水 → 兜底顺序选取（`success.json` 显示 `Kimi` 而非 `DeepSeek`）；② 新增 `resolveHearingMood`：S6 依据负现金/不可签/负余量路由 `flustered`、命中已验证证据路由 `happy`、其余 `focused`；③ `.metro-hero` 右上工作量优先读取 `contract.phases`（扩容后显 `50 WP`）；④ 落印动效限定刚完成 `confirm-contract` 的 `data-just-signed="true"`，历史重开不重播 | `city-web.test.ts` 单测 + [adversarial.mjs](adversarial.mjs) 探针 4 + [visual-audit.mjs](visual-audit.mjs) 实拍目检 |
| **R16-T4-05 + 分段按钮** | **P3 + 用户裁决** | `apps/web/src/city-desk.tsx`、`apps/web/src/city.css`、`harness/m6/R15/4d521b0/web-01/surface.mjs`、`docs/M6_CODEX_IMPLEMENTATION_TASKS.md`、`docs/M6_UX_FLOW.md` | ① 将 S5 方案定位（`style`）与 S5/投标报价（`price`）升级为无障碍分段按钮组（`<fieldset data-field>` + `role="group"` + `data-option` + `aria-pressed`，满足 `>=44×44px`、亮暗 `>=5.91∶1` 对比度与键盘双环焦点）；② 同步升级共享测试助手 `surface.mjs` 的 `field(k, v)` 以无缝支持分段按钮与 `<select>`；③ 窄屏 `<=760px` 隐藏 `.metro-slot-tag` 且 `<=440px` 收敛按钮内边距与居中对齐，使 `390×844` 中英详情顶栏稳定单行（`57px`）；④ 对齐文档中分段控件、保留 `.metro-language` 草稿安全切换及 `alpha-app.tsx` `onStamp` 白名单口径 | [adversarial.mjs](adversarial.mjs) 探针 1/4 + `layout.mjs` 108 格（含全部分段按钮，最小对比度 `5.91∶1`、`0` 溢出）+ `sizes.mjs` 36 格 + [visual-audit.mjs](visual-audit.mjs) 10 张实拍目检 |

## 二、全套复验结果

- **`pnpm check`**：79 测试文件 **768/768** 全部通过，`tsc -b`、`eslint`、Web 与 DSH 双端构建均退出 `0`。
- **两组独立严格 `tsc`**：12 份跨包测试（`NodeNext`）与 `apps/web/city-web.test.ts`（`Bundler`）均 `0` 错误。
- **X04 离线包体与旧引擎隔离（[verify.mjs](verify.mjs) + `graph.mjs`）**：
  - `coreAssets`：184 文件 **`6,194,194 B`**（较 `7b2199c` 仅 `+3,230 B` JS/CSS，距 `8 MiB` 硬上限余 **`2,194,414 B`**，维持 `6 MB` 观察项）。
  - `deferredAssets`：178 文件 **`11,799,198 B`**（较 R15/R16 **精确 `+0 B`** 新增美术字节）。
  - 两套旧版验证器闭包共 `933,056 B`，对 `coreAssets` 贡献 **`0 B`**；1,033 步旧轨迹哈希 `be3d03b2...` 与 75 组矩阵 100% 一致。
- **专项对抗探针与跨端视觉实拍**：
  - [adversarial.mjs](adversarial.mjs)：4 组新增对抗探针全绿，0 未捕获页面异常。
  - [visual-audit.mjs](visual-audit.mjs) / [visual-metrics.json](visual-metrics.json) / `shots/`：10 张跨端/亮暗/无图实拍全部目检通过（`overflow = 0`、`brokenImgs = 0`、`390×844` 详情顶栏 `57px` 单行）。
- **全套 R15/R16 回归套件**：
  - `R15/2683cf9/followup-01/adversarial.mjs`（4 组）：PASS
  - `browser.mjs`（4 条离线 Web→CLI 路线 + 503 恢复）：PASS
  - `layout.mjs`（108 格，最小文本对比度 `5.91∶1`，`overflow=0`/`invalid=0`/`miss=0`）：PASS
  - `sizes.mjs`（36 格 4/12 人 + E06 保底）：PASS
  - `migration.mjs`、`upgrade.mjs`、`journal.mjs`、`offline.mjs`、`development.mjs`、`links.mjs`、`p01-controls.mjs`（9 条 CLI `REPLAY_OK`）：全部 PASS。

## 三、未测与 G1 门禁边界声明

本目录为实施侧修订自测证据，**不替代**：
1. 针对新固定提交 SHA 的 **T4 独立只读复核**；
2. **真人 P01 内部盲测**（原话记录、无提示首次理解、自主复玩与主动保存记录）；
3. **G5 专项边界**（真机触控、系统 200% 字号、语音读屏、受控窗口正式 VF5 性能及真实 DSH 宿主安装）。

因此 **`G1` 仍维持 `HOLD`**，待新 SHA 定点复验与真人 P01 盲测补齐后再行正式裁决。
