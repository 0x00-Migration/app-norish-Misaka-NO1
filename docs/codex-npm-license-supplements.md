# npm 原许可文本补充（2026-12-04）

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
