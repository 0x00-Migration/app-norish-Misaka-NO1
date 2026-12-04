# Linux 云端候选包交付

修复源码 a8a6a52 已推送，[CI 47268347814](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47268347814) 全部通过。实际下载完整包通过独立账号断网安装复验：双向同步 1558 / 751 ms、12 次原生动作及跨窗同步 1193 / 97 ms、5 个规划用例、音频解码和关闭重开持久化均通过。[成品证据](codex-evidence/ci-a8a6a52-acceptance.json)。本次临时 HOME、测试进程和 nft 规则已清理，正常 Misaka 会话保留。

- 文件：norish-dopame-linux-x64.tar.gz，529044100 bytes。
- SHA256：4862172275ca96b13c9448072a199aa71b135833ffdd320377e22e299dc62016。
- 前端 BUILD_ID：9IsZocOIJTh2ZDcIUdgiM；GitHub artifact 15809318983。
- 本机下载位置：.work/ci-artifact-a8a6a52/extracted/。身份见[元数据](codex-linux-artifact.json)。

归档根目录为 norish-dopame-linux-x64。在 Linux 保留符号链接和执行位，将目录内容装入目标用户 ~/.local/share/acde/packages/norish-dopame。包不含模型密钥或用户数据库。旧 .work/releases/ 和旧 CI 目录不能代替此包。

0021 修复份数输入框数值不可见和长表单底部缺少保存入口；3 文件 20 项已有回归、生产构建含类型检查、四文件格式检查通过。VM2 的真实鼠标与虚拟硬件键盘复验通过：创建、排餐、四人份购物、底部保存、双窗口双向同步、关闭主窗口后继续写入，以及关闭全部窗口重开后保留已购和编辑结果。[直接操作证据](codex-evidence/direct-mouse-editor-20261204.json)。该鼠标测试使用 9db59a8 完整包加本地 0021 前端，与此次完整云端包的独立安装证据分开记录。

官方总管声明动作及系统原有规则审批另行通过，纯界面和人工确认弹窗仍未通过；缩放后偶发导航栏错位未解决。实际工具及镜像版本见[总管状态](codex-boss-123-status.md)，不宣称 Dopame 1.2.3 稳定镜像已验收。当前包未重跑在线导入、未发布 Release。
