> 历史阶段记录（2026-12-03 更新）：当前结果以 [验证记录](codex-validation-report.md)、[构建状态](codex-build-status.md) 和 codex-linux-artifact.json 为准；旧包摘要及未完成清单不代表当前状态。

# Codex 本轮实现完成交接

最新状态：Gemini 已暂停释放现场，Codex 已接续部署完整包并实际执行接口、规划工具和网址导入验证。此文下面的“源码待构建”属于交接时的历史状态；当前结果统一见 codex-validation-report.md，仍不得宣称所有核心流程或官方加分已通过。

## 收到 Gemini P0 报告后的接续

Gemini 已在 two-window-diagnosis.md 提供根因与对照证据。Codex 将其候选补丁纳入正式补丁链，命名为 patches/0011-disable-page-view-transition.patch，避免占用已有 0005 编号。该补丁去掉页面模板的 React ViewTransition，保留容器和 BackLink。

更新：0011 已单独应用到现有构建副本并完成生产构建；交付 `.work/p0-page-transition.tar.gz`，部署说明与元数据见 codex-build-status.md、codex-p0-artifact.json。虚拟机仍未被 Codex 改动。下面“未构建”的总体说明仍适用于本轮其他新增功能，不适用于这个单独的 P0 修复产物。

Gemini 目前验证的是 A 窗口操作、B 窗口 DOM 接收勾选与取消事件；B 窗口在旧构建中仍不可见。不能据此写成完整 B→A 真实操作已通过。请 Gemini 在部署修复包后负责更新验收脚本：匹配正确版本的 driver、实际复选框名称（例如“个 鸡蛋”），且勾选项进入完成分组后先展开再操作；保留单次失败和同步延时的证据。双窗口均可见、无需调试注入和刷新，才可关闭该阻塞项。

2026-12-03。用户要求 Codex 趁 Gemini 排查期间完成剩余实现。本轮只开发源码、构建脚本与说明，没有更新 `.work/upstream` 的活动构建副本、`runtime` 或虚拟机，也没有运行验收。虚拟机现有版本不含这些新改动。完整通过结论仍必须由 Gemini 提供。

## 新交付的实现

1. 六个总管动作，见 codex-actions-handoff.md；两个辅助读取动作支持调用方查找菜谱和购物项 ID。
2. 核心界面的语义补丁 0008、主图名称与 18 语言补丁 0010，以及应用内链接入口，见 codex-ui-handoff.md。0010 已补掉先前交接中剩余的主图星标文字缺口。
3. 完整的网址导入随包准备链：scripts/prepare-import-services.mjs 在 Linux x86_64 构建机器下载并准备 Python 3.15.0、原版 uv.lock 锁定的解析依赖、yt-dlp 模块，以及 Obscura 0.2.7-norish.1 的 render+stealth 发行包。构建工具 uv 固定 0.13.9，uv 与 Obscura 归档校验 SHA256；Python 下载由该固定 uv 的内置发行清单管理，依赖安装要求锁定哈希。实测 jstyleson 只提供源码包，因此构建阶段允许 sdist，并通过 python-build-constraints.txt 固定构建工具；不会在目标首次运行时编译或安装。该准备链现已在 VM 实际构建成功。
4. 后端启动导入服务：Python uvicorn 监听 `$ACDE_APP_SOCKETS/p.sock`，node:http 客户端经 socketPath 请求；Obscura 仅监听 127.0.0.1，启动时由随包 Python 原生 socket 获取空闲端口，使用临时 CDP token。所有子进程留在运行时进程组，日志和退出交给已有启动管理。导入服务缓存/临时文件放应用数据目录；Python 禁止向安装目录生成 pyc。
5. 原版 Page Renderers 设置可能保存旧 Obscura 端口，因此 0009 在 Dopame 模式使用每次启动的实际 endpoint/token，保留管理员 enabled 选择。Python 健康检查确认就绪后才加载原版服务；原版把该解析器视为已运行服务，不再自行创建 detached 子进程。
6. yt-dlp 使用随包 Python 中的锁定模块，在应用数据 bin 目录生成启动器，不在首次使用时安装 Python。视频转码所需 ffmpeg 尚未在本轮新增随包；视频导入、转码及相应管理更新不在已完成验证范围，不能因基础网址导入实现而宣称这些可用。
7. 四个厨房规划工具：错峰烹饪、备菜日期倒排、菜单预算比较、家庭备菜分工。实现为 src/kitchen-planning.ts、src/dopame-kitchen-tools.tsx，入口在 Dopame 浮动工具栏；本地计算，无外部服务，不改写已有业务记录。用途和具体验证例见 README。
8. 打包收尾：backend.files、CI、ELF 检查和归档执行位已包含新服务。归档额外带 Python 项目的源码及 lock，便于在 Linux 端准备服务。PostgreSQL COPYRIGHT 从“存在缓存才复制”改为固定版本下载、校验并必带。CI 安装器兼容已遇到的 acdev 1.2.3 归档文件名差异，仅修改三个路径拼写，固定官方安装器快照哈希并保留其下载校验；仍需实际 CI 验证。

