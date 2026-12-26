# R50b · 长档深复制减负

目标 8f69fea528b533b303b1c98aefd9ab975af7021c，基线 e0c04b7c24e1281c717b2da8e06debb128a59c97。见[复验说明](../../harness/m6/R50b/8f69fea/record-01/summary.md)与[改动清单](../../harness/m6/R50b/8f69fea/record-01/manifest.json)。

相同既有规则、C 类夹具，1/30/60/120 日四次前后哈希一致。120 日推进 p50 0.6633→0.4093 ms，预览 1.4449→0.6818 ms。首版 Vitest 严格相等对自有 constructor 键报无可见差异，改用 Node 深严格比较并逐叶核实原型与引用。此为诊断，非 X02 正式批。
