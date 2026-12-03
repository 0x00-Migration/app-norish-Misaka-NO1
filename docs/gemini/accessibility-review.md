# 核心页面可访问名称静态审查报告

> 交付路径：`docs/gemini/accessibility-review.md`  
> 审查基线：`upstream/`（Norish `v0.27.0-beta`，提交 `0f147fe5cff3b49b763a602da36fcc0d935387e0`）及既有补丁 [patches/0004-grocery-accessible-controls.patch](../../patches/0004-grocery-accessible-controls.patch)。  
> **状态说明**：  
> - **已确认**：直接从静态源码中确定缺少可访问名称、缺少关联标签、存在重复无区分命名或交互嵌套。  
> - **待实测**：依赖浏览器 / Dopame 运行时无障碍语义树渲染结果的组件（例如 HeroUI v3 `TextField` / `InputGroup` / `Modal.Dialog` 与 React Aria 的隐式关联、自定义组件焦点与状态播报），本文不武断判为不可访问，需在实测语义树中验证。

---

## 1. 已由既有补丁处理（避免重复报告）

以下问题已在 [patches/0004-grocery-accessible-controls.patch](../../patches/0004-grocery-accessible-controls.patch) 中修复，本报告不再列为待修缺陷：

| 文件路径 | 已修复位置 | 修复内容 |
|---|---|---|
| `apps/web/features/groceries/components/list/dnd/sortable-grocery-item.tsx` | 拖拽排序按钮（`<button {...listeners}>`） | 增加 ``aria-label={`${t("dragAisle")}: ${grocery.name ?? ""}`}`` |
| `apps/web/features/groceries/components/list/dnd/sortable-group-item.tsx` | 分组拖拽排序按钮（`<button {...listeners}>`） | 增加 ``aria-label={`${t("dragAisle")}: ${group.displayName ?? ""}`}`` |
| `apps/web/features/groceries/components/list/store-heading.tsx` | 商店/菜谱分组操作菜单按钮（`<Button isIconOnly>`） | 增加 ``aria-label={`${actionsLabel ?? t("storeActions")}: ${name}`}`` |

---

## 2. 已确认的可访问名称问题（按核心验收流程优先级排序）

### 2.1 手动菜谱新建与编辑（流程二：`/recipes/new`、`/recipes/edit/[id]`）

