# 0.20.1 发行与 UI 5.0.1 实机复核

本机 Windows · 分支 `release/0.20.1-ui5-closure` · [用户指南](../../docs/M7_0201_RELEASE.md) · [经营复核](core-0201-balance-packet.md) · [验收汇总](../m7/0201/delivery/summary.json)

基线 `release/0.20.0-ui5` 指向 `6416ed35832a8fb3308d5df3271ce3994954f570`，产品父提交 `714076bb594403ab9cc59423026a47bd8dc91d52`。本次产品和打包工具固定在 `39dbef58c7330eb5a5500a9c9efddaab6d845d51`，随后单独提交发行证据，避免清单内自引用。仅在本地取 Git 对象、使用已有依赖和合成数据，未推送、上传或部署。两端均为已安装的浏览器通道，使用独立临时配置和鼠标、键盘、触控模拟。无实体手机测试或外部评审结论。

## 封版与边界

| 检查 | 本次结果 |
|---|---|
| 工程 | [pnpm check](../m7/0201/delivery/pnpm-check.txt) 以 4 个 worker 完成，123 文件、1,135 测试通过。提交前差异空白检查通过。 |
| 离线与美术 | [Web 与 DSH 文件比对](../m7/0201/delivery/art.txt)，653/653 项 UI 5 资产全在按需包，可见纯黑像素为 0。 |
| 三端 | Node、Chromium、WebKit 各 1,064 条轨迹、64,150 步，逐步状态哈希差异 0。每端 69 份导入与续玩。 |
| 经营 | 两套城市样本达标，320 个轮换起点 36/36 对反转，伙伴 26/26。单线程千局默认调度独立复测 23.834 秒，指定性能核时 28.161 秒。 |
| 示例 | [15 份原生命令存档](../m7/0201/delivery/release-examples.json)，4,385 步含 6 次中场结算，与固定参考逐步核对，状态与事件差异均为 0。 |
| 启动 | [两条启动路径](../m7/0201/delivery/live-default.json) 分别通过清单检查，真实绑定 127.0.0.1 的 4200 端口，首页、离线清单、SW、UI 目录各 200 且摘要一致。测试用 --no-open 避免启动个人浏览器。 |
| 输出 | ZIP 41,039,925 B，Web 文件 1,424 个，解包 1,602 项。[A/B 比对](../m7/0201/delivery/byte-compare.json) 和 [与最终目录再比](../m7/0201/delivery/byte-compare-final.json) 均逐文件、逐字节相同，另以 [.NET 解压](../m7/0201/delivery/zip-dotnet.json) 复核。 |
| 保护 | [逐文件清单](../m7/0201/delivery/protected.json.gz) 和 [复核结果](../m7/0201/delivery/protected.json) 覆盖五个发行目录、0200 全部证据和三份原件。路径、大小、SHA-256 和纳秒修改时间的差异数均为 0。 |

[正式 ZIP](../../../artifacts/0.20.1/Out-of-Tokens-0.20.1-web.zip) 的 SHA-256 为 `6a6a6c215c1f11c7d7d15ee7076e635a29ce3439b46d3ae84ce934550c1acd02`。缓存键 `oot-alpha-9e1de7ee1dff`，Web 总摘要 `c46196cc65386a046ff477ee887b8a05cf0e45fa5381d711cc4e2cb6d85545c8`。

CORE 为 5,980,071 B，低于 6,200,000 B。WARM_DEFERRED 为 11,761,215 B，是所有可能被选中的预热资源总和。largestWarm 为 4,449,349 B，是单次实际允许的最大组合，按它核对 4,500,000 B 上限。UI 5.0.1 的 653 项资源合计 12,023,863 B，均在 ON_DEMAND_PACKS，不计入核心或预热候选池。完整离线下载的资源量为 46,707,707 B。

## 实机路径与操作

| 要找的功能 | 进入方式和可见条件 |
|---|---|
| 三格漫画 | 打开「伙伴」，选中已有专属剧情的角色，在档案点「专属演出」。全解锁示例测试了 GPT 的龙娘与星结演出。 |
| 桌面小物铭文 | 在工坊找到伙伴工位。把指针停在桌面小物上或用键盘聚焦小物，查看铭牌和语录。 |
| 黑胶点唱机 | 点顶部黑胶图标，窄屏可在终端打开「黑胶点唱机」。选曲随存档保留。 |
| 时代家具 | 打开「终端 → 布置办公室」。工具栏可选自动、车库原木、胡桃黄铜、AGI 全息。自动模式在第 2 章和第 4 章换代。 |
| 海报导出 | 在擂台三格战报下方点「战报海报」。交付回执可选「保存海报」，手账纪念页可选「导出纪念海报」。 |