## 构建顺序

先完成 Gemini 正在做的双窗口原始故障采集，再替换产物。已有工作副本用 `node scripts/sync-upstream.mjs`，不要直接删除。新检出则用 prepare-upstream。更新工作副本依赖后，先构建原版前端，再运行 prepare-services、package-upstream。

新配置现在要求 Python 和 Obscura。必须在 Linux x86_64 运行 `node scripts/prepare-import-services.mjs`，然后 finalize-linux-runtime、acdev check 和 build；不要跳过这个步骤直接使用新的 backend.files 启动旧包。GitHub workflow 已加入该顺序。Windows 仍只承担前端构建与源码准备。若走 archive-linux 推送到 guest，它会带上 Python 项目最小构建输入；该归档本身不代表新服务已准备或验收通过。

**请特别回归 sync-upstream 的重复调用。** 若后续补丁改变前一个补丁的上下文，reverse-check 可能需要调整；失败时不能覆盖或丢弃当前构建副本。所有脚本、源码和补丁均待 Gemini 检测。

## Gemini 新增检测项

- 0006–0010 的顺序应用、重复同步、冲突保护、TypeScript、Next.js 生产构建与最终 Linux 包。原版 CONTRIBUTING/AGENTS 要求的 lint、typecheck、test、i18n 和 build 检查按适用范围执行，记录未执行项。
- 新安装器快照下载哈希是否匹配、修改路径是否与 1.2.3 实际归档一致；不要为了通过构建取消校验。
- Python 构建锁及 wheel 是否支持 3.15；运行程序所需 ELF/共享库、Python 迁移安装目录后的标准库/扩展加载、Obscura-worker 定位、执行位、许可证文件是否齐全。uv/Obscura/版权文件下载失败的原始输出需保留，交 Codex 修复，不要临时改成现场安装。
- 无 Python/uv/Chromium 的干净目标环境，首次启动无依赖下载；网页导入本身允许联网。重启后动态 Obscura endpoint/token 生效。关闭最后窗口或后端停止后，Python、Obscura 及 worker 全部退出。
- `/proc`/socket 证据：PostgreSQL/Valkey/Python 使用私有 Unix socket，Obscura 只有动态 127.0.0.1 监听。模拟端口被占、子进程异常和网络失败，应用不能报告虚假导入成功。
- 网址导入至少验证一张含 Recipe JSON-LD 的真实公开网页：标题、食材、用量和步骤保存后可查看；另验证导入失败、断网、重复链接、应用重启和原核心流程回归。用语义操作，不按像素坐标。
- Python Unix transport：GET 健康检查、Unicode POST、非 2xx、取消、连接关闭、32 MiB 限制及原 TCP 回退。防止挂起或把失败转成空成功。
- 四个新工具按 README 的样例和边界执行；输出能被语义树读取和键盘复制，输入变化后旧结果被清空。规划是启发式计算，不得宣称最优排程或给定容量下绝无可行解；保存天数是用户输入，不自动推断食品保存期限。
- 补齐新的 Python/Obscura/依赖许可证和来源到 Gemini 所有的 THIRD_PARTY_NOTICES.md、service-inventory.md；原有报告里的 COPYRIGHT 条件复制缺口已改源码，但需干净构建验证后再关闭。
- 汇总所有失败给 Codex 修复。不得将“有源码/构建成功/工具调用成功/总管实际操作通过”混为同一结论，不预申报 +15/+20 分。

## 固定来源

- Obscura 版本与用途沿用固定 Norish docker/obscura/pin.env 和 Dockerfile；发行归档及校验见 [官方发行资产](https://github.com/norish-recipes/obscura/releases/expanded_assets/v0.2.7-norish.1)。
- uv [0.13.9 发行版](https://github.com/astral-sh/uv/releases/tag/0.13.9)；[CLI 文档](https://docs.astral.sh/uv/reference/cli/)说明 install-dir、no-bin、export 和安装参数。
- PostgreSQL 版权来源固定为 [REL_17_12/COPYRIGHT](https://raw.githubusercontent.com/postgres/postgres/REL_17_12/COPYRIGHT)。
