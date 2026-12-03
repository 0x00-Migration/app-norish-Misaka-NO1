# 运行时包体分析与精简候选报告

> 交付路径：`docs/gemini/package-size-review.md`  
> 配套只读脚本：[docs/gemini/report-package-size.mjs](./report-package-size.mjs)（仅使用 Node.js 内置模块，支持文本与 `--json` 输出）。  
> **统计口径**：统计所有常规文件的**逻辑大小**（`lstatSync().size`，同时列出 `MiB = 2^20 B` 与十进制 `MB = 10^6 B`）。遍历时**不跟随符号链接或 Windows junction 递归**（共跳过 `1,088` 个链接，其中 `16` 个为悬空链接），避免循环和重复计数。  
> **安全边界**：本报告仅提供排查与精简候选，**不直接删除文件、不改写打包脚本，也不对未经测试的删除安全性做承诺**。

---

## 1. 体积总览

根据 2026-12-03 对工作区 `runtime/` 的只读扫描结果：

### 1.1 `acde.config.jsonc` `backend.files` 配置打包项

| 路径 | 逻辑体积 | 文件数 | 跳过链接数 | 占比（相对 `backend.files`） |
|---|---:|---:|---:|---:|
| `runtime/norish` | `749.10 MiB` (`785.49 MB`) | 47,880 | 1,088 | 76.51% |
| `runtime/postgres` | `118.25 MiB` (`124.00 MB`) | 1,022 | 0 | 12.08% |
| `runtime/valkey` | `111.70 MiB` (`117.12 MB`) | 11 | 0 | 11.41% |
| `runtime/target.json` | `195 B` | 1 | 0 | <0.01% |
| **合计（`backend.files`）** | **`979.05 MiB` (`1,026.61 MB`)** | **48,914** | **1,088** | **100%** |

> 说明：`Gemini-分工清单.md` 中提及的“约 983 MB”对应 MiB 尺度统计（约 979 MiB，随构建批次略有波动）。此外工作区存在未列入 `acde.config.jsonc` `backend.files` 的目录 `runtime/postgres-package`（`55.99 MiB` / `58.71 MB`，1,012 个文件），使整个 `runtime/` 目录总计达 `1,035.04 MiB`（`1,085.32 MB`）。`scripts/archive-linux.mjs` 第 41 行会打包整个 `runtime/`，从而将其一并打入归档。

---

## 2. 子目录与最大文件分布

### 2.1 `runtime/norish` 内部结构
- `runtime/norish/node_modules`：`690.84 MiB`（42,579 文件，占 `runtime/norish` 的 92.2%）
- `runtime/norish/apps`：`35.32 MiB`（911 文件；其中 `apps/web/.next/server` 为 `15.68 MiB`，`.next/static` 为 `10.55 MiB`）
- `runtime/norish/packages`：`22.94 MiB`（4,388 文件；直接保留工作区 TS 源码供运行时加载/转译）

### 2.2 `node_modules/.bun` 前 15 大包
| 包目录（`runtime/norish/node_modules/.bun/`） | 体积 | 文件数 |
|---|---:|---:|
| `next@16.4.6+2dd3b6066f61492e` | `183.41 MiB` | 8,717 |
| `@next+swc-linux-x64-gnu@16.4.6` | `96.24 MiB` | 3 |
| `pdfjs-dist@6.5.438` | `35.87 MiB` | 570 |
| `@napi-rs+canvas-linux-x64-gnu@1.2.1` | `34.21 MiB` | 4 |
| `typescript@6.0.3` | `23.23 MiB` | 144 |
| `openai@7.60.0+6bacdecf6b5bfa4c` | `23.02 MiB` | 4,107 |
| `@rolldown+binding-linux-x64-gnu@1.3.4` | `21.28 MiB` | 3 |
| `@img+sharp-libvips-linux-x64@1.3.5` | `18.03 MiB` | 6 |
| `playwright-core@1.65.2` | `13.33 MiB` | 118 |
| `@esbuild+linux-x64@0.28.2` | `10.90 MiB` | 3 |
| `date-fns@4.4.0` | `10.40 MiB` | 5,136 |
| `drizzle-orm@0.45.4+7baceb739d642164` | `10.03 MiB` | 2,690 |
| `@esbuild+linux-x64@0.25.12` | `9.88 MiB` | 3 |
| `ai-sdk-ollama@4.6.5+d3f4b4298b1d45a1` | `9.84 MiB` | 80 |
| `drizzle-kit@0.31.11` | `9.82 MiB` | 19 |

### 2.3 `runtime/postgres` 与 `runtime/valkey` 内部结构
- `runtime/postgres`（`118.25 MiB`）：`lib/` 占 `106.76 MiB`（137 文件，含 `pg-symlinks.json` 实体化副本 14 个共 `62.27 MiB`）、`bin/` 占 `9.35 MiB`（`postgres`、`initdb`、`pg_ctl`）、`share/` 占 `2.14 MiB`。
- `runtime/valkey`（`111.70 MiB`）：`bin/` 占 `106.80 MiB`（7 个文件，其中 `valkey-server`、`valkey-check-aof`、`valkey-check-rdb`、`valkey-sentinel` 各 `22.92 MiB`，`valkey-cli` `7.90 MiB`，`valkey-benchmark` `7.21 MiB`）、`lib/` 占 `4.89 MiB`（`libcrypto.so.3`、`libssl.so.3`）。

