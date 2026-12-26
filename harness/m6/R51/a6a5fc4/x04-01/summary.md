# X04 · 安装、离线与界面

目标 a6a5fc4940432bf698eab095f43bd3afed2d399e，缓存 oot-alpha-c427e5359599。生产目录共 366 份文件。独立快照中逐路径逐字节比对通过，见[构建表](../vf5-build-01/current.json)与[离线清单](offline-assets.json)。

## 安装量

离线清单的 186 个核心路径合计 5,689,689 B，较 3f9dd43 的 5,941,975 B 少 252,286 B。低于 6 MB 观察值 310,311 B，距 8 MiB 硬线还有 2,698,919 B。延后 178 项，11,799,174 B。复用了已有美术，未新增下载资产。

[模块依赖与闭包](seal-x04-graph.txt)分别列出计算派工、编码、风味、主入口、共享依赖、独立迁移模块及两代旧验证代码。两个旧引擎贡献核心 0 B。当前模块图对重复的城市数据估计为 0 B。渲染前重叠估算不可加入字节总数。

## 按场景核验

|场景|证据和观察|
|---|---|
|升级、手动激活、跨标签|[两代实包](seal-x04.txt)覆盖冷启动、初装断网、两轮听证和签约。另在一次性副本截断预热，见[中断记录](seal-x04-interrupted.txt)及[检查脚本](warm-cut.mjs)。后者的 visible 是点击后的 :focus-visible 伪类，键盘逐项另测。|
|轮换与断网|[三代隔离](seal-x04-three.txt)、[旧档断网和联网补取](seal-x04-retry.txt)、[迁移确认、取消与槽位轮换](seal-x04-migration.txt)。|
|派工与编码|[Chrome](seal-x04-workers-chrome.txt)、[WebKit](seal-x04-workers-webkit.txt)、[切换到合成后继版](seal-x04-update.txt)、[移除派单入口时自动补算](seal-x04-fallback.txt)。|
|导入与原件|[文件失效与重试](seal-x04-files.txt)。仅一次性模拟档。|
|竞标题材和回放|[桌面逐命令](seal-x04-steps.txt)与[WebKit 逐命令](seal-x04-webkit.txt)核对履约、失标、拒绝和违约。这 4 个工程场景独立于 X01。|
|地图和条款|[地图、名册](seal-x04-directory.txt)、[谈判](seal-x04-negotiation.txt)、[竞标界面](seal-x04-browser.txt)。|
|周报和复用|[生活](seal-x04-life.txt)、[模板](seal-x04-kits.txt)。|
|可访问性|[焦点](seal-x04-focus.txt)、[布局](seal-x04-layout.txt)、[目标和回退](seal-x04-sizes.txt)、[渲染像素](contrast/summary.json)。|

## 视口与样本

两个布局脚本共检查 180 个界面状态。其中 390×844 有 20 项，560×800 有 20 项，619×800 有 20 项，620×800 有 20 项，680×900 有 20 项，844×390 有 20 项，1280×720 有 20 项，1920×1080 有 20 项，2560×1080 有 20 项。记录中的横向溢出、无效目标及未命中均为零。渲染检查涉及 16 个页面、56 项样本，阈值和实测值逐项见表。模拟视口和改字体夹具不能代替真机与系统 200% 设置。

画面存于 [目录](directory/manifest.json)、[谈判](negotiation/manifest.json)、[生活](life/manifest.json)和[模板](kits/manifest.json)的同层压缩包。每个文件按相对路径映射到 base64 原字节，可按对应清单复核。

## 固定候选复验

    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist
    node harness/m6/R15/4d521b0/web-01/graph.mjs
    node harness/m6/qualification/migration.mjs
    node harness/m6/qualification/legacy-retry.mjs
    node harness/m6/qualification/three-versions.mjs
    node harness/m6/qualification/file-import.mjs
    node harness/m6/qualification/module-workers.mjs chrome
    node harness/m6/qualification/module-workers.mjs webkit
    node harness/m6/qualification/module-workers.mjs chrome --missing-advice
    node harness/m6/qualification/module-workers.mjs chrome ../artifacts/next-version
    node harness/m6/qualification/pixels.mjs ../artifacts/fresh-pixels
    node harness/m6/scenarios/browser.mjs
    node harness/m6/scenarios/browser.mjs webkit
    node harness/m6/scenarios/metro/kits.mjs
    node harness/m6/scenarios/metro/life.mjs
    node harness/m6/scenarios/metro/layout.mjs
    node harness/m6/scenarios/metro/negotiation.mjs
    node harness/m6/scenarios/metro/directory.mjs
    node harness/m6/scenarios/metro/sizes.mjs
    node harness/m6/scenarios/metro/browser.mjs
    node harness/m6/scenarios/metro/focus.mjs

命令在项目根目录运行。UI 脚本请为 METRO_SHOTS 提供独立可写目录。本文为独立 Web 候选的安装与桌面验证，不签真移动设备。
