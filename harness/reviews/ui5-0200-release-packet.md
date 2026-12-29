# UI 5.0 · 0.20.0 本地发行复核包

2026-12-30 · T0 总集成 · 分支 `release/0.20.0-ui5`

[发行说明](../../docs/M7_0200_RELEASE.md) · [发行目标](../m7/0200/release-target.json) · [验收汇总](../m7/0200/delivery/summary.json) · [包内文件复核](../m7/0200/delivery/release-verify.json)

## 提交与任务台账

| 环节 | 固定对象与结果 |
|---|---|
| 起点 | `3f9b6af95b139108dde78948a9491c366ec16d8e`。两份 M6 计划原件与一份 0.19.1 审查稿保持未跟踪 |
| 第一次合流 | `4040e49b` 的父提交为 `3f9b6af9`、内核 `5e7031d6` |
| 第二次合流 | `7839c43c` 的父提交为 `4040e49b`、预合流 `14dd8f61`，已包含前端 `962da165`、美术 `00865f8f`、文案与契约 `f39355dc` |
| 合流树 | `69cec9fa4e14df34414ae674b1e7f5f125e95d0d`，与 `git merge-tree --write-tree 5e7031d6 14dd8f61` 相同，零冲突 |
| 第一候选 | `c51938d0` 因英文静态战报越界被撤下。该提交、失败记录及旧候选目录均保留，不作交付 |
| 最终产品及打包工具 | `714076bb594403ab9cc59423026a47bd8dc91d52`。只在第一候选之上修改静态战报样式、战报检查、真实拖放记录和打包校验。内核、存档、内容及示例字节未变 |
| 发行记录 | 产品提交之后独立归档此文、状态、构建日志、锁定目标和证据，不将自身提交哈希写回产品 |
| 本地保护 | [原件目录摘要](../m7/0200/delivery/protected.json)。四个历史版本依次 1,066、534、947、949 个文件。逐项核对路径、大小、SHA-256 和原修改时间 |

## 确定性与接口

| 项目 | 处置与回归 |
|---|---|
| D-1 | `previewSpatialSynergy` 用 `forecastDraft` 隔离排程。两处资源追加已有显式保护，`scanBookings` 在写入前已对无执行器和投影分支提前退出。测试覆盖带资金的真实委托、重复悬停、占位拒绝和深扫预算，不写调用方账本或消耗随机流 |
| D-2 | 核查 `observeWorkshop`，唯一写入为 `duty.dragonChat`。`appearanceDraft` 已复制 `duty` 与 `wardrobe`。回归以 Sol 触发对话修改，确认旧快照不变。未扩展无关分支的复制 |
| D-3 | `arenaView` 对 `clashFrames` 使用 `copyTree`。改写返回帧的策略字段和嵌套试算后，源状态及重新生成的视图均不受影响 |
| D-4 | `orderedWardrobe` 字典序重建两张角色映射。普通克隆、重演和绕开完整克隆的外观命令都使用相同顺序。测试同时比较原始 JSON 和旧快照 |
| 真实类型 | `registerOfficeDragContext` 接入 `game.session`，有效会话拒绝的目标不退回启发式预览。衣柜、饰品、家具、唱片和擂台使用内核与平台公开类型，UI 5 命令不经双重断言 |
| 拖放 | 比较按下与悬停时的自动档全文。松手只允许新增一条 `campaign/pin` 或保持原样。相同屏幕坐标在不同布局可落到工位外、`work-3` 或 `work-7`。按松手命令分组核对双端唱片摘要，见[实际矩阵](../m7/0200/ui5-chrome-matrix.json) |

[定向回归](../../packages/oot-core/spatial-preview-purity.test.ts) · [伙伴命令](../../apps/sim-cli/m7-staff.test.ts) · [擂台回放](../../apps/sim-cli/src/engine-0200.test.ts) · [Web 契约](../../apps/sim-cli/vf-visual-gravity.test.ts)

## 失败、定位与复验

