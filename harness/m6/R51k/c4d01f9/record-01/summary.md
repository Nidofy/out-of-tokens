# R51k · 签章与回执实测像素

目标 c4d01f98dec7cebade3d22fc2501353a912b6ce3，父提交 398db290d0a71e0eb9e77ac6c6e86c24072ca665。

隐去文字或边框作为背景对照，读取同一位置两张 PNG 的实际像素。只取与标准色距离不超过 3 的实心部分，每项至少三点。首次两例失败。新版本 16 页保留无障碍树与回放，检查结果可读和结果在合计之前，未模拟真人读屏。pixels.json.gz 为文件名和 base64 字节的压缩 JSON，分列初测和复测。U02 的真机和系统字号另列。全检 945 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/pixels.mjs ../artifacts/m6-017-r51k-pixels-02

独立复核另列。真人 P01、P02 按 D082 豁免。
