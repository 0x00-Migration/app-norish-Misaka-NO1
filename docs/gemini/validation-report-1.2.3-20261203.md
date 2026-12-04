> 历史记录：本文件保留原阶段的版本、结果和当时限制。2026-12-04 Codex已接手原Gemini任务并补测最新云端包；当前报告、偶发样式未附着故障及许可缺口见[最新接手结果](validation-report.md)。旧版“未授权推送”等状态不再适用。

# 1.2.3 正式环境构建与回归验收报告（Gemini）

生成时间：2026-12-03 23:50（Asia/Shanghai）。  
对应任务单：[Gemini-任务单-1.2.3-20261203.md](../../../Gemini-任务单-1.2.3-20261203.md) · 总入口：[Gemini-接手续做.md](../../../Gemini-接手续做.md)。

---

## 1. 环境、版本与构建哈希

| 项目 | 实测值 |
|---|---|
| 正式虚拟机 | VM1 `V:\.tools\dopame-vm`（`dopameos-20261122T062717Z-x86_64.from-iso.qcow2`） |
| `node`（VM1 构建） | `v26.13.1` |
| `bun`（VM1 `/opt/acdev/ci-tools/...`） | `1.4.5` |
| `acdev` CLI / SDK / Runtime | `1.2.3`（`contract level 1`，`/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev`） |
| 桌面包 / 系统守护 | `@dopame/acde-dopame 0.0.7` / `acdes 0.1.0 (contract level 1)` |
| 固定上游子模块 | `0f147fe5cff3b49b763a602da36fcc0d935387e0`（只读干净，未改动） |
| 新建 `.acde/package.json` SHA256 | `f16c82b20f72892673538e6de8677de09f49d51dcab288a778c21f3b1d81b899` |
| 新建 `.acde/backend/src/server.js` SHA256 | `a7f302027f19c43924122b67d91f1dbda0d9c709f02bbb1b0fd8e4245d44f30a` |
| `.acde/backend/runtime/target.json` SHA256 | `e9f9d997af6ca9c730e2b759cf82d3e676fe80937fd069a3d9c40c791fbe1ec7` |

> 说明：本轮严格遵守任务单要求，仅修复 `/opt/acdev/norish-clean-ci` 中 `src/server.ts`、`src/socket-relay.ts`、`scripts/socket-relay.test.ts` 的 `dopame:dopame` 属主后重新构建并安装至独立验收账号 `/home/norish-accept/.local/share/acde/packages/norish-dopame`（旧版已备份至 `/home/norish-accept/.backup-norish-dopame` 可回滚）。未覆盖 Misaka 安装与 `.work/releases/norish-dopame-linux-x64.tar.gz`，亦未将 VM2 `26.11` 实验记作 `1.2.3` 正式结果。

---

## 2. 本轮 P0 测试与验收明细

| 检查项 | 状态 | 实测结果与范围 | 证据路径 |
|---|---|---|---|
| Linux 5 组回归单测 | **通过** | `15/15` 通过，`fail 0`（`221.06 ms`），覆盖 `valkey-socket`、`parser-transport`、`kitchen-planning`、`nixld-sandbox` 与本轮新增 `socket-relay`（2MB body、HTTP upgrade 与关闭存活检查）。 | [build-1.2.3.json](evidence/build-1.2.3.json) |
| 本轮后端 TypeScript 检查 | **通过** | 使用 `.work/upstream/node_modules/.bin/tsc --noEmit --strict` 检查 `src/server.ts`、`src/socket-relay.ts`、`src/nixld-sandbox.ts` 与两份 `.test.ts`，退出码 `0`。 | [build-1.2.3.json](evidence/build-1.2.3.json) |
| `acdev check --platform linux` 与 `acdev build` | **通过** | 检查通过，打包耗时 `17.8 s`（保留后端体积 `1515 MB` 警告）；已核对 `.acde/backend/src/server.js` 哈希匹配。 | [build-1.2.3.json](evidence/build-1.2.3.json) |
| 1.2.3 断网核心四流程 + 关闭/锁回归 | **通过** | 专用账号 `norish-accept`（UID `1001`）+ `nft` 拦截非回环出口实测：新账号注册、退出重登、离线创建番茄炒蛋、周三 Dinner 排餐与购物清单、末窗口关闭重开全部保留（验证新 `shutdown()` / 子服务退出顺序在 `1.2.3` 直接路径下无回归）、双窗口共享登录及 A→B `1680 ms` / B→A `775 ms` 无刷新双向同步。 | [installed-core-1.2.3.json](evidence/installed-core-1.2.3.json)<br>[offline-core-1.2.3.json](evidence/offline-core-1.2.3.json) |
| 6 个原生动作（12 次调用）+ 跨窗口实时同步 | **通过** | 9 次合法动作返回 `ok: true`（`approved: false`），3 次非法边界参数返回 `BAD_REQUEST`；`set_grocery_done` 跨窗口实时同步 `1279 ms`（完成）/ `144 ms`（取消），`manualReload: false`。**不代表总管自然语言审批通过。** | [installed-actions-1.2.3.json](evidence/installed-actions-1.2.3.json)<br>[native-action-sync-1.2.3.json](evidence/native-action-sync-1.2.3.json) |
| 4 个厨房规划工具（5 UI 用例） | **通过** | `burners`、`prep`、`budget`、`people` 及容量不足场景 `peopleCapacity` 均通过语义定位验证。 | [installed-kitchen-tools-1.2.3.json](evidence/installed-kitchen-tools-1.2.3.json) |
| PCM WAV 计时器音频解码 | **通过** | `AudioContext.decodeAudioData` 解码 `/sounds/timer-done.wav` 成功：`48000 Hz`、单声道、`1.2539 s`。 | [media-decode-1.2.3.json](evidence/media-decode-1.2.3.json) |
| 30 场景 UI 审计与人工核图 | **通过** | 30 个明/暗色与 1100×640 / 480×640 场景全部采集完成，`scrollWidth > width` 为 `0`；人工查看 `light-1100-library.png`、`dark-1100-planning.png`、`light-480-planning-result.png`、`dark-480-groceries.png`、`light-480-editor-validation.png`，未见空白、裁切、高对比度失效或 `Norish tools` 入口不可达。 | [ui-audit-1.2.3.json](evidence/ui-audit-1.2.3.json)<br>[ui-1.2.3/](evidence/ui-1.2.3/) |
| 新版 `server.js` 公开网址导入 | **未重跑** | 本轮验收运行器按 `NORISH_OFFLINE_ACCEPTANCE=1` 使用 `nft` 断网隔离，未在当前 `a7f30202...` 构建上复跑在线 BBC 导入；先前 1.2.3 构建下 BBC Good Food 导入曾成功。 | — |
| 1.2.3 真实 Dopa 总管自然语言与审批 | **未通过（阻塞）** | 受 VM1 `1.2.3` 系统桌面包与 `acdes 0.1.0` 策略限制，详见第 3 节只读核查。 | — |
| 云端 CI 触发与下载包复验 | **未执行** | 仓库当前仍未授权提交/推送；现有 `.work/releases/norish-dopame-linux-x64.tar.gz` 尚未由 Codex 刷新为本轮 `a7f30202...` 后端包。 | — |

