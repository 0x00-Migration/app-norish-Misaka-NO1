# Norish for Dopame OS

> 2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。 [最新证据](docs/codex-build-status.md)。以下历史阶段保留各自对象与范围。

> 2026-12-04 最新进展：完整包fbb8445、CI47313441909成功并独立断网安装复验通过四条核心迁移流程；样式加载恢复三种故障注入及三次新窗通过，补入19项原许可，仍有6项来源/范围缺口。总管纯UI系统限制仍在。[最新状态](docs/codex-build-status.md)、[成品证据](docs/codex-evidence/ci-fbb8445-acceptance.json)。


> 用户于 2026-12-04 澄清：acdev 尽量使用最新版，Dopame 尽量使用 1.2.3 稳定版；每完成一个大阶段提交并推送一次。此前把 acdev / SDK / runtime 全部固定为 1.2.3 属于理解错误。已经完成的 1.2.3 构建和回归仍是有效的版本实测记录；系统镜像、原生 acdes 与工具版本须分别记录。

本轮已完成 **acdev / SDK / runtime 1.2.3** 的稳定工具链回归。最新后端已由独立账号在该版本完成断网成品复验：注册登录、手动创建菜谱、周三晚餐与购物清单、双窗口双向勾选同步（`1680 / 775 ms`，无刷新或调试注入），并核对关闭最后窗口后的持久化。证据见 [1.2.3 独立报告](docs/gemini/validation-report-1.2.3-20261203.md) 和 [实际验证记录](docs/codex-validation-report.md)。26.11 / 2.0.7 的实验仅作兼容性参考。

完整上游测试（9503 个 Vitest 用例和 11 个 Python 用例）、全仓 lint/typecheck/i18n 已通过；本轮 Linux 后端严格类型检查、**15 项本仓回归**、生产构建、12 次原生动作、规划工具、音频和 30 场景 UI 复验通过。新官方原生 OS 的真实总管业务与系统规则审批已通过；纯界面仍未通过，Dopame 1.2.3 稳定版结果也未认定，不预认定加分。当前阶段已授权提交推送，最终包fbb8445云端及下载包复验已通过，发行归档身份以对应元数据和构建状态为准，旧归档不能代替新构建的验收结果。

## 原项目

- 地址 https://github.com/norish-recipes/norish
- 迁移基线 v0.27.0-beta。源码作为 upstream 子模块引入，具体提交由 Git gitlink 固定。
- 许可证 AGPL-3.0，随迁移保留原许可证及署名。

## 开发

需要 Bun 1.4.5 和官方 acdev 及其配套运行时。工具安装和项目检查的实际结果见开发进度文档。

Windows 开发工具可安装在工作区父目录的 .tools 中，scripts/dev.ps1 会将该目录加入当前进程的 PATH。

下面的 acdev 命令要求先准备完整 runtime。Windows 上的原生服务来自 Linux 构建产物，最终应用包以 Linux x86_64 构建为准；新检出不能直接跳过服务准备运行 dev。

```powershell
git submodule update --init --recursive
bun install
./scripts/dev.ps1 doctor
./scripts/dev.ps1 check
./scripts/dev.ps1 build
./scripts/dev.ps1 dev
```

安装 Dopame 桌面包后，可运行 ./scripts/dev.ps1 dev -Desktop。

### 从源码构建完整 Linux 包

需要 Node.js 26、Bun 1.4.5、acdev 1.2.3、curl 和 tar，构建时联网，目标系统首次运行不现场安装依赖。干净检出后执行：

```sh
git submodule update --init --recursive
bun install --frozen-lockfile
node scripts/prepare-upstream.mjs
cd .work/upstream
bun install --ignore-scripts
cd apps/web
SKIP_ENV_VALIDATION=1 NODE_ENV=production DATABASE_URL=postgresql://build:build@localhost:5432/build NEXT_TELEMETRY_DISABLED=1 node --import tsx node_modules/next/dist/bin/next build --webpack
cd ../../../..
node scripts/prepare-services.mjs
node scripts/prepare-media.mjs
node scripts/package-upstream.mjs
node scripts/prepare-import-services.mjs
node scripts/prepare-notices.mjs
node scripts/finalize-linux-runtime.mjs
acdev check --platform linux
acdev build
```

已有 `.work/upstream` 时改用 `node scripts/sync-upstream.mjs`，不要删除其中的调试改动。同步后依赖声明如有变化，重新安装工作副本依赖再构建。Windows 前端构建入口为 `scripts/build-upstream.ps1`，不承担 Python/Linux 原生服务构建。

