# 2026-12-05 赛事逐项核对与交付补验

已重读官网首页、指南、Norish卡片和飞书FAQ，补齐README模板改动索引；用户确认个人报名完成。追加同账号/数据目录双轮及主题重开检查，发现并修复关窗先停PostgreSQL导致的未处理异常，修复后双轮1556/771ms、1547/761ms、日志异常0/0；原95afbd3安装未改，正式main由主办方重新构建。见[最终核对](codex-final-delivery-review.md)、[退出修复](codex-shutdown-order-fix.md)。下文是此前阶段记录。

# 最新构建与验收状态（2026-12-05）

当前源码认证修复已回归：保留实现等同9f76b15，代码检查点0e68ec6完整CI47482924115成功。1.2.3隔离开发构建16次独立认证冷启动、普通账号隔离、两轮完整核心流程及认证后6次原生调用通过；同步1538/752ms、1551/747ms。没有制作或下载新的提交包，最后main由主办方打包。[完整修复和保留失败](codex-auth-navigation-fix.md)。

## 历史阶段（以下保留原版本与验收范围）

main源码交付复核：正式由主办方按最后main打包，本轮不自行打包。确认应用代码/依赖相对95afbd3未变后，在现有1.2.3安装连续跑完两遍断网核心流程，双向同步1543/756ms、1545/753ms；首个菜单探针失败保留，修正测试异步等待后两轮通过。没有改应用代码或业务断言。认证偶发仍按用户安排最后处理。[本轮记录](codex-core-two-rounds.md)。

用户建议重启后：VM1 原盘正常重启，新的隔离认证探针 10 轮退出/登录通过，20 个采样 CSS 已附着；首次用户菜单探针中止保留。应用代码和包未变，不能据此认定偶发已根治。[重启回归](codex-auth-reboot.md)。

新增认证验收：Gemini 在 95afbd3 第 8 轮再次复现登录空白（body 存在但 CSS 未附着），未修复、未证实根因，不能认定所有偶发空白已解决。Codex 已核对失败记录和实际 BUILD_ID，修正统计/归因，补齐证据入库并清理 9 个孤立测试服务，正常会话及数据保留。[独立验收](gemini/auth-navigation-review.md)。本页下文为此前包验收快照；人工单次确认已在用户授权下完成，纯 UI 官方边界见 [FAQ 对齐](codex-official-faq-alignment.md) 与 [人工确认](codex-manual-confirmation.md)。

2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。

实际应用源码为95afbd38a2a2bf84cdbd303f30ae1970b63db2b8，[完整云端CI](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47413603795)含生产前端和类型检查、15项适配回归、服务/许可准备、Linux check/build、导出与上传，全部成功。后续报告提交不会改变这份实际验收包的源码身份。[归档元数据](codex-linux-artifact.json)、[成品摘要](codex-evidence/ci-95afbd3-acceptance.json)。

VM1专用UID1003、CLI/SDK/runtime1.2.3、headless软件Vulkan，在真实阻断该UID外网下完成注册/退出/登录、共享登录、手工菜谱、周三Dinner和按份数生成清单、双窗无刷新同步与关窗重开持久化。同步1571/766ms；12次动作及动作跨窗同步1207/46ms通过。六个厨房规划用例与音频通过。[核心](codex-evidence/ci-95afbd3/codex-installed-core.json)、[规划](codex-evidence/ci-95afbd3/installed-codex-kitchen-tools.json)。

原type=date在目标运行时fill后值不变且无input/change事件，onInput修复未生效。改为带格式提示和校验的ISO文本框后，两次不同起始日期及无效日历日期拒绝均实测通过。补充窄屏语义点击未触发生成，滚动露出按钮并核对命中后的实际鼠标点击通过；未修改产品代码或放宽断言掩盖这次探针失败。[诊断与修复](codex-date-input.md)、[窄屏鼠标结果](codex-evidence/ci-95afbd3/date-input-ui.json)。

当前完整包采集30个1100/480像素、明暗主题场景，逐图核查并追加480像素日期表单，共31图，无观察到的空白或横向溢出。三次新窗口CSS已附着、导航几何有效。[视觉核查](codex-evidence/ci-95afbd3/visual-review.json)、[窗口](codex-evidence/ci-95afbd3/window-styles-probe-95afbd3.json)。这不替代所有语言的可访问性认证；BBC联网导入、旧9503 Vitest/11 Python属于原阶段，未在本轮重复。

生产排除构建peer、三个独立AGPL运行适配器及精确libvips原始许可使实际库存无缺项。415项摘要一致、92份Python许可路径存在。真实HEIC的PNG像素与原包装器一致，JPEG平均绝对误差1.8814；重复与非法输入、React条件导出通过。[许可](codex-evidence/ci-95afbd3/licenses.json)、[转换](codex-evidence/ci-95afbd3/runtime-adapters.json)。不宣称完成法律审查。

VM3为原Arch镜像加校验过的20261204官方ISO配套ces.8组件；用户明确许可官方73→77策略升级，system-agent check通过。不是完整NixOS或已认证的Dopame1.2.3镜像。独立UID1004及加密模型服务下，真实总管完成唯一创建两人份番茄200克/鸡蛋2个菜谱、12月9日周三Dinner、四人份400克/4个清单及鸡蛋已购，8次调用覆盖6种声明动作；独立UI读回和8条系统rule33审计吻合。[业务及读回](codex-evidence/ci-95afbd3/chief.json)、[审计](codex-evidence/ci-95afbd3/chief-system-audit.txt)。模型最初把没有应用内审批按钮误说成审批不可用，已据真实系统审计澄清，没有绕过审批。

仍保留边界：同一官方组件组合的总管look/look_app跨进程只返回占位，纯UI失败；人工确认未验证。[复现](codex-native-ui-repro.md)。旧fbb首次认证空文档根因未证明，不能据本轮通过写成所有偶发空白已根治。[历史失败](codex-evidence/ci-fbb8445/first-attempt-failure.json)。

测试进程和临时nft表已退出；专用验收数据保留供复核。正常Misaka106685/106687、原tester数据和加密钥匙环保留。仅清理已核对完整主机归档可恢复的旧程序备份与传输缓存，未删除用户业务数据；VM2未改，上游gitlink未改，未创建Release。
