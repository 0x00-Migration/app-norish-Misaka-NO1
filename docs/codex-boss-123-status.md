# 真实总管测试与版本诊断（2026-12-04）

> 2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。 [最新证据](codex-build-status.md)。以下历史阶段保留各自对象与范围。

> 2026-12-05 进展：源码阶段 30b7136 与构建修复 0075507 已推送。0075507 的 CI 47382394862 已上传完整制品15865212158，正在下载核验与安装，不能预称已验收。干净生产候选277 Node/46 Python依赖均有许可全文，真实HEIC对照通过，跨日日期输入修复待新包六用例验证。官方ces.8配套策略经用户明确许可已安装，system-agent check通过；新隔离账号模型服务已加密保存并选择deepseek-v4-pro。真实总管两轮纯UI仍失败：最小化restore拒绝；由测试者恢复聚焦后look/look_app仍仅给跨进程占位，无可访问元素。没有更改规则绕过。VM1临时候选/缓存已在保留证据后清理，空余2.9GB，正常Misaka106685/106687保留。03:54:50续办automation norish保持有效。完整进度见repo .work/current-continuation.md及docs/codex-production-adapters.md。 旧阶段结果及原策略描述按其历史范围保留。

0022 将导航栏改为左右边界居中，修复最大化后恢复普通窗口时 Logo 被裁切的问题。局部候选在菜谱库、购物页和滚动后的长详情页三个实际鼠标场景中通过；生产构建含类型检查、格式检查和云端 CI 均通过。[缩放复验证据](codex-evidence/navbar-resize-20261204.json)。上述三场景使用 9db59a8 全包加本地 0021+0022 前端。随后 VM2 安装同一已核验完整云端包，真实鼠标再次确认最大化/恢复不裁切、导航可用，登录、3 条菜谱和已购的 4 eggs 保留；证据包含两个阶段。完整包的独立断网回归另见[成品证据](codex-evidence/ci-7f5ab54-acceptance.json)。

后续直接操作已扩展为真实创建、排餐、四人份购物、编辑保存、双窗口双向同步、关闭主窗口后继续修改，以及关闭全部窗口后重开读回。发现并修复份数框高度和长表单底部保存入口，修复源码 a8a6a52；可见 VM2 使用 9db59a8 完整包加本地构建的 0021 前端，不能冒充新云端成品。[完整直接操作记录](codex-evidence/direct-mouse-editor-20261204.json)。官方总管纯界面限制仍保持下述结论。

补充直接点击复验：按用户要求，Codex 使用 Windows Computer Use 对现有可见 QEMU 测试桌面执行真实鼠标操作，成功收起总管、展开已购、取消鸡蛋勾选、切到菜谱库、放大窗口、打开详情，再切回清单；番茄 400g / 鸡蛋 4 个均保持未购。全程未注入页面 JS 或调用业务动作。[直接鼠标证据](codex-evidence/direct-mouse-ui-20261204.json)。这是现有可见测试环境中的直接操作通过，不代表官方总管 look/act 已修复，也不是新 CI 包的另一轮安装验收。

真实业务动作和系统原有规则审批已跑通；纯界面操作仍被官方系统拒绝。未修改系统策略或伪造批准。[完整脱敏证据](codex-evidence/chief-native-20261204.json)。

## 版本要求与环境

用户澄清：acdev 尽量用最新版，Dopame 尽量用 1.2.3 稳定版，每个大阶段推送。此前把全部 CLI / SDK / runtime 永久冻结在 1.2.3 是理解错误。官方旧下载指针仍为 1.2.3，最新 Git 标签为 v2.0.7；新版原生 CLI 不含 inspect/eval 驱动，诊断时明确保留旧驱动。

新建独立 VM3，未覆盖 VM1/VM2 或正常 Misaka 数据：官方 dopameos-20261203T130147Z-x86_64.qcow2，3366649856 bytes，SHA256 39772d9a336d9455163b37ff21212822952c92af1e6886cf29939b14a52d0fe0。Arch 基础系统，acdes 自报 1.1.1（contract 1），桌面包 0.1.0。生命周期工具 acdev 2.0.7；页面驱动及另装稳定工具链 CLI / SDK / runtime 1.2.3。**未宣称该镜像就是 Dopame 1.2.3 稳定版。**

独立 tester 登录，安装已验收应用候选（入口 SHA256 a7f302027f19c43924122b67d91f1dbda0d9c709f02bbb1b0fd8e4245d44f30a）。安装官方 gnome-keyring，通过官方设置表单把用户已授权的 DeepSeek 服务存入系统加密机密库，选择 deepseek-v4-pro。没有复制其他用户密钥或导出模型配置。

## 真实业务与审批

通过桌面总管自然语言实际执行 search_recipes、create_recipe、plan_recipe、recipe_to_groceries、list_groceries、set_grocery_done，共 9 次调用；另有工具发现/描述步骤，不计为业务调用。

- 菜谱“稳定总管验收-20261204”：先查 0 条，仅创建一次，再查恰好 1 条。recipeId 8edad293-a06e-4fd6-897d-9413a552b719，2 份、番茄 200g / 鸡蛋 2 个、精确两步；独立应用页面已读回，未增加盐。
- 2026-12-09 周三 Dinner 排餐，页面显示 2 servings。
- 初始清单为空，仅缩放加入一次 4 份食材，得到番茄 400g、鸡蛋 4 个；总管把鸡蛋设为已购，独立应用页面读回 checked=true。
- 系统审批器 check 明确报告 policy、audit chains 与 services 正常。9 条 app.operate 审计为 granted、by=rule、rule=33。该原有规则对应用声明的 risky 操作自动审计放行；没有修改规则。**这是实际系统规则审批通过，不能写成人工确认弹窗通过。**

## 尚未解决的纯界面能力

单独要求总管仅用官方 look/act 取消鸡蛋勾选，禁止声明动作和终端/HTTP/数据库/JS。总管发现 Norish 最小化，尝试 restore 时被系统拒绝：only the user may act on w4278190085, whose page cannot be checked。因此停止，未改数据。

系统窗口表给 Norish 全局 w4278190085 一类编号，页面列表仍报 app 内 window 1；页面树只提示在另一进程，不能核验。这是已观察到的跨进程页面映射/检查问题，根本修复尚需对应系统实现支持，不能靠放宽信任或代理冒充。未把 Codex 的页面读回记为总管纯界面通过，也未预认定 +10/+15 加分。

## 旧环境失败原因与保留现场

VM1 的 11 月 22 日镜像不匹配 12 月 2 日发布的 acdev 1.2.3：原桌面包 0.0.7 缺少 backend.program，原生 backend.serve 被拒，也不支持新版 CLI 的 greeter login / dev.relay。1.2.3 本地主机会话另缺 apps.list、inspect.snapshot、backend.appId。历史脱敏证据 [旧主机会话失败](codex-evidence/boss-1.2.3.json) 保留；不能把这次环境失败当应用动作故障。

VM3 真实测试数据与加密配置保留，当前为独立测试现场；VM1 正常 Misaka 会话与数据保留。没有发布 Release。云端成品验收在 VM1 独立账号另行完成，见 [CI 产物复验](codex-evidence/ci-9db59a8-acceptance.json)。