### 2.4 全局前 10 大单文件
1. `96.24 MiB`：`runtime/norish/node_modules/.bun/@next+swc-linux-x64-gnu@16.4.6/node_modules/@next/swc-linux-x64-gnu/next-swc.linux-x64-gnu.node`
2. `34.12 MiB`：`runtime/norish/node_modules/.bun/@napi-rs+canvas-linux-x64-gnu@1.2.1/node_modules/@napi-rs/canvas-linux-x64-gnu/skia.linux-x64-gnu.node`
3. `25.66 MiB` × 3 份：`runtime/postgres/lib/libicudata.so`、`.so.60`、`.so.60.2`（外加 `runtime/postgres-package` 内 1 份 `25.66 MiB`）
4. `22.92 MiB` × 4 份：`runtime/valkey/bin/{valkey-check-aof,valkey-check-rdb,valkey-sentinel,valkey-server}`
5. `21.28 MiB`：`runtime/norish/node_modules/.bun/@rolldown+binding-linux-x64-gnu@1.3.4/.../rolldown-binding.linux-x64-gnu.node`

---

## 3. 精简候选清单（需逐项验证后由 Codex 决定）

| 候选类别 | 典型路径 | 当前体积 / 数量 | 精简或保留理由 | 验证方法（删除前必查） |
|---|---|---|---|---|
| **1. `node_modules` 中的 Source Map** | `runtime/norish/node_modules/.bun/**/*.map`（`.next` 与 `packages` 中为 `0 B`） | `158.42 MiB`（6,839 个） | 生产环境仅用于堆栈反混淆，不影响 JS 执行与模块解析；但部分错误日志堆栈行号可能变为编译后位置 | 排查后执行全流程（注册/菜谱/排餐/双窗口同步）并检查 `console` / 后端异常输出是否受影响 |
| **2. 未被 `backend.files` 引用的临时解包目录** | `runtime/postgres-package/` | `55.99 MiB`（1,012 个） | `acde.config.jsonc` 未包含该目录，仅 `scripts/archive-linux.mjs` 打包 `runtime/` 时被带入，且其中的 `LICENSE.md`/`README.md` 已被复制到 `runtime/postgres/` | 核对 `scripts/` 与 `src/` 无任何脚本从 `runtime/postgres-package` 读取后，可由打包脚本排除出 Linux 归档（保留工作区缓存或迁至 `.work/`） |
| **3. Valkey 非服务进程二进制** | `runtime/valkey/bin/{valkey-benchmark,valkey-benchmark-dataset.h,valkey-cli,valkey-sentinel,valkey-check-aof,valkey-check-rdb}` | 约 `83.88 MiB`（`valkey-server` 仅 `22.92 MiB`） | `src/server.ts` 仅启动 `valkey-server`；`valkey-benchmark`/`valkey-cli`/`valkey-sentinel` 属调试/哨兵工具。**注意**：`--appendonly yes` 开启后需确认 `valkey-server` 是否内建 AOF/RDB 检查或会调用外部 `valkey-check-*` | 在 Linux VM 上清理上述非 `valkey-server` 二进制，反复启停带 AOF 数据的 Valkey 并验证队列与实时推送正常 |
| **4. PostgreSQL `pg-symlinks.json` 实体化副本** | `runtime/postgres/lib/*.so` 别名副本（14 项，如 `libicudata.so` / `.so.60`） | `62.27 MiB`（14 个） | `scripts/prepare-services.mjs` 因 Windows 限制用 `copyFileSync` 复制出完整副本；在 Linux 构建或 `archive-linux.mjs` 中转为相对软链可几乎归零 | 用 `readelf -d` / `ldd` 检查 `postgres` 与 `initdb` 所需 SONAME，在 Linux 归档恢复为相对 symlink 并实际执行 `initdb` + 启动 |
| **5. 构建期与开发工具包（误装进生产依赖树）** | `@next/swc-linux-x64-gnu`（`96.24 MiB`）、`typescript`（`23.23 MiB`）、`@rolldown/binding-linux-x64-gnu`（`21.28 MiB`）、`@esbuild/linux-x64` ×2（`20.78 MiB`）、`drizzle-kit`（`9.82 MiB`）、`lightningcss-linux-x64-gnu`（`9.57 MiB`）、`playwright-core`（`13.33 MiB`） | 约 `194 MiB+` | `packages/*/package.json` 的 `devDependencies`（如 `typescript`、`drizzle-kit`）被 Bun workspace 安装进了 `.bun`；`playwright-core` 则在 `api`/`shared-server` 的 `dependencies` 中声明（供网址渲染/浏览器测试），而当前未随包提供 Chromium。`next` 的 `@next/swc` 在 `next start` 生产运行期间通常无需编译器 | **必须先查导入链**：检查 `apps/web/server/index.ts` 与 `packages/*` 在运行期是否 `import('typescript')`、`import('drizzle-kit')` 或动态加载 `playwright-core`（如 `embedded-parser` / `page-renderer`）；Next 生产服务端需在 Linux 实测移除 `@next/swc` 后的启动与 SSR 渲染 |
| **6. TypeScript 声明与源码/测试/文档** | `**/*.d.ts` 等（`40.32 MiB`）、`testFiles`（`3.79 MiB`）、`markdownDocs`（`12.81 MiB`） | `56.92 MiB`（约 14,042 个） | 运行期不读 `.d.ts` 与 `__tests__`；**严禁误删 `LICENSE*`/`COPYING`/`COPYRIGHT`/`NOTICE`**。另注意 `runtime/norish/packages/*` 的 `.ts`（部分计入 `18.30 MiB`）是被 `apps/web/server/index.js` 直接通过 `@norish/*` 解析执行的，**不可删源码 `.ts`** | 仅在明确排除规则（保留 `LICENSE`/`NOTICE`/运行时 `.ts`）下测试，并在 Linux 验证 `server/index.js` 启动无缺模块错误 |
| **7. PostgreSQL 静态库（`*.a`）** | `runtime/postgres/lib/*.a`（`libpgcommon.a`、`libpq.a` 等 9 个） | `1.79 MiB`（9 个） | 静态归档文件仅用于 C/C++ 编译期链接，运行时 ELF 不加载 `.a` | 用 `ldd` 检查确认无任何 `.so` 或可执行文件依赖后在 Linux VM 验证 |

