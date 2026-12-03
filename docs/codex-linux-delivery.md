# Linux 本地候选包交付

> 用户于 2026-12-04 澄清：acdev 尽量使用最新版，Dopame 尽量使用 1.2.3 稳定版；每完成一个大阶段提交并推送一次。此前把 acdev / SDK / runtime 全部固定为 1.2.3 属于理解错误。已经完成的 1.2.3 构建和回归仍是有效的版本实测记录；系统镜像、原生 acdes 与工具版本须分别记录。

当前已验证构建：Linux x86_64，acdev / SDK / runtime **1.2.3**。

最新源码已在 1.2.3 完成 Linux 构建与独立账号断网成品回归，含 15 项回归、严格后端类型检查、四条核心流程、双窗口同步、动作、规划工具、音频和 30 场景 UI。见 [验收记录](codex-validation-report.md) 与 [独立报告](gemini/validation-report-1.2.3-20261203.md)。

发行包路径：`.work/releases/norish-dopame-linux-x64.tar.gz`；大小、SHA256、上游提交和前端 BUILD_ID 见 [产物元数据](codex-linux-artifact.json)。本轮归档已重新导出并完成宿主 SHA256 校验：526707502 bytes，`adc8f80eb3595eca7b4ec4b163ef18668d39a68cff469a0b6aea578b92832e0e`。从该 tar.gz 重新安装后，独立 1.2.3 断网核心、12 次动作、5 个规划用例和音频复验通过，见 [归档后复验](codex-evidence/exported-1.2.3-acceptance.json)。

归档通过 Linux `tar` 生成，包含 package.json/backend/web、许可证、第三方通知、验证记录及明确列出的 1.2.3 验收 JSON 和 UI 截图。不会打包模型密钥、用户数据库、失败跟踪或整个开发目录。需在 Linux 解压并保留执行位与符号链接；将目录放入目标用户 `$XDG_DATA_HOME/acde/packages/`，默认 `~/.local/share/acde/packages/`。不要在 Windows 解压后重新打包。

尚未完成：1.2.3 原系统桌面的真实总管业务、纯界面操作和系统审批。隔离 stdio 桌面诊断已打通模型回复，但本地主机会话缺少 apps.list/inspect.snapshot 等接口，不能宣称总管加分通过。26.11 仅作兼容参考。

本阶段已授权提交推送；尚未发布；用户已授权阶段推送，最终仍需云端 CI 与下载包复验。本轮新后端未重跑在线网址导入。正常 Misaka 账号与数据保留，所有诊断和回归使用独立账号。
