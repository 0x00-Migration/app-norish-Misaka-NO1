# 官方总管跨进程页面复现（2026-12-05）

VM3 使用校验过的 20261204 官方 ISO 中 acdes `0.2.1-ces.8 (contract level 1)` 与 Dopame `0.1.0`。它们安装在原 Arch 客体中，不是完整 NixOS 或已认证的 1.2.3 稳定镜像。配套策略的 73→77 条升级已获用户明确许可，安装后系统检查通过，详见[审阅记录](codex-official-policy-upgrade-review.md)及[安装结果](codex-evidence/official-ces8/installation.json)。没有手工放行或改写工具结果。

新隔离用户 UID1004 的模型服务通过官方设置保存至已解锁的系统加密钥匙环，使用 DeepSeek 总管。原 tester 的钥匙环、历史及程序保留。本轮 Norish 程序仍为 fbb8445 完整包，与其他新源码候选的验收分开。

复现只要求读取登录页、点击注册链接、读取字段，不填表、不注册、不调用声明动作或脚本：

1. 在总览中发送请求。`look` 和 `look_app` 只返回最小化的窗口外壳；总管尝试 `restore`，系统返回 `only the user may act ... whose page cannot be checked`。
2. 第二轮发送后由测试者退出总览并恢复聚焦 Norish，确认开发者驱动可以读到 Sign in、Email、Password、Sign up 等实际元素。真实总管的 `look_app(window)` 与 `look(window)` 仍为空，只返回 `the page ... runs in another process`；`find` 也跳过该页面。总管按要求停止，无业务写入。

[两轮完整文本和工具记录](codex-evidence/official-ces8/chief-ui-results.json)保留原始拒绝，不能把开发者驱动通过当作总管通过。首轮混合语言输入出现排序异常，第二轮使用纯中文且提交前核对完整文本；第二轮工具结果独立证实可见窗口仍无法读取。

已排除模型服务未配置、钥匙环锁定、审批器不健康和仅窗口最小化四种条件。剩余问题位于本版本组合的总管跨进程 UI 路径，尚未证明具体上游代码根因。该记录可用于向主办方或上游说明问题，但本次没有代用户对外发送。纯 UI 与人工确认加分仍未认定。