| 编号 | 文件路径与行号 | 组件 / 控件 | 问题类型 | 影响的验收操作 | 建议名称（与已有/新增 i18n 键） | 最小修复方法 |
|---|---|---|---|---|---|---|
| **A11Y-R1** | `upstream/apps/web/features/recipes/components/editor/smart-text-input.tsx` L19–41, L212–222；`upstream/apps/web/features/recipes/recipe-editor-screen.tsx` L200–210, L438–449 | `SmartTextInput` 与 `RecipeEditorScreen`（Description / Notes 文本框） | 无关联 `<label>` 的输入框 | 手动填写菜谱描述或备注 | 复用 `recipes.form.description`、`recipes.form.notes` | 为 `SmartTextInputProps` 增加透传 `aria-label?: string` 与 `aria-labelledby?: string` 并传给内部 `<TextArea>`；在 `RecipeEditorScreen` 将 `<span>` 改为 `<label htmlFor>` 或传 `aria-label={t("description")}` / `aria-label={t("notes")}` |
| **A11Y-R2** | `upstream/apps/web/features/recipes/components/editor/ingredient-input.tsx` L243–250 | `IngredientRow` 中的食材输入框（`SmartTextInput`） | 无关联 `<label>` 的输入框（第 2 行起无 `placeholder`） | 手动输入“番茄”“鸡蛋”及用量 | **需新增 i18n 键**，例如 `recipes.ingredientInput.rowLabel`（如 `"Ingredient {number}"` / `"Ingredient row {number}"`） | 在 `IngredientRow` 为 `SmartTextInput` 传入 ``aria-label={ingredientNumber !== null ? t("rowLabel", { number: ingredientNumber }) : t("headingLabel")}`` |
| **A11Y-R3** | `upstream/apps/web/features/recipes/components/editor/ingredient-input.tsx` L256–264 | `IngredientRow` 的删除图标按钮（`<Button isIconOnly>` + `XMarkIcon`） | 缺少名字的图标按钮（多行时不可区分） | 编辑或删改错填的食材行 | 复用 `common.actions.remove` + 行号/文本（或新增 `recipes.ingredientInput.removeRow`：`"Remove ingredient {number}"`） | 为该 `<Button isIconOnly>` 补充 `aria-label`，如 ``aria-label={`${tCommon("remove")} ${ingredientNumber ?? index + 1}`}`` |
| **A11Y-R4** | `upstream/apps/web/features/recipes/components/editor/step-input.tsx` L400–412 | `StepRow` 中的步骤输入框（`SmartTextInput`） | 无关联 `<label>` 的输入框（仅靠 `placeholder`） | 手动录入烹饪步骤 1、步骤 2 | 复用已有 `recipes.stepInput.stepPlaceholderShort`（`"Step {number}"`） | 直接将 `aria-label={stepPlaceholderShort}` 传给 `SmartTextInput`（需先完成 A11Y-R1 属性透传） |
| **A11Y-R5** | `upstream/apps/web/features/recipes/components/editor/step-input.tsx` L488–492 | `StepRow` 的删除步骤图标按钮（`<Button isIconOnly>` + `XMarkIcon`） | 缺少名字的图标按钮 | 删除多余制作步骤 | 复用 `common.actions.remove` + `stepPlaceholderShort` | 增加 ``aria-label={`${tCommon("remove")}: ${stepPlaceholderShort}`}`` |
| **A11Y-R6** | `upstream/apps/web/features/recipes/components/editor/step-input.tsx` L475–483 | `StepRow` 的步骤配图上传按钮（`<Button isIconOnly>` + `PhotoIcon`） | 缺少名字的图标按钮 | 为步骤添加配图（扩展编辑操作） | **需新增 i18n 键**，如 `recipes.stepInput.addPhoto`（`"Add photo to step {number}"`） | 为 `<Button isIconOnly>` 增加 `aria-label` |
| **A11Y-R7** | `upstream/apps/web/features/recipes/components/editor/step-input.tsx` L441–447 | `StepRow` 步骤附件删除 `<button>`（`XMarkIcon`） | 缺少名字的图标按钮 | 删除步骤附件图片 | 复用 `common.actions.remove` + 附件序号，或新增 `recipes.stepInput.removePhoto` | 增加 ``aria-label={`${tCommon("remove")} ${index + 1}-${imgIndex + 1}`}`` |
| **A11Y-R8** | `upstream/apps/web/features/recipes/components/editor/media-gallery-input.tsx` L109–117, L127–133 | `SortableMediaItem` 的拖拽按钮（`Bars2Icon`）与删除按钮（`XMarkIcon`） | 缺少名字且多图时不可区分的图标按钮 | 菜谱主图排序或删除 | 复用 `common.actions.delete` / `groceries.storeManager.dragAisle` + 序号（或新增 `recipes.gallery` 专用键） | 为拖拽按钮与删除按钮各自补充包含媒体序号的 `aria-label`；同时建议为主图角标（L121 `StarIcon`）补充 `aria-label` 或 `title` 以避免仅靠图标/颜色表达主图 |
| **A11Y-R9** | `upstream/apps/web/components/shared/tag-input.tsx` L296–307 | `TagInput` 内 `<input>` | 无关联 `<label>` 的输入框（有标签后 `placeholder` 变为空） | 在菜谱编辑页添加标签 | **需新增 i18n 键**（如 `common.tagInput.label`: `"Tags"`）或复用 `common.filters.tags` | 为 `<input>` 增加 `aria-label={tFilters("tags")}` |

---

### 2.2 周菜单排餐与生成购物清单（流程三：`/calendar`、`MiniRecipes`、`MiniGroceries`）