- 预合流界面仍依赖扩展类型、旧配饰 ID 和 12 格旧图鉴。合流后接入内核类型，校验 `acc_bluelight_glasses` 的真实写盘，图鉴按原有 12 篇加 15 篇新内容验证 27 格和 0/27。素材门禁改为核算实际字节及总预算，保留所有文件和分层断言。
- 第一次扩展矩阵发现窄屏地铁间距、横屏家具首行、窄屏终端唱片入口及拖动命中问题。调整响应式布局和真实入口，使用命中检测与鼠标事件。异步写盘曾使 360×640 探针提前读取旧档，现等候提交并比较完整命令前缀和唯一新增命令。
- 多项重负载并跑时，WebKit 首次验证 `0.19.0/champions-26` 发生 `MIGRATION_TIMEOUT`。保持生产超时 15,000 毫秒，错开重负载后两轮 65 档均通过，最终最慢 11,276 毫秒。低配机或并发占用下仍可能超时，原文件应保留。
- 第一候选的 Chrome 和 Edge 各在 24 组战报中失败 1 组。390×844 英文首领战的 `Watch the right!` 标签框越界 6.34 px，字形越界 0.58 px，320×568 下标签框越界 32.31 px。截图还显示战术名在斜角色带内截行。修订只作用于静态战报，使口号居中、色带随文字高度伸展、矮屏操作区不再压住图注。保留完整文案、字号和严格非负边界断言。
- 原排程的 `week` 在第 427 号命令遇到过期标书，仍按固定轨迹断言原子拒绝。`week-current` 的旧投标窗口在周一前结束。发行示例将一次公开的样机命令移至下一窗口 `city:1:8`，第 140 时段已就绪，第 145 时段截止。[实际出价与重载](../m7/0200/delivery/week-bid.json) 和 [15 档逐步对照](../m7/0200/delivery/release-examples.json) 均用独立参考引擎复核。未改写历史轨迹或调整规则。

[旧候选测量](../m7/0200/delivery/superseded-candidate.json) · [320 修订前](../m7/0200/delivery/screens/rejected-boss-320.jpg) · [320 修订后](../m7/0200/delivery/screens/panel-boss-partners-en-320.jpg) · [390 修订后](../m7/0200/delivery/screens/panel-boss-partners-en-390.jpg) · [844 横屏](../m7/0200/delivery/screens/panel-boss-partners-en-844.jpg)

## 验签数据

- [内核门禁](../m7/0200/delivery/engine-gates.json) 记录 123 文件、1,134 项测试以及定向 51 项。调优前参考轨迹为 1,056 条、48,524 步。调优后固定轨迹为 1,063 条、63,684 步，隔离回放和公开入口分别在 Node、Chromium、WebKit 比较每一步，均为零差异。调优前后各自对照对应版本，两个平衡版本之间不要求同一摘要。
- 三端迁入摘要 `47c82131406f25be77ff816ad142ba65d6a2c4e215f6031126eb85736bcad65a`，续玩摘要 `75f8a550cf1ee11dcd702d9210b60b9ec35e9b0a21058afb0ed1b216ae76eec6`。65 份固定输入均沿用[原始基线](../m7/0200/inheritance.json)和[续玩基线](../m7/0200/continuations.json)。最长输入有 26 位成员、五杯和 1,664 条回执。另重算 19 组调优后实验，交叉核对 23 份平衡归档，并通过 174 条会话分支的导出、恢复与回执比对。
- `art/ui5/**` 共 634 份 WebP、17 份绑定 JSON 与两份目录。逐个比对第 21–25 批来源、哈希、Web 与 DSH 的运行时文件和缓存分层，653/653 均位于 `ON_DEMAND_PACKS`。最大单次预热为 4,449,349 B，候选池的 11,761,215 B 不会同时预热。

