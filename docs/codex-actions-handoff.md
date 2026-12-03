# 总管调用开发交接

2026-12-03：Codex 已实现源代码及声明，尚未执行构建、类型检查或真实总管调用验收；按照用户分工，检查工作由 Gemini 承担。不得据此声明 +15 分已通过。

## 代码范围

- `src/dopame-actions.tsx`：六个动作处理器；复用原版经过认证的 tRPC API，使用同源 HTTP 和当前会话，不新增匿名写入入口。
- `acde.config.jsonc`：动作名称、用途、参数 JSON Schema 及读写风险。
- `patches/0006-dopame-actions-entry.patch`：挂载到 BaseProviders 的 tRPC Provider 内。
- `patches/0007-dopame-actions-dependency.patch`：显式声明前端 superjson 依赖。
- `scripts/prepare-upstream.mjs`：新建构建副本时复制动作组件。

源码和配置已就绪供 Gemini 构建检查。Codex 未修改当前 `.work/upstream`、`runtime` 或虚拟机会话，避免干扰正在进行的双窗口排查；目前虚拟机运行的仍是旧版本，不含这些动作。

## 动作

| 名称 | 输入 | 结果/用途 |
| --- | --- | --- |
| search_recipes | search，可省略 | 前 50 条菜谱 ID、名称、份数及总数 |
| create_recipe | name、ingredients、steps；servings 可省略 | 创建公制菜谱，返回 recipeId |
| plan_recipe | recipeId、date、slot | 新增排餐；date 为真实 YYYY-MM-DD，slot 为 Breakfast/Lunch/Dinner/Snack |
| recipe_to_groceries | recipeId；servings 可省略 | 当前计量制食材加入购物清单，排除 `#` 分节标题；可按目标份数缩放 |
| list_groceries | 空对象 | 读取当前用户及家庭的购物清单和完成状态 |
| set_grocery_done | groceryId、isDone | 读取最新版本后设置完成状态，冲突时不报成功 |

create_recipe 的 ingredients 为 `{name, amount?, unit?}` 数组，amount 可为 null，unit 可为 null；steps 为非空字符串数组。

处理器校验参数、登录和取消状态，实际权限由原版服务器再次校验。写入成功后使对应查询缓存失效，其他窗口沿用原版实时事件。专用 HTTP 客户端绕过前端离线写入队列，避免把“已排队”回报成“已保存”；请求中断仍可能发生服务器已提交但调用方未收到结果，创建、排餐、加购物清单禁止盲目重试，必须先查询页面或列表。每次请求携带原版 x-operation-id。

## Gemini 检测工作

1. 先完成 P0 双窗口现场采集，再安排构建，避免旧现场被替换。
2. 对现有 `.work/upstream`，先核对已应用补丁，只补 0006、0007，并将 `src/dopame-actions.tsx` 复制为 `apps/web/components/dopame-actions.tsx`。干净构建由 prepare-upstream 自动处理；不要直接改 upstream 子模块，也不要删除现有构建副本来省事。
3. 工作副本应用新的依赖声明后更新其 lock/install；检查 superjson 的 frontend 解析。运行类型检查、生产构建、acdev check 和 Linux 完整 build，反馈原始错误，由 Codex 修复。构建通过后再由 Gemini 将新产物和配置部署到虚拟机。
4. 用匹配 1.2.3 的动作工具实际枚举声明并调用，禁止用直接执行 HTTP 代替系统动作验收。先读取 SDK/CLI help 的当前调用方式。桌面助手后台目前存在缺失警告，需区分动作注册、开发工具调用和真实总管验收；做不到的标待验。
5. 正向链路：登录测试账号 → create_recipe 创建唯一名称菜谱 → search_recipes 找到 ID → plan_recipe → recipe_to_groceries → list_groceries → set_grocery_done → 页面和第二窗口核对。保存参数、返回、页面语义树和数据证据。
6. 检查未登录、过期会话、其他家庭资源、空白名称、非法 UUID、非法日期、未知 slot、缺少参数、非法份数、重复设置完成状态和版本冲突。失败不能写入数据，不能回传认证密钥或数据库细节。
7. 验证缩放（例如 2 份 200g 调到 4 份为 400g）、不缩放原份数、排除标题、无食材菜谱，以及网络中断不会被报告为已完成。记录取消后的写入可能性，勿自动重试。
8. 证据与问题写入 `docs/gemini/`，产品实现问题交 Codex 修改。未调用验证前，状态保持“开发完成，待检测”。
