# 关窗时服务退出顺序（2026-12-05）

按赛事首页更具体的优秀标准补查运行日志时发现：同账号、同数据目录两轮功能和主题持久化检查通过，但每轮日志出现10条 PostgreSQL `terminating connection due to administrator command` 未处理异常。功能成功不代表稳定性已通过，[修复前记录](codex-evidence/final-shared-core-20261205/before-fix.json)保留。

原因是 `src/server.ts` 的信号处理器先停止随包 PostgreSQL/Valkey，上游同一进程的退出处理器还在关闭 HTTP、实时连接和队列，数据库连接池仍存活。修复是在正常收到 SIGTERM/SIGINT、且上游已有退出监听器时，先让上游完成清理；原同步 exit 清理器随后停止原生服务。启动失败和未交给上游处理的退出仍走原服务清理路径，保留原2.5秒退出上限，不吞数据库错误，也不屏蔽异常日志。

验证使用原1.2.3独立UID1003环境、已验前端 `xJ8PsVWskQ8KB7bKFWTz8` 和单独构建的后端开发夹具。没有制作交付安装包；替换前保留后端备份，并通过新文件原子替换断开旧文件硬链接，原95afbd3安装未改动。夹具的数据库、缓存、解析和媒体程序仍来自此前已验服务。

修复后重新运行同账号、同数据目录两轮，第二轮读回第一轮菜谱，主题设置在运行时退出重启后仍为light；双向同步分别1556/771ms和1547/761ms。两轮包含各自关窗重开及最后退出，捕获日志未处理异常均为0。[最终结果](codex-evidence/final-shared-core-20261205/summary.json)。UID1003无残留进程，nft临时表为空。这里只验证主题这一项设置，不能扩展为全部设置均已测试；正式镜像和最终包仍由主办方验收。

复核方法见[运行器](codex-evidence/final-shared-core-20261205/runner.mjs)、[共享账号工作流](codex-evidence/final-shared-core-20261205/shared-core-workflow.ts)、[隔离启动脚本](codex-evidence/final-shared-core-20261205/run.sh)。它们应复制到隔离测试树 `scripts/`，运行器命名为 `shared-core-review.mjs`，与启动脚本路径一致；只用于已有本项目VM与候选程序，不能当通用安装说明。账号凭据随机生成且仅在测试进程内共享，没有写入交付证据；完整私有日志不提交。
