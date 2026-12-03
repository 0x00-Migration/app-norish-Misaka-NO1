# Norish 迁移核心验收清单

> 交付路径：`docs/gemini/acceptance-checklist.md`  
> 本文档依据 `Gemini-分工清单.md`、根目录 [开发进度.md](../../开发进度.md)、[src/server.ts](../../src/server.ts) 及 `upstream/apps/web` 源码整理，供审核员与研发团队逐步执行验收。  
> **判定原则**：无完整端到端运行证据的流程一律标注为**待验证**；重启后保留已有记录的观察结果与完整流程验收分开记录。

---

## 0. 环境与前置检查

### 0.1 运行时版本对照

| 检查环境 | 工具 / 运行时版本 | 已知差异与注意事项 |
|---|---|---|
| 构建与 CI 环境 | `acdev 1.2.3`、Bun `1.4.5`、Node.js `26`（Windows 开发机或 Ubuntu `24.04` CI） | Windows 本地存在符号链接权限限制且无法直接运行 Linux ELF 服务，**最终安装包必须在 Linux 构建** |
| 目标验收环境（虚拟机） | Dopame OS `20261122` 镜像内置 `0.1.3` 运行时 | 与 `1.2.3` SDK 契约级别均为 `1`，`acdev doctor` 会给出版本配对警告；`0.1.3` 单应用开发会话拒绝打开第二个窗口，**双窗口验收必须在完整桌面会话管理器中执行** |
| 后续配套复验环境 | `acdev 1.2.3` 配套开发运行时（`--desktop dopame`） | 用于对照验证多窗口入口（含 `src/dopame-window.tsx`）与总管语义树 |

### 0.2 启动与服务就绪前置核查

| 序号 | 检查项 | 核查方式 / 预期结果 | 当前状态 |
|---|---|---|---|
| P1 | 随包文件完整性 | 安装包内包含 `runtime/postgres/bin/postgres`、`runtime/postgres/bin/initdb`、`runtime/valkey/bin/valkey-server`、`runtime/valkey/lib/libssl.so.3`、`runtime/valkey/lib/libcrypto.so.3`、`runtime/norish/apps/web/server/index.js` | **部分通过**（VM `/opt/acdev/norish` 已就绪；宿主机 `acdev check --platform linux` 因 `runtime/python`、`runtime/obscura`、`runtime/import-services.json` 尚未生成而失败 `EXIT=1`） |
| P2 | 随包服务拉起与纯 Socket 校验 | PostgreSQL 17.12 监听 `$ACDE_APP_SOCKETS/.s.PGSQL.5432`，Valkey 9.2.1 监听 `$ACDE_APP_SOCKETS/v.sock`，无外部 TCP 监听端口 | **已通过（2026-12-03 VM 实测）**：`ss -tlnp` 无 5432/6379 TCP 监听；`/run/user/1000/acde/41477/norish/` 仅含 `80.sock`、`.s.PGSQL.5432`、`v.sock` |
| P3 | 后端初始化链 | `runMigrations()` -> 队列初始化 -> `startRealtimeHub()` -> WebSocket `/trpc` 就绪；健康接口返回 `200`；控制台无 error 日志 | **已观察到**（[开发进度.md](../../开发进度.md)） |
| P4 | Valkey socket 单测 | 运行 `node --test scripts/valkey-socket.test.mjs`，全部用例通过 | **已通过（2026-12-03 宿主机实测 `4/4` 通过）** |
| P5 | 末窗口关闭服务退出 | 关闭全部 Norish 窗口后后端、PostgreSQL、Valkey 与 socket 目录全部退出清理 | **已通过（2026-12-03 VM 实测）**：关闭全部窗口 4s 后相关进程与 socket 目录均清空，重开后恢复并保留 `Misaka` 与“番茄炒蛋” |
| P6 | `acdev check --platform linux` | 校验 manifest 与权限声明 | **VM 已通过（`EXIT=0`）；宿主机待 `0009` 产物就绪（当前缺 `runtime/python`、`runtime/obscura`、`runtime/import-services.json`，`EXIT=1`）** |

---

## 1. 流程一：注册、退出、重新登录与双窗口共享登录状态

