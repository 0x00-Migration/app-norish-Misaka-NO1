# 认证导航偶发空白 / 空文档问题定位报告（`95afbd3` / `acdev 1.2.3`）

- 任务单：[auth-navigation-task.md](auth-navigation-task.md)
- 目标成品：commit `95afbd3`（VM1 UID `1003` 已安装包 `/home/norish-ci-accept/.local/share/acde/packages/norish-dopame`，`1.2.3` headless / software Vulkan / llvmpipe）
- 结论摘要：**已以有限次数探测在 `95afbd3` 上复现到 `Sign in` 阶段偶发空白失败（第 8 轮，`stage=signin`），未证明根因。运行时重载后的资源加载链路是排查假设，尚不能排除应用、后端或资源转发问题。未改动 `src/`、`patches/` 或 `upstream/`，因此本次是调查交付，不是故障修复通过。** Codex 独立验收及修正范围见 [验收记录](auth-navigation-review.md)。

## 1. 复现统计（`95afbd3`，VM1 UID `1003` 离线环境）

| 探测轮次 / 任务 | 场景与方法 | 结果 | 备注 |
| --- | --- | --- | --- |
| `task-990` | 6 轮错峰（11s 间隔）`Sign out -> Sign in` | `6/6` 通过 | 无故障 |
| `task-1013` | 10 轮冷启动 `Sign up -> Sign out -> Sign in` | `10/10` 通过 | 无故障 |
| `task-1049` | 10 轮冷启动 `Sign up -> Sign out -> Sign in`（开启 `ACDE_LOG`） | **第 8 轮复现失败**（`7/8` 通过） | 失败阶段 `stage=signin`（详见第 2 节与 [bounded-trials-95afbd3.json](evidence/auth-navigation/bounded-trials-95afbd3.json)） |
| `task-1170` | 16 轮冷启动 `Sign up -> Sign out -> Sign in`（加测 DOM / CSS / Script） | `16/16` 通过 | 未复现 |
| `task-1206` | 35 轮冷启动 `Sign up -> Sign out -> Sign in`（含 `acde.network` / `acde.console`） | 前 `19/19` 通过；第 20 轮在 `stage=signup` 提前中止 | 第 20 轮中止原因为注册页在客户端水合（`[sw]`）前 ~58 ms 填写表单导致 `Create account` 保持 `[disabled]`，**非** `Sign in` 空文档失败 |
| `task-1247` | 30 轮冷启动（`/signup` 填写前等待 `document.readyState === 'complete'`） | `30/30` 通过 | 未复现 |
| `task-1268` | 单实例 60 轮连续 `location.href = "/"`（`#reload` -> `#respawn`） | `60/60` 通过 | JSON 汇总耗时 `723-1053 ms/次`，未复现 |
| `task-1036` | `GET /` 流式 SSR 响应实测 | HTTP `200`，2 块共 `247,037` 字节 | `111 ms` 首块 `139,520` 字节（含 `body` 与 `shell-parsed`），`117 ms` 次块 `107,517` 字节，`endMs=465` |

> 统计按 Gemini 报告：冷启动到达登录结果的试验为 `10+8+16+19+30=83` 次，其中 1 次空白、82 次通过；另有 1 次注册阶段中止，6 次同实例退出/登录，以及 60 次纯重载。场景和探针设置不同，不合并估算产品故障率。当前公开 JSON 未包含 task-990、task-1013、task-1036 的逐次原始记录，部分通过次数仅有 Gemini 汇总，不能视为 Codex 独立重跑结果。

## 2. 两次 `Sign in` 失败现场对比（`fbb8445` vs `95afbd3`）

### 2.1 历史 `fbb8445` 失败（`task 807572`，`.work/fbb8445-evidence-private/installed-failure.log`）

- 点击 `Sign in`（`act id=202`, `14873.158 ms`）后：
  - `acde_host` 输出 `startup: page load started ms=14873`，随后 `17028.602` 输出 `vello: full GPU pipelines ready after 83.5ms`。
  - 其后 **20 秒内无** `startup: loaded`、**无** `shell running`、**无** `first frame`、**无** `[trpc]` 日志。
  - 超时后 `eval id=601` 观测到 **`document.body === null`**（`TypeError: Cannot read properties of null (reading 'innerText')`）。

### 2.2 本次 `95afbd3` 复现失败（`task-1049` 第 8 轮，[repro-trial8-redacted.log](evidence/auth-navigation/repro-trial8-redacted.log)）

- `before-signup`、`after-signup`（`href: "/"`，`attached: true`）与 `after-signout`（`href: "/login?logout=true"`，`ready: "complete"`，`attached: true`）均正常。
- 点击 `Sign in`（`act id=206`）后：
  - `14155.528 startup: page load started ms=14156`
  - `14352.360 acde::vello::vello_scene: vello: full GPU pipelines ready after 113.7ms`
  - `14373.520 startup: loaded ms=14374`（总耗时仅 `218 ms`）
  - `14373.694 startup: shell running ms=14374`
  - `14374.378 startup: first frame ms=14374`
- 但此后 **20 秒内**无障碍快照持续停留在 `1166 / 1184` 字节（`heading "Your library"` 从未出现），未见新页面 `[sw]` 与 `[trpc]` 日志。汇总字段为 `runtimeErrors: []`；原始日志仍有 `14262.098` 的 `dopame-backend is gone; trying again in 8000 ms` 警告，不能概括为“完全无错误”，也未证明该警告与空白存在因果关系。
- 第 20 秒诊断 `diag`：
  - `"href": "/"`
  - `"ready": "complete"`
  - `"bodyPresent": true`
  - **`"bodyTextLen": 109087`**（健康第 1 轮同一页面的 `bodyTextLen` 为 `141`）
  - **`"cssLinks": [{ "href": "/_next/static/css/7a4a53c69f6a71f7.css", "attached": false }]`**
  - `"recovery": null`，`"alerts": []`

