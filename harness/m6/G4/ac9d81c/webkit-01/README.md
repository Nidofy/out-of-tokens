# WebKit 预检

30f0373 的隔离可丢弃 WebKit 26.5，Node 24.16.0，同 ac9d81c 规则与夹具。初次复用 Chrome 日志字段 win.env.browser 导致探针退出 1，改用 win.browser.version() 后通过。四线 114 条逐步检查、浏览器导出和 Node 恢复。归档探针只调整相对目录和 Playwright 装载。

在项目根目录设 PHASE2_PLAYWRIGHT 为已安装的 Playwright 目录，PLAYWRIGHT_BROWSERS_PATH 指向其 WebKit 目录所在父目录。构建后执行 node harness/m6/G4/ac9d81c/webkit-01/probe.mjs。此项为预检，正式冻结样本另测。
