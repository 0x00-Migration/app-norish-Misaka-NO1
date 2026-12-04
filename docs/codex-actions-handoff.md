# 总管动作接口与验收边界

> 2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。 [最新证据](codex-build-status.md)。以下历史阶段保留各自对象与范围。

> 2026-12-04 最新进展：阶段代码 3599d3d 与安装器修复 9db59a8 已推送；云端 CI 47231638356 全部通过，实际下载包也已完成独立断网复验。新官方 VM3 的真实总管六种声明动作、9 次业务调用与系统原有规则审批已通过；纯界面 look/act 仍被系统拒绝，未算通过。实际镜像及工具版本见总管报告，不宣称 Dopame 1.2.3 稳定版已经验收。 证据：[真实总管](codex-evidence/chief-native-20261204.json)、[CI 成品](codex-evidence/ci-9db59a8-acceptance.json)。

> 用户于 2026-12-04 澄清：acdev 尽量使用最新版，Dopame 尽量使用 1.2.3 稳定版；每完成一个大阶段提交并推送一次。此前把 acdev / SDK / runtime 全部固定为 1.2.3 属于理解错误。已经完成的 1.2.3 构建和回归仍是有效的版本实测记录；系统镜像、原生 acdes 与工具版本须分别记录。

本轮稳定工具链回归使用 1.2.3。六种动作已构建并在独立账号完成 12 次原生调用与边界参数回归；调试结果 `approved:false` 不等于真实总管或用户审批通过。正式证据见 [独立验收报告](gemini/validation-report-1.2.3-20261203.md)，真实总管的环境限制见 [诊断状态](codex-boss-123-status.md)。

## 接口

| 名称 | 输入 | 结果与用途 |
|---|---|---|
| search_recipes | search，可省略 | 当前用户可见的前 50 条菜谱 ID、名称、份数及总数 |
| create_recipe | name、ingredients、steps；servings 可省略 | 创建公制菜谱，成功返回 recipeId |
| plan_recipe | recipeId、date、slot | 新增排餐；date 必须是真实 YYYY-MM-DD，slot 为 Breakfast/Lunch/Dinner/Snack |
| recipe_to_groceries | recipeId；servings 可省略 | 食材加入清单，排除 # 分节标题；可按目标份数缩放 |
| list_groceries | 空对象 | 读取当前用户及家庭的清单和完成状态 |
| set_grocery_done | groceryId、isDone | 读取最新版本后设置状态；冲突不得报成功 |

ingredients 为 `{name, amount?, unit?}` 数组，amount 必须为正数或 null，unit 可为 null；steps 为非空字符串数组。服务端再次校验实际资源权限，不新增匿名写入入口。

处理器在 `src/use-dopame-actions.ts`，通过 `src/dopame-actions.tsx` 挂载，声明在 `acde.config.jsonc`。动作使用同源认证 tRPC API；响应失败、取消或中断时不能假定写入未发生，创建、排餐和累加清单不得盲目重试，必须先查询结果。专用传输绕过离线写入队列，只在收到服务端成功结果后报告完成。UI 查询缓存失效和跨窗口同步沿用原版事件机制。

## 实测范围

1.2.3 原生调试回归包含创建、搜索、排餐、四人份缩放、清单读取、勾选/取消，以及非法日期、非法 UUID、空白创建参数的 BAD_REQUEST；跨窗口同步无手动刷新。原生调用及参数保留在 [动作证据](gemini/evidence/installed-actions-1.2.3.json)。

固定 1.2.3 runtime 的官方 stdio 桌面兼容诊断已打通模型回复，但真实工具发现与界面检查分别被本地主机会话不支持的 apps.list / inspect.snapshot 阻断，系统风险审批器也不可用；真实业务、纯 UI 操作和审批未通过，不申报为已获加分。26.11 的成功自然语言调用仅作兼容参考。
