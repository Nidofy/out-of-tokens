# 减动效战报的字幕范围

T0 在正式验包中检查 [英文造桥](../package/package-bridge-gale.jpg) 与 [英文足球](../package/package-soccer-press.jpg) 时发现第一格 Steady! 的起首被裁掉。正常演出在开局 4 秒内滚动助威语，静态战报取开局第 3.9 秒，继承了 −16.5% 的位移。静态版现在把助威语固定在场内，仍取相同时间的桥面、战术、比分与结局画面。普通演出的时序不变。

| 项目 | [原始记录](../package/panels.json) | [修复复验](panels.json) |
|---|---:|---:|
| 六份中场档 × 两种屏幕 × 两种语言 | 24 | 24 |
| 越界的首格气泡 | 20 | 0 |
| 文字范围越界 | 10 | 0 |
| 四类标签最小外框间距 | −15.39 px | 4.22 px |
| 文字外接框最小间距 | −6.08 px | 4.79 px |

六份示例来自本地包，五杯都在内。发行实测通过界面逐一导入。这里的独立量测直接将相同示例放入隔离配置的自动档。分别使用 390×844、1280×720，中英各一次，交错明暗。每组比较两条助威、一条锦囊、一枚印章。用 DOM 元素和文本 Range 的实际外接框，分别取与该格四边距离的最小值。测量 96 个标签。按档名、屏幕、语言、主题对齐，四条文本及最终状态哈希修复前后逐组严格相同。每份结算再由 Node 重演与浏览器自动档比对。

在仓库根目录完成构建，使用已交付的同版示例并指定空的临时输出目录。

```powershell
$env:M7_OUT='../m7-test-panels'
node scripts/m7/panel-bounds.mjs ../artifacts/0.19.0
```

首次测量因实验主动阻止 Service Worker 而收到 Playwright 提示。正式量测使用默认注册路径。首次产品输出为 `Checked 24 panels outside frame 20`，修复版为 `Checked 24 panels outside frame 0`。五杯回放脚本也会在减动效下校验同一边界。

## 同一构建的其他复验

- [本地长档](after.json) 20 个截点与 [优化前](../performance/before.json) 逐点比对。末档 2,464 槽、5,350 条命令，479,425 B，读取 1,314 ms。[手机](endless-browser.json) 冷启动 1,657 ms，保留 739 份回执、20 张季度相片、12 条本局回看。[原版对照](reference.json) 与 [其他回执对照](receipt-parity.json) 均通过。单机计时受并发负载影响。
- [迁移复验](import-ui.json) 与 [训练字段](training-ordered.json) 与前版一致，前版同字节截图见 [长档验证](../performance/)。
- [双杯复验](../final-duel/arena-browser.json)、[完整赛季](../seasons/README.md)、[跨起源换档](../final-cast/cross-origin.json)、[断网与切版](../final-duel/x04.json) 对应新缓存键 `oot-alpha-d2c8a0890c76`。首进 249 次响应共 9,166,173 B。
