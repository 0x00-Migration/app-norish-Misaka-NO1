# Norish for Dopame OS — 审核说明草稿

> 后续更新：最终包fbb8445已加入样式恢复和19项原许可补充，并通过完整包独立断网回归与三次新窗探针，仍有6项许可文本来源/范围缺口。当前结论见[最新状态](../codex-build-status.md)。本报告中7f5ab54的30图、在线导入、偶发失败与25项旧库存保留历史身份，不作为新包重复实测。

2026-12-04，Codex 直接接手原 Gemini 工作；没有启动 Gemini。

原项目为[Norish](https://github.com/norish-recipes/norish) v0.27.0-beta，固定提交 0f147fe5cff3b49b763a602da36fcc0d935387e0，AGPL-3.0，原条款见根 LICENSE。上游只读，迁移改动保存在 patches/ 与 src/。正式项目说明以[根 README](../../README.md)为准。

最新已独立安装验收的完整云端包来自 7f5ab54，CI 47272489117；前端 BUILD_ID qreIfYKcl_PTYfwhcjto9，529075712 bytes，SHA256 7a8fa46d0dc724584c7b52d2176f77cf39b5590d86335e5652af5c0597db0e80。[成品身份和证据](../codex-evidence/ci-7f5ab54-acceptance.json)。后续报告提交不冒充该包源码。

## 迁移内容

原版 Next.js 页面、Bun 服务、PostgreSQL 17.12、Valkey 9.2.1 与实时队列保留。HTTP/WS 经应用私有 socket，数据库和 Valkey 不监听外部 TCP。新增窗口通过 acde:open 打开，原生隔离环境用共享 Unix socket 与锁选主。NixOS 动态加载器及 tmpfs 数据目录有适配。数据写入活动 ACDE_APP_DATA 或已检测的持久目录，不在只读安装包内保存。

随包提供 Python 3.15.0、Obscura 0.2.7-norish.1、FFmpeg 7.0.2-static 和许可文本；首次运行无需现场安装。网址导入需联网，离线手动录入不依赖模型。计时器使用已解码验证的 PCM WAV。视频播放仍取决于系统解码器。

0021 修复份数框高度并在长表单末尾复用保存控件；0022 用左右边界居中修复最大化/恢复后的导航裁切。新增四个本地厨房工具：灶台调度、提前备菜、菜单预算比较、人员时间分配（含容量不足提示）。工具不直接改菜谱、日历或购物记录。

## 四条核心验收

1. 注册独立测试账号，退出再重登，第二窗口免登录共享同一身份。
2. 实际阻断测试 UID 外网，手动填写菜谱、食材和步骤，保存详情后读回。
3. 将菜谱排入周三 Dinner，由面板生成购物清单并核对数量。
4. 两窗口分别勾选/取消同一食材，不刷新，观察双向同步；关闭最后窗口再打开，核对身份和数据。

上述流程已在完整云端包的独立账号中通过；最近双向耗时 1542/767 ms。另有直接鼠标业务闭环和完整包缩放冒烟。[操作清单](acceptance-checklist.md)、[最新构建状态](../codex-build-status.md)。

## 总管、AI 与提交边界

声明 search_recipes、create_recipe、plan_recipe、recipe_to_groceries、list_groceries、set_grocery_done 六个动作。VM1 完整包有12次原生调用与同步回归；独立官方 VM3 中真实总管自然语言9次业务调用和原有系统规则审批已通过。纯界面 look/act 因系统跨进程页面不能核验仍未通过；不能将调试动作或直接鼠标替代这项。未修改审批策略，不预认定加分。

用户要求 acdev 尽量最新版、Dopame 尽量1.2.3稳定版。实际构建/驱动为1.2.3，新VM生命周期工具2.0.7，实际镜像和系统原生版本见[总管报告](../codex-boss-123-status.md)，不宣称已核实1.2.3稳定镜像。每大阶段已授权推送，尚未发布Release。
