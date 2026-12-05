# 用户参与的单次系统确认（2026-12-05）

用户要求共同确认后，真实总管向独立测试应用 `norish-approval-probe` 发起一次 `confirm_fixture` 调用。该夹具无文件或网络权限，只更新自身窗口文字；为验证人工确认路径，按官方允许的上调风险方式声明为 destructive。它不属于交付的Norish应用，不操作菜谱或其他业务数据。

系统原有rule34将 `operate-9` 置为 `waiting_human`。Codex展示实际弹窗截图并核对应用、动作和“只这一次”选项；用户明确回复“允许这一次”后，Codex按该指示点击原系统允许按钮。系统显示已允许，夹具处理函数随后执行一次，返回 `ran=true, businessDataChanged=false`，当前无待处理审批。用户作出决定，界面点击由Codex代为执行，未冒称用户亲自点击。

官方policy文件前后SHA256均为 `bec0a7a6893e0b11e423e1a6e33c5a88c7cfc1804a3e2145ddadc2bc6026a321`，系统完整性与审计链检查通过；授权选择保持单次。没有为测试修改审批规则。

[结果和实际调用](codex-evidence/manual-confirmation-20261205/result.json)、[执行后画面](codex-evidence/manual-confirmation-20261205/completed.png)、[可审阅夹具源码](codex-evidence/manual-confirmation-20261205/fixture-source/acde.config.jsonc)。等待人工阶段的系统日志仅证明进入人工等待；允许结果另由原弹窗状态、待处理队列清空和实际处理函数回报核对，没有虚构额外的最终journal记录。

本次通过的是独立夹具的系统人工确认流程，不代表Norish六个普通声明动作会逐次弹确认，也不等于验证了Norish中的删除业务。Norish当前普通动作的rule33自动批准证据继续按原范围保留，不重复计为人工确认或擅自认定赛事加分。
