# Dopame OS 移植验证记录

> 2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。 [最新证据](codex-build-status.md)。以下历史阶段保留各自对象与范围。

本轮原 Gemini 分工已由 Codex接手，四项文档与实际包审计完成，最新包30图逐图核查和BBC在线导入通过；追加动作跨窗阶段发现一次CSS未附着空白，后续三次探针正常但该偶发故障未解决。另有25个Node依赖自身顶层未匹配许可文本，清单核对不能写成许可全文齐全。[最新补测报告](gemini/validation-report.md)。

0022 将导航栏改为左右边界居中，修复最大化后恢复普通窗口时 Logo 被裁切的问题。局部候选在菜谱库、购物页和滚动后的长详情页三个实际鼠标场景中通过；生产构建含类型检查、格式检查和云端 CI 均通过。[缩放复验证据](codex-evidence/navbar-resize-20261204.json)。上述三场景使用 9db59a8 全包加本地 0021+0022 前端。随后 VM2 安装同一已核验完整云端包，真实鼠标再次确认最大化/恢复不裁切、导航可用，登录、3 条菜谱和已购的 4 eggs 保留；证据包含两个阶段。完整包的独立断网回归另见[成品证据](codex-evidence/ci-7f5ab54-acceptance.json)。

> 2026-12-04 最新进展：完整包fbb8445、CI47313441909成功并独立断网安装复验通过四条核心迁移流程；样式加载恢复三种故障注入及三次新窗通过，补入19项原许可，仍有6项来源/范围缺口。总管纯UI系统限制仍在。[最新状态](codex-build-status.md)、[成品证据](codex-evidence/ci-fbb8445-acceptance.json)。

> 用户于 2026-12-04 澄清：acdev 尽量使用最新版，Dopame 尽量使用 1.2.3 稳定版；每完成一个大阶段提交并推送一次。此前把 acdev / SDK / runtime 全部固定为 1.2.3 属于理解错误。已经完成的 1.2.3 构建和回归仍是有效的版本实测记录；系统镜像、原生 acdes 与工具版本须分别记录。

更新：2026-12-04。本轮稳定工具链回归使用 **acdev、SDK 与配套 runtime 1.2.3**。上游固定 Norish v0.27.0-beta / `0f147fe5cff3b49b763a602da36fcc0d935387e0`。官方计分由主办方决定，本文只记录实际覆盖范围。

## 正式版本的最新成品结果

### 真实鼠标发现的问题与 0021 修复

源码 a8a6a52 修复编辑器份数输入框高度被压缩、数值不可读，以及长表单底部缺少保存入口；顶部和底部按钮共用原保存处理器。已有 3 文件 20 项回归、生产构建含 TypeScript 检查和四文件格式检查通过；云端 CI 47268347814 也已成功。下表保留前一阶段的完整回归范围，不表示本次重跑 9503 项或重新采集 30 场景。

VM2 保留原数据，安装已核验的 9db59a8 完整包后换入本地 0021 前端。真实鼠标/虚拟硬件键盘完成新建两人份菜谱、12 月 9 日晚餐排餐、四人份购物清单、使用新底部按钮保存备注；两个窗口双向勾选同步、关闭主窗口后在剩余窗口写入、关闭全部窗口重开后读回备注与已购状态均通过。[直接操作记录](codex-evidence/direct-mouse-editor-20261204.json)。此测试不代替新云端完整包安装，也不代替官方总管纯界面验收。该阶段的导航栏问题已由后续 0022 通过三场景复验。

### 前一阶段完整回归

Gemini 已在 VM1 的独立 `norish-accept` 账号完成本轮共享后端源码的 Linux 构建和断网成品回归。完整报告：[1.2.3 独立验收](gemini/validation-report-1.2.3-20261203.md)。

| 检查 | 本轮结果 | 证据 |
|---|---|---|
| 本仓回归 | 15/15，通过 Unix socket 大响应、升级流与关闭检查 | [构建记录](gemini/evidence/build-1.2.3.json) |
| 本轮后端严格 TypeScript、Linux check/build | 通过，保留约 1515 MB 后端体积警告 | [构建记录](gemini/evidence/build-1.2.3.json) |
| 注册、退出重登、第二窗口共享登录 | 通过，独立安装包启动 | [核心流程](gemini/evidence/installed-core-1.2.3.json) |
| 断网手动创建、周三晚餐、生成购物清单 | 通过，nft 实际阻断专用 UID 外网 | [断网流程](gemini/evidence/offline-core-1.2.3.json) |
| 双窗口双向同步 | 1680 / 775 ms，无刷新或业务数据注入 | [核心流程](gemini/evidence/installed-core-1.2.3.json) |
| 关闭最后窗口再打开 | 登录、菜谱、排餐与清单均保留 | [核心流程](gemini/evidence/installed-core-1.2.3.json) |
| 原生动作 | 12 次调用，9 次合法、3 次非法参数；不等于总管审批 | [动作记录](gemini/evidence/installed-actions-1.2.3.json) |
| 动作跨窗口同步 | 1279 / 144 ms，无刷新 | [同步记录](gemini/evidence/native-action-sync-1.2.3.json) |
| 四个厨房规划工具 | 5 个 UI 用例通过，含容量不足分支 | [工具记录](gemini/evidence/installed-kitchen-tools-1.2.3.json) |
| 音频 | PCM WAV 解码成功，48000 Hz、单声道、1.2539 s | [音频记录](gemini/evidence/media-decode-1.2.3.json) |
| UI | 30 场景采集、无横向溢出，报告记录抽样人工核图范围 | [UI 审计](gemini/evidence/ui-audit-1.2.3.json) |

