# Out of Tokens（算力告急）

AI-Village 世界观的 Q 版 AI 工作室轻策略经营模拟游戏（纯 TypeScript 确定性核心 + Preact / PixiJS v8 前端 + Web Worker 异步存档与评估层）。设计基准见 `docs/GDD-v0.1.md`，当前开发状态见 `docs/STATUS.md`，开发规范见 `AGENTS.md`。

## 环境要求与快速启动

需要 **Node 24.16.0** 与 **pnpm 11.25.0**（仅安装 Corepack 时请先执行 `corepack enable`）：

```bash
pnpm install --frozen-lockfile
pnpm check        # 运行类型检查、ESLint、全量测试套件与 Web/DSH 双端构建
pnpm dev:web      # 启动本机浏览器开发预览 (http://127.0.0.1:5173)
pnpm preview:web  # 预览生产离线构建包 (http://127.0.0.1:4173)
```

若需重跑全部美术批次的 Python 母版双导出字节级复算（GitHub Actions CI 默认自动开启），可运行：

```bash
pnpm test:art-repro
```

## 算力城 · 引擎 `0.17.1`

独立 Web 和 CLI 的完整战役使用 `office-2-city-v5.1`。第 2 章开放算力城。可以接普通委托继续经营，也能在三片街区收集线索、制作样机、报价和参加听证。六家客户会记录履约情况，四家同行会按项目负荷参与市场。可获得老客户直签、救火和分包机会。工作室群聊、可复用模板和每周回顾会记录真实行动。

- 从新局开始可用上方 Web 命令或 `pnpm sim:city play --profile full --seed 41`。
- 本地独立包需要 Node 24。完整解压后在 Windows 双击 `start.cmd`，或运行 `node start.mjs`，打开 <http://127.0.0.1:4179/>。首次体验请用独立的浏览器配置，已有进度先导出备份。
- 从右上角进入「存档与备份」，用「导入文件」选包内 `examples/chapter-2.json`（普通经营）、`examples/chapter-4.json`（完整城市，含后期进度）或 `examples/first-tender.json`（合成练习）。等到「已保存」再刷新。按 M 打开园区，选择「算力城」。
- 仓库内也可手动导入[第 2 章测试档](harness/m6/scenarios/metro/start.json)。这是一份合成场景，仅用于体验和验证。另有[四条可重放路线](harness/m6/scenarios/README.md)。
- 原版 0.16.0、0.16.4 的完整战役档需进入「存档与备份」验证，再转入空手动槽。请先导出原件。0.17.0 与早期开发版不直接兼容。
- 在已通过全检的项目中运行 `node scripts/city/package.mjs ../artifacts/city-preview preview` 可生成预检 ZIP。输出必须是新目录。封板包使用 `frozen`，会核对候选提交、Web 逐文件摘要、规则和内容。见[玩家说明](scripts/city/README.txt)。
- [0.17.1 质量收口补丁说明](docs/M6_0171_RELEASE.md)记录本轮审查修复、回归验证与本地包校验值；[0.17.0 里程碑封板说明](docs/M6_0170_RELEASE.md)保留 M6 正式封板基线。DSH 仍使用原战役，真实宿主未验。

## 原战役基础（0.16.0 公开试玩冲刺基线）

- **完整五章战役与无尽挑战**：覆盖第 0–4 章工作室演进（车库 → 孵化器 → 独立办公室 → 园区 → AGI 实验室）、5 种通关结局、异世界远征、合同竞标与每周轮换无尽挑战。
- **12 位伙伴与鲜活生态（Living Studio 3.0 / 3.1）**：
  - 12 位角色 × 20 个模型版本（开源本地部署 / 闭源云端 API 双轨经济）、21 项软件研发与 4 类硬件升级；
  - 110 个双语委托模板、64 张双语事件卡、60 段重写双语个人羁绊、12 组搭档默契茶会、6 款心意礼物、每日茶歇与 20 组 0 槽消耗群聊；
  - 渐进式 7 节点新手引导、跨时段推进只读事实预览、3 套可编辑派单草案与 18 组双语成果回执。
- **全面升级的视觉与声效表现（Art-Batch 1–15B）**：
  - 全员 12 人 MapleChibi 五姿态动态骨骼、A* 寻路、HFSM 社交巡游与 18 枚情绪/道具粒子；
  - 8 类分层手绘交互家具与工作室/食堂/图书馆 8 件可点击彩蛋摆件；
  - 12 人双档赛璐璐立绘（日常基础态 / 高阶觉醒态）、高清圆章头像、36 张对话微表情差分、手绘街区地图与高清结局 CG；
  - 原生 Web Audio 程序化纸木拟音、12 人声纹与三场景昼夜氛围底噪（零音频资源体积）。
- **分级离线缓存与存档兼容保护**：
  - Service Worker 采用 首屏核心包预缓存、中后期资产后台预热与按需缓存（现行核心包硬上限为 8 MiB），并在版本激活时自动淘汰过期缓存；已退役旧版纸娃娃与 Stage B 资产统一归档于 `art/legacy-archive/`，不进入生产发布包。
  - `oot-persistence` 已分离 **`rulesHash`（模拟规则哈希）** 与纯叙事/翻译文案：润色文案或修错别字不影响玩家已有存档确定性回放；跨引擎/跨规则大版本升级支持通过 **`snapshotHash` 校验的跨版本进度继承导入**。

## 命令行模拟与平衡工具

- `pnpm sim:play`：启动 CLI 交互控制台（`help`、`status`、`accept`、`assign`、`advance`、`choose`、`deliver`、`save`、`load`）。
- `pnpm sim:replay saves/manual.json`：校验存档确定性回放哈希。
- `pnpm sim:batch 100 60 1 harness/training`：批量运行多策略 × 多种子自动模拟，输出 CSV/JSON 报表、资金曲线与诊断回放。

## GitHub Pages 公开试玩部署

仓库在 `.github/workflows/pages.yml` 已配置 GitHub Actions 自动构建部署：推送至 `codex/m1-foundation`（或在 Actions 页面手动触发 *Deploy game to GitHub Pages*）即构建 `apps/web/dist` 并发布至 GitHub Pages（通常为 `https://nidofy.github.io/out-of-tokens/`）。

浏览器存档保存在当前源的 IndexedDB 中。更换设备或清理浏览器数据前，可在游戏内「存档与备份」面板导出 JSON 备份文件。版本交付和公开部署分别记录。详见[当前状态](docs/STATUS.md)。