- **当前状态**：**部分通过 / 阻塞（`BLOCKED`）**
  - **已通过项**：双窗口共享登录状态（在 `/` 打开第二窗口 `w11`，与 `w10` 同时可见显示 `Misaka`、`Today` 与菜谱库，见 [two-window-shared-session.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p1-pre-fix/two-window-shared-session.png)）。
  - **阻塞项**：新测试账号从零注册、退出、重登并跳转回 `/` 的全链路暂被 `<ViewTransition>` 客户端跳转变白缺陷（[two-window-diagnosis.md](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/two-window-diagnosis.md)）阻塞，待 Codex 合入 [candidate-0005-disable-view-transition.patch](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/candidate-0005-disable-view-transition.patch) 后复测。

### 前置条件
1. 在干净的 Dopame OS 桌面会话启动 `Norish`（或确保已清除旧测试账号数据目录 `$ACDE_APP_DATA` 以从全新状态起测）。
2. `src/server.ts` 已注入 `ENABLE_REGISTRATION=true`、`AUTH_URL=http://acde.local`、`TRUSTED_ORIGINS=http://acde.local,http://localhost`。
3. 当前处于未登录状态，首次访问 `/` 会重定向至 `/login`。

### 操作步骤
1. **注册新账号**：
   - 在 `/login` 页面点击注册链接（`Sign up`），进入 `/signup`。
   - 填写 `Name`、`Email`、`Password`（至少 8 位）与 `Confirm password`。
   - 点击 `Create account`。
2. **退出登录**：
   - 登录成功进入主界面（`/` 菜谱库）后，打开导航栏右上角用户菜单，点击 `Sign out`。
   - 确认页面返回 `/login`（不再直接访问受保护页面）。
3. **重新登录**：
   - 在 `/login` 输入刚才注册的邮箱与密码，点击 `Sign in`。
   - 确认再次进入已登录主界面。
4. **双窗口共享登录状态**：
   - 保持第一个 `Norish` 窗口已登录，通过 Dopame OS 桌面会话启动第二个 `Norish` 窗口（`acde.config.jsonc` 配置 `"multiple": true`；若已打包并挂载 `DopameWindow` 组件，也可通过右下角“打开另一个窗口 / Open another window”按钮触发 `acde:open`）。
   - 检查第二个窗口是否无需重新登录，直接显示同一用户的菜谱库。

### 预期结果
- 注册、退出、重新登录均无 4xx/5xx 报错或 `Invalid origin` / CSRF 失败。
- 退出后刷新页面不会自动恢复旧会话。
- 两个窗口处于同一源（`http://acde.local` 或 `http://localhost`）并共享同一认证会话，显示同一用户身份与数据。

### 需保存的证据
- `/signup` 注册成功跳转主页截图（或页面语义树输出）。
- 退出后位于 `/login` 的截图及重新登录成功后的截图。
- 桌面会话中**两个 `Norish` 窗口并排存在**且均已登录同一账号的截图（以及 `acde.windows()` / 日志输出）。
- 后端日志与浏览器控制台 `errors` 级别的零错误记录。

---

## 2. 流程二：断网手动新建菜谱并验证重启后数据保留

- **当前状态**：**部分通过 / 阻塞（`BLOCKED`）**
  - **已通过项**：关闭全部窗口使后端/PostgreSQL/Valkey 完全退出后重开应用，已保留 `Misaka` 登录态与既有“番茄炒蛋”数据。
  - **阻塞项**：从 `/` 点击进入 `/recipes/new` 新建带时间戳菜谱并校验保存后详情页，因客户端 `<Link>` 触发 `<ViewTransition>` 导致页面变白 `[transparent]`，待 Codex 合入补丁并同步 VM 后执行断网新建+重启闭环验收。

### 前置条件
1. 用户已登录 `Norish`。
2. **断开虚拟机/应用所处环境的外网连接**（验证 `INGREDIENT_CATALOGUE_URL=''` 离线配置下不阻塞新建与保存，也不依赖在线网址导入）。

### 操作步骤
1. **进入新建菜谱页**：
   - 点击导航或用户菜单中的 `New recipe`（或库页面 `Add recipe`），进入 `/recipes/new`。
