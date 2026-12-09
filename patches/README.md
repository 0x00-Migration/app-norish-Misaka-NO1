# 迁移补丁

在固定的 Norish v0.27.0-beta 上应用，源提交为 0f147fe5cff3b49b763a602da36fcc0d935387e0。

- 0001-valkey-unix-socket.patch 允许通过 valkey+unix:///绝对路径 将 ioredis、BullMQ 和实时事件的连接配置指向应用私有套接字。原 TCP 与 TLS 连接行为保留。已有 8 项 URL 测试通过，新增套接字正常与非法地址也已检查。
- 0002-next-standalone.patch 启用 Next.js standalone 文件追踪。上游自定义服务不会自动被此模式追踪，打包时还需保留自定义服务、队列与迁移的依赖和数据文件。
- 0003-tailwind-explicit-sources.patch 显式列出 Web 和共享组件的样式扫描目录，解决构建副本中 Tailwind 自动扫描长期占用 CPU 的问题。原版样式处理恢复到约 0.8 秒，webpack 生产构建和 TypeScript 检查通过。
- 0004-grocery-accessible-controls.patch 为购物项拖动和商店菜单增加可读名称。
- 0005-dopame-window-entry.patch 挂载 Dopame 新窗口入口。
- 0006-dopame-actions-entry.patch 挂载总管动作组件；0007-dopame-actions-dependency.patch 显式声明 superjson。动作实现位于根目录 src/dopame-actions.tsx，由 prepare-upstream 复制。六个动作已通过原生调用验收，见 docs/codex-actions-handoff.md。
- 0008-core-controls-accessibility.patch 为菜谱描述、备注、食材行、步骤行和删除控件、日历日期按钮、选菜搜索、购物面板及菜谱库搜索补齐名称。复用既有翻译；类型检查和目标系统语义操作已通过。
- 0009-bundled-import-services.patch 将 Python 解析客户端和健康检查接到私有 Unix socket，并在每次启动时使用随包 Obscura 的实际回环端口和临时 token；保留管理员启用/禁用选择。
- 0010-primary-image-label.patch 为主图星标提供可读名称，补齐 18 种语言的 primaryImage 翻译键。
- 0011-disable-page-view-transition.patch 根据 Gemini 的 P0 对照证据移除页面模板的 React ViewTransition 包裹，避免目标运行时把伪元素动画应用到 html 导致整页透明。保留内容容器、返回链接和滚动恢复。源码补丁已接入，已通过双窗口双向可见操作验收。
- 0012-recipe-editor-sticky-actions.patch 将菜谱编辑页的 Cancel 与 Create Recipe / Save Changes 操作栏移至表单顶部的粘性工具栏，将 `app-shell.tsx` 与编辑器外层 `overflow-hidden` 改为 `overflow-x-clip`，并将可选的第 6 节（Nutrition）与第 7 节（Provenance）改为按需展开的 `<details>`（编辑已有数据时默认展开），确保按钮与表单底部字段均始终在语义树 600 节点上限之内可被正常定位。
- 0013-bundle-recipe-print-css.patch 将 `recipe-print.css` 合并进 `globals.css` 导入并移除 `recipe-print.tsx` 中的路由级 CSS 导入，避免 Next.js 16 / React 19 客户端跳转到 `/recipes/[id]` 时因 `acde-runtime` 未触发 `<link rel="preload" as="style">` 加载完成事件而导致页面卡在骨架屏 60 秒。

- 0014-panel-fixed-scroll-offset.patch 在打开面板时测量固定定位元素的滚动偏移，仅在检测到运行时偏移时补偿面板及遮罩的位置。解决从长页面滚动进入日历后，购物面板落到屏幕外、点击无法添加食材的问题；标准浏览器测得偏移为零时保留原布局。

运行 node scripts/prepare-upstream.mjs 会准备 .work/upstream 构建副本并按文件名顺序应用补丁。该命令要求目标目录尚不存在，避免覆盖已有构建调试。手工核对与应用补丁可用 git apply --check --ignore-space-change。

已有构建副本使用 node scripts/sync-upstream.mjs：跳过已经应用的补丁，应用新增补丁，遇到冲突则保留修改并停止，然后同步根目录 src 下的 Dopame 组件。Windows build-upstream.ps1 会先调用它，避免已有副本一直构建旧适配代码。依赖变更后仍需更新工作副本的依赖安装。

- 0015-native-action-hook-export.patch 将原生动作逻辑放到共享 React 钩子并声明其依赖。
- 0016-timer-pcm-audio.patch 使用从原音效转换的 PCM WAV，修复目标系统的 MP3 解码错误。
- 0017-explicit-bundled-ffmpeg.patch 显式使用随包 FFmpeg，避免依赖目标系统的 which。
- 0018-native-provider-test-isolation.patch 更新账号按钮的测试名称，并隔离新桥接组件的单元测试依赖。
- 0019-navbar-fixed-scroll-offset.patch 为导航和移动菜单背景补偿目标运行时的固定定位滚动偏移；普通浏览器的探针偏移为零。
- 0020-native-dark-accent-text.patch 在原生深色界面使用既有 accent-text 变量，提高绿色文字的可读性。
- 0021-editor-servings-and-footer-actions.patch 为菜谱份数字段设置明确高度与字号，并在长表单末尾复用创建/保存控件；修复真实点击验收发现的份数显示被压缩及原生环境 sticky 保存栏不可见的问题。既有表单回归分别覆盖顶部和底部入口，未修改保存业务逻辑。
- 0022-navbar-inset-centering.patch 将桌面导航栏改为左右边界和自动外边距居中，去掉百分比平移，针对原生窗口最大化/恢复后横向位置未更新的问题；保留滚动偏移补偿、最大宽度和自动隐藏动画。
- 0023-production-heif-external.patch 将 HEIF 转换模块保留为生产外部依赖，由打包脚本带入实际依赖，避免打包后图片转换缺模块；实际 HEIC 对照记录见交付清单。
- 0024-native-auth-navigation.patch 接入 `src/native-auth-navigation.ts`，在原生注册、登录和退出时先刷新会话再进行页面内导航，规避整页重载的空白触发路径。16 次冷启动、账号隔离和两轮核心回归见 `docs/codex-auth-navigation-fix.md`；不宣称修复系统底层加载器。
- 0025-native-login-origin.patch 在原生运行期允许 `http://acde.local` 的代理转发与认证请求来源，确保原生登录/注册请求与回跳识别通过。
- 0026-browser-compat-and-e2e.patch 通过 `NativeRuntimeProvider` 按运行时（`http://acde.local` vs 标准浏览器）区分 `<ViewTransition>` 与菜谱编辑页折叠区的默认展开状态，为编辑器双操作栏补充 `recipe-editor-header-actions` / `recipe-editor-footer-actions` 区域标识并同步修复 Playwright E2E 定位与 `page-renderers.e2e.ts` 的 `submitMutation` 超时参数。
- 0027-url-import-resilience.patch 为 HTML 菜谱导入中的可选内嵌视频解析（`parseVideos` / `yt-dlp` / `ffmpeg`）增加 `AsyncLocalStorage` 限时预算（20s）与进程超时上限，避免大图完成后因慢速视频下载阻塞配方保存；并将 WAF `406` 纳入解析拒绝状态集以便触发渲染器回退与前端错误提示。