| 编号 | 文件路径与行号 | 组件 / 控件 | 问题类型 | 影响的验收操作 | 建议名称（与已有/新增 i18n 键） | 最小修复方法 |
|---|---|---|---|---|---|---|
| **A11Y-C1** | `upstream/apps/web/features/calendar/components/timeline/desktop-day-card.tsx` L76–84；`upstream/apps/web/components/calendar/timeline-day-section.tsx` L70–78 | `DesktopDayCard` 与 `TimelineDaySection`（移动端）右上角 `+` 按钮 | **不能区分的重复按钮**：每一天卡片的 `+` 按钮 `aria-label` 均为相同的 `t("addItem")`（`"Add item"`） | 在日历中找到**周三**卡片并点击 `+` 排入晚餐（总管无法从按钮名区分星期几） | **直接复用已有键** `calendar.panel.addToDay`（`"Add to {day}"`）！ | 在两处引入 `useTranslations("calendar.panel")`，将 `aria-label` 改为 `tPanel("addToDay", { day: `${weekdayFormatter.format(date)}, ${monthFormatter.format(date)} ${date.getDate()}` })`（移动端复用 `dateFormatter.format(date)`） |
| **A11Y-C2** | `upstream/apps/web/components/Panel/consumers/mini-recipes.tsx` L223–231, L242–250 | `MiniRecipesContent` 顶部的搜索框 `<Input>` | 无关联 `<label>` 的输入框（仅依赖 `placeholder`） | 在选菜面板搜索“番茄炒蛋” | **直接复用已有键** `calendar.panel.searchOrAddNote`（`"Search recipes or add a note"`） | 为两处 `<Input>` 补充 `aria-label={t("searchOrAddNote")}` |
| **A11Y-C3** | `upstream/apps/web/components/Panel/consumers/mini-recipes.tsx` L81, L291 | `MiniRecipeItem` 与笔记添加按钮外层的 `<SlotDropdown ariaLabel="...">` | 硬编码英文 `ariaLabel`（`"Choose slot"` / `"Choose slot for note"`） | 非英文界面下选择餐次下拉菜单名称 | **直接复用已有键** `common.slots.chooseSlot`（`"Choose slot"`） | 将硬编码字符串替换为 `tSlots("chooseSlot")`（可不传 `ariaLabel` 以走 `SlotDropdown` 默认翻译键） |
| **A11Y-C4** | `upstream/apps/web/components/Panel/consumers/mini-groceries.tsx` L183–195 | `MiniGroceriesContent` 行内编辑时的 `<Input>` | 无关联 `<label>` 的输入框 | 在“加入购物清单”面板临时修改食材用量 | 复用 `item.ingredientName`（如 `aria-label={item.ingredientName}`） | 为行内 `<Input>` 补充 `aria-label={item.ingredientName}` |
| **A11Y-C5** | `upstream/apps/web/components/calendar/timeline-planned-item.tsx` L53–74 | `TimelinePlannedItem` | 嵌套可交互角色（外层 `<button>` 包裹带有 `dnd-kit` `{...attributes}` 的 `role="button"` `<div>`） | 点击/操作已排入周三晚餐的“番茄炒蛋”条目 | 保持卡片标题/菜谱名 | 将外层点击与拖拽热区分离（参考 `SortableGroceryItem` 做法），避免 `<button>` 内嵌套 `role="button"` |

---

### 2.3 购物清单与面板（流程四：`/groceries`）

| 编号 | 文件路径与行号 | 组件 / 控件 | 问题类型 | 影响的验收操作 | 建议名称（与已有/新增 i18n 键） | 最小修复方法 |
|---|---|---|---|---|---|---|
| **A11Y-G1** | `upstream/apps/web/features/groceries/components/panels/add-grocery-panel.tsx` L132–152；`upstream/apps/web/features/groceries/components/panels/edit-grocery-panel.tsx` L155–170 | `AddGroceryPanel` 与 `EditGroceryPanel` 顶部的购物项名称 `<Input>` | 无关联 `<label>` 的输入框（仅靠 `placeholder`） | 手动新增或编辑购物清单项 | **直接复用已有键** `groceries.panel.addTitle` / `groceries.panel.editTitle`（或 `recipes.form.recipeName` 类命名，如新增 `groceries.panel.itemName`） | 先行最小修复：为两个 `<Input>` 分别添加 `aria-label={t("addTitle")}` 与 `aria-label={t("editTitle")}` |
| **A11Y-G2** | `upstream/apps/web/features/groceries/components/list/grouped-grocery-item.tsx` L224, L251 | `SourceItem` 中的 `RoundCheckbox` 与文本回退 | 硬编码英文回退（`"Grocery item"` / `"Unknown item"`），未走国际化 | 合并同类食材展开子项时朗读无名条目 | **直接复用已有键** `groceries.item.unnamedItem` | 在 `SourceItem` 引入 `useTranslations("groceries.item")` 并替换为 `t("unnamedItem")` |

