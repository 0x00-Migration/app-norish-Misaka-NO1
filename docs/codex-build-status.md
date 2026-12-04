# 最新构建与验收状态（2026-12-04）

> 2026-12-05 进展：源码阶段 30b7136 与构建修复 0075507 已推送。0075507 的 CI 47382394862 已上传完整制品15865212158，正在下载核验与安装，不能预称已验收。干净生产候选277 Node/46 Python依赖均有许可全文，真实HEIC对照通过，跨日日期输入修复待新包六用例验证。官方ces.8配套策略经用户明确许可已安装，system-agent check通过；新隔离账号模型服务已加密保存并选择deepseek-v4-pro。真实总管两轮纯UI仍失败：最小化restore拒绝；由测试者恢复聚焦后look/look_app仍仅给跨进程占位，无可访问元素。没有更改规则绕过。VM1临时候选/缓存已在保留证据后清理，空余2.9GB，正常Misaka106685/106687保留。03:54:50续办automation norish保持有效。完整进度见repo .work/current-continuation.md及docs/codex-production-adapters.md。 旧阶段结果及原策略描述按其历史范围保留。

针对首次认证空文档另做五轮真实退出/登录导航探针，全部通过；遵循上游每10秒登录限制，轮次间隔11秒，未放宽生产限制或重试被拒绝登录。探针样本DOM与CSS均存在，未刷新；首次失败根因仍未证明，不能据此抹掉。[五轮证据](codex-evidence/ci-fbb8445/auth-navigation.json)、[复现脚本](codex-evidence/ci-fbb8445/probe-auth-navigation.mjs)。额外探针临时HOME与进程/nft均已清理，正常会话保留。

源码 fbb8445 的[完整云端构建](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47313441909)通过：生产前端含类型检查、15项适配回归、服务与许可准备、Linux check/build及导出均成功。实际下载ZIP和tar摘要校验后，在VM1独立UID1003安装该完整包，真实断网重新通过四条核心迁移流程：注册/退出/重新登录及共享登录、手工菜谱、周三Dinner和按份数生成购物清单、两窗无刷新双向同步（1641 / 768 ms）。关闭所有窗口重开后数据保留。12次动作调用、动作跨窗同步（1288 / 53 ms）、5个规划用例和音频解码通过。[完整成品证据](codex-evidence/ci-fbb8445-acceptance.json)。

新增原生样式恢复适配：仅对未附着的同源Next CSS最多重试两次，保留页面和未保存输入，不刷新或重放业务写入。真实运行时HTTP503夹具的健康、首次失败恢复、永久失败停止三例全部通过；最终完整包连续三次新窗口CSS与导航布局有效。首次完整包验收在认证导航阶段失败，诊断时document.body为空，原断言被诊断异常遮蔽；仅修正测试诊断后，全新隔离数据重跑通过，应用和断言未改。该首次失败原因尚未证明，不能据重跑通过或CSS恢复宣称空白已全部解决。[首次失败](codex-evidence/ci-fbb8445/first-attempt-failure.json)、[样式实现与故障注入](codex-style-recovery.md)。旧7f5ab54偶发空白记录继续保留。

最终包实际补入19项精确版本的发布者原许可/署名，378个Node和46个Python包的清单已在安装后复核：409项记录摘要一致，92份Python许可路径存在。原25项中仍有6项全文来源或许可范围未确认，逐项保留；不宣称许可全文齐全或法律审查通过。[来源与缺口](codex-npm-license-supplements.md)、[实际包核对](codex-evidence/ci-fbb8445/licenses.json)。

固定OpenSSL3.0.2发行物被Ubuntu滚动池移除造成CI404，现使用Ubuntu官方20261203T000000Z快照，原版本和SHA256不变，最终完整CI通过。本地Next生产构建曾被内存不足终止，不冒充本地构建成功；云端完整生产构建和类型检查成功。CI宿主缺GStreamer，不能运行原生runtime；实际窗口验收在VM1执行。

UI的0021份数与底部保存、0022导航居中修复保留。真实鼠标闭环、最大化/恢复、30张宽窄明暗截图和BBC在线导入是先前对应包的实测，本次没有重复全部视觉和联网导入验证；参见[鼠标证据](codex-evidence/direct-mouse-editor-20261204.json)、[缩放](codex-evidence/navbar-resize-20261204.json)、[7f5ab54补测](gemini/validation-report.md)。原9503 Vitest、11 Python及全仓检查是历史阶段结果，本次云端执行的是15项适配回归。

真实总管六种声明动作、9次业务调用与系统原有rule33审批在VM3已通过；纯界面look/act仍被系统跨进程页面校验拒绝，人工确认弹窗未验证，没有绕过系统策略或预认定加分。用户要求acdev尽量最新版、Dopame尽量1.2.3稳定版；本次构建与VM1驱动实测1.2.3，新官方VM生命周期使用2.0.7，实际镜像/native acdes/桌面版本分别见[总管状态](codex-boss-123-status.md)，不把工具版本当OS版本。

本次测试进程、临时nft表和经核对的临时HOME均已清理，正常Misaka106685/106687保留，VM2/VM3及其用户数据未改。上游gitlink仍为0f147fe5cff3b49b763a602da36fcc0d935387e0，没有启动Gemini。

核心迁移交付四项已在最终完整包通过；上述许可来源缺口与总管加分边界仍需单独处理，不能写成所有要求/加分全部通过。当前实际已验收包源码为fbb8445；后续验收文档提交不会自动改变其身份。未创建Release。
