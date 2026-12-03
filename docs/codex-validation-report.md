# Dopame OS 移植验证记录

2026-12-03，目标为 Dopame OS 20261122、acdev/runtime 1.2.3、Linux x86_64。上游固定 Norish v0.27.0-beta / 0f147fe5cff3b49b763a602da36fcc0d935387e0。以下为实际本地结果，官方验收与加分由主办方决定。

## 源码与完整质量门禁

- 全仓 lint：17/17 任务通过；保留上游已有警告。
- 全仓 typecheck：Linux 21/21 任务通过。
- i18n：全部语言完整性检查通过。
- 完整上游 test:run：14/14 任务通过，9503 个 Vitest 用例及独立的 11 个 Python unittest 通过。首次运行发现六个 Web 失败，已修复新增模糊样式，并适配账号可访问名称与新增动作桥接的单元测试隔离，未移除断言。
- 本仓新增业务与传输回归：Windows Node 26 和 Linux 下各 11/11 通过，涵盖排程容量、日期、金额、非法输入、Unix socket、状态码、断流、取消和体积限制。
- 干净 Linux 检出：安装器下载校验、Bun 安装、Next webpack 生产构建、TypeScript、21 页生成、服务准备和 acdev check/build 均通过。
- 0012–0018 补丁已包含；sync-upstream 连续两次执行通过。上游子模块未改。

结构化结果见 codex-evidence/quality-gates.json。完整私有日志在工作区 .work/quality，失败记录不进入安装包或公开仓库。

## 成品安装与核心流程

四条核心流程已在隔离断网开发测试与独立账号的成品安装测试通过。成品从 ~/.local/share/acde/packages/norish-dopame 发现，启动参数不加载 Norish 项目。

1. 注册新账号、退出并重新登录、另一窗口共享登录。
2. 离线手动创建番茄炒蛋，填写食材、数量和步骤，关闭最后窗口后重开验证。
3. 加入当周周三 Dinner，并生成购物清单。
4. 两窗口双向勾选与取消，无刷新及调试注入。

首次真正安装发现 Node 启动无法解析仍为 TypeScript 的工作区模块，已改用固定上游 Docker 生产编译器，编译全部 984 个运行模块并加载原解析钩子。开发模式成功未被用来替代成品验证。结果见 codex-evidence/installed-core.json；最终候选已追加通过全部核心流程、12 次动作、5 个规划工具样例及真实 AudioContext 解码。分别见 installed-core.json、installed-actions.json、installed-kitchen-tools.json 和 media-decode.json。

测试只使用专用账号和生成数据，正常 Misaka 账号、原菜谱与清单保留。断网通过仅阻止专用 UID 非回环出口的 nft 规则，退出自动移除；应用私有 PostgreSQL/Valkey 使用 Unix socket。

## 媒体、许可与打包

随包 FFmpeg 7.0.2-static，固定下载哈希并显式设置 FFMPEG_BIN，不依赖目标系统的 which。原计时器 MP3 在目标系统发生 EncodingError，已从固定原文件转为 PCM WAV，保留来源与转换指令。成品 AudioContext 实际解码通过。视频是否可播放仍依赖系统解码器；导入成功不代表任意视频格式可播。

prepare-notices 按实际成品生成 378 个 Node 包和 46 个 Python 包的清单，补齐共享库版本证据、八份主要版权文本及 Apache-2.0 全文，随包 runtime/notices。生成清单无缺失声明的 Node 包，无缺少许可文件的 Python 包。

Linux check 与 build 通过，10 个 Node 原生扩展通过 ELF 校验。backend 约 1513 MB，体积警告保留。导出脚本仅归档 package.json/backend/web 和指定说明证据，保留执行位和符号链接，不包含账号数据、测试结果与开发日志。

## 总管与新增功能

六个原生动作已完成 12 次调用，包括创建、搜索、排餐、按份数生成清单、读取与设置勾选状态，非法参数返回 BAD_REQUEST。四个本地规划工具的五个实际 UI 样例通过。先前 BBC Good Food 公开网址导入成功。

实际总管自然语言审批仍未通过：系统桌面清单只声明 backend.unit，未声明开发运行所需 backend.program；真实系统登录尝试又被当前 acdes 的控制请求以 403 拒绝。已保留此边界，未伪造 approved:true 或放宽系统策略。原生调试动作返回 approved:false，不能替代总管审批。

## 重跑与交付

- 标准源码构建见 README.md 与 .github/workflows/check.yml。
- 开发核心整例：scripts/accept-core-offline.sh；成品专用 VM 运行器 scripts/accept-installed-offline.sh；共享流程在 e2e/core-workflow.ts。
- 成品复验：在专用 OS 账号安装包后，设置 NORISH_INSTALLED_ACCEPTANCE=1、NORISH_OFFLINE_ACCEPTANCE=1、NORISH_EVIDENCE_DIR，并运行 node scripts/accept-installed.mjs。断网隔离须由外层运行器实际设置；环境变量本身不会创建防火墙。NORISH_INSTALLED_EXTRAS=1 追加动作、规划工具与音频验证。
- 归档：node scripts/export-linux.mjs，输出 .work/releases 下的 tar.gz、SHA256 和元数据。
- 云端 main CI 与最终归档摘要以 codex-build-status.md、codex-linux-artifact.json 为准。
