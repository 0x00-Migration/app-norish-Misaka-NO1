> 历史阶段记录（2026-12-03 更新）：当前结果以 [验证记录](codex-validation-report.md)、[构建状态](codex-build-status.md) 和 codex-linux-artifact.json 为准；旧包摘要及未完成清单不代表当前状态。

# Linux 本地候选包交付

2026-12-03。完整包的四条核心流程已在 Dopame OS / acdev-runtime 1.2.3 的隔离断网 UI 整例通过，含真实服务退出与重开、数据保留及双向同步；报告见 [codex-validation-report.md](codex-validation-report.md)。没有推送或发布。

- 宿主文件：`.work/releases/norish-dopame-linux-x64.tar.gz`，同时附有 `.sha256` 校验文件。
- 文件大小、SHA256、固定上游提交与前端 BUILD_ID：见 [codex-linux-artifact.json](codex-linux-artifact.json)。已核对宿主机副本哈希与 Linux 端一致。
- 归档包含成品 `package.json`、`backend`、`web`、许可说明、验证报告及 `offline-core.json`。已核对 README 哈希与当前源码一致，符号链接目标未被归档前缀改写，不包含顶层 test/test-results/sessions。
- 使用 Linux 的 tar 解压，保留权限和链接；将得到的 `norish-dopame-linux-x64` 放入目标用户 `$XDG_DATA_HOME/acde/packages/`（默认 `~/.local/share/acde/packages/`），由 Dopame 发现。不要在 Windows 解压后重新打包。安装到全新目标账户的单独验收尚未执行。
- 当前正常 VM 开发会话已恢复 Misaka，原有番茄炒蛋、排餐与购物数据保留。验收注册使用独立临时 HOME，临时 nft 规则已移除。

该包仍是本地候选。未完成项目包括总管自然语言审批、音视频兼容、干净云端 CI、全仓 lint/test/i18n 和全部传递依赖通知核对；已有证据不能替代这些检查或比赛官方验收。
