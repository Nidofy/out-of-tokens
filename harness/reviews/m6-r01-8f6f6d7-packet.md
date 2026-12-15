# M6 R01 · 修订后的独立定点复核包

**唯一复审目标 `8f6f6d7df73c112dd1613ef11f1a78af546d7940`，父提交 `ec64054ed4795b228f2cdbe2aad0946f318b120a`。** T0 按 D063 修订 4463d0e 的五项发现，等待独立结论。此包和后置证据随下一记录提交保存，评审对象不含记录提交。首评失败永久保留。[首个固定包](m6-r01-4463d0e-packet.md)及[首评报告](m6-r01-4463d0e-t4.md)仅作差异依据。

- [R00](m6-r00-b43179d-packet.md) `b43179dac0bfc1e19d14231c4815e04d916065d4`，[Phase 2](phase2-close-572bb80-packet.md) `572bb80db6e57b6904eaee4c59d71a627ad6adec`，产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`（0.16.4 / office-2），原产品 `2f865162d9c7c657378afb3b7ce6739c87f127a2`，[二轮规划](m6-r2-d4c49e9-packet.md) `d4c49e96878dcac5994a985854d982f255b84a22`。GDD §2–12、14–18，D057–063。
- [目标提交](../../harness/m6/R01/8f6f6d7/record-24ab/refs/target.log)及[完整路径](../../harness/m6/R01/8f6f6d7/record-24ab/refs/paths.log)。仅改 8 份 M6 规划、DECISIONS、STATUS、build-log、首评报告和修订证据。[产品差异](../../harness/m6/R01/8f6f6d7/record-24ab/refs/source-diff.log)为空。保留三段基线与原平衡探针及输出。未创建城市代码、数据或资产。
- [T0 快照](../../harness/m6/R01/8f6f6d7/record-24ab/snapshot/snapshot.json)及[T4 快照](../../harness/m6/R01/8f6f6d7/record-24ab/independent/snapshot.json)分别从 Git 导出，均有 7,785 个文件。逐个校验 Git 对象。完整 ZIP 的 SHA-256 为 `9013fbe7e32bc740f3cf857e8ca6eb324377396b1100202d2e8757ebf9f4e2a9`，SHA256SUMS 索引的 SHA-256 为 `13351deddb2daec894e4cb10f8e0fac225dba33e5ac75dffdbd925e418b2341e`。1,427 项产品摘要为 `de7f5019f0d7716e7d2819c84b8a017e0ca2151e5063770503f4429caf9a7aec`，同签收产品。重导时优先以 Git 目标和索引核查，禁止只比版本字符串。
- T4 只用工作区 `artifacts/t4-m6-r01-8f6f6d7-24ab/tree`，其父目录含 ZIP、snapshot.json、SHA256SUMS 和后置记录副本 record。T0 只在 T4 快照[预装离线锁定依赖](../../harness/m6/R01/8f6f6d7/record-24ab/offline/commands.log)。评审正文链接以仓库根解析，后置记录路径 `harness/m6/R01/8f6f6d7/record-24ab` 和本包在 record 中，其他路径在 tree 中。归档不含 .git。Git 历史仅供源库核查者使用。
- [修订记录](../../harness/m6/R01/4463d0e/t0-delta-24ab/summary.md)及[清单](../../harness/m6/R01/4463d0e/t0-delta-24ab/manifest.json)，清单摘要 `a2e6d8d7b5afe834e27ae64c85d54505fc8641125d81dc027bb2ac84895a762c`。[复核](../../harness/m6/R01/8f6f6d7/record-24ab/refs/result.json)含 127 文件、20 份 gzip 原件和 6 引用，首评报告摘要 `5d8ed38afca9ef41cb415fdf92039000c284043d1468d9a4554f7dc21c9d72e2`。原 R01 [90 文件](../../harness/m6/R01/b43179d/contract-24ab/manifest.json)未变。原件行尾与展示版差异以压缩字节为准。
- [七件外部原文指纹及 45 项行号](../../harness/m6/R01/b43179d/contract-24ab/sources-1/result.json)。仅原两件计划和另五件评审与设计稿从下列两个目录读取。缺件须列明。其余结论由固定归档及后置包取证。
- 既用 7001–8000 全段及同批 7001–7200、VF5 每一批及 605 秒双侧长驻均已关闭。只读留存，不训练、不运行样本、不采集性能、不接通 M6 队列。D057 早期外测延期、非阻塞、未执行。P01/P02 在后卡。

## 复验命令

PowerShell 7.7、Node 24.16、pnpm 11.25。源仓库重导可用 `node harness/phase2/snapshot.mjs 8f6f6d7df73c112dd1613ef11f1a78af546d7940 <全新小写短名>`，只在新归档内用 `pnpm install --offline --frozen-lockfile --store-dir "D:\.pnpm-store"`。以下工作目录是完整、独立的 tree 根。使用自有临时测试档、构建输出和临时回环服务。逐条检查退出码。

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$e = 'harness/m6/R01/b43179d/contract-24ab'
$d = 'harness/m6/R01/4463d0e/t0-delta-24ab'
$run = 'harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe'
$env:M6_USER_INPUTS = 'D:\Documents\FeiyangChen\devApps\ai-game\out-of-tokens\docs'
$env:M6_REVIEW_INPUTS = 'D:\Documents\FeiyangChen\devApps\ai-game\docs'
pnpm build:core
pnpm check
node harness/phase2/verify-planning.mjs
pnpm exec tsx harness/phase2/manifest.mjs
node harness/phase2/traces.mjs "$run/traces-entry.json"
Get-Content -Raw -Encoding utf8 -LiteralPath '../record/harness/m6/R01/8f6f6d7/record-24ab/refs-input.txt' | node --input-type=module
foreach ($name in 'sources-1','historic-1','boundaries-1','projection-1','terms-1','arithmetic-1') {
  Get-Content -Raw -Encoding utf8 -LiteralPath "$e/$name-input.txt" | node --input-type=module
}
foreach ($name in 'inventory-1','old-850-original','recount-1','agreement-final') {
  Get-Content -Raw -Encoding utf8 -LiteralPath "$d/$name-input.txt" | node --input-type=module
}
node harness/phase2/m07-audit.mjs harness/m07/phase2-7001-8000 "$run/m07-formal-1/summary.json"
node harness/phase2/vf5-read.mjs harness/m07/vf5-ed296d3d8df470052d52
```