2. **填写菜谱内容**：
   - 标题填写：`番茄炒蛋`。
   - 食材栏逐条添加：如 `200 g 番茄`（或 `200 grams 番茄`）与 `3 个鸡蛋`（或对应英文/中文单位与数量）。
   - 步骤栏填写至少 2 步制作步骤（例如：`1. 番茄切块，鸡蛋打散`、`2. 热锅炒蛋后加入番茄翻炒出汁`）。
3. **保存并校验详情页**：
   - 点击保存按钮，确认跳转到菜谱详情页 `/recipes/[id]`，核对标题、食材用量和步骤全部正确显示。
4. **应用重启后数据保留检查**：
   - **完全关闭所有 `Norish` 窗口**（触发 Dopame 运行时向 `src/server.ts` 发送 `SIGTERM`，停止后端及随包 PostgreSQL/Valkey）。
   - 等待后端进程完全退出后，重新启动 `Norish` 应用。
   - 打开菜谱库，搜索或点击进入“番茄炒蛋”详情页，核对登录态、菜谱标题、全部食材及用量、全部步骤是否完整保留。

### 预期结果
- 断网状态下新建与保存“番茄炒蛋”顺畅完成，不因外部食材目录请求失败而卡死或报错。
- 完全重启应用（包括重启 PostgreSQL 与 Valkey）后，用户登录状态仍在，菜谱列表与详情页完整保留“番茄炒蛋”的食材、用量与步骤。

### 需保存的证据
- 断网状态确认（如网络禁用截图或离线日志）。
- `/recipes/new` 提交前截图及保存后 `/recipes/[id]` 详情页截图。
- 应用彻底关闭并重启后的启动日志（显示复用 `$ACDE_APP_DATA/postgres` 而非重新 `initdb`）及重启后再次打开“番茄炒蛋”详情页的截图。

---

## 3. 流程三：排入周菜单并生成购物清单

- **当前状态**：**阻塞（`BLOCKED`）**（点击导航进入 `/calendar` 会触发 `<ViewTransition>` 变白缺陷；当前仅保留既有历史数据观察记录，待 Codex 合入补丁后按独立测试菜谱复跑周三 `Dinner` 排餐与生成清单全步骤）

### 前置条件
1. 流程二中的菜谱“番茄炒蛋”（含食材与用量）已存在于当前用户库中。

### 操作步骤
1. **打开日历页面**：
   - 点击顶部/底部导航栏的 `Calendar`，进入 `/calendar`。
2. **排入周三晚餐**：
   - 找到当周 **周三（Wed）** 对应的日程卡片，点击卡片右上角 `+`（`Add item`）按钮。
   - 在弹出的餐次下拉菜单中选择 `Dinner`。
   - 在打开的选菜面板（标题形如 `Dinner · Wed, ...`）中找到或搜索“番茄炒蛋”，点击该菜谱卡片将其排入周三晚餐。
3. **生成购物清单**：
   - 排餐成功后，界面默认弹出 `Add to Groceries` 面板（`MiniGroceries`，来自 `useAfterPlanning`）。
   - 核对其中列出的食材（番茄、鸡蛋及其用量）保持勾选状态，点击 `Add to Groceries` 确认添加。
   - *备选路径核对*：若用户偏好关闭了排餐后自动弹窗，可打开“番茄炒蛋”详情页点击 `Add to groceries` 按钮加入清单。
4. **验证周菜单与购物清单结果**：
   - 在 `/calendar` 周三卡片的 `Dinner` 区域确认显示“番茄炒蛋”。
   - 点击导航栏 `Groceries` 进入 `/groceries`，确认清单中出现对应的“番茄”与“鸡蛋”条目及用量，且按菜谱视图或来源标注指向“番茄炒蛋”。

### 预期结果
- 周三卡片的 `Dinner` 槽位正确显示“番茄炒蛋”。
- `/groceries` 清单中包含对应食材和准确用量。

### 需保存的证据
- `/calendar` 周三 `Dinner` 排入“番茄炒蛋”后的周视图截图。
- 排餐后弹出的 `Add to Groceries` 面板截图。
- `/groceries` 清单页显示已生成食材及用量的截图。