| 本机通道 | UI 5 标准 | 9 视口 × 10 项 | UI 4.0.2 | 正式包导入 / 载入 / 推进 | 冒烟与重载 | 静态界限 |
|---|---|---|---|---|---|---|
| Chrome 159.0.8154.113 | [10/10](../m7/0201/ui5-chrome.json) | [90/90](../m7/0201/ui5-chrome-matrix.json) | [34/34](../m7/0201/ui402-chrome.json) | [138 / 14 / 10](../m7/0201/delivery/import-ui-chrome.json) | [19/19](../m7/0201/delivery/package-smoke-chrome.json) | [156/156](../m7/0201/delivery/panels-matrix-chrome.json) |
| Edge 159.0.4402.78 | [10/10](../m7/0201/ui5-msedge.json) | [90/90](../m7/0201/ui5-msedge-matrix.json) | [34/34](../m7/0201/ui402-msedge.json) | [138 / 14 / 10](../m7/0201/delivery/import-ui-msedge.json) | [19/19](../m7/0201/delivery/package-smoke-msedge.json) | [156/156](../m7/0201/delivery/panels-matrix-msedge.json) |

九组视口为 320×568、360×640、390×844、560×800、568×320、667×375、768×1024、844×390、1280×720。每端另查静态标准组 24 个场景。扩展 156 组含 624 个标签和 312 处色带文本，均无越界。三种窄屏各用中英文触控验证海报导出和荣誉柜，导出 1200×675，回查存档未变。正常页面没有 HTTP 404、Console 或 Page Error、CSP 违规。单独探测 manifest.json、start.mjs、examples/graduation.json 三个不在 Web 清单内的路径时，预期返回 404，单列在冒烟记录 endpoints 中。每端的离线实测覆盖新档及第 4 章，并在正式包下载全部 1,422 个缓存条目后断开网络，重新载入同一存档。

## 复核项

- **P2-1**　从真实研发前缀进入模型页签，点选待研的版本，按钮必须有且只有一个。560 ms 触屏长按前后自动档相同。按下 Enter 后两次重复事件保持只写 1 条 unlock 命令，扣 10 RP、600 元，仍是 V3。松键后再按才写 switch，标题「进阶版本觉醒 · DeepSeek R1」不含内部 ID。
- **P2-2**　[空间预览](../m7/0201/delivery/screens/spatial.jpg) 使用第 3、4 工位的 Qwen 与 GLM 在途任务、双人工位和开启风扇的液冷机架。金弧 +6%，两条冰弧 +5%、耗电 −10%，逐项比对内核预览，拖到空白处放手后自动档原文完全相同。正常落座用例按实际落点比对命令和哈希。
- **H-1**　每端 69 份源档各导入两个不同空槽，共 138 次。逐一比对转换字节和原自动槽。14 份实点载入，显式轮询 IndexedDB 的同一只读事务，等自动槽文本与手动槽完全相同。10 份覆盖九代，各点两次推进，核对时段、原命令前缀、迁移基底、各步哈希和未改动的手动槽。其中 0.19.0 与 0.19.1 各 12,216 步，0.20.0 为 12,219 步。三份长档都核对 26 人、五杯、1,664 条回执、五名学院装和龙娘礼装，0.20.0 还核对配饰、唱片和家具时代。长档载入在图书馆，先完成两步核对，再经地图回工坊检查 [手机后墙五杯](../m7/0201/delivery/screens/champions.jpg)。三份长档在全量序列中均分配到 390×844，另在两端各重跑 14 个样本的专项序列，覆盖 [桌面地点栏](../m7/0201/delivery/screens/desktop-champions.jpg) 和手机终端两种地图路径，单独核对结果，不重复计数。另验 0.20.0 全衣橱路线。三端内核覆盖全部 69 份的后续选择或推进和再读档，包含终局及待决定状态。
- **P3-1、P3-3**　全解锁夹具由 1,380 条真实命令生成。在 GPT 和学院角色 Qwen 身上逐项穿戴 [10 个服装系列与 16 件配饰](../m7/0201/delivery/screens/all-looks.jpg)，并实点 [三格漫画](../m7/0201/delivery/screens/manga.jpg)。工位缓存区分家具类型、当前时代和图录就绪态，延迟回调核对图层键。断网缺图时保留旧纹理或程序化图形，不把兜底计作新图。实测 studio、[agi](../m7/0201/delivery/screens/agi-1280.jpg) 和三种前景资源，检查 [小物名称与语录](../m7/0201/delivery/screens/trinket.jpg)。
- **竖屏与开屏**　[320×568](../m7/0201/delivery/screens/fitting-320.jpg) 和 [390×844](../m7/0201/delivery/screens/fitting-390.jpg) 均可直接试穿。竖屏最小实测可视立绘 130.625 px，五种竖屏各 180/180 子页签命中。360 与 390 px 四钮等高单行。开屏对比度按实际文字色和渐变各色点、半透明文字板叠纯白的最不利亮度计算，下限 8.79∶1。实时擂台仅一个场地、一条跳过路径。跳过及自然播放完成后各验证三格，减动效直接展示静态详单。
- **P2-3、P3-2**　九策略违约率由 44.80% 降至 13.24%，空标 442 → 17。三策略违约率 43.57% → 20.93%。每 112 时段平均曝光分别为 2.1586 和 2.0851。九策略第 2 章平均只有 1.6910 次，达标依据是总窗口。白天单派的 9,012 次完整回款仍全部来自 Mistral。

