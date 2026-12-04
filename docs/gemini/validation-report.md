# 原 Gemini 工作接手结果（2026-12-04）

> Codex直接接手复验：2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。 [本轮完整成品](../codex-build-status.md)。下文7f5ab54结果是历史，勿与新包混用。

> 后续更新：最终包fbb8445已加入样式恢复和19项原许可补充，并通过完整包独立断网回归与三次新窗探针，仍有6项许可文本来源/范围缺口。当前结论见[最新状态](../codex-build-status.md)。本报告中7f5ab54的30图、在线导入、偶发失败与25项旧库存保留历史身份，不作为新包重复实测。

Codex 直接执行原分工的报告、许可来源、可访问名称复审、包体分析和补测；没有启动 Gemini。四项文档交付与最新包补测已完成，发现的问题如实保留，不能把交付完成写成应用全部测试通过。

## 对象与结果

对象为实际云端完整包源码 7f5ab54、CI47272489117、artifact15811873074，529075712bytes，SHA256 7a8fa46d0dc724584c7b52d2176f77cf39b5590d86335e5652af5c0597db0e80，前端qreIfYKcl_PTYfwhcjto9。未重建或更改该程序包。VM1独立norish-ci-accept（1003），CLI/SDK/runtime1.2.3，headless软件Vulkan；doctor无错误，3项警告为无宿主显示、软件GPU、未安装全局agent skill。这个工具组合不等于已核实Dopame1.2.3稳定镜像。

| 工作 | 本轮结果与证据 |
|---|---|
| README与审核操作清单 | 已重写[草稿](README-draft.md)和[清单](acceptance-checklist.md)，删除早期“功能未随包/动作待开发/未授权推送”等过时状态 |
| 服务与许可来源 | 已重写[清单](service-inventory.md)，实际378个Node、46个Python依赖，386份记录摘要一致，92份Python许可文件存在；发现25个Node包自身顶层缺许可文本匹配，名单完整保留 |
| 可访问名称复审 | [报告](accessibility-review.md)逐项核对原R/C/G/N/L问题与0004/0008补丁；核心名称修复已确认，部分通用英文名称仍未国际化，不宣称所有语言读屏认证 |
| 包体分析 | [报告](package-size-review.md)及只读脚本已补齐全部9项backend.files；实际runtime逻辑大小1588573989bytes（1514.98MiB），跳过1157软链，没有删除程序文件 |
| 本轮断网核心/音频/动作/规划 | 核心新账号全流程及1553/769ms双向同步、音频、12次动作和5例规划通过；[本轮原始证据](evidence/retest-7f5ab54/) |
| 追加动作跨窗同步 | 新第二窗口等待Groceries超时，CSS未附着；本轮该项失败。早先完整包通过的1203/62ms仍是原阶段结果，不能移作本轮通过 |
| 最新包30场景UI | 健康首窗口采集30图，1100×640/480×640，light/dark，逐图核对，无横向溢出/空白；额外全尺寸核对窄屏验证和深色规划结果。[审计](evidence/retest-7f5ab54/codex-ui-audit.json)、[核查与清理](evidence/retest-7f5ab54/review-and-cleanup.json) |
| 最新包在线导入 | 用语义定位在搜索框提交BBC scrambled eggs网址一次；菜谱库出现后打开详情，h1和Ingredients可见；没有HTTP/数据库写入注入或原生业务动作替代。[证据](evidence/retest-7f5ab54/online-import-7f5ab54.json) |
| 后续三窗口探针 | 连续3次新窗均CSS已附着、导航矩形有效，不刷新/不写业务数据；不能抹掉前次失败。[记录](evidence/retest-7f5ab54/window-styles-probe-7f5ab54.json) |

原完整9503 Vitest、11 Python、全仓lint/typecheck/i18n属于先前阶段，本轮没有重跑；本轮也不冒充由外部Gemini独立执行。

## 新发现和接续建议

[空白故障](evidence/retest-blank-window-7f5ab54.json)：追加动作同步创建的新窗DOM complete、存在完整页面及导航，但CSS link.sheet=false，导航矩形全零，恢复/缩放不恢复。正常窗同一CSS已附着；两个窗口直接只读请求相同CSS均200、text/css、429951字符；根节点无opacity:0。更像原生资源加载/布局问题，但尚不能证明系统根因；不是原ViewTransition隐藏故障，也不能仅靠刷新把同步记为通过。复现脚本[probe-window-styles.mjs](scripts/probe-window-styles.mjs)只开关专用测试窗口并读取布局。下次重点采集该CSS第一次加载的运行时网络/渲染日志，避免凭后续请求成功推断首次也成功。

25个依赖顶层许可文本缺口应按精确版本和发布者来源逐一核对署名及父发行物覆盖；当前只完成库存/摘要审计，未用通用MIT模板假补。所有原分发许可声明与已有全文保留，不作法律通过结论。

官方总管纯UI仍因跨进程页面核验失败未通过；VM3六种声明动作9次真实业务调用和原规则审批已通过，和本轮页面检查分别记载。人工确认弹窗未验证，未改系统审批策略。[总管状态](../codex-boss-123-status.md)。

## 环境释放

只占用VM1专用账号，未操作VM2/VM3或正常Misaka数据。测试会话755497已停止，账号1003本轮产生的后台服务已正常终止；本次临时HOME acceptance-sGru90经核对绝对路径后移除。nft表为空，无测试进程，正常Misaka106685/106687保留。截图、导入、故障及清理证据已保存。未发布Release。
