# X01 · 千局逐命令回放与跨引擎对照

产品 56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12，冻结记录 2c1af1a548e85861dd5286be166af8ed6850472b。取[首轮 1,000 个正式种子](m6-formal-01-56eec4a-packet.md)的调查策略原始命令包，范围 270001–271000。997 局从第 2 章分支重放，包含到达前的自然命令。另 3 局没有分支，按预先确定的回退规则用同种子自然开局的调查策略轨迹，不替补。未使用追加样本。

每端均对照相同内容、初态和命令文本。逐条核对错误码、绝对槽、章节、破产、待答、竞标及项目阶段、事件内容与次序，以及 board、event、quality、clarify 和市场、同行、客户、调查、答辩、样机六条城市流。起点、检查窗口与终点比对完整状态、账本、资源的稳定 SHA-256。

|执行端|种子|命令|窗口|差异|
|---|---:|---:|---:|---:|
|[Node 24.16.0 参考](../m6/R51/56eec4a/x01-01/replay/node/completion.json)|1,000|1,480,368|191,774|参照|
|[Chrome 159.0.8154.113](../m6/R51/56eec4a/x01-01/replay/chrome/completion.json)|1,000|1,480,368|191,774|0|
|[WebKit 26.5](../m6/R51/56eec4a/x01-01/replay/webkit/completion.json)|1,000|1,480,368|191,774|0|

两端逐步一致率 100%，无首个差异前缀。浏览器回放包摘要 a86c5641b23536da8c7696e9efa819bea256be24b0ed0293ef14499522dba836。本机自动化未覆盖真实移动设备和宿主容器。

## 复核

[审计结果](../m6/R51/56eec4a/x01-01/audit.json)含首条终态及输入摘要。三端 journal.jsonl 保留所有逐种子签名。原件在 ../artifacts/m6-017-x01-node 等目录，首条原件还随仓库归档。以下命令仅验证原始命令记录，不生成新对局。

    node harness/m6/qualification/replay-audit.mjs harness/m6/R51/56eec4a/x01-01/replay harness/m6/R50/56eec4a/formal-01 ../artifacts/m6-017-x01-node

省略最后一项时仍核对三端日志和首个命令包。完整重放须使用新输出目录，浏览器版本由上述清单限定。

    node harness/m6/qualification/node-replay.mjs ../artifacts/m6-017-formal ../artifacts/new-x01-node 6
    node harness/m6/qualification/browser-replay.mjs ../artifacts/new-x01-node ../artifacts/new-x01-chrome chrome 4
    node harness/m6/qualification/browser-replay.mjs ../artifacts/new-x01-node ../artifacts/new-x01-webkit webkit 3