| 版本 | 策略 / 窗 | 每窗曝光 | 零曝光窗 | 硬违约 / 已结公开标 | 第 2 章硬违约 | 空标 |
|---|---:|---:|---:|---:|---:|---:|
| 0.19.1 | 3 / 576 | 0.1146 | 90.45%（521） | 6.99%（64/916） | 7.89%（24/304） | 0 |
| 0.19.1 | 9 / 1,728 | 0.1094 | 90.39%（1562） | 7.17%（169/2,357） | 7.31%（58/793） | 0 |
| 0.20.0 | 3 / 576 | 2.3455 | 9.55%（55） | 43.57%（1,132/2,598） | 51.41%（438/852） | 181 |
| 0.20.0 | 9 / 1,728 | 2.1800 | 10.19%（176） | 44.80%（3,044/6,794） | 50.77%（1,121/2,208） | 442 |
| 0.20.1 | 3 / 576 | 2.0851 | 11.46%（66） | 20.93%（557/2,661） | 22.03%（187/849） | 5 |
| 0.20.1 | 9 / 1,728 | 2.1586 | 11.23%（194） | 13.24%（949/7,170） | 11.82%（268/2,268） | 17 |

| 版本 | 对照起点 | warm 独占第一 | warm 对 cash 胜 / 负 / 平 | 对 cash 胜率 |
|---|---:|---:|---:|---:|
| 0.19.1 | 固定 20 | 0.00%（0） | 0 / 20 / 0 | 0.00% |
| 0.20.0 | 固定 20 | 0.00%（0） | 0 / 20 / 0 | 0.00% |
| 0.20.0 | 轮换 320 | 0.94%（3） | 12 / 308 / 0 | 3.75% |
| 0.20.1 | 固定 20 | 0.00%（0） | 0 / 20 / 0 | 0.00% |
| 0.20.1 | 轮换 320 | 0.94%（3） | 14 / 306 / 0 | 4.38% |

胜率按严格获胜数除以全部起点数计算。固定组沿用两条毕业前缀，轮换组每个起点独立配对。0.19.1 只复算固定组和城市窗，未以其他版本代填轮换结果。

[三端回放](../m7/0201/trace-tuned-candidate.json) 使用固定的 packages Git 树 `1f447cdcea5a1d9def6791ab5e2a57092bab7093`。Node 24.16.0、Chromium 151.0.7922.34、WebKit 26.5 各比对 1,064 条轨迹、64,150 步，逐步状态差异均为 0，总摘要为 `08a0532dbc5c7ea14851ede636cc64a01c142d716f6ccc79f9e230880dca14f7`。旧 week 序列第 427 步命中 STALE_TENDER，保留该负例。发行用的周一档另验第 140 时段对 145 时段截止的 7 号标提交成功且可重载。

