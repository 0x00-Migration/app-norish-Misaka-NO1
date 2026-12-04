# 最新完整包体积复核

> 后续更新：最终包fbb8445已加入样式恢复和19项原许可补充，并通过完整包独立断网回归与三次新窗探针，仍有6项许可文本来源/范围缺口。当前结论见[最新状态](../codex-build-status.md)。本报告中7f5ab54的30图、在线导入、偶发失败与25项旧库存保留历史身份，不作为新包重复实测。

2026-12-04，Codex 直接接手原 Gemini 工作；没有启动 Gemini。

对象为实际安装的7f5ab54云端包，前端qreIfYKcl_PTYfwhcjto9。[完整测量](evidence/package-size-7f5ab54.json)。旧983MB/只统计三服务的结论不再适用。

压缩包529075712 bytes；runtime逻辑文件大小1588573989 bytes（1514.98 MiB），57122个实体文件，跳过1157个符号链接。lstat统计，不跟随软链/junction，不代表磁盘实际占用，不包含用户数据库。工具已补齐实际backend.files的Python、Obscura、media、notices及导入元数据。

| 目录 | MiB |
|---|---:|
| runtime/norish | 753.18 |
| runtime/python | 299.09 |
| runtime/obscura | 156.28 |
| runtime/postgres | 118.26 |
| runtime/valkey | 111.71 |
| runtime/media | 76.16 |
| runtime/notices | 0.29 |
| runtime/import-services.json | 0.00 |
| runtime/target.json | 0.00 |

## 精简候选（本轮只报告，没有删除）

| 候选 | 实测规模 | 判断与删除前验证 |
|---|---:|---|
| node依赖source map | 158.52 MiB | 先确认错误堆栈和运行时无显式读取，再完整回归 |
| PostgreSQL别名实体副本 | 62.27 MiB，14项 | Linux改相对软链须核对SONAME、initdb及冷启动；Windows不直接删除 |
| Valkey非server工具 | 83.88 MiB | AOF/RDB修复及恢复可能需要check工具，须先实测异常恢复；不盲删 |
| 类型声明 | 40.44 MiB | 只审查d.ts，不能把运行时加载的workspace .ts一起删除 |
| 开发工具/编译器 | @next/swc约96.24MiB、typescript约23.22MiB等 | Bun工作区依赖含动态导入，需逐包运行期追踪，不能据包名认定可删 |
| 测试资料 | 3.54 MiB | 保留许可证、迁移数据、BullMQ Lua和实际运行资源 |

未发现旧报告中的runtime/postgres-package被本次backend.files额外打包。保留Next构建产物、字体、上传处理原生扩展、解析器和共享库；不能用删除原版功能换小包。任何精简需要新的构建、归档身份和独立安装回归，本轮不改变已验收包。

复跑：node docs/gemini/report-package-size.mjs --json --top 15 --root <安装包>/backend。脚本只读，使用Node内置模块。
