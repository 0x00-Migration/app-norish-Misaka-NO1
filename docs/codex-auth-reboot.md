# VM1 重启后认证回归（2026-12-05）

按用户建议对出现认证偶发空白的 VM1 正常关机，以原 QEMU 参数、原 disk.qcow2 和原 UEFI 变量启动。没有重置镜像、清空 HOME 或操作 VM2/VM3。应用仍为 95afbd3，BUILD_ID kzOCMqXmqye609BCVk_Y8，未修改应用代码。

重启前连续运行约 2 天 8 小时，可用内存 4662MiB；重启后系统服务恢复，可用内存约 7.5GiB。boot_id 从 8fbbc584-5c42-4916-8ba4-ed05c28d46dd 变为 d6ae3d05-b51e-4914-8ea2-791377ee0cf2，确认实际完成系统重启。原 acceptance-rBeYDw 数据与程序备份保留；正常会话进程随系统重启退出，不再沿用旧 PID。

首次探针成功注册并进入首页，随后在打开 User menu 时中止；CSS 已附着，body 存在，不是目标登录后空白。保留 [失败记录](codex-evidence/auth-reboot-20261205/first-menu-failure.json)。随后仅调整探针：明确聚焦窗口，并在点击菜单后等待可见，避免即时检查和再次点击造成时序干扰。一次探针引号语法错误在执行认证前中止，修正并完成语法检查后再运行。应用、认证限流及认证断言均未调整。

在新隔离数据、UID1003 外网阻断、1.2.3 headless 软件 Vulkan 环境下，10 轮退出／登录通过；每轮间隔 11 秒，不自动刷新页面、不重放业务写入。20 个退出/登录采样均 body 存在且 CSS 已附着。保留 [结果](codex-evidence/auth-reboot-20261205/auth-navigation.json)、[探针](codex-evidence/auth-reboot-20261205/probe-auth-post-reboot.mjs)、[隔离运行脚本](codex-evidence/auth-reboot-20261205/run-auth-post-reboot.sh)。结束后 UID1003 无进程，nft 表列表为空，greetd 活跃。

结论：重启后本轮未复现目标故障；既往同样存在多轮通过后偶发失败，10 轮同实例登录不能证明冷启动路径或长期运行问题已根治。重启前没有明显内存耗尽证据，不能将根因定为运行时间过长。本次是环境重启及回归，不是应用修复或最终无空白质量验收通过。
