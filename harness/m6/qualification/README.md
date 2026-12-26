# 算力城验收工具

以下脚本从仓库根目录运行。Node 24，依赖和构建跟随锁文件。已结束的样本只读复算。核对归档不需要重开正式队列。

## 从仓库复核

```powershell
$folder='harness/m6/R50/3b8fb33/train-02'
node harness/m6/qualification/records.mjs $folder
node harness/m6/qualification/balance.mjs $folder ../artifacts/audit-training-copy
node harness/m6/qualification/study-report.mjs $folder
node harness/m6/qualification/summary-table.mjs $folder harness/reviews/m6-train-02-3b8fb33-packet.md
```

第一条复核逐局表、压缩样例重放与报告摘要。第二条独立复算配对、统计检验和方向检查，输出目录须不存在。直接用压缩输入复算时，清单记录压缩文件自身的哈希。第三条仅适用于含 studies 的目录，验证可读报告能从数据还原。第四条按分取整再排版，检查简报的 45 组数据，省去最后一个参数可单独印出表格。对旧资料中的调查，以有报价加已关标不报价为已知分母，未决机会单列。金额在汇总后按分四舍五入，购入 T 消耗的原始单位是百分之一 T，每单位为半分。

## 有本机原始资料时

```powershell
$raw='../artifacts/m6-017-train-r02'
node harness/m6/qualification/records.mjs $folder $raw "$raw-studies" "$raw-report"
```

只有主矩阵的批次省去后两个参数。这时还会对照每个种子压缩包、完整事件日志和所有代表回放。正式批次的单线程测量逐条对应自然组 cash 的原始命令与结算。X01 与 B01 使用相同批次，不能增加独立样本量。

从已完成的本地原件创建一份新副本可按下例操作。若只建主矩阵归档，省去分支和报告目录以及最后一行。原始文件与已有归档不会覆写。

```powershell
$copy='../artifacts/receipt-copy/train-02'
node harness/m6/qualification/balance.mjs $raw ../artifacts/receipt-audit
node harness/m6/qualification/archive.mjs $copy $raw ../artifacts/receipt-audit "$raw-studies" "$raw-report"
node harness/m6/qualification/study-report.mjs $copy "$copy/study.md"
```

## 候选与启封

主矩阵归档按 R50、目标短 SHA、用途和轮次分目录。准备程序要求两组完整的开发结果已入库，各有一份与原始清单匹配的 inventory.json 和独立计算的 audit.json。检查归档、源树、版本、规则、策略、构建和 Git 历史后才能冻结。附加 --check 进行只读核对，不生成冻结文件。签认提交必须紧跟已测候选。对已消耗的正式队列，即使本地切回旧快照也不得再次运行。独立仓库之间没有共享锁，唯一启封由主树串行负责。

经济、设备、真人和独审的判据见[验收矩阵](../../../docs/M6_ACCEPTANCE.md)。正式输入、输出路径和实际状态以每轮清单及审查包为准。

## X01 已归档的三端回放

```powershell
node --test harness/m6/qualification/replay-audit-check.mjs
node harness/m6/qualification/replay-audit.mjs harness/m6/R51l/e1aa1aa/record-01/replay development
```

正式复核使用当前候选的 replay 文件夹和对应的 R50 主矩阵归档替换两项参数。可再传原始 Node 回放目录，核验所有逐种子压缩命令、状态和账本窗口。无此参数仍会逐项对照三端日志、B01 对应种子、进章前缀加后续命令总数、最终状态和打包的首例，在 Node 重放首例。开发 41 仅作回归。该检查不会启动策略、新游戏批次或移动浏览器。

## 解压包与触摸模拟

在目录名中用该包的实际目录。证据路径需为新目录，每次运行只用一个回环服务。

```powershell
$web='../artifacts/0.17.0/verified/Out-of-Tokens-0.17.0-web'
node harness/m6/qualification/web-archive.mjs $web ../artifacts/desktop-proof
node harness/m6/qualification/web-archive.mjs $web ../artifacts/touch-chrome-proof touch-chrome
node harness/m6/qualification/web-archive.mjs $web ../artifacts/touch-webkit-proof touch-webkit
node harness/m6/qualification/file-import.mjs
```

前 3 项对照包内清单，分别打开三份示例档，检查第 4 章的全部机构与重大项目、练习单签约和履约时自动档的哈希与命令，并刷新后复查。桌面 Chrome 使用真实文件路径选择和断网。触摸模式不启用 Service Worker，按钮使用 tap 并逐次核对可信的 touch 指针事件，原生 select 用选项接口。WebKit 通过驱动将示例文件的原始字节交给输入框，避开该驱动在 Windows 间歇丢失临时路径的问题。文件失效由第 4 项在生产构建上独立注入，核对中英文错误、重试与存档隔离。以上不证明真机可用。

## 同组多次破产

批处理保留首例、最差及破产代表。归档还要收齐其余破产局。archive.mjs 从与原始 journal.jsonl 摘要一致的种子包中取出章节前缀及实际命令，重建回放，不执行策略。inventory.json 的 derivedBankruptcies 单列补充回放的源包和保存文本 SHA-256，原始 verified.json 与 replays 保持不变。已登记的代表文件若丢失应当报错。records.mjs 会从命令恢复每份破产回放，核对起点、终态、时段和资金。有原件时还需逐条对比命令。早期开发归档另报实际保留数量，不承担正式证明。

    node --test harness/m6/qualification/bankruptcy-check.mjs

样例树的 260008.json.gz 是[首轮开发训练](../R50/8d3ced4/train-01/inventory.json)的原始种子包，包含非代表的自然和第 2 章破产，单测核对原有摘要。

若已有完整逐局表与研究但部分前缀未到章，报告保留缺失分母并在页首标明证据不足。输入摘要、请求数、分组和未达总数都要一致，硬失败继续拒绝。报告可生成不代表已通过经济门槛，冻结前提仍要求两个完整开发队列。

## 更新后首次启动模块 Worker

    node harness/m6/qualification/module-workers.mjs chrome ../artifacts/new-successor

用当前生产游戏和合成后继版本测试跨代加载。后继版本运行同一份离线脚本但清单与部署文件不相交。另一标签激活更新后断网，旧页面首次导入、签约及派工，核对两个 Worker 的回复。新页面不得从前代缓存取得旧脚本，关闭旧页后旧缓存应回收。最后一个参数是新目录，省略时仍做同版冷刷新。

另可加参数 --missing-advice 替代后继目录。只从隔离浏览器的临时缓存移除派工脚本，断网刷新、导入及签约后直接打开派工。要求首次草稿已有可选建议并标记本地计算，保存 Worker 仍收到有效结果。
