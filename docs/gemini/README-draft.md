# Norish for Dopame OS（README 草稿）

> 本文档为提交审核与合并前的 README 草稿（交付路径：`docs/gemini/README-draft.md`），暂不覆盖根目录 [README.md](../../README.md)。各项状态均依据代码库与 [开发进度.md](../../开发进度.md) 交叉核对，未完整复验的流程均标注为**待验证**。

Norish v0.27.0-beta 向 Dopame OS 的迁移工程。应用 ID 为 `norish`，显示名称 `Norish`，窗口默认尺寸 `1280 × 820`，支持多窗口（`multiple: true`）。

---

## 状态总览（截至 2026-12-03）

| 类别 | 当前结论 | 说明与依据 |
|---|---|---|
| 原版前端与自定义后端运行 | **已观察到** | Dopame OS 20261122 镜像中已启动 Next.js 16.4.6 页面与自定义后端，健康接口返回 `200`，控制台无错误日志 |
| 随包数据库与队列服务 | **已观察到** | 随包 PostgreSQL 17.12、Valkey 9.2.1 已启动，迁移、BullMQ 队列与 WebSocket 实时中心已运行 |
| 单元测试（Valkey Unix socket 解析） | **已测试通过** | `scripts/valkey-socket.test.mjs` 覆盖 TCP/TLS 保留、Unix socket 路径解析与非法地址拒绝（[开发进度.md](../../开发进度.md) 记录 8 项/新增测试通过） |
| 模板与工具链检查 | **已测试通过（1.2.3 开发环境）** | `acdev check` / `acdev build` 与早期模板 headless 启动检查通过；完整 Linux 运行时校验见 `scripts/finalize-linux-runtime.mjs` |
| 重启后已有记录保留 | **已观察到（部分）** | 重启后保持 `Misaka` 登录态，语义树存在“番茄炒蛋”菜谱、2026-12-02 周三晚餐安排及购物清单中的 `200 grams 番茄` 与 `3 个鸡蛋` |
| 四条核心业务全流程验收 | **待验证** | 重启观察不能替代从零开始的注册/退出/重登、断网录入、排餐生成与**双窗口实时同步**完整端到端验收；双窗口同步正在验收中 |
| 网页导入（Obscura / Python parser-api） | **待验证（当前未随包）** | `apps/parser-api` 与 `Obscura`/Chromium 未打入当前包，离线手工录入不受影响 |

---

## 原项目

- **上游仓库**：<https://github.com/norish-recipes/norish>
- **迁移基线版本**：`v0.27.0-beta`
- **固定提交 SHA**：`0f147fe5cff3b49b763a602da36fcc0d935387e0`（通过 Git 子模块 `upstream/` 引入）
- **开源许可证**：GNU Affero General Public License v3.0（AGPL-3.0），完整副本见根目录 [LICENSE](../../LICENSE)，第三方依赖与随包组件声明见 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)。

---

## 迁移改动

上游源码保持在 `upstream/` 只读基线，构建时由 `scripts/prepare-upstream.mjs` 复制到 `.work/upstream` 并按序应用 `patches/` 中的补丁；应用外壳与服务拉起逻辑位于 `src/` 与 `acde.config.jsonc`：

1. **应用配置与私有 HTTP 入口（`acde.config.jsonc`）**
   - 配置 `"entry": "/"`、`"framework": "none"`、`"multiple": true`、`backend.entry: "src/server.ts"`、`backend.port: 80`。
   - 通过 `backend.files` 打包 `runtime/norish`、`runtime/postgres`、`runtime/valkey` 与 `runtime/target.json`。
   - Dopame 运行时通过 `acde-listen.js` 将后端监听映射到应用私有 Unix socket，前端同源访问，不暴露外部 TCP 端口。

2. **自定义后端引导器（`src/server.ts`）**
   - 仅在 `linux` 平台拉起随包二进制，校验 `ACDE_APP_DATA` 与 `ACDE_APP_SOCKETS`。
   - 首次启动在 `$ACDE_APP_DATA/postgres` 执行 `initdb`（`-U norish --auth=trust --encoding=UTF8 --no-locale`），随后启动 PostgreSQL（仅监听私有套接字目录，关闭 TCP：`listen_addresses=''`）并自动创建 `norish` 数据库。
   - 启动 Valkey（`--port 0 --unixsocket $ACDE_APP_SOCKETS/v.sock --appendonly yes`），通过 `LD_LIBRARY_PATH` 加载 `runtime/valkey/lib` 下的 OpenSSL 3 兼容库。
   - 在 `$ACDE_APP_DATA/master-key` 持久化 32 字节随机密钥（`0600`），将 `UPLOADS_DIR` 设为 `$ACDE_APP_DATA/uploads`。
   - 设置 `AUTH_URL=http://acde.local`、`TRUSTED_ORIGINS=http://acde.local,http://localhost`、`ENABLE_REGISTRATION=true`、`INGREDIENT_CATALOGUE_URL=''`（禁止首次启动联网拉取食材库），随后 `chdir` 到 `runtime/norish` 并加载编译后的自定义服务入口 `apps/web/server/index.js`。

