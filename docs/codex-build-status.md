# 最新构建与验收状态（2026-12-04）

用户要求：acdev 尽量使用最新版，Dopame 尽量使用 1.2.3 稳定版；每完成一个大阶段提交并推送一次。此前冻结全部工具和 runtime 为 1.2.3 的理解已更正。实际版本逐项记录。

- 阶段实现已推送：3599d3d（共享后端、UI、成品回归证据），9db59a8（固定官方发布提交的安装器，保持 SHA256 校验）。
- [云端 CI 47231638356](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47231638356) 全部通过，含生产构建、15 项回归、Linux check/build 和归档导出。
- 实际云端产物已下载并独立校验：artifact 15786847095，ZIP SHA256 e0587bfd9cdb9bbdacda60ff64c6567ea9d5ab6af9945390cdfc32c91af9fc94；包 SHA256 59e52bf2ffa6aa8302a6f034cf731f3894e66f99c49e8bddfb02f44af6c2e543，529044921 bytes。身份见 [元数据](codex-linux-artifact.json)。
- 同一云端 tar.gz 已在 VM1 独立 norish-ci-accept 重装并通过断网核心四流程、关闭重开持久化、双窗口同步 1549 / 760 ms、12 次原生动作、动作跨窗同步 1197 / 55 ms、5 个规划用例及音频解码。[CI 成品证据](codex-evidence/ci-9db59a8-acceptance.json)。账号进程、临时 nft 规则和本次临时 HOME 已清理，Misaka 正常会话保留。
- 新官方 VM3 的真实总管已完成六种动作、9 次业务调用。独立 UI 读回确认菜谱 2 份、番茄 200g / 鸡蛋 2 个、仅两步；12 月 9 日周三 Dinner 排餐；4 份食材为番茄 400g / 鸡蛋 4 个且鸡蛋已购。系统审批器完整性检查正常，9 次 app.operate 按原有 rule 33 自动获准，未修改规则。[真实总管证据](codex-evidence/chief-native-20261204.json)。
- 纯界面总管仍未通过：官方 look/act 无法检查 Norish 的跨进程页面，恢复最小化窗口也被拒绝。未绕过限制；人工确认弹窗未验证；不预认定赛事加分。详见 [总管诊断](codex-boss-123-status.md)。
- Gemini 先前完成相同应用代码的 30 场景 UI 与完整 Linux 独立回归，见 [报告](gemini/validation-report-1.2.3-20261203.md)。新云端包未重拍 30 图，也未重跑在线网址导入；此前旧构建的在线成功不作为本轮结果。

当前没有创建 GitHub Release。最新已安装验收的云端包属于 9db59a8；后续仅记录证据的提交不得冒充该包的构建来源。原本地候选包及其元数据保留在 .work/releases/，不能与云端包混用。
