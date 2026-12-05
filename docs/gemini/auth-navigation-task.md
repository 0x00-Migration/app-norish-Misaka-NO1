# Gemini 当前任务：认证导航偶发空文档

用户于2026-12-05明确将此项交给Gemini。此文件是可直接执行的交接；Codex未启动Gemini。总管纯UI与环境版本由Codex负责，人工确认由Codex准备后与用户一起完成，最终提交材料最后收口。

## 基线和现场

- 仓库 E:/project/OS比赛/app-norish-Misaka-NO1；当前main ee6f3f2。实际安装复验包源码95afbd38a2a2bf84cdbd303f30ae1970b63db2b8，BUILD_ID kzOCMqXmqye609BCVk_Y8，tar SHA256 c0124de54ba8112bd979c544c17adc698b1383c1d8d0ef1572b6dd9e6f7cb3a1。
- 应用95afbd3 CI47413603795、报告ee6f3f2 CI47420583031均已success。核心四流程、六规划、31张UI核查、12动作与真实总管6种动作8次调用通过；许可缺项为零，不重做这些已通过且无改动的项目。
- 历史故障：fbb8445完整包首次认证导航失败，诊断时document.body为空；原断言曾被诊断异常遮蔽。仅修复诊断后新数据重跑成功，五轮限速退出/登录也成功，根因仍未证明。95afbd3完整核心认证已通过，不代表历史偶发已根治。
- 证据 docs/codex-evidence/ci-fbb8445/first-attempt-failure.json、auth-navigation.json、probe-auth-navigation.mjs；新包 docs/codex-evidence/ci-95afbd3/。

## 要完成的工作

1. 先核对当前代码、版本与已有证据，区分“document为空”和“DOM有内容但CSS未附着”。后者已有有界同源样式重试，不能据此认定前者已修复。
2. 在VM1专用 norish-ci-accept UID1003 的新隔离数据目录做针对性认证复现。保留导航前后URL、document.readyState/body存在性、主文档及样式响应、运行时错误与时序；日志不得发布生成的认证凭据。
3. 关联真实页面事件和服务日志定位原因，检查完整页面跳转、流式响应与资源转发。禁止改限流、弱化断言、自动注册/写入重放，或用无限刷新掩盖失败。
4. 有证据后作最小修复；说明应用代码问题、运行时问题或仍无法确定。若无法复现，交付有界尝试次数、观察结果和剩余不确定性，不写“已彻底解决”。
5. 代码有变化时按正常完整CI构建，在实际下载的新包验证相关认证路径和受影响核心流程，记录新的源码/归档身份。完成一个大阶段提交推送，更新本任务结果和交接。

## 保护和分工

保留VM1正常Misaka106685/106687及其业务数据；不得清空整个HOME。UID1003的95afbd3验收数据 acceptance-rBeYDw 保留，旧程序备份仍可回滚；只处理有路径与来源核对的自建临时目录。临时nft规则和进程结束后清理。不要使用VM3新版cli vm start（会误建overlay），不要改VM3官方审批策略、原tester钥匙环或模型配置，不读取旧密钥。用户授权的源码改动放src/或patches/，上游gitlink保持只读。

状态：Gemini调查已由Codex验收；随后Codex完成原生认证路由及公开会话刷新修复，16次冷启动、账号隔离、两轮完整核心与认证后动作回归通过。见[后续代码修复与验收](../codex-auth-navigation-fix.md)。Gemini当时未修复的历史结论保留在原独立验收中，不冒称其提交了修复。
