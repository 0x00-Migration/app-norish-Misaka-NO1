# Linux完整包交付（2026-12-05）

当前正式交付方式：主办方按最后一次提交的 main 统一打包，不需要自行制作或提交安装包。本页为已有 Linux 包的历史验证及本地预览说明，不再将新候选包打包、下载或安装列为剩余交付项。

实际成品源码95afbd38a2a2bf84cdbd303f30ae1970b63db2b8，[CI47413603795](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47413603795)成功，完整包已校验安装和复验。结果与未解决边界见[最新验收](codex-build-status.md)。

- tar：538536355 bytes，SHA256 c0124de54ba8112bd979c544c17adc698b1383c1d8d0ef1572b6dd9e6f7cb3a1。
- BUILD_ID：kzOCMqXmqye609BCVk_Y8。
- GitHub artifact：15883433689；外层ZIP536048156 bytes，SHA256 d003e4986f100627e6e1ef0d3011412a021cd876d049ce2f525fc818b1100837。
- 主机文件：E:/project/OS比赛/app-norish-Misaka-NO1/.work/ci-artifact-95afbd3/extracted/norish-dopame-linux-x64.tar.gz。

[机器元数据](codex-linux-artifact.json)。Windows仅展开外层ZIP，在Linux保留软链和执行位安装tar根目录内容到目标用户的~/.local/share/acde/packages/norish-dopame。替换前关闭应用并备份程序，保留用户数据。包不含模型密钥或验收账号数据；内嵌报告是构建前历史输入，本轮完整包结果以外部证据为准。未创建Release。

核心四流程、六规划例、31图和真实总管声明动作在各自记录环境通过。官方 FAQ 指定第三方应用使用 Actions，跨进程纯 UI 不再作为应用需修通的交付项；独立夹具的一次人工确认已在用户授权后通过，不冒称 Norish 删除业务验证。正式 CLI/SDK/runtime 为 1.2.3，Q20 指定清洁评测镜像的对应仍未确认；认证跳转后续已由源码修复并完成回归，见[最终认证验收](codex-auth-navigation-fix.md)，不追溯改变本页旧包的实测身份。见 [当前交付清单](codex-delivery-checklist.md)，不宣称全部质量要求或加分已完成。

下载其他提交的新归档时，以其旁边的 norish-dopame-linux-x64.json 和 .sha256 为准。本页上述摘要仅适用于已实际安装复验的 95afbd3；新的文档打包提交不会追溯改变旧包摘要，也不自动获得旧包的运行验收结论。