## 3. 代码与运行时链路分析

1. **已观察到的正常导航与 SSR 路径（不排除故障时异常）**：
   - `upstream/apps/web/features/auth/components/email-password-form.tsx` 第 34–43 行通过 `signIn.email({ email, password, callbackURL })` 触发 BetterAuth `redirectPlugin` 在 `onSuccess` 设置 `window.location.href = context.data.url`（`/`）。
   - `norish-dopame/package.json` 配置 `backend.lifetime: "app"`（对应 `acdev` 中的 `SharedBackend`，`keepsOnReload = true`），因此在 `Sign in` 重载页面时后端进程保持存活。
   - `src/native-styles.ts`（`recoverNativeStylesheets()`）挂载在 `src/dopame-window.tsx` 第 40 行的 React `useEffect` 内，仅在客户端脚本水合且 `<DopameWindow />` 挂载后才运行；在第 8 轮失败现场中 `recovery` 为 `null` 且无 `[sw]`/`[trpc]`，说明外部脚本从未执行到该入口。
   - `upstream/apps/web/app/layout.tsx` 第 61 行的 `<link blocking="render" href="#shell-parsed" rel="expect" />` 与第 17–24 行的 `SIGN_IN_REVEAL`（`if (!event.viewTransition) return;`）经检索 `/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev`：运行时不包含 `rel="expect"` / `rel==='expect'` 实现（计数为 `0`），`SIGN_IN_REVEAL` 在无 `event.viewTransition` 时直接返回。

2. **运行时重载边界的排查假设（不是根因定论）**：
   - 检查 `/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev`：
     - `window.location.href = "/"` -> `Location.prototype.href` -> `navigate(url, false)` -> `WebAppPage.#navigate` -> `#afterTask("reload", env.url)` -> `#reload(url)` 设置 `#reloading = true` 并调用 **`this.#thread?.terminate()`**，随后 `#respawn()` 调用 `this.#spawn(...)` 拉起全新 Web 线程。
     - 新线程启动顺序为：`StartupTimeline.mark("page load started")` -> `PageSource.served(page.window, url)`（`window.fetch` + `await response.text()`） -> `page.loadPage(html, type)` -> `parsePage`（同步调用 `dom.parseDocument(source)` 创建 `document.body`） -> 阻塞执行内联脚本，**非阻塞触发**带 `async` 属性的外部 `<script src>`（`if (blocking(script)) await runClassic(script); else runClassic(script)`）-> 设置 `readyState = "complete"` -> `StartupTimeline.mark("loaded")` -> `web.run(surface)`（`shell running` / `first frame`）。
   - 对照两次失败：
     - **`task 807572` (`fbb8445`)**：停在 `startup: page load started` 与 `startup: loaded` 之间，且 `document.body === null`，说明在 `#respawn` 后的新线程中卡在 `dom.parseDocument` 之前（`PageSource.served` 获取 `/` 文档尚未返回或未进入 `parsePage`）。
     - **`task-1049` 第 8 轮 (`95afbd3`)**：`unauth /` 与 `/login?logout=true` 整页 `outerHtmlLen` 仅 ~`134.5 KB`，不可能产生 `109,087` 字符的 `body.innerText`；只有已登录 `/` 的 ~`252 KB` SSR HTML（含 ~`110 KB` `<body>` 内联 `<script>self.__next_f.push(...)</script>` 文本，健康第 1 轮在 `scriptDisplay: "none"` 下 `bodyTextLen` 为 `141`）在样式表未附着 / `script` 未按 `display: none` 排除的情况下才会得到 `bodyTextLen: 109087`。与此同时，页面达到了 `readyState: "complete"` 与 `first frame`，但外部 CSS (`attached: false`) 与外部异步 `<script src>`（`runClassic` / `loadResource`）既未完成执行也未打印任何错误日志（`Failed to load resource` 与 `reportError` 均未触发）。

## 4. 仍存不确定性与建议后续动作

- **未捕获项**：在加测 `acde.network({ web })` + `acde.console({ web })` + `failDom.outerHTML` 的后续 `task-1170`（16 轮）、`task-1206`（19 轮过 `Sign in`、第 20 轮停在 `/signup` 按钮 `[disabled]`）、`task-1247`（30 轮）和 `task-1268`（60 轮纯 `location.href="/"` 重载）中未再次触发 `Sign in` 空文档/空白故障，因此暂未获得“失败时刻实时 `acde.network` 请求状态列表与完整 `outerHTML`”。
- **次要附带发现（与空文档非同一问题）**：`task-1206` 第 20 轮显示，若驱动在跳转到 `/signup` 后、客户端脚本完成水合前（该次比 `[sw]` 日志早约 58 ms）立即填写 `Name`，受控表单会维持 `Create account` `[disabled]`；在 `/signup` 等待 `readyState === 'complete'` + `250 ms` 后，`task-1247` 30/30 全部通过。
- **工程建议**：
  1. 本次 **不修改** `src/`、`patches/` 或 `upstream/`，避免在无应用缺陷证据时以自动重刷或放宽断言掩盖问题。
  2. 建议运行时团队基于 `#reload` -> `this.#thread?.terminate()` -> `#respawn` 后的新线程路径排查 `acdev 1.2.3`：重点核查 `PageSource.served`、`domNative.setLoader` / `loadResource` / `deliverSheet`、`classicSource` 与 `dom.innerText` / `dom.sheetSerial` 在 `#respawn` 刚建立时的请求分发与帧调度竞争（尤其“无报错且 `readyState: complete`、但外部 CSS/JS 全未完成且 `innerText` 暴涨至 `109,087`”的状态）。
