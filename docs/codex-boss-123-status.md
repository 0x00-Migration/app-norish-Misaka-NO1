# Codex：1.2.3 总管兼容诊断

> 用户于 2026-12-04 澄清：acdev 尽量使用最新版，Dopame 尽量使用 1.2.3 稳定版；每完成一个大阶段提交并推送一次。此前把 acdev / SDK / runtime 全部固定为 1.2.3 属于理解错误。已经完成的 1.2.3 构建和回归仍是有效的版本实测记录；系统镜像、原生 acdes 与工具版本须分别记录。

当前进展：新版官方 OS 上真实总管只读查询再次成功，纯界面与审批仍待完成。下文前半段为旧版本约束下的历史诊断，不再把它当作必须冻结所有组件的要求。

2026-12-03 晚至 12-04 的诊断记录。独立会话已停止，当前结论为 1.2.3 本地主机接口缺失，待具备所需接口的官方正式环境复验。CLI、SDK、runtime 固定 1.2.3，未修改系统审批策略。

- VM1 `V:\.tools\dopame-vm`：`acdev doctor /opt/acdev/norish-clean-ci` 核实 CLI/SDK/runtime 均为 1.2.3，无错误；显示、软件 GPU 和 skill 安装为警告。
- 系统旧桌面包 0.0.7 只声明 systemd 后端，旧后端直接使用系统 `manager.node`。1.2.3 SDK 的 `DesktopBackend.program` 明确支持 Linux 无 acdes 主机会话的标准输入/输出通道。
- 从 VM2 只复制官方桌面包 0.1.0 的公开程序资源到 VM1 `/opt/acdev/boss-host-123/dopame`，其中包含官方 `backend.program` 和 stdio 协议。没有复制模型配置或密钥；此为协议兼容诊断，不代表正式版本总管通过。
- 使用独立账号 `norish-boss-test`、独立最小项目 `/opt/acdev/boss-host-123/probe` 及该目录下的 data/config/cache。不会覆盖正常 Misaka 桌面包或数据。
- Gemini 已于 23:38 在其状态文档声明占用 `/opt/acdev/norish-clean-ci` 与 `/home/norish-accept`。Codex 不操作这两个范围的构建/安装/验收；Gemini 请保留 Codex 的独立总管诊断进程。

后续需记录官方 stdio 桌面包能否在 1.2.3 运行时启动，以及所缺依赖或接口。不能将修改审批策略、调试动作或 26.11 实验当成正式通过证据。

## 23:50 进展

- 仅使用 `--desktop dopame` 时仍解析到系统旧包，报没有 `backend.program`；失败会话 `595506` 已停止。
- 按随包文档明确指定 `--desktop /opt/acdev/boss-host-123/dopame` 后，官方后端通过 stdio 成功启动，状态订阅、聊天队列和工作桌面服务就绪。运行时仍是 `/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev`。
- 当前独立 CLI 会话 `597788`、runtime `597822`、后端 `597852`，后台组 `597770`，日志 `/var/log/acdevd/597770.log`。操作前重新核实 PID，不能套用到其他会话。
- 模型调用及 Norish 动作尚未在该会话验证。官方新桌面的部分非核心接口（例如 host wallpaper/showDesk）提示该会话不支持，需保留边界。

## 2026-12-04 01:55 实测结论

- 上述 `597788` 会话已停止。当前独立会话为 CLI `605009`、runtime `605045`、后台 `605074`，后台组 `605003`，日志 `/var/log/acdevd/605003.log`。仅操作本测试账号，正常 Misaka 会话保留。
- 官方 stdio 后端已成功保存加密模型配置，并通过 DeepSeek Pro 实际回复“连接成功”。独立目录补充了密钥环程序和两项依赖，没有升级正式系统软件、没有读取或复制现有用户机密。
- 1.2.3 主机开发会话不支持 `packages.refresh`，因此按官方多项目方式把已打包的 Norish 副本加入会话。副本入口 SHA256 与正式构建/独立成品验收包一致，应用数据属于独立账号。
- 自动审批服务曾反复断线，明确未执行注册提交；定时续做后已先读取状态，再完成独立本地账号注册。没有重复创建用户或菜谱。
- **真实总管业务调用未通过**。发出严格查询/创建指令后约 30 秒超时。只读页面和 `search_recipes` 调试核对为 `total:0`，没有写入菜谱，未重发创建。
- 实际工具轨迹显示：`tools list apps` / `describe apps/Norish/search_recipes` 被 `apps.list is not supported by acdev dev's local session` 拒绝；`look` 被 `inspect.snapshot is not supported by acdev dev's local session` 拒绝；`open_app` 的 `backend.appId` 同样不支持。问题位于 1.2.3 本地主机会话未实现的新官方桌面后端接口，不是应用动作处理器故障。
- 桌面提示系统风险审批器不可用；未绕过限制，未伪造批准，不将模型连通记为业务/审批或 +10/+15 通过。

后续应在主办方提供的、具有实际总管及所需会话接口的 **1.2.3 正式环境** 复验，不能升级 runtime 或增加自制代理冒充官方总管通过。当前核心业务和 UI 的独立成品验收已由 Gemini 在 1.2.3 完成，证据另见其报告。

已保存 [脱敏对话与八条真实工具结果](codex-evidence/boss-1.2.3.json)，并通过 `acdev stop --session 605009` 停止 Codex 独立诊断会话，未删除测试数据或加密模型配置。恢复前重新核对环境，不能继续使用已停止的 PID。

## 2026-12-04 原生会话复核

- VM1 旧镜像为 2026-11-22，acdes 包 0.1.0.r461、桌面包 0.0.7；缺少 1.2.3 CLI 采用的 `acdes greeter login`，`dev.relay` 被拒。官方 CLI 源码 v1.2.3 发布于 12-02，与旧系统并非配套。登录探测未形成真实会话，不能采信 CLI 的默认“logged in”提示；探测进程已停止，Misaka 开发会话保留。
- VM2 官方镜像 `dopameos-20261203T064226Z-x86_64.qcow2`：OS build 26.11.20261121.2786a2a；acdes 自报 1.1.1，Nix 包名 0.2.1；桌面包 0.1.0；内置 acdev 2.0.7。上述版本分别记录，不能把包名或工具版本等同于 OS 稳定版号。
- 通过真实桌面总管再次发起只读 `search_recipes`，工具返回唯一测试菜谱、2 份，recipeId `68711a20-8454-47e2-a9ca-a9e3ae40e999`。没有直接调用调试动作代替总管，没有写入。证据 [原生总管只读复核](codex-evidence/chief-native-read-20261204.json)。
- 纯界面仍失败：Norish 页面和系统窗口的标识不一致（`webs` 报 window 1，窗口表为 w4278190087），总管报告页面无法检查，拒绝点击。恢复测试窗口后语义树仍只报告跨进程空页。这是尚待定位的系统交互问题；未放宽审批或伪造页面信任。
- 官方 acdev 最新 Git 标签为 v2.0.7；该版原生 CLI 不含 inspect/eval/action 驱动，旧版驱动只作诊断工具并明确记录。官方旧下载指针仍返回 1.2.3，不能仅凭 latest.json 误认最新 Git 版本。
- 已开始下载官方更晚发布镜像 `dopameos-20261203T130147Z-x86_64.qcow2`，目标为独立 VM3，SHA256 `39772d9a336d9455163b37ff21212822952c92af1e6886cf29939b14a52d0fe0`，3366649856 bytes。下载及系统版本尚待核验，不能预先算通过。
