# R53 · 0.17.0 固定快照与交付复核

2026-12-27。T0 提供审查输入和本机复算，独立结论由 R53a 与 R53b 另行出具。本页不代签 T4 或批准外部发布。

- M6 基线 04748e11a746e3f818912776523521e9f3eba378
- R50–R52 结果齐备的审查目标 e2ae60e8f5d31b08ffe21200a99d95d3c50e6fc1
- 冻结 Web 产品 56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12，证据登记 2c1af1a548e85861dd5286be166af8ed6850472b
- D088 追加复验工具 bfdcc760efb5905677b207a93efb49228dfd0b83，单独登记 95191a95b3726d27433e4d91a61eb8f44e22a33d
- [目标树、改动范围和全部命令](../m6/R53/e2ae60e/record-01/manifest.json) · [逐文件改动表](../m6/R53/e2ae60e/record-01/numstat.tsv.gz) · [项目约定](../../docs/REVIEW_PROTOCOL.md) · [验收矩阵](../../docs/M6_ACCEPTANCE.md) · [原产品依据](../../docs/GDD-v0.1.md)

基线至目标共 217 个提交，2,032 个文件变动，含 1,903 份 harness 文件。产品冻结后在应用、包、内容、脚本与根依赖范围只改 3 份模拟工具源文件和 2 份对应测试。追加工具冻结后同一范围无变化。两次冻结中的 Web、DSH、领域、内容、持久化、平台六套产物清单一致。独立干净构建可能有类型声明排序差异，原冻结仍要求逐字节一致。[复核边界](m6-declarations-26bebc4-packet.md)。

## 先前通过的范围

|关口和审查目标|输入与期望|实际和证据|责任与复验条件|
|---|---|---|---|
|G0 · c9075f7|旧版基准、版本、预算、规则契约|[规划放行](m6-g0-c9075f7-packet.md)与[独审](m6-r01-8f6f6d7-t4.md)，后续 D065 处理竞标分流|T0。变更旧契约时复核 R00/R01|
|G1 · 2a11c61|两家客户、两家同行的真实 CLI 与 Web 闭环，普通单继续可用|[首次可玩](m6-g1-2a11c61-packet.md)与[R16](m6-r16-5692ff4-t4.md)通过。A01–A12 的适用切片、迁移与核心离线有原记录|T1/T2。进城、存档谱系或版本变化时重验|
|G2 · b34593e|6 家客户、4 家同行，街区和名册可达，同源来单|[城市生态](m6-g2-b34593e-packet.md)、[领域](m6-r20fix-91ab3f4-t4.md)、[界面](m6-r21-491684f-t4.md)。名册、焦点及文案补验后通过|T1/T2/T3。信息隔离、容量或资源变更时重验 E01–E03|
|G3 · be40265b|三种投入、谈判、履约、拒绝和违约，账本与队伍互斥|[7afac76 领域](m6-r30fix-7afac76-t4.md)、[cb1e516 界面](m6-r31fix-cb1e516-t4.md)复验通过。已受理的保存完成后再刷新|T1/T2。承诺、阶段或计费变化时重验 E04 和 A03–A12|
|G4 · ac9d81c|忽略与休息、协作、有限复用、周报和普通单过章|[生活和成长](m6-g4-ac9d81c.md)通过。A02/A04/A09–A12 及 E05–E06 有迁移、重载、分支与反例|T1/T2。伙伴、进度和库存变化时重验|

## G5 输入和实测边界

除 B01 独立工具外，下表均指产品 56eec4a。所有命令复算在同一审查目标下进行，日志保留在 R53 本次目录。工程用例中的导入、失败重试、CAS 并发和激活由隔离测试档执行。无用户存档或真实 Profile 入库。