CI 使用上述完整构建顺序。`scripts/install-acdev-ci.mjs` 保留官方安装器的校验，仅为已遇到的 1.2.3 运行时文件名差异作兼容；安装器快照改变会停止，不能跳过校验继续安装。干净 Linux 检出已完成实际构建；云端运行结果以仓库 Actions 为准。

## 服务

随包 PostgreSQL 17.12 和 Valkey 9.2.1。PostgreSQL 使用应用私有目录中的 `.s.PGSQL.5432`，Valkey 使用 `v.sock`，均不监听外部 TCP。Valkey 另带 Ubuntu OpenSSL 3.0.2 兼容库，保留相应许可证。在 `1.2.3` 运行时下，数据库、上传文件和认证密钥保存在 `ACDE_APP_DATA`。

面向 **Dopame 26.11 (`acdes 0.2.1` NixOS `bwrap` 沙箱)** 的兼容适配（`src/nixld-sandbox.ts`、`src/server.ts`、`scripts/finalize-linux-runtime.mjs`）：
- 构建期将 6 个动态链接 ELF（`postgres`、`initdb`、`valkey-server`、`python3.15`、`obscura`、`obscura-worker`）封装为 `<bin>.bin` + `#!/bin/sh` 包装器，并在运行时检测缺少 `/lib64/ld-linux-x86-64.so.2` 时通过 `/run/current-system/sw/share/nix-ld/lib` 动态加载器与 `LD_LIBRARY_PATH` 启动（`server.ts` 也会为 `sharp` 等 `.node` 原生扩展自动重执行注入 `nix-ld` 库目录），同时完全兼容有标准 `/lib64` 的 `1.2.3`/Ubuntu 环境。
- 当检测到 `ACDE_APP_DATA` 位于沙箱 `--tmpfs` 且存在 `acfs`/宿主持久挂载目录 `$HOME/.cache/acde/apps/<appId>` 时，自动将数据根目录迁至 `$HOME/.cache/acde/apps/<appId>/app-data`，使关闭最后窗口并重开后账号、菜谱、排餐和购物清单完整保留。
- 因 `acdes 0.2.1` 为每个窗口启动独立网络/PID 沙箱，使用 `instance.lock` 选出一个后端，通过应用共享目录的 pathname Unix socket 转发其他窗口的 HTTP/升级连接。参考实验已验证双向同步和主窗口退出后的接管；切换约 3 秒，期间请求可能失败。尚未完成该版本新压缩包的完整安装回归，不作正式赛事证据。

页面、原版自定义服务及动态资源通过 `backend.files` 打包，应用私有 HTTP 端口为 80。可信来源为 `http://acde.local`，兼容旧运行时转发的 `http://localhost`。当前兼容并实测过 `acdev/runtime 1.2.3` 与 `acdev 2.0.7` / `acdes 0.2.1`。

新增随包实现提供 Python 3.15.0 和 Obscura 0.2.7-norish.1。Python 解析服务使用 `p.sock`，Obscura 使用启动时分配的 `127.0.0.1` 端口，均由 Bun 后端管理，数据和缓存写入活动应用数据目录。Python 依赖来自固定上游 `uv.lock`，构建工具 `uv` 固定 0.13.9，二进制归档和锁定依赖须通过校验。新服务已在 Linux 构建启动，BBC Good Food（1.2.3）与 Allrecipes（26.11 `acdes-proxy` 经 Obscura + Python 3.15）公开菜谱网址导入均已实测通过；FFmpeg 7.0.2-static 已固定来源、哈希及 GPL-3.0 文本随包，后端显式指定二进制路径。计时器改用原音效转换的 PCM WAV（`48000 Hz` 单声道，`1.2539 s`，`AudioContext` 实测解码通过）；网页视频仍取决于目标系统解码器，不能将转码工具存在等同于任意视频可播放。

首次启动不下载在线食材目录，离线手动录入可使用本地业务流程。

## 核心功能怎么验

1. 注册新账号，退出并重新登录，第二窗口共享登录状态。
2. 离线新建番茄炒蛋，填写食材、用量和步骤，重启后重新查看。
3. 将菜谱加入周三晚餐，生成对应购物清单。
4. 两个窗口打开购物清单，分别勾选和取消同一条食材，观察另一窗口无需刷新即可同步。

以上四条已在 1.2.3 目标系统隔离断网整例通过；可在 Linux 构建环境执行 `sh scripts/accept-core-offline.sh`（开发会话）或 `sh scripts/accept-installed-offline.sh`（独立账号成品安装复验）。运行器需要 root 创建临时 nft 规则，应用仍以独立用户运行，结束自动清理规则；路径针对本项目现有 VM。新版共享后端的额外实验与正式 1.2.3 验收分开记录。

