# 核心页面可访问名称复审

> 后续更新：最终包fbb8445已加入样式恢复和19项原许可补充，并通过完整包独立断网回归与三次新窗探针，仍有6项许可文本来源/范围缺口。当前结论见[最新状态](../codex-build-status.md)。本报告中7f5ab54的30图、在线导入、偶发失败与25项旧库存保留历史身份，不作为新包重复实测。

2026-12-04，Codex 直接接手原 Gemini 工作；没有启动 Gemini。

基线为固定上游加已提交迁移补丁至0022，不再直接拿未打补丁upstream宣称缺陷仍存在。静态核对 .work/upstream 与patches/0004、0008；运行证据以完整包核心、动作与本轮UI报告区分。

| 原问题 | 当前实现与结论 |
|---|---|
| R1 描述/备注无标签 | SmartTextInput透传aria-label/labelledby，编辑页使用既有form翻译；已修 |
| R2–R3 食材输入及删除行 | Ingredients: N及Remove: Ingredients: N，行号区分；已修 |
| R4–R7 步骤输入/删除/照片 | 使用stepPlaceholderShort、photo、remove的既有翻译及序号；已修 |
| R8 图库拖动/删除/主图 | dragToReorder、remove+序号，主图role=img带primaryImage；已修 |
| R9 标签输入 | common.filters.tags作为名称；已修 |
| C1 每日Add按钮不可区分 | addToDay包含日期，桌面和窄屏均补；已修 |
| C2 选菜搜索框 | searchOrAddNote作名称；已修 |
| C3 餐次硬编码覆盖 | mini-recipes不再传英文ariaLabel，SlotDropdown回退翻译chooseSlot；已修 |
| G1 新增/编辑购物项输入 | addTitle/editTitle作为名称；已修 |
| G2 无名食材、购物勾选 | unnamedItem回退及真实食材名；核心两窗checked变化已实测 |
| N1 省略号用户菜单入口 | 两入口都使用user.name或email；原生测试以Offline Acceptance定位 |
| L1 库搜索/清空 | searchPlaceholder与common.actions.clear；已修 |
| N2 部分通用英文名称 | Main navigation、Go to home、User menu、Close panel仍有英文硬编码；英文核心可定位，多语言一致性仍可改进 |

注册Email/Password/确认密码、菜谱名称/份数/食材/步骤、日期/餐次、购物勾选均已由语义定位完成实际核心流程，不再列“全部待实测”。Panel的Add to Groceries对话框及Close panel在UI运行器中按名称定位，具体新包30场景结果在本轮报告中记录。并未验证所有附件交互、所有确认框和所有18种语言的键盘/读屏体验，不能扩大为全量无障碍认证。

0021新增相同名称的顶部/底部保存入口，语义测试需先限定form并选择明确入口；已有保存载荷回归分别覆盖顶部与底部。按钮名称相同反映同一操作，不把两个入口误当两次保存。0022不修改控件语义。

上游18种语言没有中文包。现有修复复用既有翻译和序号，没有为了英文临时添加孤立翻译键。Dopame官方总管跨进程页面核验失败仍单独记录，不能由页面有aria-label推出总管纯UI已通过。
