# Linux 完整包交付

源码 fbb8445 的[完整云端构建](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47313441909)通过：生产前端含类型检查、15项适配回归、服务与许可准备、Linux check/build及导出均成功。实际下载ZIP和tar摘要校验后，在VM1独立UID1003安装该完整包，真实断网重新通过四条核心迁移流程：注册/退出/重新登录及共享登录、手工菜谱、周三Dinner和按份数生成购物清单、两窗无刷新双向同步（1641 / 768 ms）。关闭所有窗口重开后数据保留。12次动作调用、动作跨窗同步（1288 / 53 ms）、5个规划用例和音频解码通过。[完整成品证据](codex-evidence/ci-fbb8445-acceptance.json)。

- 文件：norish-dopame-linux-x64.tar.gz，529085442 bytes。
- SHA256：9f46b0d5078ccca0d68ed11018a94f49f146de05a877f3729f0285bece7ab9e3。
- BUILD_ID：NjZ4sBYWSY99Y759wYTnk。
- artifact：15828969827；源码fbb84456125910511490afe9ada2057221e78590。
- 本机位置：.work/ci-artifact-fbb8445/extracted/。

身份见[元数据](codex-linux-artifact.json)。Windows仅展开外层ZIP；在Linux保留软链和执行位，将tar根目录内容安装到目标用户~/.local/share/acde/packages/norish-dopame。替换前关闭目标应用并备份旧程序，保留用户数据。包不含模型密钥或测试账号数据；内嵌验收文档属于构建前历史输入，当前完整包验证在外部证据中记录。

新增原生样式恢复适配：仅对未附着的同源Next CSS最多重试两次，保留页面和未保存输入，不刷新或重放业务写入。真实运行时HTTP503夹具的健康、首次失败恢复、永久失败停止三例全部通过；最终完整包连续三次新窗口CSS与导航布局有效。首次完整包验收在认证导航阶段失败，诊断时document.body为空，原断言被诊断异常遮蔽；仅修正测试诊断后，全新隔离数据重跑通过，应用和断言未改。该首次失败原因尚未证明，不能据重跑通过或CSS恢复宣称空白已全部解决。[首次失败](codex-evidence/ci-fbb8445/first-attempt-failure.json)、[样式实现与故障注入](codex-style-recovery.md)。旧7f5ab54偶发空白记录继续保留。

最终包实际补入19项精确版本的发布者原许可/署名，378个Node和46个Python包的清单已在安装后复核：409项记录摘要一致，92份Python许可路径存在。原25项中仍有6项全文来源或许可范围未确认，逐项保留；不宣称许可全文齐全或法律审查通过。[来源与缺口](codex-npm-license-supplements.md)、[实际包核对](codex-evidence/ci-fbb8445/licenses.json)。

UI的0021份数与底部保存、0022导航居中修复保留。真实鼠标闭环、最大化/恢复、30张宽窄明暗截图和BBC在线导入是先前对应包的实测，本次没有重复全部视觉和联网导入验证；参见[鼠标证据](codex-evidence/direct-mouse-editor-20261204.json)、[缩放](codex-evidence/navbar-resize-20261204.json)、[7f5ab54补测](gemini/validation-report.md)。原9503 Vitest、11 Python及全仓检查是历史阶段结果，本次云端执行的是15项适配回归。

真实总管六种声明动作、9次业务调用与系统原有rule33审批在VM3已通过；纯界面look/act仍被系统跨进程页面校验拒绝，人工确认弹窗未验证，没有绕过系统策略或预认定加分。用户要求acdev尽量最新版、Dopame尽量1.2.3稳定版；本次构建与VM1驱动实测1.2.3，新官方VM生命周期使用2.0.7，实际镜像/native acdes/桌面版本分别见[总管状态](codex-boss-123-status.md)，不把工具版本当OS版本。

未创建Release，旧归档不能代替此包。