---

## 4. 流程四：双窗口购物清单勾选与实时同步

- **当前状态**：**部分通过 / 阻塞（`BLOCKED`）**
  - **对照组已验证**：在 `winA` 临时禁用 `document.startViewTransition` 后可正常跳转显示 `/groceries`（[01-winA-groceries-visible.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/01-winA-groceries-visible.png)），勾选 `"个 鸡蛋"` 后已触发 `winB` 实时无刷新同步（`129 ms`，[winB-inspect-after-check.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-after-check.txt)），展开 `"1 done"` 并取消勾选后于 `107 ms` 还原（[winB-inspect-after-uncheck.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-after-uncheck.txt)）。
  - **阻塞项**：未打补丁版本下窗口 B 跳转 `/groceries` 后变为 `[transparent]`（`pointer-events: none`），真实可视 `B → A` 双向同步及 `accept-sync.mjs` 全自动端到端通过需待 Codex 合入 `<PageTransition>` 修复后复测。

### 前置条件
1. 流程一的双窗口共享登录状态已就绪（同一用户在 Dopame OS 桌面会话中打开了两个 `Norish` 窗口：窗口 A 与窗口 B）。
2. 流程三生成的购物清单中至少包含“鸡蛋”（以及“番茄”）等未勾选购物项。
3. 后端 Valkey `startRealtimeHub()` 与客户端 `useGroceriesSubscription()`（`/trpc` WebSocket）处于连接状态。

### 操作步骤
1. **双窗口进入同一购物清单**：
   - 窗口 A 与窗口 B 均导航至 `/groceries`，确认两边均显示未勾选的“鸡蛋”。
2. **A 勾选 -> 观察 B 实时同步**：
   - 在**窗口 A** 点击“鸡蛋”对应的复选框，将其标记为已完成（checked）。
   - **不刷新窗口 B**，等待并观察窗口 B 中“鸡蛋”的状态变化。
3. **B 取消勾选 -> 观察 A 实时同步**：
   - 在**窗口 B** 点击已勾选的“鸡蛋”复选框，将其取消勾选（unchecked）。
   - **不刷新窗口 A**，等待并观察窗口 A 中“鸡蛋”的状态变化。
4. **重启后状态保留核对（可选延伸）**：
   - 任一窗口或重启后确认“鸡蛋”最终状态与最后一次操作一致，无数据回滚。

### 预期结果
- 窗口 A 勾选“鸡蛋”后，窗口 B 在数秒内无需手动刷新即可看到“鸡蛋”变为已勾选状态。
- 窗口 B 取消勾选“鸡蛋”后，窗口 A 在数秒内无需手动刷新即可看到“鸡蛋”恢复未勾选状态。
- 两个窗口的网络面板与控制台无 WebSocket 断连异常或未捕获错误。

### 需保存的证据
- 同步前双窗口同屏显示未勾选“鸡蛋”的截图。
- A 勾选后、未刷新状态下双窗口同时显示“鸡蛋”已勾选的截图（或连续录屏/时间戳日志）。
- B 取消勾选后、未刷新状态下双窗口同时恢复未勾选的截图。
- 后端日志及两窗口控制台零错误输出。

---

## 5. 附加待验证项（非核心流程阻塞项，视时间推进）

| 项目 | 说明 | 当前状态 |
|---|---|---|
| 总管可访问性修复与端到端语义树测试 | 应用 `docs/gemini/accessibility-review.md` 的建议修复后，使用 `acdev` 驱动/语义树验证四条核心流程无匿名交互控件 | **待验证** |
| 总管动作接口（`acdev action` 与自然语言调用） | 创建菜谱、排餐生成清单、设置购物项状态并验证跨窗口同步 | **待开发与验收** |
| Linux CI 最终安装包下载复验 | 从干净 `main` 分支 CI 产物下载安装包，在干净 Dopame OS VM 复跑流程 1–4 | **待验证** |
| 网页 URL 导入（Obscura / Python parser-api） | 若后续决定随包携带导入服务，需补充联网导入测试 | **待验证（未随包）** |