---

### 2.4 通用导航壳层与抽屉面板（流程一及跨页导航）

| 编号 | 文件路径与行号 | 组件 / 控件 | 问题类型 | 影响的验收操作 | 建议名称（与已有/新增 i18n 键） | 最小修复方法 |
|---|---|---|---|---|---|---|
| **A11Y-N1** | `upstream/apps/web/components/navbar/navbar-user-menu.tsx` L116–124 | `NavbarUserMenu` 在 `trigger === "ellipsis"` 分支下的 `<Button isIconOnly>` | 缺少名字的图标按钮（`avatar` 分支有 `aria-label="Open user menu"`，但 `ellipsis` 分支遗漏） | 当使用省略号触发用户菜单（例如退出登录）时无法识别触发按钮 | 复用 `navbar.userMenu` 或新增 `navbar.userMenu.openMenu`（暂与 L91 对齐） | 为 L116 `<Button isIconOnly>` 补充 `aria-label` |
| **A11Y-N2** | `upstream/apps/web/components/Panel/Panel.tsx` L194, L216, L227；`upstream/apps/web/components/navbar/navbar.tsx` L41, L49；`upstream/apps/web/components/navbar/navbar-user-menu.tsx` L91, L136 | `Panel`（`"Panel"` / `"Close panel"`）、`Navbar`（`"Main navigation"` / `"Go to home"`）、`NavbarUserMenu`（`"Open user menu"` / `"User menu"`） | 非英文环境下存在硬编码英文 `aria-label`（注：在默认英文界面可工作，但破坏多语言一致语义） | 切换语言后总管按对应语言识别抽屉关闭按钮或主导航 | 复用 `common.actions.close`（`Close`）、`common.actions.goHome` 等已有键；其余需新增 i18n 键 | 将硬编码字符串替换为 `useTranslations` 键 |
| **A11Y-L1** | `upstream/apps/web/features/library/components/header/search-input.tsx` L71–97 | 菜谱库首页搜索框 `<Input>` 与清空按钮 `<button>` | 搜索框无 `<Label>` / `aria-label`；清空按钮硬编码 `aria-label="Clear search"` | 登录后在 `/` 菜谱库搜索“番茄炒蛋” | 搜索框可复用 `common.actions.search` 或 `recipes.dashboard.searchRecipesPlaceholder`；清空按钮复用 `common.actions.clear`（或新增 `recipes.dashboard.clearSearch`） | 为 `<Input>` 补充 `aria-label`，将清空按钮 `aria-label` 接入 i18n |

---

## 3. 依赖运行时语义树的待实测项（不预先判错）

以下控件/模式在源码中已通过 HeroUI v3 / React Aria 或自定义封装提供语义标签，其最终在 Dopame OS WebView 无障碍树（`acdev` `inspect` / `getByRole`）中的表现需**待实测**确认：

