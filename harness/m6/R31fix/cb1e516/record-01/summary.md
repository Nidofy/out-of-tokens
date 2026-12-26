# R31fix · 分期与顺延对照

目标 cb1e5163e52f354a8400c854776844abccdc3762，父提交 b6c97d765b2926730872ece9261fa25790c8992f。

850 项通过。85、103、119、120 步分别记录待派工、等待开工、待验收与两期结清，另验首期失败取消后期、拒签与超时公示顺延方。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/negotiation.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