|范围|输入和判据|实测与原始证据|责任与复验条件|
|---|---|---|---|
|A01–A12、E01–E06|上列阶段回归及本机 Node 24.16.0 全检|[104 文件 959 项通过](../m6/R53/e2ae60e/record-01/logs/r53-snapshot-check.txt)。含种子保护、核心、内容、CLI、浏览器组件和临时宿主，完成类型、lint 和双端构建|T0–T3。规则或跨包改动须重核版本、回放与经济|
|U01–U03、X04|安装量 ≤8 MiB，离线可达、更新隔离、界面和焦点|[安装与 9 个视口](../m6/R51/56eec4a/x04-01/summary.md)含 180 项布局与 56 项对比度，升级、冷离线、迁移、切标签、预热中断和重试通过。核心 5,689,805 B，延后 11,799,174 B|T2。桌面与模拟通过，真机、系统 200% 字号 HOLD|
|B01 · 56eec4a / bfdcc76|五场景九策略，至少 1,000 个真实共同起点|[两批结论](m6-b01-bfdcc76-packet.md)。首轮 997 个不足。独立复验 1,098 个达到要求，实际破产 24 局均在进城前。保留全部未到达和落标|T3。不得重开。追踪现金流、接力低频、未决和连续落标尾部|
|X01|首轮 1,000 条不同种子同命令，逐端完全相同|[Node、Chrome、WebKit](m6-x01-56eec4a-packet.md)各 1,480,368 条命令，191,774 个窗口，0 差异。[已封存命令核对](../m6/R53/e2ae60e/record-01/logs/r53-x01.txt)含 3 条自然回退|T1/T2。真移动浏览器同组逐条对照仍 HOLD|
|X02|结槽 p50 ≤2 ms、p95 ≤5 ms，保存 p95 ≤1,000 ms，主线程单段 ≤50 ms|[测量](../m6/R51/56eec4a/x02-01/summary.md)与[逐组复算](../m6/R53/e2ae60e/record-01/logs/r53-x02.txt)通过。各组最高分别为 0.845、2.036、395.7、5.8 ms|T1/T2。单线程千局 338.112 秒超 60 秒诊断线，不作硬线通过记录|
|X03|Windows Chrome，系统减少动效开。预构建前台 4/12 人，双基线每项退化 ≤10%，另驻留 600 秒以上|[正式记录](m6-vf5-56eec4a-packet.md)。36 组通过，最大 +7.04%。候选驻留 605 秒通过。[原批次](../m6/R53/e2ae60e/record-01/logs/r53-vf5.txt)的 c68541d 驻留无效，原 Long pass 仍为 false。D087 授权一次[额外基线](../m6/R53/e2ae60e/record-01/logs/r53-control.txt)通过|T2。系统开关未变。候选动态、两个旧版静态。未减弱动效对照 HOLD|
|X05|Web 与外壳文件一致，临时 Host 断连与冲突可处理|[366 份文件与临时契约](../m6/R51/56eec4a/x05-01/summary.md)通过。独立 Web 为 office-2-city-v5.1，DSH 仍是 office-2|T2。真实 DSH、认证、宿主保存性能 HOLD，交付不含 DSH|
|P01 / P02|用户按 D082 豁免真人参与|[工程项及豁免范围](m6-r52-56eec4a-packet.md)。两组均为 0 人，无理解、乐趣或复玩结论|T0。另获真人授权和真实数据后才可评估|
|本地交付|压缩包、展开目录、生产文件一致，启动自检|[打包、示例和离线](m6-delivery-56eec4a-packet.md)与[逐字节核对](../m6/R53/e2ae60e/record-01/logs/r53-zip.txt)。532 份文件，366 份 Web 文件与本机构建匹配|T0。任一文件变化均需重算及交付验收|

## 复核命令

从仓库根运行。只读复算使用既有数据。X01 最后一项指向本机大体积命令原件，省略该参数仅核仓库样本和三端全部签名。VF5 原件复核需要先前的三版预构建。没有安排新样本。ZIP 脚本在本记录提交中提供，依赖已交付目录、PowerShell 7 和 Windows。

    git diff --check 04748e1 e2ae60e
    git diff --stat 04748e1 e2ae60e
    git diff 56eec4a e2ae60e -- apps packages scripts content package.json pnpm-lock.yaml
    $env:VITEST_MAX_WORKERS='4'
    pnpm check
    node harness/m6/qualification/replay-audit.mjs harness/m6/R51/56eec4a/x01-01/replay harness/m6/R50/56eec4a/formal-01 ../artifacts/m6-017-x01-node
    node harness/m6/R51/56eec4a/x02-01/verify.mjs
    node harness/m6/qualification/vf5-recalc.mjs harness/m6/R51/56eec4a/vf5-build-01 harness/m6/R51/56eec4a/vf5-322b641cb35068ea311a
    node harness/m6/R51/56eec4a/vf5-exception-01/recheck.mjs verify 827cb6d39a0204005e45010a9356c8cf8b7664547869777950e2f7ccf2d7a41a
    & './harness/m6/R53/e2ae60e/record-01/verify-web.ps1'

[只读 ZIP 检查](../m6/R53/e2ae60e/record-01/verify-web.ps1)对照冻结摘要、文件名、展开目录、包内清单、Web 输出及启动器。复查性能须保留首批无效基线和 D087 单独结果，不能将两组混合。