| 组件 / 文件 | 源码模式 | 需实测验证的内容 |
|---|---|---|
| `EmailPasswordForm`（`features/auth/components/email-password-form.tsx`）、`SignupForm`（`features/auth/components/signup-form.tsx`） | HeroUI `<TextField><Label>…</Label><InputGroup><InputGroup.Input /></InputGroup></TextField>` | React Aria 是否将 `<Label>` 正确关联到 `InputGroup` 内部的 `<input>`，且 `FieldError` 错误提示可被读出 |
| `SignOutConfirmModal`（`components/navbar/sign-out-confirm-modal.tsx`）、`ConfirmModal`（`components/shared/confirm-modal.tsx`） | HeroUI `<Modal.Dialog>` + `<Modal.Header>` | `Modal.Header` 在渲染后是否自动作为 `role="dialog"` 的 `aria-labelledby` 名称；若未自动关联，则需显式在 `Modal.Dialog` 补充 `aria-labelledby` 或 `aria-label` |
| `Panel`（`components/Panel/Panel.tsx` L191–235） | Vaul `<Drawer.Content aria-label={title || "Panel"}>` 内嵌 `<Drawer.Title>` | 所有传入非空 `title` 的面板（如 `MiniRecipes`、`MiniGroceries`、`AddGroceryPanel`、`EditPlannedRecipePanel`）在弹出层打开时，语义树是否正确暴露 `dialog` 角色与动态标题 |
| `RoundCheckbox`（`components/round-checkbox.tsx`）与 `GroceryItem` / `GroupedGroceryItem` | HeroUI `<Checkbox aria-label={grocery.name \|\| t("unnamedItem")} isSelected={...} isIndeterminate={...}>` | 勾选/取消勾选及半选状态下，`role="checkbox"` 的 `checked` / `mixed` 状态及名称（如 `"鸡蛋"`）在双窗口语义树中是否正确更新（注：`.work/accept-sync.mjs` 依赖 `getByRole('checkbox', { name: '番茄', exact: true })`，但需实际跑通验证） |
| `MiniGroceries` 行容器（`mini-groceries.tsx` L157–175） | 外层 `<div role="button">` 内部包含 `<RoundCheckbox>` 与 `<IconActionButton>` | 检查无障碍树中内层复选框与保留按钮是否被外层 `role="button"` 吞并或遮蔽（如被遮蔽，建议将行编辑点击移到中间文本 `<button>` 上，与 `GroceryItem` 保持一致） |
| `MobileNav`（`components/navbar/mobile-nav.tsx`） | 窄屏底部导航使用 `aria-label={label}` 与 `title={label}` | 在小窗口尺寸触发移动端布局时验证图标链接的可访问名称 |

---

## 4. 国际化（i18n）影响范围说明

经核查 [upstream/packages/i18n/src/locales.ts](../../upstream/packages/i18n/src/locales.ts)，上游当前共内置 **18 种语言目录**（位于 `upstream/packages/i18n/src/messages/<locale>/`）：

> `en`, `nl`, `de-formal`, `de-informal`, `fr`, `es`, `ru`, `ko`, `no`, `pl`, `da`, `it`, `pt-BR`, `bg`, `fi`, `uk`, `sv`, `ar`  
> （注：上游 `packages/i18n` 当前**不包含简体中文 `zh` 翻译包**，仅宿主机测试/界面补充组件 `src/locales/zh.js` 与 `src/dopame-window.tsx` 含中文。）

1. **可直接复用既有键（零 i18n 改动，立即可修）**：
   - **A11Y-C1**：`calendar.panel.addToDay`（18 种语言均已存在）
   - **A11Y-C2**：`calendar.panel.searchOrAddNote`
   - **A11Y-C3**：`common.slots.chooseSlot`
   - **A11Y-R1**（名称部分）：`recipes.form.description`、`recipes.form.notes`
   - **A11Y-R4**：`recipes.stepInput.stepPlaceholderShort`
   - **A11Y-G1**（面板标题作标签）：`groceries.panel.addTitle`、`groceries.panel.editTitle`
   - **A11Y-G2**：`groceries.item.unnamedItem`
   - **A11Y-L1**（搜索框）：`recipes.dashboard.searchRecipesPlaceholder`、`common.actions.clear`
2. **需新增翻译键（需同步更新全部 18 种语言的对应 JSON 文件，避免 `pnpm run i18n:check` 失败）**：
   - `recipes.json`：`ingredientInput.rowLabel`、`ingredientInput.removeRow`、`stepInput.addPhoto`、`stepInput.removePhoto`、`gallery.dragMedia` / `gallery.removeMedia`（如不临时拼接 `common.actions.remove`）。
   - `common.json`：`tagInput.label`（如不复用 `common.filters.tags`）、抽屉面板关闭/导航等通用无障碍标签。
