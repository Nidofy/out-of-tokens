# X05 · 宿主边界

目标 a6a5fc4940432bf698eab095f43bd3afed2d399e。Web 与 DSH 复用相同的 366 份 Web 生产文件，摘要 42eb42af9e0d541d4b96561bbdb193180b33eab8b7e7ab3f2de4290ddce46efa。按 D081，独立 Web 使用 office-2-city-v5.1，DSH 仍用 office-2。共享包并不保证宿主支持城市。详情见[构建对照](builds.json)。

适配层 0.3.0-experimental，目标 Host API 0.2.1-rc.5。[本机用例结果](result.json)与[日志](seal-x05.txt)只覆盖连接、请求、断连、保存结果不确定、只读对账、另一写入者冲突和卸载。匿名临时 Profile 的存档不入库。真实宿主、实机认证与真宿主写入性能未签。

    node harness/m6/qualification/host.mjs ../artifacts/new-host-proof
