# Linux 云端候选包交付

0022 将导航栏改为左右边界居中，修复最大化后恢复普通窗口时 Logo 被裁切的问题。局部候选在菜谱库、购物页和滚动后的长详情页三个实际鼠标场景中通过；生产构建含类型检查、格式检查和云端 CI 均通过。[缩放复验证据](codex-evidence/navbar-resize-20261204.json)。上述三场景使用 9db59a8 全包加本地 0021+0022 前端。随后 VM2 安装同一已核验完整云端包，真实鼠标再次确认最大化/恢复不裁切、导航可用，登录、3 条菜谱和已购的 4 eggs 保留；证据包含两个阶段。完整包的独立断网回归另见[成品证据](codex-evidence/ci-7f5ab54-acceptance.json)。

修复源码 7f5ab54 已推送，[CI 47272489117](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47272489117) 全部通过。实际下载完整包通过独立账号断网安装复验：双向同步 1542 / 767 ms、12 次原生动作及跨窗同步 1203 / 62 ms、5 个规划用例、音频解码和关闭重开持久化均通过。[成品证据](codex-evidence/ci-7f5ab54-acceptance.json)。本次临时 HOME、测试进程和 nft 规则已清理，正常 Misaka 会话保留。

- 文件：norish-dopame-linux-x64.tar.gz，529075712 bytes。
- SHA256：7a8fa46d0dc724584c7b52d2176f77cf39b5590d86335e5652af5c0597db0e80。
- 前端 BUILD_ID：qreIfYKcl_PTYfwhcjto9；GitHub artifact 15811873074。
- 本机下载位置：.work/ci-artifact-7f5ab54/extracted/。身份见[元数据](codex-linux-artifact.json)。

归档根目录为 norish-dopame-linux-x64。在 Linux 保留符号链接和执行位，将目录内容装入目标用户 ~/.local/share/acde/packages/norish-dopame。包不含模型密钥或用户数据库。旧 .work/releases/ 和旧 CI 目录不能代替此包。

0021 修复份数输入框数值不可见和长表单底部缺少保存入口；3 文件 20 项已有回归、生产构建含类型检查、四文件格式检查通过。VM2 的真实鼠标与虚拟硬件键盘复验通过：创建、排餐、四人份购物、底部保存、双窗口双向同步、关闭主窗口后继续写入，以及关闭全部窗口重开后保留已购和编辑结果。[直接操作证据](codex-evidence/direct-mouse-editor-20261204.json)。该鼠标测试使用 9db59a8 完整包加本地 0021 前端，与此次完整云端包的独立安装证据分开记录。

官方总管声明动作及系统原有规则审批另行通过，纯界面和人工确认弹窗仍未通过；上述导航栏问题已由 0022 通过三场景复验。实际工具及镜像版本见[总管状态](codex-boss-123-status.md)，不宣称 Dopame 1.2.3 稳定镜像已验收。当前包BBC公开网址导入已补测通过，另有一次第二窗口CSS未附着偶发故障；见[最新补测报告](gemini/validation-report.md)。未发布Release。
