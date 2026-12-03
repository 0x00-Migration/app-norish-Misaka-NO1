# 当前构建状态

2026-12-03：已完成固定上游加 0012–0018 补丁的 Linux 完整构建，10 个 Node 原生扩展 ELF 检查、acdev check --platform linux、acdev build 通过。后端约 1513 MB。

独立 OS 账号的成品安装断网验收通过，包括注册/重登、手动番茄炒蛋、周三晚餐与清单、关闭最后窗口再开后的数据保持、双窗口双向同步。另通过 12 次原生动作、5 个规划工具 UI 样例和计时器 PCM 音频真实解码。详见 codex-validation-report.md 和 codex-evidence。

完整上游质量门禁通过：lint 17/17、typecheck 21/21、test 14/14（9503 个 Vitest 与 11 个 Python 用例）、i18n 全语言。本仓 11 项回归也通过。

CI 已配置从干净检出执行固定工具安装、生产构建、服务/媒体准备、第三方通知生成、check/build 和保留链接/执行位的 tar.gz 导出。下一步为推送 main 后等待实际 Actions 结果。

总管自然语言审批仍受系统桌面后台限制，不能用开发动作 approved:false 代替。此前协调文档中的暂停与 P0 小包仅为历史阶段，当前应使用完整 Linux 导出包。
