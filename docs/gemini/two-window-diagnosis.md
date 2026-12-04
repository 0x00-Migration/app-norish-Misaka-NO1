> 历史记录：本文件保留原阶段的版本、结果和当时限制。2026-12-04 Codex已接手原Gemini任务并补测最新云端包；当前报告、偶发样式未附着故障及许可缺口见[最新接手结果](validation-report.md)。旧版“未授权推送”等状态不再适用。

# Norish 双窗口变白与 `accept-sync.mjs` 找不到元素问题诊断报告（P0）

- **日期**：2026-12-03
- **测试环境**：Dopame OS QEMU VM（`acdevd 0.5.0`、`acdev` / `acde-runtime` `1.2.3`，guest `runuser -u dopame -- /opt/acdev/guest-cli-matched.sh dev --headless --desktop dopame`）
- **状态**：根因已定位并完成双向对照组验证；**阻塞真实双窗口完整验收（P1）**，待 Codex 将 [candidate-0005-disable-view-transition.patch](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/candidate-0005-disable-view-transition.patch) 应用至 `patches/` 并同步到 VM 后复测。

---

## 1. 一句话结论

1. **第二窗口变白（`[transparent]`）不是多窗口共享、认证或后端 SSE 同步问题**；它是 **任意单窗口或多窗口** 在执行客户端路由跳转（点击 Next.js `<Link>`，例如 `/` → `/groceries` 或 `/calendar`）时必然触发的渲染故障。
2. **直接因果链**：[page-transition.tsx](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/upstream/apps/web/components/page-transition.tsx#L15-L25) 使用了 React 19 `<ViewTransition>`；而 Dopame OS `acde-runtime`（`1.2.3`）注入了不完整的 `document.startViewTransition` 桩与忽略 `options.pseudoElement` 的 `Element.prototype.animate` 垫片，导致 `<html>`（`document.documentElement`）被永久写入 `animation-name: acde-animation-3`（`opacity: 0; pointer-events: none`）和 `acde-animation-6`（`width: 0px; height: 0px`）。
3. **连锁影响**：整页 DOM 仍在后台实时渲染并正常接收 SSE 更新，但处于 `[transparent]` 与 `pointer-events: none` 状态，因此人眼只看到米色背景（[norish2.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/norish2.png)），`acdev inspect`（不带 `--all`）看不到任何控件，`.work/accept-sync.mjs` 的 `waitFor()` 必然超时失败。
4. **此外发现 2 类脚本/测试工具次生问题**：
   - `.work/accept-sync.mjs` 引用的驱动路径、复选框无障碍名称（`'鸡蛋'` vs 实际 `'个 鸡蛋'`）及勾选后移动至折叠的 `"1 done"` 分组逻辑与当前运行时/页面行为不一致；
   - `acdev 1.2.3` 的多窗口 `#` web 选择器与 `addInitScript` 存在自身限制（详见第 4 节）。

---

## 2. 初始复现现象与原始证据

### 2.1 VM 初始现场证据（未注入任何绕过脚本）

- **窗口对照截图**：
  - 窗口 1（位于 `/` 首页）：[norish1.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/norish1.png)（`66952` bytes），正常显示导航栏、Today 与 Your library。
  - 窗口 2（从 `/` 点击 `Groceries` 后）：[norish2.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/norish2.png)（`7933` bytes），仅显示纯色背景，无可见内容。
  - 桌面全屏截图：[screen.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/screen.png)（`90924` bytes）。
- **无报错日志**：
  - [console-errors.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/console-errors.txt)：`acdev: no console entries`
  - [network-failed.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/network-failed.txt)：`acdev: no requests`
- **无障碍树检查**：
  - [inspect-all.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/inspect-all.txt) 显示 `w5` 中已完整挂载 `heading "Groceries"`、`button "Unsorted 2 items"`、`button "200 grams 番茄 番茄炒蛋"`、`button "3× 个 鸡蛋 番茄炒蛋"`，但全部节点均带 `[transparent]` 标记。
- **页面内 DOM 与计算样式采集**（[eval-norish2.json](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-initial/eval-norish2.json)）：
  - `document.documentElement.style` 被写入 `acde-animation-3` / `acde-animation-6` 动画关键帧（`fill-mode: forwards`），使 `getComputedStyle(document.documentElement)` 的 `opacity` 为 `"0"`、`pointerEvents` 为 `"none"`，且 `getAnimations({ subtree: true })` 返回空数组 `[]`。

---

## 3. 根因调用链追踪

通过 [diagnose-two-window.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/scripts/diagnose-two-window.mjs) 与 [trace-html-animate.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/scripts/trace-html-animate.mjs) 在 `w4` 上复现 `/` → `/calendar` SPA 跳转并 Hook `Element.prototype.animate`，抓获了精确调用栈与机制：

1. **Norish 页面模板包裹 `<ViewTransition>`**：
   [page-transition.tsx](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/upstream/apps/web/components/page-transition.tsx#L15-L25) 在 `(app)`、`(library)` 与 `recipes` 模板中包裹 `<ViewTransition default="none" enter={slide} exit={slide}>`。
2. **`acde-runtime` 的 `document.startViewTransition` 桩吞掉了 `AbortError`**：
   `acde-runtime` 暴露的 `document.startViewTransition` 桩中，`ready` 属性对其自身的 `Promise.reject(new DOMException("Transition was skipped", "AbortError"))` 挂了 `.catch(() => { return })`，导致 React 读取 `transition.ready` 时得到 **fulfilled** 而非 rejected。
3. **React 19 `<ViewTransition>` 对 `::view-transition*` 伪元素发起 `animate()`**：
   React 19.3.1 的 `ViewTransition` 提交阶段（chunk `bd069630-d1b6e1c2c0d598f2.js` 偏移 `117306` / `144498` / `146067`）调用：
   - `document.documentElement.animate({ opacity: [0, 0], pointerEvents: ["none", "none"] }, { duration: 0, fill: "forwards", pseudoElement: "::view-transition-group(root)" })`
   - `document.documentElement.animate({ width: [0, 0], height: [0, 0] }, { duration: 0, fill: "forwards", pseudoElement: "::view-transition" })`
4. **`acde-runtime` 的 `Element.prototype.animate` 忽略 `pseudoElement` 参数**：
   由于 `acde-runtime` 垫片忽略 `options.pseudoElement`，它把本应作用于伪元素容器的 `@keyframes acde-animation-3`（`opacity: 0; pointer-events: none`）与 `@keyframes acde-animation-6`（`width: 0px; height: 0px`）通过内联样式直接应用到 `<html>` 根元素；又因 `getAnimations()` 返回 `[]`，React 在 `finished.finally` 中无法取消这些动画，从而将整棵页面永久锁死在透明、不可交互状态。

---

## 4. 次生问题：`.work/accept-sync.mjs` 与 `acdev 1.2.3` 运行时差异

除上述产品级渲染 Bug 外，在 VM 中验证 [accept-sync.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/.work/accept-sync.mjs#L1-L21) 还发现以下问题（供 Codex 同步修正测试脚本）：

1. **驱动模块路径过时**：
   - `.work/accept-sync.mjs` 导入 `/opt/acdev/build-tools/...`，而当前 VM 匹配 `1.2.3` 运行时的路径为 `/opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js`（可通过环境变量/匹配脚本传入）。
2. **Groceries 复选框可访问名称与状态转移**：
   - 在 VM `/groceries` 页面实际渲染出的无障碍名称为 `checkbox "个 鸡蛋"`（带量词 `"个"`）和 `checkbox "番茄"`；[accept-sync.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/.work/accept-sync.mjs) 使用 `{ name: '鸡蛋', exact: true }` 即使在页面可见时也会超时失败。
   - 勾选 `"个 鸡蛋"` 后，该条目立即从 `"Unsorted 2 items"` 移入折叠的 `button "1 done" [collapsed]` 区域，`Unsorted` 列表中的 `checkbox "个 鸡蛋"` 不再匹配可见元素；要反向取消勾选，必须先点击展开 `button "1 done"`。
3. **`acdev 1.2.3` 多窗口 `#` web 选择器缺陷（平台工具侧现象）**：
   - 当同时存在多个 Norish 窗口时，`acdev webs` 输出 `norish#<index>`，而 `acde.windows()` 返回 `id`（如 `1048579`、`1048580`）；在实测中 `acdev eval` / `Window.evaluate()` / `Window.reload()` 传入 `norish#1048580` 时报错 `webs: desktop, norish#1, norish#2`，而传入 `norish#2` 时又报错 `webs: norish#1048580`。因此多窗口脚本应避免依赖 `Window.reload()` / `Window.evaluate()` 对第二窗口操作，改用无障碍驱动动作或独立交互。

---

## 5. 对照验证结果（禁用 `startViewTransition` + 实时同步实测）

通过 [verify-vt-hypothesis.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/scripts/verify-vt-hypothesis.mjs) 在 VM 中进行对照验证（由于 `acdev 1.2.3` 存在多窗口 `#` web 选择器缺陷无法对新建第二窗口单独调用 `eval`/`initScript`，本次在 `winA` 中注入 `Object.defineProperty(document, 'startViewTransition', { value: undefined })` 后走真实 `<Link>` 客户端跳转 `/groceries`，同时观察已在 `/groceries` 的 `winB` 实时无障碍 DOM 更新）：

1. **`winA` 跳转可见性修复验证**：
   - 禁用 `document.startViewTransition` 后点击 `Groceries` 导航链接：`href` 为 `"http://acde.local/groceries"`，`getComputedStyle(document.documentElement).opacity` 保持 `"1"`，`pointerEvents` 保持 `"auto"`，`htmlStyle` 为 `"color-scheme: light;"`，无任何 `[transparent]`。
   - 截图：[01-winA-groceries-visible.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/01-winA-groceries-visible.png)、[02-screen-before-check.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/02-screen-before-check.png)。
2. **双窗口实时同步验证（不刷新 `winB`）**：
   - 勾选前 `winB` 实时树包含 `Unsorted 2 items` 与 `checkbox "个 鸡蛋"`（[winB-inspect-before.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-before.txt)）。
   - **A → B 勾选同步**：在 `winA` 点击 `checkbox "个 鸡蛋"` 后，`winB` 未刷新页面即于 **`129 ms`** 内自动同步更新为 `Unsorted 1 item` + `button "1 done" [collapsed]`（[03-winA-after-check.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/03-winA-after-check.png)、[winB-inspect-after-check.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-after-check.txt)）。
   - **A → B 取消勾选还原同步**：在 `winA` 展开 `button "1 done"` 并取消勾选 `checkbox "个 鸡蛋"` 后，`winB` 未刷新页面即于 **`107 ms`** 内自动还原为 `Unsorted 2 items` 与 `checkbox "个 鸡蛋"`（[04-winA-after-uncheck.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/04-winA-after-uncheck.png)、[winB-inspect-after-uncheck.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-after-uncheck.txt)）。
   - 注：因 `winB` 本身仍处于未打补丁构建的 `[transparent]`（`pointer-events: none`）状态，真实页面点击级 `B → A` 双向可见切换需待 Codex 应用下述最小补丁并重新部署 VM 运行时后完成。

---

## 6. 给 Codex 的最小修复建议

### 推荐方案（Option A — 零风险最小补丁）

在 `patches/` 中新增 `0011-disable-view-transition.patch`（当前 `patches/` 已包含 `0001`～`0010`），直接移除 [page-transition.tsx](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/upstream/apps/web/components/page-transition.tsx#L1-L26) 中的 `<ViewTransition>` 包裹及其无用导入（保留 `BackLink` 及其 `arriveWhereLeft`），仅返回 `<div className={APP_PAGE_COLUMN_CLASS}>{children}</div>`。

- 完整候选补丁已生成并经 `git -C upstream apply --check` 验证通过（`EXIT=0`）：
  - [candidate-0005-disable-view-transition.patch](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/candidate-0005-disable-view-transition.patch)
- **为何优于运行时条件判断（Option B）**：`PageTransition` 位于 `"use client"` 组件且参与服务端预渲染/水合；若用 `typeof document !== "undefined"` 动态决定是否包 `<ViewTransition>`，容易引入 SSR/Hydration mismatch。直接去掉 `<ViewTransition>` 无任何水合不一致与 unused-import 风险。

### 同步建议（验收脚本）

建议在更新 `.work/accept-sync.mjs` 时一并修正：
1. 驱动引入路径与 VM 匹配的 `1.2.3` 工具对齐；
2. Groceries 检查项使用 `'个 鸡蛋'`（或正则 `/鸡蛋/`）与 `'番茄'`，并在已勾选后先点击 `button "1 done"` 展开再点击复选框取消勾选。
