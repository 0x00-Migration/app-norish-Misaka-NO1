# Linux 云端候选包交付

最新经过实际安装验收的包来自 [CI 47231638356](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47231638356)，源码 9db59a8；不是用本地导出包替代云端结果。

- 文件：norish-dopame-linux-x64.tar.gz；529044921 bytes。
- SHA256：59e52bf2ffa6aa8302a6f034cf731f3894e66f99c49e8bddfb02f44af6c2e543。
- 前端 BUILD_ID：8xQ1KP_jfj9-bb5nwGGoQ。GitHub artifact：15786847095。
- 本机下载位置：.work/ci-artifact-9db59a8/extracted/。身份见 [元数据](codex-linux-artifact.json)。

包已在 VM1 独立账号重装，通过断网核心、双向同步、持久化、12 次动作、规划工具和音频复验。[证据](codex-evidence/ci-9db59a8-acceptance.json)。新官方 VM3 的六种真实总管动作及系统规则审批另外通过；纯界面操作和人工确认弹窗未通过。[总管状态](codex-boss-123-status.md)。

归档根目录为 norish-dopame-linux-x64。请在 Linux 保留符号链接与执行位，将该目录的内容装入目标用户 ~/.local/share/acde/packages/norish-dopame；不要在 Windows 解压后重新打包。包不含模型密钥或用户数据库。旧本地归档 .work/releases/ 及其 SHA256 只对应先前本地候选，不是本次云端包。

用户要求 acdev 尽量最新版、Dopame 尽量 1.2.3 稳定版。本次构建工具链 1.2.3；新原生测试镜像为官方 20261203T130147Z、acdes 自报 1.1.1、桌面包 0.1.0，生命周期使用 acdev 2.0.7，旧驱动 1.2.3 用于页面诊断。没有将该组合描述为 Dopame 1.2.3 稳定版验收。尚未创建 Release，尚未重跑当前包的在线网址导入。
