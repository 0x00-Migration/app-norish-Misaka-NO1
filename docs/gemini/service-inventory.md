# 实际随包服务与许可复核

> 后续更新：最终包fbb8445已加入样式恢复和19项原许可补充，并通过完整包独立断网回归与三次新窗探针，仍有6项许可文本来源/范围缺口。当前结论见[最新状态](../codex-build-status.md)。本报告中7f5ab54的30图、在线导入、偶发失败与25项旧库存保留历史身份，不作为新包重复实测。

2026-12-04，Codex 直接接手原 Gemini 工作；没有启动 Gemini。

对象为7f5ab54实际完整包；旧“Python/Obscura未随包”和“PostgreSQL版权CI缺口”不再适用。构建来源与固定校验值在 scripts/prepare-services.mjs、prepare-import-services.mjs、prepare-media.mjs，许可汇总生成于prepare-notices.mjs。[本轮已安装许可审计](evidence/licenses-7f5ab54.json)。

| 组件 | 版本 | 程序/许可位置（安装包backend/runtime/下） |
|---|---|---|
| Norish | v0.27.0-beta / 0f147fe5… | norish/，包根LICENSE及notices/LICENSE-Norish |
| PostgreSQL与embedded-postgres封装 | 17.12 / 17.12.0-beta.19 | postgres/bin/，postgres/COPYRIGHT、LICENSE-embedded-postgres.md |
| Valkey | 9.2.1 | valkey/bin/，valkey/share/LICENSE |
| Ubuntu OpenSSL兼容库 | 3.0.2-0ubuntu1.30 | valkey/lib/，valkey/share/OpenSSL-COPYRIGHT及Apache全文 |
| CPython与parser-api锁定依赖 | 3.15.0 / upstream uv.lock | python/、norish/apps/parser-api/；python/lib/python3.15/LICENSE.txt及逐包license |
| Obscura | 0.2.7-norish.1 | obscura/；LICENSE，Apache-2.0 |
| FFmpeg | 7.0.2-static | media/bin/ffmpeg；media/LICENSE-GPL-3.0.txt、metadata.json |

官方发行来源和SHA在构建脚本及实际import-services.json/media/metadata.json中固定，不凭组件名猜许可。PostgreSQL附带OpenSSL1.1.1、ICU60.2、libxml2 2.9.4、libxslt1.1.29、zlib1.2.11、liblzma5.2.2、OSSP uuid1.6.2的识别证据、发布者来源和许可原文在 third_party/native-licenses.json 与notices/native/。

本次核验378个Node、46个Python依赖，386个记录摘要一致，92份Python许可路径存在；后者仅核对文件存在，不冒充已验证原文摘要。8个nativeComponents记录亦核对。

## 仍需明确的分发清单缺口

25个Node包在自身顶层没有LICENSE/NOTICE匹配文件，虽有声明许可，不能写成“全部依赖均自带许可全文”。具体名单如下，应按对应发布版本核对上游或已随包父发行物的许可覆盖，不能复制一个通用MIT模板替代署名：

- @ai-sdk/provider-utils@5.0.88
- @drizzle-team/brocli@0.10.2
- @esbuild/linux-x64@0.18.20
- @esbuild/linux-x64@0.25.12
- @esbuild/linux-x64@0.28.2
- @img/sharp-libvips-linux-x64@1.3.5
- @msgpackr-extract/msgpackr-extract-linux-x64@3.0.7
- @napi-rs/canvas-linux-x64-gnu@1.2.1
- @next/env@16.4.6
- @next/swc-linux-x64-gnu@16.4.6
- @rolldown/binding-linux-x64-gnu@1.3.4
- @rollup/rollup-linux-x64-gnu@4.6.1
- babel-plugin-react-compiler@1.0.0
- boolbase@1.0.0
- client-only@0.0.1
- drizzle-kit@0.31.11
- drizzle-orm@0.45.4
- drizzle-zod@0.8.3
- heic-convert@2.1.0
- heic-decode@2.1.0
- isarray@1.0.0
- pg-types@2.2.0
- pgpass@1.0.5
- saxes@6.0.0
- server-only@0.0.1

本轮没有删除缺少文本的功能依赖，也没有将清单文件一致性写成法律审查通过。根THIRD_PARTY_NOTICES.md与生成清单保留原始声明。

## 通信与数据

PostgreSQL listen_addresses为空，只走私有.s.PGSQL.5432；Valkey --port 0，只走v.sock；HTTP/WS通过运行时80.sock。Python parser使用p.sock；Obscura使用后端分配的回环端口，故“所有服务零TCP”不准确，数据库/缓存不对外监听。

数据为活动ACDE_APP_DATA的postgres、valkey、uploads、master-key；NixOS探测到tmpfs时使用已挂载的持久app-data目录。密钥600、首次独占创建，不随程序分发。共享选主锁与socket在应用持久IPC目录，窗口代理沿用同一后端。不要读取用户master-key或系统模型机密库来完成审计。6个动态ELF经nix-ld包装，原二进制保留为.bin，许可证未改变。
