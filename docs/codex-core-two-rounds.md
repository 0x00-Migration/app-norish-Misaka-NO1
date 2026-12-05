# main 源码核查与两轮核心流程复核（2026-12-05）

后续认证修复及新源码两轮核心回归已完成，当前结论见[最终认证回归](codex-auth-navigation-fix.md)。下文是认证修复前的检查点，保留其原范围。

按用户要求以最后一次提交的 main 为正式交付，由主办方打包。本轮没有自行打包、下载或替换程序；认证偶发空白的专项复现与修复留到其余工作之后。

## 源码与环境

核对 main 5e44e2e 与实际安装验收源码95afbd3：src/、patches/、acde.config.jsonc、package.json、bun.lock 和上游 gitlink 无变化。上游固定0f147fe5cff3b49b763a602da36fcc0d935387e0。使用已有 VM1 UID1003 安装，BUILD_ID kzOCMqXmqye609BCVk_Y8，CLI/SDK/runtime 均1.2.3、headless 软件Vulkan。不能将这套环境冒称主办方Q20评测镜像已完成来源对应。

入口文档当前24个本地链接与43个既有导出文档路径存在；跟踪文本（包括公开证据）中常见 sk-十六进制和ghp_密钥模式未匹配。这只是有限模式检查，不是完整秘密扫描认证。工作区格式检查通过，上游未改。

## 执行结果

首次尝试在 User menu 可见性断言中止，body存在、文本长度141、CSS已附着，未进入完整业务验收通过状态。[原失败](codex-evidence/core-two-rounds-20261205/first-menu-failure.json)保留。不能确定该次失败只由探针造成。

测试辅助函数原本点击后立即查可见性，400ms后可能再次点击关闭刚挂载菜单。本次只改 e2e/core-workflow.ts：每次点击后等待可见最多1500ms，再决定是否需要原有下一次尝试；仍保留原来的5次上限与最终可见性断言。增加步骤日志，不记录凭据；没有改应用代码、认证限流或业务断言。

随后连续完成两轮：每轮新建隔离数据、实际阻断UID1003外网，保持完整UI操作，无手动刷新或业务调试注入。

| 项目 | 第一轮 | 第二轮 |
| --- | --- | --- |
| 注册、退出、重新登录 | 通过 | 通过 |
| 手动创建菜谱、食材、步骤 | 通过 | 通过 |
| 周三晚餐及生成购物清单 | 通过 | 通过 |
| 关闭最后窗口后重开，登录及业务数据保留 | 通过 | 通过 |
| 第二窗口共享登录 | 通过 | 通过 |
| 双向勾选/取消同步，无刷新 | 1543/756ms | 1545/753ms |

[第一轮](codex-evidence/core-two-rounds-20261205/round-1.json)、[第二轮](codex-evidence/core-two-rounds-20261205/round-2.json)、[驱动包装器](codex-evidence/core-two-rounds-20261205/runner.mjs)、[隔离脚本](codex-evidence/core-two-rounds-20261205/runner.sh)。包装器应复制到现有测试树的scripts/下，并配合仓库e2e/core-workflow.ts使用；其中VM路径属于本项目现有测试环境。

结束后UID1003无进程，nft表列表为空；原acceptance-rBeYDw和.package-before-95afbd3仍在，VM2/VM3未操作。新建测试数据保留供复核。

结论：本轮两遍核心流程通过，没有观察到空白或卡死；首次菜单断言失败仍保留。此结果不能抹掉历史认证偶发空白，也不替代主办方对最终main的独立构建及正式环境验收。认证问题按用户顺序最后处理。
