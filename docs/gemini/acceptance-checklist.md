# 最新完整包验收清单

> 后续更新：最终包fbb8445已加入样式恢复和19项原许可补充，并通过完整包独立断网回归与三次新窗探针，仍有6项许可文本来源/范围缺口。当前结论见[最新状态](../codex-build-status.md)。本报告中7f5ab54的30图、在线导入、偶发失败与25项旧库存保留历史身份，不作为新包重复实测。

2026-12-04，Codex 直接接手原 Gemini 工作；没有启动 Gemini。

本清单替换旧版“核心流程仍被 ViewTransition 阻塞”“导入服务未随包”“未授权推送”等过时状态。历史诊断保留在 two-window-diagnosis.md 与历史版本报告，不作为当前包结论。测试对象 7f5ab54 完整云端包；版本、摘要与范围见[成品证据](../codex-evidence/ci-7f5ab54-acceptance.json)。

| 项目 | 当前结果 | 依据 |
|---|---|---|
| CI 生产前端、15项适配回归、Linux check/build | 通过 | CI 47272489117 |
| 注册、退出、重新登录、第二窗口共享登录 | 通过 | codex-installed-core.json |
| 实际断网手动录入完整菜谱 | 通过 | codex-offline-core.json，测试UID的nft阻断 |
| 周三Dinner排餐并生成购物清单 | 通过 | 同上 |
| 两窗口无刷新双向同步 | 通过，1542/767ms | 同上 |
| 关闭全部窗口再开，登录/菜谱/排餐/购物保留 | 通过 | codex-installed-core.json |
| 六动作12次调用、3次非法参数 | 通过 | installed-codex-actions.json |
| 动作跨窗口同步 | 通过，1203/62ms | codex-native-action-sync.json |
| 四个厨房工具、容量不足分支 | 通过，5例 | installed-codex-kitchen-tools.json |
| 计时器WAV解码 | 通过 | codex-media-decode.json |
| 原生鼠标创建/编辑/排餐/缩放购物/双窗/接管/重开 | 通过，范围单独记录 | [直接操作](../codex-evidence/direct-mouse-editor-20261204.json) |
| 最大化/恢复导航栏 | 通过三候选场景及完整包冒烟 | [缩放证据](../codex-evidence/navbar-resize-20261204.json) |
| 最新包30场景明暗/宽窄UI重拍 | 已采集并逐图核对，无横向溢出；仅健康首窗口 | [新图与核查](evidence/retest-7f5ab54/review-and-cleanup.json) |
| 最新包在线网址导入 | BBC公开网址导入一次通过、详情和食材可见 | [导入证据](evidence/retest-7f5ab54/online-import-7f5ab54.json) |
| 实际许可文本与清单摘要 | 386项摘要一致，92份Python许可文件存在 | [清单](evidence/licenses-7f5ab54.json) |
| 官方总管自然语言与系统原有规则审批 | VM3通过，6动作9调用 | [总管证据](../codex-evidence/chief-native-20261204.json) |
| 官方总管纯UI、人工确认弹窗 | 未通过/未验证 | [边界](../codex-boss-123-status.md) |

上表核心、动作、规划和音频文件位于 [ci-7f5ab54](../codex-evidence/ci-7f5ab54/)。

新发现：追加动作同步阶段有一次第二窗口CSS未附着、导航布局为零；随后三次探针正常，仍记录为未解决的偶发失败，不能据上表早先成功宣称本轮全部通过。[故障记录](evidence/retest-blank-window-7f5ab54.json)。

## 审核员操作

使用独立账号和独立数据目录，勿清空日常数据。确认包完整、实际工具版本和后端启动正常，再逐条操作：

1. 在登录页选择 Sign up，填写测试姓名、邮箱与至少8位密码，Create account后进入库；用户菜单Sign out，再Sign in。
2. 应用工具菜单Open another window，确认两窗口同一身份；关闭第二窗口继续。
3. 仅阻断测试UID外网，库中Add→New recipe，输入带时间后缀的名称、2份、200g番茄与2个鸡蛋、两步做法，顶部或底部Create recipe一次，读回详情。
4. Calendar定位目标周三，Add to目标日期→选择菜谱→Dinner；购物面板设4份，预览400g番茄/4鸡蛋，只添加一次。
5. 两窗口Groceries，A勾选鸡蛋，B无需刷新出现已购；B取消，A无需刷新出现未购，记录等待时间。
6. 关闭主窗口，在剩余窗口修改购物状态，关闭全部窗口再打开，核对保存。
7. Edit核对份数可见，长表单末尾Save changes保存备注；重开读回。最大化/恢复窗口，确认Logo和头像完整。
8. 断网测试结束清理本次测试进程/nft规则及经核对绝对路径的临时HOME，保留证据与正常会话。联网导入独立执行，不把它写成离线用例。

复跑入口 scripts/accept-installed.mjs、scripts/accept-ui.mjs；运行器需专用测试账号，nft实际阻断而非仅设置环境标志。Windows只展开云端外层ZIP，Linux保留符号链接及执行位。