3. **上游补丁（`patches/`）**
   - `patches/0001-valkey-unix-socket.patch`：扩展 `packages/shared-server/src/valkey/url.ts` 的 `parseValkeyUrl`，支持 `valkey+unix:///绝对路径` 连接私有 Unix socket，保留原有 `valkey://`/`redis://`/`valkeys://`/`rediss://` 行为。
   - `patches/0002-next-standalone.patch`：在 `apps/web/next.config.js` 开启 `output: "standalone"`（注意：上游自定义服务 `apps/web/server/index.ts`、迁移 SQL 与工作区动态依赖仍由 `scripts/package-upstream.mjs` 显式随包收集）。
   - `patches/0003-tailwind-explicit-sources.patch`：在 `apps/web/styles/globals.css` 使用 `@import "tailwindcss" source(none);` 并显式列出 `@source` 目录，解决构建副本中 Tailwind 全目录扫描卡死问题。
   - `patches/0004-grocery-accessible-controls.patch`：为购物清单拖拽排序按钮（`sortable-grocery-item.tsx`、`sortable-group-item.tsx`）和商店操作菜单按钮（`store-heading.tsx`）补充可访问名称（`aria-label`）。
   - **注（待补齐至补丁清单）**：工作区存在 `src/dopame-window.tsx`（调用 `acde:open` 打开第二窗口的右下角辅助按钮），`scripts/prepare-upstream.mjs` 会将其复制到 `.work/upstream/apps/web/components/dopame-window.tsx`，但其在 `app/layout.tsx` 的挂载尚未导出为 `patches/` 下的独立 `.patch` 文件，[patches/README.md](../../patches/README.md) 也尚待补充 `0004` 说明。

4. **跨平台构建与运行时版本说明**
   - **Windows 与 Linux 构建差异**：Windows 本地受符号链接权限与 Linux 原生二进制限制（`runtime/norish/node_modules/.bun` 中含平台相关软链与 `.node` 原生模块），不作为最终打包环境；完整包在 Linux（及 GitHub Actions `ubuntu-24.04`）构建，或通过 `scripts/archive-linux.mjs` 与 `scripts/finalize-linux-runtime.mjs` 生成并校验 Linux x86_64 ELF 包。
   - **0.1.3 与 1.2.3 运行时区分**：
     - 开发工具链与 CI（`.github/workflows/check.yml`、`package.json` 中的 `@acde/api`）已固定为 **`acdev` 1.2.3**；
     - 目标测试虚拟机镜像（Dopame OS `20261122`）系统自带运行时为 **`0.1.3`**（`acdev doctor` 会提示版本配对警告，契约级别均为 `1`）。其中 `0.1.3` 的单应用开发会话拒绝打开第二个窗口，双窗口场景需在桌面会话管理器中运行验证。

---

## 服务

| 服务 / 组件 | 版本 | 通信方式与地址 | 数据与状态持久化路径 |
|---|---|---|---|
| Norish Web & Custom Server | `v0.27.0-beta` (`0f147fe5`) | 应用私有 HTTP 端口 `80`（经 `acde-listen.js` 映射至私有 socket）；同源 WebSocket `/trpc` | 上传文件 `$ACDE_APP_DATA/uploads`；认证密钥 `$ACDE_APP_DATA/master-key` |
| PostgreSQL | `17.12`（`@embedded-postgres/linux-x64` `17.12.0-beta.19`） | Unix socket `$ACDE_APP_SOCKETS/.s.PGSQL.5432`（`listen_addresses=''`，`0700`） | `$ACDE_APP_DATA/postgres` |
| Valkey | `9.2.1`（`valkey-9.2.1-jammy-x86_64`） | Unix socket `$ACDE_APP_SOCKETS/v.sock`（`--port 0`，`0700`） | `$ACDE_APP_DATA/valkey`（AOF 持久化） |
| OpenSSL 3 兼容库（随 Valkey） | `3.0.2-0ubuntu1.30`（`libssl3`） | 通过 `LD_LIBRARY_PATH=$PACKAGE/runtime/valkey/lib` 供 Valkey 动态链接 | 只读随包共享库 |
| Obscura / Chromium / Parser API | — | **当前未随包**（环境变量保持默认/未拉起） | 离线手动录入菜谱流程不依赖此服务 |

---

## 核心功能怎么验

详细操作步骤、预期结果与证据要求见 [acceptance-checklist.md](./acceptance-checklist.md)。审核员在干净的 Dopame OS 桌面会话中按以下 4 项逐步执行：

