# R15d · 离线验收等待读回值

目标 17f46f7afd6e6b9db4eafa4f390efe8d8f99679c，父提交 f8f27f86d42722a11a67087c22dc0dfe0077d721。

Chrome 159 冷启校验 182 个核心文件，178 个可选资源预热前离线。两版 357 + 360 文件内容匹配，更新后旧自动档保留、离线迁移写到新槽。三代模块退出逐次回收通过。全检 931 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist
    node harness/m6/qualification/three-versions.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
