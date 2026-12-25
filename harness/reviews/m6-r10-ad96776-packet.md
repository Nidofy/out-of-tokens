# M6 R10 · 固定实现与复核包

2026-12-25，入口 `df87a9f6bf240a6148ddd4f0b696d1ecd309ebfc`，目标 `ad9677691394bcb7c3d3984cdc14d3d9acc8e225`。本地 T0 核验通过，未代签独立 T4。本次结束于 R10。**城市、保底动作保持关闭，R11、R12 未启动，G1–G5 未测。**

- [原交接包](m6-d065-005c0d9-packet.md)、[G0](m6-g0-c9075f7-packet.md)及[任务单](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)。D066 记录用户授权的 console.ts 三条错误文案例外。其余产品改动限原白名单。平台 index 已有类型再导出，不需新增运行时导出。Web 无类型报错、无改动。
- [首测、修订与实测台账](../m6/R10/df87a9f/summary.md)、[固定目标记录](../m6/R10/ad96776/record-01/summary.md)、[完整清单](../m6/R10/df87a9f/manifest.json)、[逐命令结果](../m6/R10/df87a9f/traces.json)。两个 JSON 均与固定目标复跑结果相同（统一换行并去掉首尾空白）。
- 开发标识 0.17.0-dev.r10。内容及规则哈希未变。严格同版恢复，0.16.0 和 0.16.4 均不可按本版直接载入。没有 v2 转换、UI 接线、正式样本、性能或真实 DSH 验收。

## 复现

固定目标的完整仓库根目录，Node 24.16.0、pnpm 11.25.0，已按锁文件安装依赖。PowerShell 7 或 Windows PowerShell 5.1 下（读取含中文与全角空格的脚本须指定 UTF-8 输入和管道编码）运行下列命令。用独立输出目录保存复验结果，不覆盖已签记录。

```powershell
git rev-parse HEAD
git diff --check df87a9f ad96776
pnpm.cmd check
pnpm.cmd exec vitest run apps/sim-cli
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/traces.json
pnpm.cmd exec tsx harness/phase2/manifest.mjs
$previous = $OutputEncoding
try {
    $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    foreach ($name in 'verify-input','scope-input') {
        Get-Content -Encoding UTF8 -Raw "harness/m6/R10/df87a9f/$name.txt" | node --input-type=module
        if ($LASTEXITCODE -ne 0) { throw "$name failed" }
    }
} finally {
    $OutputEncoding = $previous
}
```

先比较实时轨迹与清单输出，再核两个输入。后者读取已归档 JSON。历史 `verify-planning.mjs` 与 `harness/m6/D065/verify.mjs` 的预期固定于产品实现前，只在 df87a9f 原树执行。开发版以 §7 的真实 DTO、三个基线原始输入和一个平衡示例复核。原始输出和负例见[命令表](../m6/R10/df87a9f/commands.log)。

## 待复核

1. T4 按新旧完整状态、命令序列、内容、模块图及视图字段核 A01/A02/A04/A09。发现越权、泄漏、混流、额外行为或存档误读，阻止相关集成并另立修订目标。
2. 能力标识 1 不代表可用。检查调用层还要求非空城市视图。R13 前保留 T4-R01-06 三端分流与真实保底开关验证，R15/G1 另做迁移与离线验证。
3. 下一卡需独立授权及依赖复核。不得从本包推导外测通过、可发布或重开经营与性能批次。
