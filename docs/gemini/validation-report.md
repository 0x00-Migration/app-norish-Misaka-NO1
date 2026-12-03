# Norish 迁移阶段性验收报告（P0 诊断 + P1 前置与阻塞汇总）

- **评估时间**：2026-12-03T09:29:00+08:00
- **测试环境**：Dopame OS QEMU 虚拟机（`acdevd 0.5.0`、`acdev 1.2.3` guest `/opt/acdev/guest-cli-matched.sh`）与 Windows 宿主机（`E:\project\OS比赛\app-norish-Misaka-NO1`）
- **总体结论**：
  - **P0（双窗口变白 & `accept-sync.mjs` 失败诊断）**：**已完成**。已精确定位根因并给出可通过 `git apply --check` 的最小候选补丁。
  - **P1（核心 4 流程端到端全量验收）**：**部分通过，其余被同一产品缺陷阻塞（`BLOCKED`）**。非页面跳转类基础设施项（纯 Unix socket、末窗口退出清理、重启保留、Valkey 单测、`/` 双窗口共享登录、`winA -> winB` SSE 无刷新同步 `129 ms`/`107 ms`）均已实测通过；跨页客户端路由跳转后的完整流程（注册重登、离线新建、排餐、可视 `B -> A` 点击同步）需待 Codex 修复 `<ViewTransition>` 并同步 VM 后复测。

---

## 1. 已实测通过项（PASS）

| 核查项 | 执行命令 / 脚本 | 实测结果 | 证据 |
|---|---|---|---|
| Valkey Socket 单元测试 | `node --test scripts/valkey-socket.test.mjs` | `4/4` 用例全部通过 | 本次终端输出（`pass 4, fail 0`） |
| PostgreSQL / Valkey 纯 Unix Socket 校验 | VM `ss -tlnp` + `ls -la /run/user/1000/acde/*/norish/` + `ps -ef` | 无 `5432` / `6379` TCP 监听；仅存 `80.sock`、`.s.PGSQL.5432`、`v.sock`；PostgreSQL `-c listen_addresses=`，Valkey `unixsocket:...v.sock` | VM 实测日志 |
| 末窗口关闭服务完全退出与重开保留 | 关闭全部 Norish 窗口等待 4s 后 `ps -ef` + `acdev open norish` | 后端 `server.js`、`postgres`、`valkey-server` 与 socket 目录全部退出清理；重开后 `Misaka` 登录态与 `"番茄炒蛋"` 数据完整保留 | VM 实测日志 |
| 双窗口 `/` 共享登录会话 | 点击 `Open another window` 并验证 `w10` / `w11` | 新窗口无需重新登录即进入 `/` 并显示 `Misaka`、`Today` 与菜谱库 | [two-window-shared-session.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p1-pre-fix/two-window-shared-session.png) |
| 对照验证：禁用 `startViewTransition` 后跳转可见 | [verify-vt-hypothesis.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/scripts/verify-vt-hypothesis.mjs) | `winA` 从 `/` 点击 `<Link>` 至 `/groceries` 后 `opacity: "1"`、`pointerEvents: "auto"`，无 `[transparent]` | [01-winA-groceries-visible.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/01-winA-groceries-visible.png) |
| 对照验证：双窗口购物清单实时同步（A → B 无刷新） | [verify-vt-hypothesis.mjs](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/scripts/verify-vt-hypothesis.mjs) | `winA` 勾选 `"个 鸡蛋"` 后 `winB` 于 `129 ms` 自动变为 `Unsorted 1 item` + `1 done`；展开取消勾选后于 `107 ms` 还原 `Unsorted 2 items` | [03-winA-after-check.png](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/03-winA-after-check.png)、[winB-inspect-after-check.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-after-check.txt)、[winB-inspect-after-uncheck.txt](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/evidence/p0-sync-verify/winB-inspect-after-uncheck.txt) |
| VM `acdev check --platform linux` | `/opt/acdev/guest-cli-matched.sh check --platform linux` | 退出码 `0`（`ok: norish-dopame, app`、`every required capability is there`） | VM 实测输出 |

---

## 2. 失败 / 阻塞项与精确原因（FAIL / BLOCKED）

1. **宿主机 `acdev check --platform linux`（`FAIL`，`EXIT=1`）**：
   - `ok: linux (session, desktop, standalone): every required capability is there` 通过，但随后报错缺少 `runtime/python`、`runtime/obscura`、`runtime/import-services.json`（对应 Codex 新加的 `0009-bundled-import-services.patch` 配置在宿主机尚未生成对应 `runtime/` 产物）。
2. **所有依赖未打补丁版本客户端 SPA 跳转的核心界面流程（`BLOCKED`）**：
   - **受影响流程**：
     - 流程 1（注册新账号 / 退出 / 重新登录并跳回 `/`）
     - 流程 2（从 `/` 点击新建菜谱进入 `/recipes/new`、断网保存与详情核对）
     - 流程 3（从 `/` 点击 `Calendar` 进入 `/calendar` 排入周三 `Dinner` 并生成清单）
     - 流程 4（第二窗口点击 `Groceries` 后的可见 UI 双向点击 `B → A`）
   - **阻塞原因**：详述于 [two-window-diagnosis.md](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/two-window-diagnosis.md)。`PageTransition` 使用 React 19 `<ViewTransition>`，导致任何客户端 `<Link>` 跳转在 `acde-runtime 1.2.3` 中把 `<html>` 锁死为 `opacity: 0; pointer-events: none`（`[transparent]`）。
3. **测试脚本与平台工具附带发现**：
   - `.work/accept-sync.mjs` 需同步调整驱动引入路径、使用实际复选框名 `'个 鸡蛋'`，并在取消勾选前展开 `'1 done'`。
   - `acdev 1.2.3` 的多窗口 `#` web 选择器在 `eval` / `Window.evaluate()` / `Window.reload()` 上存在 `norish#N` 与 `norish#<id>` 校验不一致现象，自动化脚本应避免对第二窗口调用 `Window.reload()`/`Window.evaluate()`。

---

## 3. 移交 Codex 的待办与恢复计划

1. 请 Codex 审阅 [two-window-diagnosis.md](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/two-window-diagnosis.md) 并将 [candidate-0005-disable-view-transition.patch](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/candidate-0005-disable-view-transition.patch) 正式合入 `patches/0011-disable-view-transition.patch`（注意 `patches/` 当前已有 `0001`～`0010`）。
2. 同步构建宿主机 `runtime/`（含 `0009` 产物使 `acdev check --platform linux` 通过）并重新部署至 VM `/opt/acdev/norish`。
3. 同步更新 `.work/accept-sync.mjs`（驱动路径、`'个 鸡蛋'`、展开 `'1 done'`）。
4. Codex 完成上述步骤后通知恢复，Gemini 将在 VM 中执行完整无注入脚本的流程 1～4 端到端闭环验收并更新本报告与 [acceptance-checklist.md](file:///E:/project/OS%E6%AF%94%E8%B5%9B/app-norish-Misaka-NO1/docs/gemini/acceptance-checklist.md)。
