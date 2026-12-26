# R51o · 高刷新率驻留数据的原口径复算

目标 1cda4cf187b903917fa0f36644c45cf412d2adb3，父提交 a2e4133a68c86ee444683fcf6f344ccbd5cfa03e。

两套历史长测窗口、统计和结论逐项一致，三份历史构建和探针校验通过。145,200 帧合成正反例均通过，末帧达到 250 ms 触发失败。全检 947 项通过。历史和合成样本均不计入 M6 候选实测。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/vf5-long-check.mjs
    node --check harness/m6/qualification/vf5-round.mjs
    node --check harness/m6/qualification/vf5-recalc.mjs
    node harness/m6/qualification/vf5-recalc.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-w3

独立复核另列。真人 P01、P02 按 D082 豁免。