[九代继承](../m7/0201/inheritance.json) 各端 69 份，检查源摘要、占用槽拒绝、原自动槽不变、转换后正文、[继续游戏和再读档](../m7/0201/continuations.json)。0.16.0 和 0.16.4 按基础战役映射 2 继承，净资产结算后重新生成委托、排期、事件和随机序列。0.17.1 至 0.18.5 按映射 3 保留源状态副本，按各代规则适配现役版本、伙伴和城市。0.19.0、0.19.1、0.20.0 使用原生映射 4。三份冠军档继承后分别为 6,337,241、6,337,241、6,985,786 字节，每份保留 1,664 条回执。WebKit 最慢一次准备为 18.907 秒，超过普通档的 15 秒时限，适用万步长档的 60 秒限制。

[单线程千局](../m7/0201/throughput-final.json) 在 Windows、Intel Core Ultra 9 285H 上首次通过时限定性能核，墙钟 28.161 秒，计算 28.144 秒。全部构建和浏览器验收结束后，用默认调度独立复跑，墙钟 23.834 秒，计算 23.825 秒。逐个运行 721001–722000 的 cash 自然开局 60 天，计入决策、结算、记账和首尾哈希。总计 832,603 条命令、240,000 个时段、29 次危机、0 次破产。八轮终态摘要均为 `ea9efcdbd7a71285200c2b05d0d9efd82e0a5d3c90d2fd5ccaaf974fcd80d488`。两种调度均有完整通过记录。并行负载下曾超过 30 秒，计时复测建议单独运行。未修改系统电源方案。短样本不参与门禁。

| 进程条件 | 千局墙钟 |
|---|---:|
| 默认调度 [首轮](../m7/0201/throughput-run1.json) 和 [复测](../m7/0201/throughput-run2.json) | 36.365、43.879 秒 |
| [逻辑核 0–5](../m7/0201/throughput-cpu63.json)，AboveNormal | 35.633 秒 |
| [调整 V8 堆并关 Maglev](../m7/0201/throughput-heap.json) | 39.049 秒 |
| [宿主直接运行](../m7/0201/throughput-native.json) | 37.332 秒 |
| [本机性能核 0、1、10–13](../m7/0201/throughput-cpu15363.json)，AboveNormal | 28.161 秒 |
| [产品提交后默认调度复测](../m7/0201/delivery/throughput-direct.json)，同时在打包 | 33.301 秒 |
| [默认调度独立复验](../m7/0201/delivery/throughput-isolated.json)，不指定亲和性或优先级 | 23.834 秒 |

默认复测运行 `node scripts/m7/throughput.mjs postcommit 1000 721001 --scratch`。另可用下列 PowerShell 命令复现实验中的指定性能核条件。亲和掩码只适用于本机 CPU 编号，模拟顺序和线程数不变。其他机器可用普通命令记录自身的默认调度结果。

```powershell
$p=Start-Process -WindowStyle Hidden -FilePath (Get-Command node.exe).Source -ArgumentList 'scripts/m7/throughput.mjs','local-p','1000','721001','--scratch' -WorkingDirectory (Get-Location).Path -PassThru
$p.ProcessorAffinity=[IntPtr]15363
$p.PriorityClass='AboveNormal'
$p.WaitForExit()
if ($p.ExitCode) {throw 'throughput failed'}
Get-Content harness/m7/0201/artifacts/throughput-local-p.json
```

## 发现过的问题

[失败与复测摘录](../m7/0201/delivery/retests.json) 保留最初的本机回环限制、用例超时、版本断言错误和两份已撤下候选的浏览器记录。首次工程检查与版本变动重叠，CLI 与网页样本的基线一度不同。随后固定缓存离线运行，回环测试仅访问本机。

