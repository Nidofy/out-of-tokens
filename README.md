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

## 当前版本概览（Engine `0.16.0` · Web 公开试玩冲刺基线）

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
  - Service Worker 采用 **首屏核心包预缓存（`< 6 MB`）+ 中后期资产后台预热与按需缓存**，并在版本激活时自动淘汰过期缓存；已退役旧版纸娃娃与 Stage B 资产统一归档于 `art/legacy-archive/`，不进入生产发布包。
  - `oot-persistence` 已分离 **`rulesHash`（模拟规则哈希）** 与纯叙事/翻译文案：润色文案或修错别字不影响玩家已有存档确定性回放；跨引擎/跨规则大版本升级支持通过 **`snapshotHash` 校验的跨版本进度继承导入**。

## 命令行模拟与平衡工具

- `pnpm sim:play`：启动 CLI 交互控制台（`help`、`status`、`accept`、`assign`、`advance`、`choose`、`deliver`、`save`、`load`）。
- `pnpm sim:replay saves/manual.json`：校验存档确定性回放哈希。
- `pnpm sim:batch 100 60 1 harness/training`：批量运行多策略 × 多种子自动模拟，输出 CSV/JSON 报表、资金曲线与诊断回放。

## GitHub Pages 公开试玩部署

仓库在 `.github/workflows/pages.yml` 已配置 GitHub Actions 自动构建部署：推送至 `codex/m1-foundation`（或在 Actions 页面手动触发 *Deploy game to GitHub Pages*）即构建 `apps/web/dist` 并发布至 GitHub Pages（通常为 `https://nidofy.github.io/out-of-tokens/`）。

浏览器存档保存在当前源的 IndexedDB 中。更换设备或清理浏览器数据前，可在游戏内「存档与备份」面板导出 JSON 备份文件。当前公开试玩版正在做 `M05-03` 经营平衡和 Web 性能验证。第 0–1 章外部盲测延期，不影响推进。详见[当前状态](docs/STATUS.md)。