| 真实通道 | UI 5.0 | 九视口 × 十套件 | UI 4.0.2 | 旧版迁入 | 正式包实玩 | 标准 / 扩展静态战报 |
|---|---|---|---|---|---|---|
| Chrome 159.0.8154.113 | [10/10](../m7/0200/ui5-chrome.json) | [90/90](../m7/0200/ui5-chrome-matrix.json) | [34/34](../m7/0200/ui402-chrome.json) | [130/130](../m7/0200/delivery/import-ui-chrome.json) | [19/19](../m7/0200/delivery/package-smoke-chrome.json) | [24/24](../m7/0200/delivery/panels-chrome.json) / [156/156](../m7/0200/delivery/panels-matrix-chrome.json) |
| Edge 159.0.4402.78 | [10/10](../m7/0200/ui5-msedge.json) | [90/90](../m7/0200/ui5-msedge-matrix.json) | [34/34](../m7/0200/ui402-msedge.json) | [130/130](../m7/0200/delivery/import-ui-msedge.json) | [19/19](../m7/0200/delivery/package-smoke-msedge.json) | [24/24](../m7/0200/delivery/panels-msedge.json) / [156/156](../m7/0200/delivery/panels-matrix-msedge.json) |

扩展战报在两个通道的正式包和构建目录测量一致，画框最小余量 2.26 px，色带最小余量 1 px。小屏可滚动查看末尾操作。另在 320×568、568×320、844×390 三种触摸视口各跑中英文，滚动后检查两个按钮的矩形和中心命中，再实际轻触保存海报、打开荣誉柜。共导出十二份 1200×675 PNG，同语言在三种视口与双端的文件哈希相同。荣誉柜已载入五项奖杯，操作前后自动档全文相同。详见 [Chrome](../m7/0200/delivery/actions-chrome.json)、[Edge](../m7/0200/delivery/actions-msedge.json)和滚动后的 [320](../m7/0200/delivery/screens/actions-320.jpg)、[568](../m7/0200/delivery/screens/actions-568.jpg)、[844](../m7/0200/delivery/screens/actions-844.jpg) 截图。

各端通过本地启动器和实际文件选择器核对同版示例的全部 76 条委托命令与六个赛场结算。继承和战报验证从正式包的 `web` 目录提供页面。每个旧版源档分别转换到两个空槽，与 Node 文本逐字节比较，另对四例执行手动载入。正常页面请求无 404、控制台错误或 CSP 违规。启动器隔离测试另对清单、启动脚本和示例发送三个预期返回 404 的 HEAD 请求，这些文件不能通过游戏页面访问。

[工作室](../m7/0200/delivery/screens/package-chapter-2.jpg) · [中场战报](../m7/0200/delivery/screens/package-boss-partners.jpg) · [地铁](../m7/0200/delivery/screens/metro-hearing-390.jpg) · [迁移预览](../m7/0200/delivery/screens/import-computer.jpg)

## 从证据提交复核

使用完整本地 Git 对象库、Node.js v24.16.0、pnpm 11.25.0 和锁定依赖。图片检查使用 Python、Pillow、NumPy 与 OpenCV。浏览器探针使用 Playwright 1.62.1，`M7_PLAYWRIGHT` 可指向本机模块，`PLAYWRIGHT_BROWSERS_PATH` 指向配套 Chromium 151.0.7922.34 与 WebKit 26.5 所在目录。安装版 Chrome 和 Edge 另按通道启动。以下命令从工作树根目录执行，报告写入独立复核目录。请逐条确认退出码，不要覆盖封存的参考文件。

~~~powershell
$env:VITEST_MAX_WORKERS = '4'
pnpm check
git diff --check 3f9b6af9..HEAD
node scripts/ui5/art-verify.mjs --dist --check
node scripts/m7/vectors.mjs
node harness/m7/scenarios/metro/fixtures.mjs
node scripts/m7/verify-start.mjs
node scripts/m7/native-samples.mjs
node scripts/m7/verify-inheritance.mjs
node scripts/m7/verify-projections.mjs
node scripts/m7/work-parity.mjs
node scripts/m7/replay-example.mjs all
node scripts/m7/verify-economy.mjs
node scripts/m7/verify-balance.mjs --archived
node scripts/m7/verify-balance.mjs
node scripts/m7/verify-traces.mjs --pre-balance
node scripts/m7/verify-traces.mjs
node scripts/m7/verify-traces.mjs --public
node scripts/m7/verify-performance.mjs
~~~

