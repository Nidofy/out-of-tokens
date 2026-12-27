# 0.19.0 本地包预检

产品 `13b1e3d36ad32942f3b5e6b2e48a056763cd36f5`。对照 [锁定清单](release-target.json)，网页 767 份，Web 摘要 `78fa7956546d589dfc91f823ca310f1fb8a8e61ab959b0f2d59956007151c4d7`。预检 ZIP 名带 `-preview`，没有发行工具提交号。正式 ZIP 另行出具校验值。

## 复现方式

在仓库根目录完成四进程全检后，使用全新临时目录。负例工具只接受下列专用预检路径，串行替换后原样还原。浏览器全程使用独立临时配置。

```powershell
node scripts/m7/package.mjs ../m7-test-web-release preview
node scripts/m7/verify-package.mjs ../m7-test-web-release
node scripts/m7/preview-check.mjs
$env:M7_OUT='../m7-test-release-smoke'
node scripts/m7/package-smoke.mjs ../m7-test-web-release
```

## 实测

- Node 按目录、ZIP 目录项、独立头、压缩流、CRC 与 SHA-256 对读所有 945 份文件，差异为 0。.NET ZipFile 独立解压流与 Get-FileHash 复查 945 份，合计 33,488,530 B，差异为 0。预检 ZIP 28,378,437 B，SHA-256 `98126097e26a4e387921024d837dcf359db707360fbb75f644c8823ed025440d`。
- Windows `start.cmd --check`、`node start.mjs --check` 核对 944 份清单成员及 767 份网站资源。预检负例原始输出如下。

```text
modified-web 游戏文件校验失败
incomplete-inventory INCOMPLETE_OFFLINE_PACK
wrong-example INCOMPATIBLE_EXAMPLE
invalid-checksum rejected, preview restored 945
```

- [初次章节示例](preview-library.jpg) 下午停在图书馆，手机仅见空地。第 2、4 章与结局档追加公开的返回工作室命令，校验状态只变更所在场景。[傍晚的排雷示例](preview-evening.jpg) 也出现全员画外，实查 4 人去食堂、3 人去图书馆。因此排雷示例保留原有图书馆场景。重新测试，每个经营类示例在载入、刷新后都有同伴在画内。
- [Chrome 159 原始记录](preview-smoke.json)。15 份可导入示例，试跑 19 组。中英、明暗、1280×720 与 390×844 的 8 种组合均读取 DOM 实值，8,745 次响应，0 控制台错误、0 警告、0 请求失败。第 2 章完成 765 项离线下载后断网刷新。6 份中场示例继续到揭榜。4 份交接档两条分支各自交付，逐条复演其 76 个新增操作。
- 书店两份档仅交换接单与推进的先后顺序。第 74 槽派遣前，除截止槽、开工时间戳和预收时间戳以外，全状态严格相同。A 档审计多 ¥458.79，B 档重写多 ¥39.21。热循环换人多 ¥367.84，状态抖动留原班多 ¥345.98。均以账本和单项电费核对。双路径对照只说明这两种组合的胜负。
- 原始失败图及记录保留。预检目录和浏览器的中间文件在核验后移除。未接入玩家账号、线上服务或真人数据。

## 追加的独立核验

根据 f19b33e6 的独立 T4 建议，验包器从 767 份 ZIP 解压数据重建按路径排序的 SHA-256 列表，用 Node 原生 JSON 和 SHA-256 计算摘要。独立比对缓存标识、核心、延后、全量字节及离线覆盖。正式模式以 Git 的工具文件记录核准发行提交，并要求游戏来源是其祖先。预检模式强制打包提交为空。

重复上面的打包和验证，预检 ZIP 与首版预检逐字节摘要一致。对临时副本额外做了两次完整重打，更新文件自身、随附清单、ZIP 与校验文件。一次在网页末尾增加一个空格，一次把游戏提交填到预检工具提交位置。验包器均拒绝，恢复后复查全部 945 份文件。原始输出如下。

```text
changed-website WEB_CONTENT_MISMATCH preview restored 945
unexpected-tool UNEXPECTED_PREVIEW_SOURCE preview restored 945
```
