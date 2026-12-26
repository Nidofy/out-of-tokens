# R50ae1 · 分别检查跨目录 CLI 台账和保留种子

目标 473e381aa0897191b5e0f706efd0a4934306c121，父提交 3b5a20c0c8b98cc812f8abc3ae08307046ce409b。

9 项定向、104 个文件 959 项全检通过。每次跨目录只调用一个 CLI 子进程。失败对照见训练 04 的默认并发全检日志。

复核命令

    pnpm exec vitest run apps/sim-cli/city-seeds.test.ts --reporter=verbose
    $env:VITEST_MAX_WORKERS='4'; pnpm check

独立复核另列。真人 P01、P02 按 D082 豁免。