**850‰ 只走新入口。** `$e/old-850-input.txt` 对展示版输入会在哈希处提前退出 1，这个旧失败已保存。[新入口](../../harness/m6/R01/4463d0e/t0-delta-24ab/old-850-original-input.txt)从 `bdaeda0-input.txt.raw.gz` 读取 4,527 字节原件，原件 SHA-256 为 `2c49718649d06684bf235fc54abc43e28734647aee5c0cf117166d3493f20066`。外层应退出 0，历史子程序 0，850‰ 反例子程序应在原断言退出 1 并含 `compare tea qwen.2.5 1 1`。脚本另核两项输入摘要、stdout 与旧结果。不得以任意非零退出冒充反例成立。源库专用的 [lineage-1](../../harness/m6/R01/4463d0e/t0-delta-24ab/lineage-1/result.json)另证原件等于 bdaeda0 的 Git 内容。agreement-final 比较留存的 12 项输入输出，不替代独立执行。

[提交前全检与复算](../../harness/m6/R01/4463d0e/t0-delta-24ab/final/commands.log)及 [T0 完整归档](../../harness/m6/R01/8f6f6d7/record-24ab/verify/commands.log)全检均为 62 文件、574 测试通过，A01 复核 10 份规划、277 处链接、18 卡、4 提示、29 项验收、63 条原案、32+13 项回查、12/21/14/44 行原探针。[归档等价性](../../harness/m6/R01/8f6f6d7/record-24ab/verify/equivalence.json)另列原开发树行尾差异。[原轨迹及设计边界](../../harness/m6/R01/b43179d/contract-24ab/summary.md)和 [v1 浏览器升级实验](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/verdict.json)仍只证明历史行为。保留贷款和单人 P2、尚未修复的引用及游标暴露，未执行真实 DSH，未覆盖真机、系统 200%、完整动态或整体 Visual Freeze。

## T4 独立定点复审指令

在当前 Codex + Astra 下依[审查协议](../../docs/REVIEW_PROTOCOL.md)、[正式指令](../../docs/PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md)和[任务卡 T4 原文](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)，复核[十份规划](../../docs/M6_PRODUCT_SPEC.md)与[分项处置](../../docs/M6_DECISIONS.md)。专用归档只读源和临时检查，不从正在改动的主树替代取证，不改存档、系统、源码或原件，不对外操作。请独立寻找能推翻处置的新反例，按新目标逐项决定能否闭环。

1. 对照原 17/26 的断言位置、旧键及分类、全量新清单和禁用态。核 R10 白名单、T0 旧哈希授权、T1 受限断言、A01 版本与 aliases、A02 未解锁全段、A04/A09。区分授权覆盖和后续新增测试通过。
2. 按上述真实命令复验原件和 850‰ 反例。核新旧文件指纹、业务失败点、旧阈值未动。
3. 分别核 minTeamSize 的合格人数、实得样机证明与参考槽贡献，先锁定可用再切占用或不支持模式。核客户信任迟一槽与一次性终态。
4. 从现有旧文件与槽入口、v1 测试到 R13/R15 授权及分流，核 A11/A12/X04 原档保护、普通载入与跨版排除。检查无城市预览、保底、旧引擎闭包、合同与其他受影响文档。
5. 核 7 份外部原件、32+13 项未回退及 1,427 项产品与既签证据一致。可引用同一审查者首个报告的未变部分，须给出适用理由。发现新问题按完整 SHA、ID、P0/P1/P2/P3、file:line、证据、最小复现、影响、最小修复及阻塞依赖登记。只交报告给 T0，分别给 R01、G0 建议和 G1–G5、真实 DSH 的结论。若还有相关 P0/P1，继续阻断并由 T0 另送新 SHA。