性能命令复核原始档案和工作量，未将历史耗时当作本轮新测结果。完整迁入测试与长档重放宜错峰执行。`art-verify.mjs` 另以无参数模式运行一次。静态战报可在提交前用 `--dist --matrix` 在构建目录预检。

~~~powershell
$pkg = '../artifacts/0.20.0'
$dir = "$pkg/Out-of-Tokens-0.20.0-web"
$review = '../artifacts/ui5-recheck-' + [guid]::NewGuid().ToString('N')
foreach ($channel in @('chrome','msedge')) {
    $env:M7_CHANNEL = $channel
    $env:M7_OUT = "$review/$channel"
    node scripts/ui5/verify-ui5-browser.mjs
    node scripts/ui5/verify-ui5-browser.mjs --matrix
    node scripts/ui4/verify-ui402-browser.mjs
    node scripts/m7/import-ui.mjs --all $pkg
    node scripts/m7/package-smoke.mjs $pkg
    node scripts/m7/panel-bounds.mjs $pkg
    node scripts/m7/panel-bounds.mjs $pkg --matrix
    node harness/m7/0200/delivery/check-actions.mjs $pkg
}
node scripts/m7/verify-package.mjs $pkg
node scripts/m7/verify-release-examples.mjs $pkg
node harness/m7/0200/delivery/week-check.mjs $dir
node "$dir/start.mjs" --check
& "$dir/start.cmd" --check
node harness/m7/0200/delivery/check-launch.mjs $dir
& ./harness/m7/0200/delivery/zip-dotnet.ps1 -Directory $pkg
node harness/m7/0200/delivery/verify.mjs $pkg
~~~

`zip-dotnet.ps1` 使用 PowerShell 7.7 和 .NET 11 的独立解压流。默认端口 4200 的两项探针均只关闭自己启动的服务。日常游戏不要求安装 PowerShell、.NET 或 Playwright。

## 双包复现

首次封版时，在产品提交上导入该构建的七份浏览器报告，由 `node scripts/m7/package.mjs --lock` 独占创建 `release-target.json`。本次锁定包含实测请求量和浏览器报告哈希。复查已归档提交时直接使用现有锁，不重新采样覆盖。两次独立构建均在同一本地锁定依赖环境执行，不声称不同系统或不同依赖布局也能得到相同 ZIP。

~~~powershell
$checkRoot = '../artifacts/verify-0200-' + [guid]::NewGuid().ToString('N')
pnpm build
node scripts/m7/package.mjs "$checkRoot/preview" preview
node scripts/m7/preview-check.mjs "$checkRoot/preview"
pnpm build
node scripts/m7/package.mjs "$checkRoot/a" release
node scripts/m7/verify-package.mjs "$checkRoot/a"
pnpm build
node scripts/m7/package.mjs "$checkRoot/b" release
node scripts/m7/verify-package.mjs "$checkRoot/b"
node scripts/m7/compare-packages.mjs "$checkRoot/a" "$checkRoot/b" ../artifacts/0.20.0
~~~

六项反例只在新生成的预览包运行。参见[反例结果](../m7/0200/delivery/preview-negatives.txt)、[两次独立打包比对](../m7/0200/delivery/byte-compare.json)、[含最终包的三方比对](../m7/0200/delivery/byte-compare-final.json)与[独立 ZIP 解压](../m7/0200/delivery/zip-dotnet.json)。

## 验证边界

浏览器使用全新隔离配置和合成进度。没有读取真人浏览器存档，没有推送、部署、外部发布或新增授权。桌面通道的尺寸与触摸输入由 Playwright 仿真。未验证实体移动设备、Safari 实机、真人盲测、长期驻留或外部独立审查。首轮过载超时说明长档导入对主机负载敏感。平衡观察项沿用[内核评审记录](core-0200-balance-packet.md)，本轮不调整经济或结算参数。
