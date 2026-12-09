# Norish for Dopame OS

将 [Norish](https://github.com/norish-recipes/norish) 迁移到 Dopame OS，保留账号、菜谱、排餐、购物清单和多窗口同步，新增四个本地厨房规划工具，提供六个总管 Actions。上游基线 v0.27.0-beta，AGPL-3.0。

CLI、SDK 和构建 runtime 使用 **1.2.3-ces.11**，对应 `acdev vm fetch` 下载的 `20261209-1` 镜像。认证跳转保留原生文档并等待客户端会话刷新。此前的 1.2.3 验收涵盖 16 次独立冷启动、普通账号隔离、两轮完整核心流程及认证后 6 次原生动作调用。[认证修复与回归](docs/codex-auth-navigation-fix.md)

历史完整包95afbd3已安装验证四条核心流程、12次原生动作、六个规划用例和31张界面截图；真实总管在额外VM3官方组件诊断环境完成六种动作、8次业务调用。历史包、当前源码开发验证及正式评测分别记录，见[交付清单](docs/codex-delivery-checklist.md)。总管跨进程纯界面读取按官方FAQ使用Actions；本轮结果不代替主办方对最后main的独立构建与验收。

## 赛事提交

正式交付对象是主办方指定仓库最后一次提交的 **main 源码**，由主办方统一打包。无需另行制作、下载或提交自制安装包；下面的手动安装仅供本地预览与历史测试复核。最后处理的认证项已完成本轮修复和回归；正式结果以主办方对最后main的独立构建与验收为准。

2026-12-05已重新逐项核对官方选手指南、Norish项目卡和飞书FAQ，见[最终交付复核](docs/codex-final-delivery-review.md)。

按官网更具体标准追加同账号、同数据目录双轮及主题设置重开检查，修复关窗时先停数据库导致的连接池异常；修复后两轮通过，捕获日志未处理异常均为0，见[退出顺序修复](docs/codex-shutdown-order-fix.md)。

## 本地预览安装与启动

面向 Dopame OS / Linux x86_64。成品已包含 PostgreSQL、Valkey、Python、解析服务和媒体工具，目标机首次启动无需现场安装这些依赖；在线菜谱导入和模型服务需要网络，手工菜谱、排餐和清单可离线使用。

1. 从仓库 [Actions](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions) 选择目标提交的成功构建，下载对应 package artifact；外层 ZIP 中有 Linux tar.gz、SHA256 和元数据。
2. 在 Linux 校验 tar.gz 的 SHA256，再解压。解压后的 norish-dopame-linux-x64 **目录内容**应放入当前用户的 $XDG_DATA_HOME/acde/packages/norish-dopame/，默认是 ~/.local/share/acde/packages/norish-dopame/；package.json 应直接位于该目录。保留执行位和软链接，不要用 Windows 解压内层 Linux tar。
3. 在 Dopame 应用列表打开 Norish，在应用内注册自己的账号；应用不内置默认账号。首次启动初始化私有服务，等待登录页面出现。
4. 更新前关闭所有 Norish 窗口，只备份/替换程序目录，保留应用数据；不要清空 HOME。安装包与业务数据分开管理，详见 [安装和包身份](docs/codex-linux-delivery.md)。

当前已安装验证包的完整 SHA256、BUILD_ID、CI 和下载位置以 [归档元数据](docs/codex-linux-artifact.json) 为准；其他提交的新包应使用其自身附带元数据，不能沿用旧包摘要。

## 原项目

- 地址 https://github.com/norish-recipes/norish
- 迁移基线 v0.27.0-beta。源码作为 upstream 子模块引入，具体提交由 Git gitlink 固定。
- 许可证 AGPL-3.0，随迁移保留原许可证及署名。

## 改了什么

上游子模块固定为 `0f147fe5cff3b49b763a602da36fcc0d935387e0`，构建时在副本应用补丁；不直接改写上游。完整逐项说明见 [补丁索引](patches/README.md)。

| 适配 | 原因及对应实现 |
| --- | --- |
| 本地前后端与私有服务 | `0001` 将缓存接入 Unix socket，`0002–0003` 生成可独立运行且包含样式的前端，`0009` 接入随包解析服务；`src/server.ts` 管理启动、数据目录和同源转发。 |
| 核心控件语义与窗口 | `0004–0008`、`0010`、`0015`、`0018` 为输入和按钮补名称、接入窗口与六个 Actions；适配实现位于 `src/dopame-window.tsx`、`src/dopame-actions.tsx`。 |
| 原生页面和布局 | `0011–0014`、`0019–0022` 修复页面透明、详情样式加载、滚动定位、编辑操作栏与深色文字，使长表单和窄窗口可操作。 |
| 音频、媒体与图片 | `0016–0017` 使用可解码的 PCM 音效和随包 FFmpeg；`0023` 保留生产 HEIF 转换依赖，避免生产包缺失转换模块。 |
| 认证导航 | `0024` 在原生环境刷新会话后进行页面内跳转，规避整页重载的空白触发路径；保留普通浏览器行为及账号权限。 |
| 服务退出 | `src/server.ts` 让上游先清理HTTP、队列和连接，再由退出处理停止随包数据库，修复关窗时连接池未处理异常；保留异常日志和退出时限。 |
| 厨房规划 | `src/` 中新增四个本地工具，输入与验证步骤见下文，不改动上游业务记录。 |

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

需要 Node.js 26、Bun 1.4.5、acdev 1.2.3-ces.11、curl 和 tar。构建时联网，依赖随成品一起打包。干净检出后执行以下命令。

```sh
git submodule update --init --recursive
bun install --frozen-lockfile
node scripts/prepare-upstream.mjs
cd .work/upstream
SKIP_PARSER_API_INSTALL=1 bun install --ignore-scripts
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

CI 使用上述构建顺序。`scripts/install-acdev-ci.mjs` 固定 1.2.3-ces.11 安装器的 SHA-256，由官方安装器校验 SDK 和运行时归档。

## 服务

随包 PostgreSQL 17.12 和 Valkey 9.2.1。PostgreSQL 使用应用私有目录中的 `.s.PGSQL.5432`，Valkey 使用 `v.sock`，均不监听外部 TCP。Valkey 另带 Ubuntu OpenSSL 3.0.2 兼容库，保留相应许可证。在 `1.2.3` 运行时下，数据库、上传文件和认证密钥保存在 `ACDE_APP_DATA`。

现场安装的应用服务：无。目标机需已有 Dopame OS；使用总管时由系统配置模型服务，密钥不随应用提供。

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

规划工具都有字段标签、错误文字和可选择复制的结果文本。输入变化后旧结果会清空。排程与分工采用启发式算法，不保证最优；备菜日期只按用户输入的保存天数计算；预算只比较同币种的手动估价。空输入、错误日期、负数、小数分钟和格式错误应显示错误，不能生成伪成功结果。已测范围见 [规划证据](docs/codex-evidence/ci-95afbd3/installed-codex-kitchen-tools.json)。

另有适配入口：**Open app link** 可粘贴打开本应用的菜谱或分享链接；**Open another window** 打开同一用户的第二窗口。它们服务于平台迁移，不作为额外新增功能分申报。

## 总管 Actions

先在 Norish 登录，再让总管发现应用并调用声明动作；操作使用当前登录用户权限。按照官方 FAQ，第三方应用由 Actions 提供总管操作入口，不要求总管跨进程读取其页面。系统是否需要人工确认取决于原生策略，不能把应用成功返回等同于用户已审批。

测试样例：新建唯一名称的两人份番茄炒蛋（番茄 200 克、鸡蛋 2 个；步骤“切番茄并打散鸡蛋”“炒熟鸡蛋后加入番茄翻炒”），排入 2026-12-09 Dinner，再按四人份生成清单。

| 动作 | 对应任务及测试数据 | 预期结果 |
| --- | --- | --- |
| search_recipes | 用唯一菜谱名作为 search；创建前后各查询一次 | 返回当前用户可见的 ID、名称、份数；创建后找到新菜谱 |
| create_recipe | 上述 name、servings=2、两项 ingredients 和两条 steps | 只创建一次，成功返回 recipeId，界面能查看食材与步骤 |
| plan_recipe | recipeId、date=2026-12-09、slot=Dinner | 当天晚餐出现菜谱；此动作不自动生成清单 |
| recipe_to_groceries | recipeId、servings=4 | 清单得到番茄 400 克、鸡蛋 4 个 |
| list_groceries | 空对象 | 返回清单 ID、数量、单位和完成状态 |
| set_grocery_done | 使用查询返回的鸡蛋 groceryId，isDone=true | 鸡蛋为已购；再次查询及 UI 状态一致 |

参数上限、JSON 调用和失败处理见 [动作接口](docs/codex-actions-handoff.md)。创建、排餐、加入清单可能产生累加；响应中断时先查询，不要盲目重试。多窗口状态应无需手动刷新同步。新账号已有数据时以本次新增量核对，不假定清单为空。

12 次原生动作和独立 UI 回归属于稳定 1.2.3 实测；真实总管 8 次业务调用及系统规则批准属于 VM3 诊断环境，两者不混称。另一次用户授权的“只这一次”人工确认使用独立夹具，不是 Norish 删除业务测试，不自行认定赛事加分。

## AI 工具

使用 OpenAI Codex 辅助代码迁移与实现，Gemini 辅助排查、检测、验收及文档整理。实际结果以保存的证据为准。