在已验证的 Linux 构建环境运行 `node scripts/export-linux.mjs`，可将 `.acde` 的成品目录、许可证与说明导出到 `.work/releases/`，附带 SHA256 与构建元数据。归档保留执行位和符号链接，排除测试、失败日志和开发会话资料。解压后的 `norish-dopame-linux-x64` 目录放入目标用户的 `$XDG_DATA_HOME/acde/packages/`（默认 `~/.local/share/acde/packages/`），即可由 Dopame 发现。

## 新功能

在应用右下角先点击展开 **Norish 工具 / Norish tools** 折叠菜单（`<details>`），其中包含 **Kitchen planning tools（厨房规划工具）**、**Open app link（打开应用链接）** 与 **Open another window（打开另一个窗口）**。四个本地规划工具已构建部署，实际 UI 样例与容量不足用例通过；是否独立计分仍待官方审核。它们使用手动输入，不更改菜谱、排餐和购物记录；关闭或重载应用会丢失未复制的工具输入与结果。

| 工具 | 用途 | 验证方法与预期结果 |
| --- | --- | --- |
| 错峰烹饪 | 根据可用灶眼安排相互独立的烹饪任务，展示各灶眼开始/结束时间 | 输入 `煮饭 | 20`、`炒蛋 | 8`、`炒青菜 | 5` 三行，设 2 个灶眼 → 总用时 20 分钟，依次完成需 33 分钟，每个灶眼上的任务不重叠。改成 1 个灶眼 → 33 分钟。 |
| 备菜日期倒排 | 根据食用日期和用户输入的可保存天数，计算最早备菜日期并按日期排序 | 开始日期设 2026-12-03，输入 `咖喱 | 2026-12-06 | 2` → 12 月 4 日可开始；保存天数改成 0 → 当天备菜；改成 10 → 最早为开始日期 12 月 3 日。 |
| 菜单预算比较 | 汇总两份菜单的预计费用，比较预算差额和节省金额 | 预算 40；A 输入 `炒蛋 | 12.50`、`蒸鱼 | 30.00`；B 输入 `咖喱 | 25.00`、`青菜 | 8.00` → A 42.50、超支 2.50；B 33、剩余 7；B 少花 9.50。 |
| 家庭备菜分工 | 按每人可投入的分钟数分配完整任务，列出未分配任务 | 任务 20、8、5 分钟；成员 `小明 | 20`、`小红 | 15` → 小明 20 分钟、小红 13 分钟，所有任务分配。改为每人 5 分钟 → 超出容量的任务单独列出，不能显示全部完成。 |

规划工具都有字段标签、错误文字和可选择复制的结果文本。输入变化后旧结果会清空。排程与分工采用启发式算法，不保证最优；备菜日期只按用户输入的保存天数计算；预算只比较同币种的手动估价。空输入、错误日期、负数、小数分钟和格式错误应显示错误，不能生成伪成功结果。更多边界交 Gemini 检测。

另有适配入口：**Open app link** 可粘贴打开本应用的菜谱或分享链接；**Open another window** 打开同一用户的第二窗口。它们服务于平台迁移，不作为额外新增功能分申报。

## 总管

页面语义补丁已补充核心字段、图标按钮、日期按钮、标签和主图名称，核心流程语义操作已在断网 UI 整例通过；真实总管直接操作界面的业务闭环仍待验收。

已声明并实现六个动作：`search_recipes`、`create_recipe`、`plan_recipe`、`recipe_to_groceries`、`list_groceries`、`set_grocery_done`。参数和用途见 `acde.config.jsonc`，调用交接见 [总管动作](docs/codex-actions-handoff.md)。沿用当前登录会话和原版服务鉴权；写入只有收到后端成功结果才报告完成，响应中断时应先查询结果，不能直接重试创建或累加购物项。

六个动作已在 `1.2.3` 配套运行时完成 12 次原生调用与边界验证，调试结果不代表总管审批通过。26.11 参考环境已用真实总管完成六动作调用及页面核对，但未触发系统确认页。1.2.3 的独立兼容诊断已使用官方 stdio 桌面后端打通模型回复；真实业务调用被本地主机会话缺少 `apps.list`、`inspect.snapshot` 等接口阻断，且系统风险审批器不可用，业务与审批未通过。具体版本、官方桌面包差异和证据边界见 [总管诊断](docs/codex-boss-123-status.md)。

## AI 工具

使用 OpenAI Codex 辅助代码迁移与实现，Gemini 辅助排查、检测、验收及文档整理。实际结果以保存的证据为准。
