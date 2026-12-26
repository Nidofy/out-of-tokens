# R15c · 跨代窗口与缓存隔离

目标 c19873fd285a2c20b637fdf8bb3ff4c39c41afa4，父提交 313c4ab7020dc21c0bbb6e06a4b085dfd2eeb8f3。

全检 931 项。T4 首例中 A 页遇 C 激活取不到 A 的旧模块且能取 B，修订后只取 A。模拟重启与 3 个 Chrome 页面实测独占和共享文件、退出清理。首次三代脚本在第二次查注册时 waiting 已为空，保留日志，改为持续观察同一注册对象后重测。多代场景为合成模块，另核真实 0.16.4 升级到候选。首次全检的 DSH 请求格式用例 5013 ms 超时。按原限时单独复跑 9 项通过，再跑全检 931 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/web/offline-vary.test.ts
    node harness/m6/qualification/three-versions.mjs
    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist

独立复核另列。真人 P01、P02 按 D082 豁免。
