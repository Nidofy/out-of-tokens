# R14b · 边界存档只回放一次

目标 12d9e9f99517706352526a7e89367f8854dde0fc，基线 0395323f6da0a24fdc49af9d2060169280f2f167。见[复验说明](../../harness/m6/R14b/12d9e9f/record-01/summary.md)与[改动清单](../../harness/m6/R14b/12d9e9f/record-01/manifest.json)。

原快照 0395323 和修订版各 6 档 × 2 写法 × 5 预热 + 30 正式。相同输入在原生 IndexedDB 落盘与 Node 全部字节相符，最长档边界 p95 从 715.1 降至 451.8 ms。保留旧版单次预跑 1,126 ms。涉及 Web 保存服务，不能推断 DSH 或整页耗时。全检 925 项通过。
