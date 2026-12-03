> 历史阶段记录（2026-12-03 晚更新）：当前结果以 [验证记录](../codex-validation-report.md)、[构建状态](../codex-build-status.md) 和 [codex-linux-artifact.json](../codex-linux-artifact.json) 为准；下方早期“Parser API 未随包”的静态清单条目已由实际打包结果替代。

# 随包服务来源、通信方式与数据路径清单

## 2026-12-03 实际包与 NixOS 沙箱适配更新

实际 Linux 候选包已包含 Python 3.15.0、固定 `uv.lock` 对应的解析依赖、Obscura 0.2.7-norish.1 及 FFmpeg 7.0.2-static，并已完成 `1.2.3`（BBC Good Food）与 `26.11`（Allrecipes 经 `acdes-proxy` -> `Obscura` -> `Python 3.15`）公开菜谱网址导入；构建校验值见 `runtime/import-services.json`。针对 `Dopame 26.11` (`acdes 0.2.1` NixOS `bwrap`) 的 `finalize-linux-runtime.mjs` / `src/nixld-sandbox.ts` / `src/server.ts` 兼容机制：
- 6 个动态 ELF 二进制（`postgres`、`initdb`、`valkey-server`、`python3.15`、`obscura`、`obscura-worker`）包装为 `<bin>.bin` + `#!/bin/sh`，在缺失 `/lib64/ld-linux-x86-64.so.2` 时通过 `/run/current-system/sw/share/nix-ld/lib` 动态加载器与 `LD_LIBRARY_PATH` 运行。
- 若 `$ACDE_APP_DATA` 落在 `tmpfs` 且宿主持久目录 `$HOME/.cache/acde/apps/<appId>` 已挂载为持久文件系统，数据根自动迁往 `$HOME/.cache/acde/apps/<appId>/app-data`，配合 `instance.lock`（`fcntl.flock`）避免隔离沙箱并发损坏 `PGDATA`。
许可现状见根目录 `THIRD_PARTY_NOTICES.md`。

> 交付路径：`docs/gemini/service-inventory.md`  
> 本文档核对自 [scripts/prepare-services.mjs](../../scripts/prepare-services.mjs)、[scripts/package-upstream.mjs](../../scripts/package-upstream.mjs)、[scripts/finalize-linux-runtime.mjs](../../scripts/finalize-linux-runtime.mjs)、[src/server.ts](../../src/server.ts)、[acde.config.jsonc](../../acde.config.jsonc)、[runtime/target.json](../../runtime/target.json) 及 `.tools/native-downloads/` 元数据。

---

## 1. 随包服务与二进制来源清单

| 组件 | 版本 / 标识 | 固定下载 URL（来源 `scripts/prepare-services.mjs`） | 校验算法与预期值 | 随包目标路径 | 实际许可文件 |
|---|---|---|---|---|---|
| **Norish（Web + 自定义服务）** | `v0.27.0-beta`<br>`0f147fe5cff3b49b763a602da36fcc0d935387e0` | Git 子模块 `upstream/`（<https://github.com/norish-recipes/norish>） | Git gitlink 提交锁定；`scripts/prepare-upstream.mjs` 校验 `HEAD` SHA | `runtime/norish/` | [LICENSE](../../LICENSE) |
| **PostgreSQL（Linux x86_64）** | `17.12`（封装版本 `17.12.0-beta.19`） | `https://registry.npmjs.org/@embedded-postgres/linux-x64/-/linux-x64-17.12.0-beta.19.tgz` | `sha512`（base64）：`8N6O9R9fadbb8Fnab2DUwhjVr4zKck8+Z1kTuEKiMdPvlzySv1vVNZLCttsv3ErkIkDwvHq0eWBNi9kAmfrPcw==` | `runtime/postgres/` | [runtime/postgres/COPYRIGHT](../../runtime/postgres/COPYRIGHT)<br>[runtime/postgres/LICENSE-embedded-postgres.md](../../runtime/postgres/LICENSE-embedded-postgres.md) |
| **Valkey（Linux x86_64）** | `9.2.1`（`valkey-9.2.1-jammy-x86_64`） | `https://download.valkey.io/releases/valkey-9.2.1-jammy-x86_64.tar.gz` | `sha256`（hex）：`5be088e5480e65d0824a6d9a95cf027aae56a4d6c115c19e00bc42bfbe602397`（与 `.tools/native-downloads/valkey9.sha256` 一致） | `runtime/valkey/` | [runtime/valkey/share/LICENSE](../../runtime/valkey/share/LICENSE) |
| **OpenSSL 3 兼容库（Ubuntu `libssl3`）** | `3.0.2-0ubuntu1.30`（`amd64`） | `https://archive.ubuntu.com/ubuntu/pool/main/o/openssl/libssl3_3.0.2-0ubuntu1.30_amd64.deb` | `sha256`（hex）：`d1b4636e32ac6d3b95d583ac05ac548b1aa248414bae1c51b14f54be0f8fd7bc`（与 `.tools/native-downloads/libssl3-metadata.txt` 一致） | `runtime/valkey/lib/libssl.so.3`<br>`runtime/valkey/lib/libcrypto.so.3` | [runtime/valkey/share/OpenSSL-COPYRIGHT](../../runtime/valkey/share/OpenSSL-COPYRIGHT) |
| **Obscura / 无头 Chromium / Python `parser-api`** | — | 当前**未随包**（`.github/workflows/check.yml` 亦设置 `SKIP_PARSER_API_INSTALL=1`） | — | 无 | — |

