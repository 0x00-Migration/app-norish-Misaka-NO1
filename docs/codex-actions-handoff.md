# 总管动作接口与验收边界

当前版本有六个声明 Actions，沿用 Norish 当前登录用户与家庭权限。第三方应用跨进程纯 UI 限制及 Actions 验收路径按主办方 FAQ 说明，见 [FAQ 对齐](codex-official-faq-alignment.md)。README 已列出每个动作对应核心任务、测试数据和预期结果。

实际安装包为 95afbd3，1.2.3 原生动作回归 12 次通过；VM3 额外官方组件诊断环境中，真实总管 8 次调用覆盖六种动作，独立 UI 读回及系统原有 rule33 审计吻合。两种环境不混称为同一正式评测系统。认证跳转已完成原生文档保留与公开会话刷新修复，新增两轮回归各3次原生动作验证处理器重新绑定及无重复创建，见[最终认证回归](codex-auth-navigation-fix.md)。登录失败时不应发起后续写入动作。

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

## 可复现调用样例

先在应用登录，以唯一菜谱名搜索确认没有重名，再创建一次：

```json
{"name":"交付演示-唯一编号","servings":2,"ingredients":[{"name":"番茄","amount":200,"unit":"克"},{"name":"鸡蛋","amount":2,"unit":"个"}],"steps":["切番茄并打散鸡蛋","炒熟鸡蛋后加入番茄翻炒"]}
```

将返回的 recipeId 用于 plan_recipe：date=2026-12-09、slot=Dinner；再以 recipeId、servings=4 调用 recipe_to_groceries。用 list_groceries 的实际返回 ID 调 set_grocery_done，isDone=true。新空清单预期番茄400克、鸡蛋4个；再次查询鸡蛋为已购。不要使用其他测试账号的固定 ID。

## 实测与授权范围

- [1.2.3 原生动作](codex-evidence/ci-95afbd3/installed-codex-actions.json)：12 次调用，含非法日期、非法 UUID、空白创建参数的拒绝；调试返回不等于用户授权。
- [真实总管调用与独立读回](codex-evidence/ci-95afbd3/chief.json)、[系统审计](codex-evidence/ci-95afbd3/chief-system-audit.txt)：六种动作、8 次业务调用，系统按原策略批准，没有添加自定义放行规则。
- [人工单次确认](codex-manual-confirmation.md)：用户明确许可后，Codex 代点独立夹具原生弹窗；不是 Norish 删除业务动作，不据此认定所有操作都会弹窗或自动批准。

写操作响应失败、取消或中断时先查询服务器实际结果，不直接重试。create_recipe、plan_recipe、recipe_to_groceries 均可能产生新增或累加；set_grocery_done 需要最新清单版本，冲突不能报成功。
