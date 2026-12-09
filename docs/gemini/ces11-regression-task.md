# Gemini 修复任务单（2026-12-09）

在官方 Dopame OS `20261209-1` 镜像上修复 Norish 的浏览器回归和公开网址导入问题。提交范围包括必要的应用修复、验收脚本修复和完整复测证据。先复现并定位失败，再提交最小修复。

## 接手环境

- 官方镜像 `dopameos-20261209-1-x86_64.qcow2`，SHA-256 `b164a0ac106c479fcbce5578fd23ffa011648acf1446ca1d28baf86ec68060a2`。客机 `acdes 0.2.1-ces.15`，构建 CLI、SDK 和调试 runtime 为 `1.2.3-ces.11`。
- 代码基线为 `main` 的 `71f0a8535ad37447a851fed51f84dbec6b2dfd66` 加当前工作区中的 CES 迁移改动。开始前查看 `git status`，在这些改动上继续。固定上游提交为 `0f147fe5cff3b49b763a602da36fcc0d935387e0`；上游改动按仓库的 `patches/` 流程落地。
- Windows 工作区中的 [新版 VM 入口](../../../.tools/vm-ces11.ps1) 和 [本轮结果目录](../../../.tools/ces11-test/result) 可供复现。最终成品已经安装到新 VM 的 `tester` 桌面。测试用独立账号和数据目录复现，保留 `tester` 的安装和旧 VM 的数据。
- 已核实的基线包括 Linux 成品构建、lint、typecheck、i18n、16 项适配测试、9,498 项 Vitest 通过（6 项跳过）、11 项 Python 测试通过。实际桌面能冷启动到登录。原生断网验收涵盖注册登录、重新打开后的数据持久化、双窗口同步、12 次原生动作、音频解码和 30 个 UI 场景。[上游测试日志](../../../.tools/ces11-test/result/upstream-tests-final.log) · [原生断网日志](../../../.tools/ces11-test/result/native-offline.log)

## P0 浏览器回归

| 套件 | 本轮结果 |
| --- | --- |
| 根路径 Playwright | 282 项中 232 项通过、15 项失败、35 项因串行用例失败未运行。[日志](../../../.tools/ces11-test/result/browser.log) |
| `/norish` 基础路径 | 10 项中首项失败、9 项未运行。首项找不到 `Open user menu` 按钮。[日志](../../../.tools/ces11-test/result/browser-base-path.log) |
| 页面渲染专项复测 | 补齐 OpenSSL 后 7 项中 6 项通过，Chromium 渲染器设置和连通性测试仍失败。[日志](../../../.tools/ces11-test/result/browser-renderer-retest.log) |

按日志中的 `apps/web/__tests__/e2e/` 路径排查全部 15 个根路径失败。

| 优先排查 | 失败范围与验收要求 |
| --- | --- |
| 离线、账号隔离和首屏 | `offline/offline-sign-out.e2e.ts:15`、`offline/offline.e2e.ts:376`、`ai/first-paint.e2e.ts:856`。核对新版导航栏菜单的可访问名称，验证断网退出提示、账号切换后离线队列隔离、首屏服务端头像。跑通后续串行用例。 |
| 食材编辑和自动补全 | `ai/ingredient-linking.e2e.ts:218` 与 `ai/recipe-enrichment.e2e.ts:175`。页面有顶部和底部两处提交按钮，按明确的表单区域定位，保留保存、取消和自动补全结果的行为断言。 |
| 页面过渡和返回位置 | `ai/page-transitions.e2e.ts:100`（两种动态效果设置）、`:174`、`:253`、`:360`、`:415`。分别验证食谱、编辑页、菜谱集、标签切换、返回位置以及减少动态效果时的表现。 |
| 其余独立失败 | `ai/household-categories.e2e.ts:42`、`ai/page-renderers.e2e.ts:167`、`ai/recipe-provenance.e2e.ts:386`、`ai/unsaved-recipe-changes.e2e.ts:68`。复现分类隔离、Chromium 渲染器连通性、手工设置来源国家的即时更新和取消未保存编辑的确认。 |
| 基础路径 | 按上游 CI 的作用域，只在构建阶段设置 `NEXT_PUBLIC_BASE_PATH=/norish`。在正确的成品上处理菜单定位失败，并跑通全部 10 项。保留对静态资源、媒体、页面路由和请求前缀的断言。 |

每个失败都要说明根因属于应用行为、测试定位或运行环境，并用同一个用例的修复前后结果证明。测试定位可按当前界面调整，业务断言要保留。串行组需要整组复测，以覆盖上次未执行的用例。

## P0 公开网址导入

- 在线核心流程通过，但 `scripts/accept-url-import.mjs` 的 BBC Good Food 菜谱在 120 秒内没有出现。客机直连该网址的请求收到 HTTP 406。先记录应用实际请求、响应、解析链路和界面失败反馈，确认失败发生在哪一层。[在线验收日志](../../../.tools/ces11-test/result/native-online.log)
- 用可控的 HTTPS 菜谱样例验证导入、后台解析、持久化和库内显示，再用客机当前可正常访问的公开菜谱验证成品完整链路。BBC 用例独立记录结果；若仍返回 406，保留证据并检查应用能否及时告知用户失败。

## 交付与验收

- 交付代码补丁、根因说明、复测命令和日志路径。分别列出通过、失败、跳过与因前置失败未执行的数量。
- 在新版镜像重跑根路径 Playwright 全套和 `/norish` 全套。确认此前阻塞的串行用例实际执行。仅复跑单项的结果作为诊断证据。
- 重新构建 Linux 成品，回归与改动有关的 Vitest、lint 和 typecheck。若改动涉及登录、离线状态或导入，复验真实桌面的冷启动、原生断网核心流程和在线导入，保留最初的失败日志。