Codex 在 VM1 用 `sha256sum` 独立核对构建入口与安装入口一致：`a7f302027f19c43924122b67d91f1dbda0d9c709f02bbb1b0fd8e4245d44f30a`。原 Gemini 摘要中的漏字已修正。正常 Misaka 数据与会话保留，Gemini 的临时测试会话及 nft 规则已清除。

上游完整质量门禁曾通过：lint 17/17、Linux typecheck 21/21、i18n 全语言、9503 个 Vitest 与 11 个 Python 用例。该轮记录见 [质量门禁](codex-evidence/quality-gates.json)；本轮纯后端改动补跑了上述 15 项和严格后端类型检查，不宣称再次重跑全部上游测试。

## 总管：已完成与待完成

已声明六种动作：`search_recipes`、`create_recipe`、`plan_recipe`、`recipe_to_groceries`、`list_groceries`、`set_grocery_done`。处理器沿用当前登录会话和原版服务器鉴权，写入使用直接 HTTP 传输，不把离线排队误报为已保存。输入验证、取消信号和响应失败均保留错误边界。

1.2.3 正式成品已通过原生动作回归，`approved:false` 调试结果不能充当总管自然语言或审批通过。旧系统桌面包 0.0.7 缺少 `backend.program`，原系统代理对 `backend.serve` 拒绝授权。

Codex 在独立账号和目录，保持 **1.2.3 runtime** 不变，明确加载官方桌面包 0.1.0，按 SDK 支持的 stdio 协议启动后台，已收到模型实际回复“连接成功”。随后真实总管尝试查询/创建，但 `apps.list`、`inspect.snapshot`、`backend.appId` 均被 1.2.3 本地主机会话报告不支持，请求超时；独立只读核对 `total:0`，没有写入菜谱。该会话还提示系统风险审批器不可用，业务、审批及纯界面操作未通过。此为桌面兼容诊断，不能等同于原系统桌面已修复或加分通过。最新步骤见 [总管诊断状态](codex-boss-123-status.md)。未修改 OS 审批策略，未伪造批准结果。

## 26.11 兼容性参考（非正式赛事证据）

旧归档曾在官方 Dopame 26.11 / acdev 2.0.7 / acdes 0.2.1 上完成冷启动、持久化、六种原生动作、音频和外部网址导入；历史证据见 [兼容记录](codex-evidence/dopame-26.11-compat.json)。

后续局部替换候选后端入口的参考实验，验证了共享目录的 pathname Unix socket 可以跨窗口网络命名空间通信。`instance.lock` 选主，其余窗口通过原始 HTTP/升级流转发到同一后端。双窗口正常鼠标事件双向同步观测为 3259 / 1474 ms（包括切换和读取开销）；关闭主窗口后自动接管并能通过界面写入、从服务器读回。切换约 3 秒，期间一次读取失败；强杀、断电、大负载未测。不能再描述为“系统绝对禁止共享”，也不能描述为最终完整压缩包已在新版复验。

参考环境真实总管已执行六动作，独立页面核对菜谱、2026-12-09 周三晚餐、四人份番茄 400g / 鸡蛋 4 个和勾选状态。Flash 首次曾多加盐，Pro 严格参数复测正确。没有触发系统确认页，不作为审批通过；参考环境的自然语言结果不替代 1.2.3 验收。

## 服务、媒体与交付边界

保留原版 PostgreSQL、Valkey、队列与实时服务，均使用私有 Unix socket。NixOS 兼容分支使用 nix-ld 和持久化目录回退；1.2.3 直接路径已复验，未为新版实验升级正式 SDK 或运行时。

随包提供 Python 3.15、Obscura 与 FFmpeg 7.0.2-static，来源和许可证见 README、THIRD_PARTY_NOTICES 及 runtime/notices。计时器采用由原音效转换的 PCM WAV；视频播放仍依赖目标系统解码器。BBC Good Food（1.2.3）和 Allrecipes（26.11）导入曾成功，后续已在7f5ab54实际完整包通过BBC公开网址导入，见本页最新补测报告；未扩展为任意网站均通过。

本阶段 a8a6a52 的云端 CI、下载摘要和独立断网安装复验均已通过；未发布 Release。最新归档身份和实际覆盖范围见[构建状态](codex-build-status.md)，旧本地归档仍保留历史身份。

重跑入口：`scripts/accept-installed-offline.sh`、`scripts/accept-installed.mjs`、`scripts/accept-ui.mjs`。环境变量不能替代真实防火墙设置；断网运行器需 root 建立并清理 nft 规则，应用以独立用户运行。

## 归档后独立复验

2026-12-04 从最终本地 tar.gz 重新安装至 `norish-accept`，入口 SHA256 与已验收构建一致。再次通过断网核心四流程（双窗口 1548 / 764 ms）、12 次原生动作（同步 1205 / 49 ms）、5 个规划用例和音频解码；正常 Misaka 会话保留，无残留 nft 表。宿主归档 SHA256 与 Linux 导出一致，文件 526707502 bytes。见 [归档身份与验收汇总](codex-evidence/exported-1.2.3-acceptance.json) 及 [核心证据](codex-evidence/exported-1.2.3/codex-installed-core.json)。这次没有再次重跑 30 张 UI 截图。该段是旧本地归档历史；后续真实总管声明动作和系统规则审批已通过，纯界面仍未通过，见最新总管报告。
