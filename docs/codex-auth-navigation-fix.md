# 原生认证导航修复与最终回归（2026-12-05）

后续赛事首页复核补做同账号、同数据目录两轮及主题持久化，并修复独立发现的关窗数据库退出顺序问题，见[追加修复](codex-shutdown-order-fix.md)。下文认证前端证据仍有效；最终后端不再与0e68ec6完全相同。

保留的修复实现来自9f76b15，最终代码检查点0e68ec6与其应用源码相同；后续文档提交不改变这份代码身份。[完整CI47482924115](https://github.com/0x00-Migration/app-norish-Misaka-NO1/actions/runs/47482924115)成功。正式交付仍为最后main，由主办方打包，本轮未制作或下载新的交付安装包。

## 故障与修复

原95afbd3在第4次独立冷启动登录后出现新现场：主文档HTTP200且247258字节响应已结束，CSS已附着，但React超过20秒未挂载；4256-3840a346698429ad.js返回200，响应体仍未完成，该文件实际299075字节。页面可能显示服务端内容而无法交互；它与历史body为空或CSS未附着的现场分别记录，不混为一个已证明的系统根因。[原始失败摘要](codex-evidence/auth-navigation-fix-20261205/original-failure.json)。

应用侧改为在http://acde.local原生环境通过Next路由完成注册、登录、退出跳转，保留已加载的Web文档，避免认证回调替换线程后重新加载整套脚本。登录/注册成功后先等待BetterAuth公开useSession().refetch完成，再替换路由并刷新服务端路由数据；浏览器路径保持原有跳转。callback仍经原safeOrigin校验。退出仍先由原逻辑结束会话、清理离线数据，再导航，保留logout=true及过期会话回调规则。

这里的router.refresh是当前文档内的服务端路由数据刷新，不是整页重载，也不重放登录、注册、排餐或购物写入。没有放宽限流、业务断言、资源权限或系统审批规则。

首版只改路由时，同账号冷启动通过，但跨账号回归发现切回账号A时菜单未按预期出现。[中间失败](codex-evidence/auth-navigation-fix-20261205/intermediate-account-failure.json)保留。增加公开会话刷新后，在同一份保留夹具上A→B→A及私有菜谱隔离通过。一个依赖内部会话原子强检的额外候选在目标环境误拒绝有效登录，已通过Git撤回，不在最终代码中；静态资源fetch包装试验也未覆盖原生加载器，未纳入修复。

## 实际验证

使用VM1专用UID1003，CLI/SDK/runtime1.2.3，headless软件Vulkan、真实阻断该UID外网。前端从固定上游和迁移补丁在独立源码目录构建，配合未改变的原有运行服务验证。开发前端BUILD_ID为xJ8PsVWskQ8KB7bKFWTz8，不冒称主办方新安装包。原95afbd3安装和数据保留。

| 检查 | 结果 |
| --- | --- |
| 独立冷启动注册→退出→登录 | 16/16通过；每次新隔离数据，无自动整页刷新 |
| 文档与权限 | 认证跳转文档标记不变；退出会话为空、受保护接口401；登录恢复同一用户及200 |
| 账号切换 | 两个普通账号A→B→A，错误密码被拒绝；Owner-only策略下B无A菜谱，切回A恢复原菜谱 |
| 新实现核心回归 | 连续两轮通过注册登录、手动菜谱、晚餐与清单、关窗重开持久化、第二窗口共享登录 |
| 双向无刷新同步 | 第一轮1538/752ms，第二轮1551/747ms |
| 认证后Actions处理器 | 每轮搜索、创建一次、再查询，共6次原生开发调用；无重复创建，不冒称新增真实总管验收 |
| 构建与适配 | 前端生产编译及类型检查、16项适配测试、完整CI通过 |

[机器汇总及16轮样本](codex-evidence/auth-navigation-fix-20261205/summary.json)、[账号隔离](codex-evidence/auth-navigation-fix-20261205/account-isolation.json)、[核心第一轮](codex-evidence/auth-navigation-fix-20261205/core-1.json)、[核心第二轮](codex-evidence/auth-navigation-fix-20261205/core-2.json)。

## 复核与范围

复核脚本随证据提供：[冷启动](codex-evidence/auth-navigation-fix-20261205/cold-trial.mjs)、[核心](codex-evidence/auth-navigation-fix-20261205/core-runner.mjs)、[保留夹具的账号切换](codex-evidence/auth-navigation-fix-20261205/account-resume.mjs)。它们是本项目隔离VM的测试驱动，需现有匹配SDK、已构建源码程序、独立XDG数据及受限测试账号；核心脚本放在测试树scripts/下，与仓库e2e/core-workflow.ts配合。账号脚本读取私有生成夹具，凭据文件、完整HTML和原始私有日志不提交。完整私有冷启动记录的摘要随汇总保存，不把摘要当重新运行结果。

Norish首个账号会关闭公开注册，默认菜谱查看策略是Everyone。隔离测试由独立测试管理员通过正常设置界面开启注册，并设Owner only；用两个普通账号检查隔离，不将默认共享误称泄漏。原生开关检查曾与实际成功写入不一致，测试改为真实鼠标点击加服务端只读确认，没有脚本代写业务配置。

测试结束UID1003无残留进程，临时nft表为空；原验收数据、回滚程序及VM3模型配置保留。只清理经路径、所有者和程序指向核对的自建测试准备目录，失败证据保留。

结论是认证整页跳转触发路径已规避，并通过上述有界回归；不是对Dopame底层加载器的通用修复或所有可能空白的根因证明。正式评测镜像对应及最后main的独立构建验收仍由主办方确认。
