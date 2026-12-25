# R15 独立审查 HOLD 修订证据（基线 2683cf9，针对 2c0fc67 来件 R15-T4-01 至 R15-T4-06）

## 一、修订范围与处置对照

本修订基于 R15 视觉修补提交 `2683cf940d055fe73f657304ed08d727df5b3755`，逐项关闭独立 T4 审查对 `2c0fc67` 提出的全部 6 项问题（1 项 P1、3 项 P2、2 项 P3），零领域规则改动、零美术新增字节。

| 编号 | 级别 | 修订文件 | 修订内容 | 复验方式 |
|---|---|---|---|---|
| **R15-T4-01** | **P1** | `apps/web/src/legacy-transfer.ts`、`apps/web/src/use-game.ts` | 新增 `shouldReleaseHeldAuto(held, source, auto, sourceHash)`；`held` 态下仅当 `source` 与受保护 `auto` 内容哈希一致时才允许解除 `held`，载入从 `backup-*` 迁移出的手动槽继续维持 `keepHeld=true`，绝不覆写未导出的 `auto` 原档 | `city-web.test.ts` 单测 + `adversarial.mjs` 探针 1（`auto`=0.16.4 + `backup-1`=0.16.0 → 迁移并载入 `backup-1` 后立即及连推 6 天 24 槽，`auto` 原文哈希不变且保持 `held`） |
| **R15-T4-02** | **P2** | `apps/web/src/city-desk.tsx` | 新增 `showOnTimeThanks`；仅当 `publicHistory` 记录该标 `delivery==='on-time'`（或未入表且 `receipt.slot<=contract.deadline`）时渲染 `.metro-thanks` 表扬信，迟交结案改显中性签收文案 | `city-web.test.ts` 单测 + `adversarial.mjs` 探针 3（`book-offline` 截止槽 154、槽 155 达标交付：显 `+2` 信任、`.metro-thanks` 计数 0、无“按时收到/Right on time”） |
| **R15-T4-03** | **P2** | `apps/web/src/experience-ui-copy.ts`、`apps/web/src/city-desk.tsx`、`apps/web/src/commission-workbench.tsx` | `actionErrors` 补全 `HARD_CONSTRAINT`、`DEMO_CLOSED`、`STALE_ROUND`、`OFFER_EXPIRED`、`FALLBACK_*` 等键并导出 `hasReasonCopy`；`cityTitle` 兜底调用 `resolveReasonCopy` 消除 `NO_WORKSTATION`/`NO_MEETING_SEAT` 原始码；`defaultMemberMode` 避免纯云端角色在全本地合同下初始化为空下拉框 | `city-web.test.ts` 单测 + `adversarial.mjs` 探针 4（0 工位筹备、0 会议席听证、招募 `GPT` 打开 `book-offline` 均无原始大写错误码且 `GPT 模式` 正常为 `cloud`） |
| **R15-T4-04** | **P2** | `apps/web/src/dialog.tsx`、`apps/web/src/presentation-events.ts`、`apps/web/src/alpha-app.tsx` | `saveSlotRows(records, busy, held)` 在 `held` 态禁用 `auto`/`backup-*` 直接“载入”按钮并给出“先验证旧档”指引；`nextFeedback` 与 `.saves-dialog` 放行显式 `{surface:'saves'}` 级错误提示，不再静默吞掉 | `city-web.test.ts` 单测 + `adversarial.mjs` 探针 2（`held` 态下 `auto`/`backup-1` 载入按钮禁用；点击旧 `manual-2` 载入弹出可见不兼容提示） |
| **R15-T4-05** | **P3** | 仓库换行配置与本目录 `manifest.json` / `verify.mjs` | 将主工作树全部 771 份 `i/lf w/crlf` 跟踪文件归一化为 LF（与 `.gitattributes` 一致）并设仓内 `core.autocrlf=false`、`core.eol=lf`，剩余 CRLF 跟踪文件 0；基于 LF 工作树生成本目录 `manifest.json` 并通过 `verify.mjs` | `git ls-files --eol` 0 份 CRLF + `node harness/m6/R15/2683cf9/followup-01/verify.mjs` PASS |
| **R15-T4-06** | **P3** | `apps/web/src/city-desk.tsx`、`city.css`、`commission-log.tsx`、`studio-hub.tsx`、`hud-bar.tsx`、`stage-hub.tsx`、`alpha-app.tsx` | ① `written` 书面维持豁免 `canSignNow===false` 禁用；② 听证与签约期页头改显自动书面回复槽/签约截止槽；③ 正向回执（`selected`/`signed`/`fulfilled`）不再把“下次可改进”置顶（折入得分 `<details>`）；④ `CityDesk` 顶栏新增待验收逾期内联告警条与“先去验收”入口（保留单次推进契约兼容 `browser.mjs`）；⑤ `commission-log` 保底卡暂停态展示 `offer.reason` 且 `StudioHub` 第 3 章卡片展示 `nextFallbackCheckSlot`；⑥ `HudBar`/`StageHubShell` 接 `cityAttention` 角标 | `adversarial.mjs` 探针 3/4 + `browser.mjs` + `layout.mjs`（108 格）+ `sizes.mjs`（36 格）全通过 |

## 二、复验结果

- `pnpm check`：79 测试文件 **767/767** 通过，`tsc -b`、`eslint`、Web/DSH 构建全部退出 0。
- 两组独立严格 `tsc`（12 份跨包测试 + `apps/web/city-web.test.ts`）：0 错误。
- 对抗探针 `harness/m6/R15/2683cf9/followup-01/adversarial.mjs`：4 组全部 PASS，0 未捕获页面异常。
- 全套 R15 回归脚本（`browser.mjs`、`migration.mjs`、`layout.mjs` 108 格、`sizes.mjs` 36 格+E06、`journal.mjs`、`upgrade.mjs`、`offline.mjs`、`development.mjs`、`graph.mjs`、`links.mjs`）：全部退出 0。
- `verify.mjs`：基于 LF 工作树核验 `manifest.json`、75 组对照与 1,033 步轨迹全部 PASS；旧验证器对 `coreAssets` 贡献仍为 **0 B**，`coreAssets <= 8 MiB`。
- 注：本轮为 T2/T0 自测修订证据，不替代 T4 独立复审，G1 仍待 R16 集成、真人 P01 与 T4 独审后再行判定。
