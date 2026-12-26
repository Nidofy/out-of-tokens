# M6 · 0.17.0 增量 T4 复验

**PASS，旧 P3 已关闭。** 针对 R15i 和 R15j 的本轮复验未发现新的 P0–P3 问题或阻塞项。范围限旧页 Worker 与建议回退，不签 G5。

- 目标为 `a6a5fc4940432bf698eab095f43bd3afed2d399e`，增量基线为 `4891f8db465293f65fb1a269fae6ca1c9294abe5`。复验于 2026-12-26 进行。
- 上轮问题是在后继版本替换共享模块后，断网旧页首次派工显示 `SUGGEST_WORKER_ERROR`，必须先更改草稿才能看到推荐。本轮采用同一旧页顺序，另加入口缺失、共同依赖缺失、三代共存、显式错误及关闭次序的独立对照。
- 快照由固定提交按需导出。主树及 Git 只读。Node 24.16.0、pnpm 11.25.0、Chrome 159.0.8154.113。原始命令、变更和构建记录见 `commands.txt`、`scope.log`、`extracted.log`、`build.log` 和 `pack.log`。散列索引只含顶层原件。

## 旧 P3 的实际复验

**位置与修复。** `apps/web/build/offline-worker.js:8–12,29–62,68–106,122–139` 在升级时识别同范围、带哈希的专用 Worker，旧入口从授权缓存命中后才把新 Worker ID 纳入该组，授权与回收串行执行。`apps/web/src/experience-worker-host.ts:86–109,133–150,176–217` 用独立错误对象标识传输故障，终止故障 Worker 并在未关闭时按原请求复算。`apps/web/src/use-game.ts:828–841` 继续做过期结果校验。保存异常回退见 `apps/web/src/save-encoder-host.ts:62–68,94–109`。

**最短复现。** 在独立快照 tree 目录执行 `node ../cutover-tab.mjs normal`。保留未启动两个 Worker 的原预览包标签。用另一控制页激活与旧资源路径完全不同的合成后继版本，再断网。原标签导入仓库的练习档，完成投标、听证和签约，直接点击派工。首次推荐出现前不改任何草稿字段。另两条命令仅在相同切换后从一次性浏览器的旧缓存分别移除一份资源。

| 命令和证据 | 故障注入 | 首次派工 | 保存 |
| --- | --- | --- | --- |
| `node ../cutover-tab.mjs normal`，`cutover-tab.log` | 无 | 真实 Worker 评估 176 案，显示 3 个推荐 | Worker 正常回包 |
| `node ../cutover-tab.mjs broken`，`cutover-broken.log` | 移除建议 Worker 入口 | 建议 Worker 异步失败 1 次，自动同步评估 176 案并显示同样 3 个推荐 | Worker 正常回包 |
| `node ../cutover-shared.mjs shared`，`cutover-shared.log` | 移除两个入口共用的 `assets/worker-B1j7Pg-s.js` | 两个 Worker 各异步失败 1 次，首次即显示同样的 3 个推荐 | 主线程补算并成功落盘 |

三组均核对实际自动档，签约时为第 20 条指令，状态 SHA-256 为 `6a3ceb5a8ba1db1e779f9a9e4e455a03f51e1a20521245247c457e1fc3520a58`。推荐区文本 SHA-256 同为 `6a8909c8ef548507241fc50c955def59b2766ce538755624dc571c30d96190f7`。三组后继页均无法取回 26 份旧 JS，关旧页后由当前模块访问触发回收，最终只剩当前缓存。页面未捕获异常为零。旧 P3 无需额外修复。

## 代际隔离与回收

在 tree 目录执行 `node ../triple.mjs`。详见 `triple.log`。测试使用原候选的两个真实生产入口、三个共享依赖和原离线 Worker 实现，搭配三份最小页面、专用 Worker 和合成版本清单。使用开发号 41，另设无导入的单文件对照。

- A 同代、B 激活和 C 激活三种条件下，A 生产入口均离线返回同一存档哈希 `77806a3de932ba7c838c74c957fe59d392b09dfda29eb19bebb2ff64433c410f` 和 176 案。
- C 激活后，A、B 两个退役组的 Worker 各自只能读取本组独占资源与两组的共享资源。C 无法读回这三项。包括升级前已运行、B 激活后从 A 新启动、C 激活后分别从 A、B 新启动的 Worker。旧版验证路径从 B 激活起不可由旧缓存获取。当前公开资源与退役资源分别核对，日志中 0 表示断网请求失败。
- 关闭 A 后，A 独占模块已回收，B 和共享模块仍可取。关闭 B 后通过当前模块访问触发清理，缓存只剩 C。

## 传输故障、显式规则错误和关闭

`node ../client.mjs` 直接加载未改动的 TypeScript 宿主。用局部模块加载钩子替代前端 Worker URL 与内容入口，注入受控 Worker 并使用同版本真实内容和计算模块。见 `client.log`。

- 同时发出两个不同草稿。分别模拟异步 error、messageerror、第二次 postMessage 同步抛错。两个请求各补算一次，与会话直接计算逐项相等。重复故障和迟到回包没有触发再次计算。原有 revision、lineage、contract、contentVersion 与 draftKey 校验均拒绝不匹配结果。
- 显式回包 `RULE_JOB_CLOSED` 和与传输错误同名的 `SUGGEST_WORKER_ERROR` 均原样拒绝，不补算，不破坏另一份有效回包。显式错误之后再发生传输故障时仅补算仍未完成的请求。
- 先关闭再失败、先失败并在补算前关闭均令两个在途请求及新请求返回 `SUGGEST_CLIENT_DISPOSED`。故障 Worker 只终止一次，未发生补算。
- 原仓库定向回归 3 个测试文件共 8 项通过，其余 25 项按范围跳过。相关用例在 `apps/web/offline-vary.test.ts:48–125,167–202`、`apps/sim-cli/experience-ui.test.ts:945–1004` 及 `apps/web/city-workers.test.ts:9–33`。严格编译退出码 0。见 `focused.log`、`strict.log`。

## 证据来源和边界

固定预览包两次生成一致，缓存键为 `oot-alpha-c427e5359599`，核心 5,689,689 B，延后 11,799,174 B。ZIP SHA-256 为 `e612a5f4b3e891931a7238a78580e43ad0829caa0ab681b5aeac6c4888652ae9`。浏览器用该包解压后的真实 Web 字节，端口由系统随机分配。首个沙箱环境未找到本机 Corepack 缓存，禁网状态下未安装，首次预览因缺构建产物而失败。保留 `deps-first.log` 和 `pack-first.log`。随后在同一独立快照中授权读取既有离线缓存，使用冻结锁文件并禁用安装脚本，构建及预览成功。

本轮未启动正式样本、任何队列、性能采集或全量检查。仅测试隔离 Chrome 临时配置、开发输入与已有合成夹具，未访问用户存档、真实宿主或正式服务。未重跑 WebKit、真实移动设备、浏览器进程重启、低存储配额及当前增量范围以外的验收。后继版本和三代清单均为局部合成对照。

---

归档说明　[独立原始文件及日志](../../harness/m6/R15j/a6a5fc4/t4-01/evidence.json.gz)采用 gzip 压缩的 JSON 文件名与 base64 字节映射，逐项与[原始校验清单](../../harness/m6/R15j/a6a5fc4/t4-01/SHA256SUMS.txt)核对。复核应复制到独立空目录，目标树位于其 tree 子目录。命令记录中的本机绝对路径需对应替换。