### 构建期辅助说明
- `scripts/prepare-services.mjs` 第 42–49 行将 `@embedded-postgres/linux-x64` 中 `native/pg-symlinks.json` 声明的共享库符号链接实体化为文件副本，以解决 npm 剥离软链及 Windows 软链权限问题。
- `scripts/finalize-linux-runtime.mjs` 清理 `runtime/norish/node_modules/.bun` 中的 `win32`/`darwin` 目录与非 Linux x64 `.node` 文件，并对所有 `.node` 原生模块（`runtime/target.json` 记录 `nativeModules: 10`）以及 `postgres`、`initdb`、`valkey-server` 进行 Linux x86_64 ELF 头检查。

---

## 2. 进程启动链与运行时通信方式

引导入口为 `acde.config.jsonc` 指定的 `src/server.ts`（仅在 `process.platform === 'linux'` 启动随包服务）：

1. **HTTP 与 WebSocket 入口（应用层）**
   - `acde.config.jsonc` 配置 `"entry": "/"`、`backend.port: 80`。
   - Dopame 运行时通过 `acde-listen.js` 预加载将后端 `listen(80)` 重定向至应用私有套接字 `$ACDE_APP_SOCKETS/80.sock`，**不在宿主机暴露外部 TCP 端口**。
   - Web 页面同源访问 `/api/...`、`/api/trpc/...` 与 WebSocket `/trpc`（由 `upstream/apps/web/server/index.ts` 启动的 `createServer()` + `initTrpcWebSocket(server)` 提供）。
   - `src/server.ts` 注入的认证与来源变量：
     - `NODE_ENV=production`
     - `AUTH_URL=http://acde.local`
     - `TRUSTED_ORIGINS=http://acde.local,http://localhost`（同时兼容目标 `0.1.3` 运行时转发的 `http://localhost`）
     - `ENABLE_REGISTRATION=true`
     - `INGREDIENT_CATALOGUE_URL=""`（禁用首次启动在线拉取 Open Food Facts 食材分类）

2. **PostgreSQL 17.12 通信与初始化**
   - **二进制**：`runtime/postgres/bin/initdb`、`runtime/postgres/bin/postgres`。
   - **通信方式**：纯私有 Unix domain socket，目录为 `$ACDE_APP_SOCKETS`，实际监听套接字文件名 `.s.PGSQL.5432`（启动参数：`-D <dataRoot>/postgres -k <socketsRoot> -c listen_addresses= -c unix_socket_permissions=0700`）。
   - **连接串**：`DATABASE_URL=postgresql://norish@localhost/norish?host=<encodeURIComponent(ACDE_APP_SOCKETS)>`。
   - **首次启动行为**：若 `$ACDE_APP_DATA/postgres/PG_VERSION` 不存在，执行 `initdb -D <databaseRoot> -U norish --auth=trust --encoding=UTF8 --no-locale`，启动服务后使用 `pg` 连接 `postgres` 库并创建 `norish` 数据库；随后由 Norish 自定义服务执行 `runMigrations()`。