---

## 4. 必须保持谨慎、不可盲目删除的调用链

在清理任何体积前，以下文件组必须保留或先完成完整调用链与实测验证：

1. **数据库迁移 SQL 与 Drizzle Journal（`0.09 MiB` / 87 个 SQL）**
   - **位置**：`runtime/norish/packages/db/src/migrations/*.sql` 及 `meta/_journal.json`
   - **调用链**：`apps/web/server/index.ts` -> `runMigrations()`（`@norish/api/startup/migrations`）-> `@norish/db` Drizzle migrator 读取磁盘上的迁移目录与 `_journal.json`。缺失任何 SQL 或 journal 会导致首次启动建表失败。
2. **BullMQ 动态 Lua 脚本（`0.36 MiB` / 272 个 `.lua`）**
   - **位置**：`runtime/norish/node_modules/.bun/bullmq*/.../commands/*.lua`
   - **调用链**：`apps/web/server/index.ts` -> `initializeQueues()` / `startWorkers()`（`@norish/queue`）-> `bullmq` 在运行期按文件名从包目录动态读取 `.lua` 脚本并向 Valkey `EVALSHA`。删掉会导致队列静默失效或抛 `ENOENT`。
3. **Next.js 构建产物（`apps/web/.next/`，约 `26.8 MiB`）**
   - **位置**：`.next/server/`（`15.68 MiB`）、`.next/static/`（`10.55 MiB`）、`.next/required-server-files.json`、`BUILD_ID` 等 manifest。
   - **调用链**：`packages/api/src/startup/http-server.ts` L24–31 读取 `.next/required-server-files.json` 并把配置写入 `__NEXT_PRIVATE_STANDALONE_CONFIG`，随后以 `next({ dev: false, dir: WEB_APP_DIR })` 启动页面与 API 路由。
4. **自托管字体与食材/营养数据**
   - **字体**：`.next/static/media/*.woff2`（`0.39 MiB`）为前端 CSS `@fontsource-variable/*` 直接引用的打包产物，**不可删除**；`node_modules` 中的 `@fontsource-variable/*`（`1.09 MiB`）需确认 SSR/CSS 是否在构建后仍引用。
   - **食材图标与数据**：`packages/shared`、`packages/shared-react`、`packages/api/src/startup/{seed-ingredient-catalogue,seed-junk-pile,apply-nutrition-sources}.ts` 依赖工作区源码及资源文件。
5. **原生扩展与共享库（`sharedLibs` `169.94 MiB` + `nativeAddons` `164.20 MiB`）**
   - **共享库**：`runtime/postgres/lib/*.so*`（含 ICU60、OpenSSL 1.1、libxml2、libxslt、libz 等）与 `runtime/valkey/lib/{libssl.so.3,libcrypto.so.3}` 为原生二进制运行期动态链接库。
   - **原生扩展与大型文档/图像处理包**：`@img/sharp-libvips-linux-x64`（`18.03 MiB`，图片上传处理）、`@napi-rs/canvas-linux-x64-gnu`（`34.21 MiB`）与 `pdfjs-dist`（`35.87 MiB`，PDF 菜谱导入）；在未验证上传缩略图与导入模块是否存在静态/动态 `import` 前，**不可直接移除**。
