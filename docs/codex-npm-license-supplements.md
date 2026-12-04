# npm 原许可文本补充（2026-12-04）

> 2026-12-05：实际完整成品源码95afbd3，CI47413603795成功；ZIP/tar校验并在VM1/VM3安装。断网核心四流程、12动作、六规划例、音频、三新窗通过；30场景加窄屏日期共31图已核查。277个Node与46个Python依赖无许可全文缺项，415记录摘要及92份Python许可路径通过。真实总管六种声明动作、8次业务调用及系统原有rule33批准通过；纯UI跨进程读取仍失败，人工确认未验证，旧认证空文档根因未证明，未宣称所有要求或加分全部通过。没有启动Gemini。 [最新证据](codex-build-status.md)。以下历史阶段保留各自对象与范围。

> 2026-12-05 进展：源码阶段 30b7136 与构建修复 0075507 已推送。0075507 的 CI 47382394862 已上传完整制品15865212158，正在下载核验与安装，不能预称已验收。干净生产候选277 Node/46 Python依赖均有许可全文，真实HEIC对照通过，跨日日期输入修复待新包六用例验证。官方ces.8配套策略经用户明确许可已安装，system-agent check通过；新隔离账号模型服务已加密保存并选择deepseek-v4-pro。真实总管两轮纯UI仍失败：最小化restore拒绝；由测试者恢复聚焦后look/look_app仍仅给跨进程占位，无可访问元素。没有更改规则绕过。VM1临时候选/缓存已在保留证据后清理，空余2.9GB，正常Misaka106685/106687保留。03:54:50续办automation norish保持有效。完整进度见repo .work/current-continuation.md及docs/codex-production-adapters.md。 旧阶段结果及原策略描述按其历史范围保留。

最终包实际补入19项精确版本的发布者原许可/署名，378个Node和46个Python包的清单已在安装后复核：409项记录摘要一致，92份Python许可路径存在。原25项中仍有6项全文来源或许可范围未确认，逐项保留；不宣称许可全文齐全或法律审查通过。[来源与缺口](codex-npm-license-supplements.md)、[实际包核对](codex-evidence/ci-fbb8445/licenses.json)。

对实际云端7f5ab54包中顶层未匹配许可文本的25个依赖，查询npm精确版本元数据和对应发布者提交/标签。新构建清单 `third_party/npm-license-supplements.json` 已为19项保存原文本、署名、来源与SHA256：16项来自发布者对应版本源码（含按源码package.json验证的brocli、drizzle-zod与boolbase），3项直接来自SHA512校验过的原npm包README许可章节（isarray、pgpass、pg-types）。没有拿通用MIT模板补署名。

`scripts/prepare-notices.mjs` 仅对精确包名、版本、声明许可均匹配且原顶层无许可文件的条目应用补充，先校验源文本SHA256，再复制到 `runtime/notices/npm/` 并纳入实际库存。Apache声明同时引用随包完整Apache2正文。来源与原声明冲突时不冒充已解决，未匹配的新版本仍在生成库存中明确列出。

boolbase最初发布提交没有独立LICENSE，HEAD已是2.0.0；进一步查到首次加入LICENSE的提交be0bcd8a，当时package.json仍为1.0.0且声明ISC，才据此补入原文。

以下6项保持未解决：

- sharp-libvips平台包1.3.5声明LGPL-3.0-or-later，而构建项目根LICENSE是Apache2；该根文本不能代替二进制内各库的许可和署名。
- drizzle-kit0.31.11声明MIT，但对应发布源码根LICENSE为Apache2，组件范围有冲突。
- heic-convert/heic-decode2.1.0的原发行或对应提交没有找到原许可全文；较新版本的文本不冒充旧版证据。
- client-only/server-only0.0.1原发行声明MIT并指向React站点，但发行物没有原许可全文，尚未确认精确源码归属。

当前已验收包7f5ab54不因源码新增这些文本自动改变身份。必须重新构建、验证实际输出并记录新归档摘要；不能宣称旧包已包含补充，也不将文件核对写成法律审查通过。
