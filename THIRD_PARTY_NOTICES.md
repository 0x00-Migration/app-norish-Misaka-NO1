# 第三方软件与许可

最终包实际补入19项精确版本的发布者原许可/署名，378个Node和46个Python包的清单已在安装后复核：409项记录摘要一致，92份Python许可路径存在。原25项中仍有6项全文来源或许可范围未确认，逐项保留；不宣称许可全文齐全或法律审查通过。[来源与缺口](docs/codex-npm-license-supplements.md)、[实际包核对](docs/codex-evidence/ci-fbb8445/licenses.json)。

本项目将 Norish v0.27.0-beta（提交 0f147fe5cff3b49b763a602da36fcc0d935387e0）移植到 Dopame OS。原项目由 Norish contributors 开发，采用 AGPL-3.0，完整条款保留在根目录 LICENSE；上游固定为只读子模块，对其修改保存在 patches/。原项目地址：https://github.com/norish-recipes/norish 。

构建脚本 `scripts/prepare-notices.mjs` 根据最终运行目录生成 `runtime/notices/dependencies.json`，记录实际分发的 378 个 Node 包、46 个 Python 包、声明许可、许可文件路径及 SHA256。包内各依赖保留原 LICENSE/NOTICE；本清单记录发行物证据，不替代原条款。`scripts/finalize-linux-runtime.mjs` 仅在构建封装阶段将 `postgres`、`initdb`、`valkey-server`、`python3.15`、`obscura`、`obscura-worker` 原生二进制重命名为同目录 `<bin>.bin` 并附 POSIX sh `nix-ld` 兼容启动包装，未改动上游二进制内容与许可证。

| 组件 | 随包声明与文本 |
| --- | --- |
| PostgreSQL 17.12 | runtime/postgres/COPYRIGHT，PostgreSQL License；MIT 封装许可 LICENSE-embedded-postgres.md；发行包声明使用的 Apache-2.0 全文亦随包 |
| Valkey 9.2.1 | runtime/valkey/share/LICENSE，BSD-3-Clause |
| Ubuntu OpenSSL 3.0.2 兼容库 | runtime/valkey/share/OpenSSL-COPYRIGHT 及 LICENSE-Apache-2.0.txt |
| CPython 3.15.0 与锁定 Python 依赖 | runtime/python/lib/python3.15/LICENSE.txt，逐包许可证及生成清单 |
| Obscura 0.2.7-norish.1 | runtime/obscura/LICENSE，Apache-2.0 |
| FFmpeg 7.0.2-static | runtime/media/LICENSE-GPL-3.0.txt、README-ffmpeg.txt 和 metadata.json，包含发行来源与 SHA256 |

PostgreSQL 发行物附带的共享库已通过导出版本符号或 ELF 内版本字符串核对：OpenSSL 1.1.1、ICU 60.2、libxml2 2.9.4、libxslt 1.1.29、zlib 1.2.11、xz/liblzma 5.2.2、OSSP uuid 1.6.2。对应版权原文及来源存于 third_party/licenses/、third_party/native-licenses.json，构建时校验并复制到 runtime/notices/native/。Python 发行物遗漏的 jstyleson 0.0.2 MIT 原文也从发布者项目补齐。

计时器 WAV 由固定上游 timer-done.mp3 转换，保留原项目许可，转换指令与摘要见 src/assets/README.md。构建导出仅包含明确配置的运行目录，不分发下载缓存、测试账号数据、失败日志或构建工具缓存。

2026-12-04补充核对：最新7f5ab54完整包中记录的386项摘要一致，92份Python许可路径存在。25个Node发行包自身顶层没有匹配LICENSE/NOTICE文本，不能据声明字段认定全文已齐备；精确包名与版本见[服务与许可复核](docs/gemini/service-inventory.md)。此为本轮识别的分发清单缺口，未伪造或用通用模板补齐署名。
