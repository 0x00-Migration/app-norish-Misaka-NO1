# 生产依赖与许可修补阶段（2026-12-05）

生产安装排除仅由 peer 引入的构建集成，保留 optional 原生库。三个自有 AGPL 适配器分别实现 React 客户端/服务端导入边界及 libheif-js + sharp 图片转换；版本带 `-dopame.1`，不冒充原 npm 包的许可证。Next 将转换器作为服务器外部依赖，最终完整构建仍需验证这条路径。

libvips 的许可补充来自精确发布者构建源码、28 个组件原始源码档案和 4 个构建补丁，来源及 SHA256 见 [来源清单](../third_party/sharp-libvips-sources.json)。原始文本保留字节，不以构建脚本的 Apache 许可证替代库的 LGPL 或组件条款。

在 VM1 专用 UID1003 的可丢弃候选中重新执行干净生产安装后，实际 277 个 Node 包和 46 个 Python 包均有许可文本，无缺声明项：[清单摘要](codex-evidence/production-adapters/licenses-summary.json)。该候选沿用 fbb8445 前端，不能当作新完整成品已经验收。

真实 HEIC 夹具转换 PNG/JPEG 均为 1280×854；PNG 与原包装器像素一致，JPEG 解码平均绝对误差为 1.8814。重复转换三次、四种非法输入及四种 React 条件导出均通过：[实际结果](codex-evidence/production-adapters/runtime.json)。夹具仅用于测试，未随应用分发。全套 15 项适配回归通过；最初沙箱限制 localhost 造成 EACCES，允许测试回环连接后通过，未改变断言。

跨日验收发现日期输入事件未更新 React 状态，导致厨房预备计划仍使用当天日期。自有组件增加 `onInput` 同步，验收脚本额外检查第二个日期，规划用例由五项变为六项。此修复尚待新完整生产前端验证，不将旧候选的失败写成通过。

95afbd3 已完成新完整构建、安装及核心/窗口/六规划验收，实际库存277个Node、46个Python无许可全文缺项，415项摘要核对通过。[最终结果](codex-build-status.md)。真实总管六种声明动作、8次业务调用及系统规则批准也通过；纯 UI 与人工确认仍有边界，旧认证空文档根因未证明，不能宣布所有要求和加分全部完成。