3. **Valkey 9.2.1 通信与运行参数**
   - **二进制**：`runtime/valkey/bin/valkey-server`。
   - **动态库环境**：`LD_LIBRARY_PATH` 前置 `runtime/valkey/lib`（提供 `libssl.so.3` 与 `libcrypto.so.3`）。
   - **通信方式**：纯私有 Unix domain socket，关闭 TCP（`--port 0`），套接字路径 `$ACDE_APP_SOCKETS/v.sock`（`--unixsocketperm 700`）。
   - **连接串**：`VALKEY_URL=valkey+unix://<ACDE_APP_SOCKETS>/v.sock`（由 `patches/0001-valkey-unix-socket.patch` 解析并传递给 `ioredis`、BullMQ 及 `startRealtimeHub()`）。
   - **持久化参数**：`--dir <ACDE_APP_DATA>/valkey --appendonly yes --daemonize no`。

4. **进程生命周期与退出清理**
   - `src/server.ts` 监听 `SIGTERM` / `SIGINT` 以及子进程意外退出事件，向子进程发送 `SIGTERM`，并在 2500 ms 超时后退出。

---

## 3. 应用数据目录与持久化路径汇总

所有运行时持久数据均位于 Dopame 运行时分配的私有数据目录 `$ACDE_APP_DATA`：

| 路径 | 用途 | 权限 / 持久化方式 | 首次启动与重启行为 |
|---|---|---|---|
| `$ACDE_APP_DATA/postgres` | PostgreSQL 数据簇（用户、菜谱、周菜单、购物清单等） | PostgreSQL 独立数据目录 | 仅无 `PG_VERSION` 时初始化；重启后直接挂载并执行增量迁移 |
| `$ACDE_APP_DATA/valkey` | Valkey AOF 持久化与队列状态目录 | `--appendonly yes` | 重启后复用原有持久化数据 |
| `$ACDE_APP_DATA/master-key` | Norish `MASTER_KEY` 密钥文件（32 字节随机 base64） | `flag: 'wx'`, `mode: 0o600` | 首次生成并持久化，后续启动读取同一密钥以保证加密与令牌兼容 |
| `$ACDE_APP_DATA/uploads` | `UPLOADS_DIR` 用户与菜谱上传文件目录 | `mkdir(..., { recursive: true })` | 重启保留已上传图片/文件 |
| `$ACDE_APP_SOCKETS/.s.PGSQL.5432` | PostgreSQL 私有 Unix socket | `0700`（仅当前用户可访问） | 随会话创建与清理（文件名长度合规） |
| `$ACDE_APP_SOCKETS/v.sock` | Valkey 私有 Unix socket | `0700`（仅当前用户可访问） | 随会话创建与清理（仅 6 字节文件名） |
| `$ACDE_APP_SOCKETS/80.sock` | `acde-listen.js` 为端口 `80` 创建的后端 HTTP/WS socket | Dopame 运行时托管 | 由运行时在每次启动后端时创建、停用时清理 |

---

## 4. 需关注的服务与配置事项

1. **Obscura / Parser API 未随包**：`upstream/packages/config/src/env-config-server.ts` 默认配置 `OBSCURA_ENDPOINT="ws://obscura:9222"`（且 `INTERNAL_PARSER_API_URL` 指向 `127.0.0.1:8001`）。当前包未拉起这两个服务，仅影响 URL 网页导入功能，不影响手动新建菜谱、排餐与购物清单同步。
2. **Valkey 随包精简与工具链**：`runtime/valkey/bin/` 下同时包含 `valkey-benchmark`、`valkey-check-aof`、`valkey-check-rdb`、`valkey-cli`、`valkey-sentinel`（各约 7.5–24 MB），而 `src/server.ts` 仅启动 `valkey-server`（详见 `docs/gemini/package-size-review.md`）。
3. **PostgreSQL `COPYRIGHT` CI 缺口**：见 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) 第 3 节第 1 条，`scripts/prepare-services.mjs` 对 `PostgreSQL-COPYRIGHT` 的条件复制在无本地缓存的 CI 中会跳过。
