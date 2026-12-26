# R51w · 面板静置时停止重复绘制，按状态更新游戏视图

目标 f81684739fd20940a700c06d48139d2e14c498f8，父提交 cdfea3abe84f36a8bf9aeb52424464f1ea959b54。

104 个文件共 954 项通过。对照两次独立运行，面板静置 24 帧的清屏从 24 次降到 0，调整尺寸后回到 0。打开与关闭面板的游戏和城市视图重算由 3 和 2 次降至 0。延后放行的绿植图片触发 1 次重绘，面板内推进触发 1 次，指针关闭与 Escape 后均恢复绘制并返回原按钮。相同 1 条命令的存档状态摘要均为 fdadbd99bd0c8a749d0005cb40cb24a377825d12fda8e924bb2418c7a2a25286。原件 r51w-old.txt 是在 a6a5fc4 构建目录借用新脚本加 before 参数取得，r51w-late.txt 为本次修复。脚本在浏览器内对此次响应加调用计数，生产文件和冻结探针未改动。此处没有重试旧 VF5。

复核命令

    pnpm check
    node harness/m6/qualification/scene-redraw.mjs
    git diff --check HEAD^ HEAD

独立复核另列。真人 P01、P02 按 D082 豁免。
