# R51r · 驻留与短测共同核对本次前台预检、环境和登记文件

目标 70a8a377e5a11ca5c11f9a01883320129dca5d0e，父提交 4fd97ba7dad63291453f8e57c05e814818d048f4。

原始短测及两侧驻留均可核对。篡改协议、缺预检、环境或浏览器不符、端口变更等八项负例被拒绝。四项专测与 947 项全检通过。历史控制不算作候选前台实测。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/vf5-session-check.mjs harness/m6/qualification/vf5-long-check.mjs
    node --check harness/m6/qualification/vf5-round.mjs
    node --check harness/m6/qualification/vf5-recalc.mjs
    node harness/m6/qualification/vf5-recalc.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-w3

独立复核另列。真人 P01、P02 按 D082 豁免。
