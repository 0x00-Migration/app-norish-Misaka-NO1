# VM3 官方组件升级审阅（已授权安装）

2026-12-05：用户明确回复“允许安装官方配套策略”。已安装下述原版配套程序与定义，`system-agent check` 检查通过，策略与审计链正常。以下保留安装前的审阅范围与差异说明；纯 UI 总管复验仍在进行。

授权前曾恢复原组件并确认原审批器检查通过。VM3 操作前的完整停机磁盘和固件备份保留在工作区 `.tools/vm3-before-official-ces8/`；一次 CLI 路径规范化误建空盘已从该备份恢复并核对 SHA256，原账号、总管历史、加密钥匙环及应用目录存在。

来源是官方 `dopameos-20261204T123932Z-x86_64.iso`，SHA256 `ea135271dcdfc69a3ed15a570e4f691f79fb15f576fa2ce3377e20a8cd6e8c04`，主机和客体均全量核验。程序 `acdes 0.2.1-ces.8 (contract level 1)` 及 Dopame 程序仅从该镜像提取，提取阶段未执行其中程序。新版审批器不能沿用旧定义：缺少 `network.connect`，因此拒绝启动；没有强制忽略检查。

本次授权范围仅是 VM3 专用测试环境：将程序与同镜像发布的 `system-agent/policy.json`、`models.json`、`prompt.md` 配套安装，保留原文件、审计数据库、用户授权数据库、账号及模型加密库。没有手工增加放行规则，亦不把官方定义升级写成原策略完全没变。模型目录是官方公布的判断器模型目录，不是用户的模型服务凭据；没有读取旧 API Key。

实际策略差异如下，详见[逐行差异](codex-evidence/official-ces8/policy-diff.txt)与[机器核对结果](codex-evidence/official-ces8/policy-review.json)：

| 内容 | 变化 |
|---|---|
| 原 73 条规则 | 逐条保留，顺序不变 |
| 原默认决定及已有站点/服务集合 | 不变 |
| 操作定义 | 新增 `network.connect` |
| 开发站点的 web 连接 | 新增自动决定规则，站点包括 GitHub、npm、PyPI、Rust、发行版等官方开发站点 |
| GitHub / GitLab / Codeberg 的 SSH 连接 | 新增自动决定规则 |
| 其他 web 连接 | 由系统模型判断，允许 auto / deny / click，失败回退为人工确认 |
| 其他非 web 连接 | 人工点击确认；可按任务或最长 30 天记忆 |

因此，这不只是替换程序：新增规则会扩大某些开发连接的自动授权范围。自动审批明确拒绝在缺少用户具体许可时安装这些安全关键定义，需用户审阅后明确允许。没有采用间接执行或其他环境绕过该拒绝。

授权后已安装官方原版，`system-agent check` 通过。[安装记录](codex-evidence/official-ces8/installation.json)与[纯 UI 两轮复验](codex-native-ui-repro.md)分别保留实际结果；新版组件尚未解决跨进程页面读取问题，人工确认流程未验证，不预认定加分。