1. **注册、退出、重新登录与双窗口共享登录状态**（**待验证**）
   - 在 `/signup` 注册新账号并自动登录 -> 通过右上角用户菜单退出（`Sign out`）-> 在 `/login` 重新登录 -> 在桌面会话中打开第二个 `Norish` 窗口（或通过窗口内辅助按钮触发 `acde:open`），确认两个窗口免登录直接进入同一用户主页。
2. **断网手动新建菜谱并在重启后保留**（**待验证**；*注：已有 `Misaka` 账号下“番茄炒蛋”重启保留的观察记录，尚待从零断网复验*）
   - 断开外网连接 -> 打开 `/recipes/new` 新建“番茄炒蛋”，填写食材（番茄、鸡蛋及用量）与步骤并保存 -> 完全关闭应用所有窗口并重启应用（含后端与数据库服务重启）-> 重新打开应用检查“番茄炒蛋”的食材与步骤均完整存在。
3. **排入周菜单并生成购物清单**（**待验证**；*注：已有周三晚餐排餐与清单项的观察记录，尚待完整操作链路复验*）
   - 打开 `/calendar` -> 点击周三卡片右上角 `+`（`Add item`）选择 `Dinner` -> 在弹出的菜谱面板中选择“番茄炒蛋” -> 在随后自动弹出的 `Add to Groceries` 面板确认加入购物清单 -> 切换到 `/groceries` 验证周三晚餐及对应食材用量已生成。
4. **双窗口购物清单勾选与实时同步**（**待验证**）
   - 两个窗口同时打开 `/groceries` 显示同一购物清单 -> 在窗口 A 勾选“鸡蛋”，不刷新页面观察窗口 B 同步变为已勾选 -> 在窗口 B 取消勾选“鸡蛋”，不刷新页面观察窗口 A 同步恢复未勾选。

---

## 开发与构建命令

Linux 构建环境需要 Node.js 26、Bun 1.4.5 与 `acdev` 1.2.3（CI 配置见 [.github/workflows/check.yml](../../.github/workflows/check.yml)）：

```bash
git submodule update --init --recursive
bun install --frozen-lockfile
node scripts/prepare-upstream.mjs
(cd .work/upstream && SKIP_PARSER_API_INSTALL=1 bun install --ignore-scripts)
(cd .work/upstream/apps/web && SKIP_ENV_VALIDATION=1 NODE_ENV=production DATABASE_URL=postgresql://build:build@localhost:5432/build NEXT_TELEMETRY_DISABLED=1 node --import tsx node_modules/next/dist/bin/next build --webpack)
node --test scripts/valkey-socket.test.mjs
node scripts/prepare-services.mjs
node scripts/package-upstream.mjs
node scripts/finalize-linux-runtime.mjs
acdev check --platform linux
acdev build
```

Windows 本地辅助调试可使用 `./scripts/dev.ps1 doctor|check|build|dev|stop`（需注意 Windows 本机不运行 Linux 随包 PostgreSQL/Valkey）。

---

## 新功能

- **现状**：当前阶段以完成四条核心流程验收与可访问性基础适配为首要目标，尚未合入额外业务新功能。
- **候选规划**（见工作区 `Norish-迁移方案.md`，实施前需先在固定上游 `v0.27.0-beta` 核实是否已存在同类能力）：
  - 按灶眼数错峰排烹饪步骤；
  - 按每包规格计算采购包数与余量（例如：需要 7 个鸡蛋、每盒 6 个 -> 买 2 盒、余 5 个）；
  - 按保存天数倒排当周备菜任务；
  - 按家庭预算比较两份周菜单。

---

## 总管

- **页面语义可读性（总管能操作）**：已通过 `patches/0004-grocery-accessible-controls.patch` 补齐购物清单拖拽排序按钮和商店菜单按钮的 `aria-label`；其余注册、登录、菜谱编辑、排餐与购物清单页面的可访问名称问题已系统梳理至 [accessibility-review.md](./accessibility-review.md)，待补齐并实测语义树。
- **动作接口（总管能调用）**：计划按 Dopame OS 规范在 `acde.config.jsonc` 与后端暴露动作接口（候选：创建菜谱、安排餐次并生成清单、设置购物项状态并跨窗口同步），当前**待开发与验收**。

---

## AI 工具

本项目在迁移与审查过程中使用了以下 AI 工具：

- **OpenAI Codex**：负责上游版本固定、补丁编写（Valkey Unix socket、Next.js standalone、Tailwind 显式源、购物清单可访问性补丁）、`src/server.ts` 后端引导、打包脚本、虚拟机调试与核心流程验收。
- **Google Gemini**：负责整理验收说明与 README 草稿、第三方许可证与随包服务来源核对、核心页面可访问名称静态审查，以及运行时包体结构分析与精简候选评估。