研发用的第 4 章夹具已经解锁目标，旧条件分支可能跳过测试，现从真实命令中截取解锁前状态。移动端展开衣橱后独立滚动衣物，悬浮提示抢先接收 Esc 时先移开指针并确认焦点在谈判窗口，再发送一个 Esc。旧档 UI 早期读档会抢在自动槽事务提交前返回，改为逐槽读取并核对实际持久化。长档回工坊还要关闭自动出现的剧情弹窗。首次双端对候选 `a56cb458` 实测，0.19.0 在 390 px 屏上通过了两步续玩，随后脚本点击窄屏隐藏的地点栏超时。该候选已撤下。新脚本走「工作室终端 → 园区地图 → 工坊」，桌面仍点地点栏，两种路径都必须实际访问工坊并挂载全部奖杯。第二个候选 `cb7256a8` 在双端首场造桥结算挂载奖杯时触发 Pixi 绘图节点添加子对象的警告。已撤下该版本，将奖杯板和杯子作为同一容器的兄弟节点，竖屏按可用墙面重新摆放，并把导入时的浏览器警告纳入失败条件。320×568 在试穿期间暂时收起伙伴头像栏，让服装按钮和实时立绘同时可见。重新锁定打包工具并对完整流程复验。生产校验在重负载下曾触发 15 秒超时，万步长档已单独设限。5,350 步季节档也曾在并发负载下超时，保留普通档时限，最终时长见 [逐档计时](../m7/0201/inheritance-timing.json)。工程检查曾因仅允许 8 个源图的旧断言失败，已补第九项与映射。高负载并跑期间 DSH 和 CLI 的 5 秒测试出现超时，分开运行后按原时限复核。

## 本地复现

使用 Node 24、pnpm 11.25 和本机缓存。浏览器脚本通过 M7_PLAYWRIGHT 找到现有 Playwright，PLAYWRIGHT_BROWSERS_PATH 指向本机已安装的 Chromium、WebKit。Chrome 和 Edge 使用本机通道。先从仓库根目录运行工程检查，再运行耗时模拟，避免和时限敏感的检查争用 CPU。涉及预览破坏性反例的脚本只接受额外生成的 preview 副本。

```powershell
$env:COREPACK_ENABLE_NETWORK='0'
$env:npm_config_offline='true'
$env:VITEST_MAX_WORKERS='4'
pnpm check
git diff --check
node scripts/ui5/art-verify.mjs --dist --check
node scripts/m7/verify-traces.mjs
node scripts/m7/verify-inheritance.mjs
node scripts/m7/verify-closure.mjs
node scripts/m7/verify-start.mjs
foreach ($channel in 'chrome','msedge') {
  $env:M7_CHANNEL=$channel
  $env:M7_OUT="harness/m7/0201/artifacts/retest-$channel"
  node scripts/ui5/verify-ui5-browser.mjs
  node scripts/ui5/verify-ui5-browser.mjs --matrix
  node scripts/ui4/verify-ui402-browser.mjs
  node scripts/m7/import-ui.mjs --all ../artifacts/0.20.1
  node scripts/m7/package-smoke.mjs ../artifacts/0.20.1
  node scripts/m7/panel-bounds.mjs ../artifacts/0.20.1
  node scripts/m7/panel-bounds.mjs ../artifacts/0.20.1 --matrix
  node harness/m7/0201/delivery/check-actions.mjs ../artifacts/0.20.1
  $env:M7_OUT="harness/m7/0201/artifacts/probe-$channel"
  node scripts/m7/import-ui.mjs --probe ../artifacts/0.20.1
}
node scripts/m7/verify-release-examples.mjs ../artifacts/0.20.1
node harness/m7/0201/delivery/verify.mjs ../artifacts/0.20.1
```

封版时在产品提交上运行一次 `node scripts/m7/package.mjs --lock`，记录七份浏览器报告、资源和合成档摘要。复现时使用已归档的锁。下列命令写入新目录，重复执行需换新目录，已有发行目录只读。

```powershell
$a='harness/m7/0201/artifacts/retest-A'
$b='harness/m7/0201/artifacts/retest-B'
pnpm --filter oot-web build
node scripts/m7/package.mjs $a release
pnpm --filter oot-web build
node scripts/m7/package.mjs $b release
node scripts/m7/compare-packages.mjs $a $b ../artifacts/0.20.1
node scripts/m7/protect-release.mjs
```

历史目录的时间戳与未跟踪原件校验只适用于保留最初五个历史目录及本机三份文档的工作区。独立克隆可仅使用 `verify-package.mjs` 和 `compare-packages.mjs` 复核正式 ZIP。