---

## 3. P1：`1.2.3` 正式总管边界只读核查与建议

对 VM1 当前安装的系统组件执行了只读排查（未修改任何 OS 策略、未更改运行版本）：

1. **桌面清单缺少 `backend.program`**：`/usr/share/acde/packages/dopame/package.json`（`@dopame/acde-dopame 0.0.7`）中 `desktops[0].backend` 仅声明 `{"unit": "acdes-session-agent@"}`，未声明 `program`，导致 `acdev 1.2.3` `dev --desktop dopame` 会直接拒绝启动桌面总管后台（日志：`unsupported: this desktop names no backend.program, so its backend runs only where acdes starts it (systemd)`）。
2. **`acdes 0.1.0` 会话代理拒绝 `backend.serve`**：`systemctl status acdes-session-agent@962`（运行 `/usr/bin/bun /usr/lib/dopame/backend/main.js serve`，PID `497890`）持续记录：  
   `warn dopame_backend: broker: /run/user/962/wayland-0.acde-manager: backend.serve: the backend unit's processes may only list apps and their handlers`。  
   同时 `acdes-system-agent[498079]` 启动日志显示 `no model provider with a key; what the policy leaves to the model goes to a person`。
3. **给 Codex 的建议**：
   - Norish 侧 6 个 Action 定义与运行时处理链已就绪且在 `1.2.3` 下通过 12 次原生调用与跨窗口 sync 验收；`1.2.3` 总管无法从自然语言触发，根因在 VM1 当前系统的 `@dopame/acde-dopame 0.0.7` + `acdes 0.1.0` 桌面后台授权与无模型密钥，而非 Norish 后端回归。建议由 Codex 协调确认官方 `1.2.3` 评测环境是否具备对应系统侧配置，且严格保留 `approved: false` 边界声明。

---

## 4. 给 Codex 统一报告的文档同步提醒

主仓库文档目前仍存在与当前真实状态不一致的条目，建议由 Codex 在本轮整合发布文档并决定何时刷新 `.work/releases/` 时统一修正（Gemini 本轮未直接修改 Codex 报告与 `README.md`）：

1. **过期限制描述**：主报告与交接文档早先写的“VM2 未配置模型服务（0 个服务）”“`26.11` 双窗口绝对无法共享”已随本轮 `src/socket-relay.ts` 与参考实验变化而过时（需精确区分：`1.2.3` 固定为正式赛事版本；`26.11` 实验仅作兼容参考且仍有 `acdes` 3 秒切主与未触发确认页边界）。
2. **最终交付压缩包哈希**：`.work/releases/norish-dopame-linux-x64.tar.gz`（及 [codex-linux-artifact.json](../codex-linux-artifact.json)）当前仍对应 `socket-relay.ts` 合入前的旧 `server.js` 构建；待 Codex 完成文档整合后再统一执行 `export-linux.mjs` 并更新对应哈希。

---

## 5. 环境清理确认

- 临时 `norish-accept` 验收进程与 `/home/norish-accept/acceptance-*` 临时目录已清除。
- `nft list tables` 已核对为空（无残留防火墙表）。
- VM1 `dopame` 正常 Misaka 会话 `106685`/`106687` 及其菜谱、排餐与购物数据完整保留，未受任何影响。
