# 4.1.6 验证记录 / Validation

## 正式版 / Stable build

2026-12-16。维护者在 Windows 的 Tabby 1.0.238 中实测并确认 **4.1.6-beta.6** 通过验收。正式版以[该次提交](https://github.com/bingbing-QQ/tabby-session-manager/commit/f7604a2d3e37e68fa31553fcb6a9aa519de2836b)为基础。源码重建的 TGZ 与验收包相同，安装目录的 40 个文件逐项一致。正式版 19 个运行文件中 17 个与验收版完全相同，另外两个只更改入口横幅及日志头中的版本号。

Windows 本地重新执行了验收版的 37 组核心测试、离线安装卸载、5 组 Edge 模拟宿主界面和 10 组 Tabby 内置 XTerm 解析测试。安装版另完成 24 轮压力回归，逐行比对 373,200 行合成输出、56 份查看副本和 24 份原日志。持续输出时在第 9,200 行查看，快照止于该行，原日志完整记录至第 20,000 行。

另见 [beta.6 的跨平台自动化记录](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49809084004)和[正式版本工作流](https://github.com/bingbing-QQ/tabby-session-manager/actions)。验收包的 SHA-256 为 `6c3217afead1c8c4897b5f4e6128008e217f244b64338ba5d81bd80942045003`。正式安装包请以[发行附件校验清单](https://github.com/bingbing-QQ/tabby-session-manager/releases/download/v4.1.6/SHA256SUMS.txt)为准。

The maintainer accepted 4.1.6-beta.6 in native Tabby 1.0.238 on Windows. The stable runtime differs only in two version labels. In a separate Windows regression run, 24 workloads covered 373,200 synthetic lines and 56 snapshots. Automated browser tests use a simulated host. Native macOS and Linux support remains experimental.

## 4.1.6-beta.6

2026-12-16，Windows，Node.js 24.22.1。以 776 批、每批 20 行的合成输出模拟命令停止后立即查看，最后写入 Windows 风格提示符。比较的是从点击到测试查看器读完副本并返回的时间。旧版两项超过测试观察上限时仍在处理，未测得其最终用时。

| 15,520 行回放 | beta.5 | beta.6 |
| --- | --- | --- |
| 每批在行中和 CR、LF 之间切分，连续发送 | 11.01 秒时仍在准备 | 两次为 1.59 秒、1.37 秒 |
| 目标间隔 20 毫秒，49 列，分片、软换行、颜色、光标控制、命令注记及时间戳 | 13.06 秒时仍在准备 | 65 毫秒 |

17 轮回放共核对 263,840 行，快照、原文件、提示符和时间戳均符合预期。另在 6 组持续写入用例中比对 14 份快照，通过点击边界及旧副本不变性检查。Edge 模拟宿主 5/5，本机 Tabby 内置 XTerm 5.5.0 解析场景 10/10。新增的分片场景还限制缓冲区读取行数，避免性能退化。程序负载、帧数和磁盘速度会影响实际耗时。

The Windows check used Tabby's bundled XTerm parser and isolated disk files. All 17 post-output replays and 6 active logging workloads passed. Input and the system viewer were simulated. These timings exclude the external editor's launch time. The maintainer's subsequent native Windows acceptance is recorded above.

## 4.1.6-beta.5

2026-12-16，Windows，Node.js 24.22.1。核心测试 37/37，Edge 模拟宿主界面 5/5，本机 Tabby 内置 XTerm 5.5.0 解析场景 9/9。覆盖时间戳总开关及单会话例外、开关切换、中文和英文、八套主题、目录与列表布局、三个查看入口、停止、恢复、重连、文件切换、局部滚动和写入失败恢复。

使用合成 SSH 输出和本机磁盘，以测试函数代替系统查看器读取独立副本。在 beta.4 上，突发输出和分片持续输出都曾触发 5 秒超时。在 beta.5 上，6 组压力测试及 14 个快照比对均通过。另有用例将队列延迟超过 5 秒，确认仍能打开。真实同步失败时没有打开旧副本。

| 场景 | 点击时行数 | 最终行数 | 时间戳关 | 时间戳开 |
| --- | ---: | ---: | ---: | ---: |
| 突发输出 | 6,880 | 6,904 | 204 ms | 212 ms |
| 持续输出，每批 20 行 | 9,200 | 20,000 | 66 ms | 48 ms |
| 每批拆成 4 次输出 | 9,200 | 20,000 | 37 ms | 55 ms |

耗时为单次测量，包含副本读取和校验，不含系统编辑器的启动时间。每份快照均止于点击时已接收的完整测试行，后续输出没有改变旧副本。最终文件逐行核对通过。复杂重绘、磁盘速度和队列长度都会影响等待时间。

Windows automated checks passed for 37 core suites, 5 simulated-host UI suites and 9 XTerm scenarios. All 14 snapshots across 6 synthetic workloads matched the output at the time of each click. The viewer was simulated. Native Tabby, live SSH, the system file viewer, macOS and Linux still need separate validation for this build.

## 4.1.6-beta.4

2026-12-16。总开关改为默认关闭，每次打开时所有会话启用，允许逐会话调整。回归范围包含新建和临时会话、重复切换、半行、格式保留、保存失败、重连、备份恢复及中英文主题。旧版实机验收不沿用到本版。

The beta.4 master switch defaults to off and enables all SSH sessions on each activation. Test coverage includes profile exceptions, switching during recording, persistence failures and restoration. Earlier native acceptance applies only to the earlier build.

## 历史记录 / Previous build

2026-12-15，目标宿主 Tabby 1.0.238。维护者在 Windows 原生 Tabby 中试用了 4.1.6-beta.3，反馈未发现问题。macOS 和 Linux 暂为实验性支持。

### beta.3 与已废弃的旧封包

验收包对应[提交 e26e395](https://github.com/bingbing-QQ/tabby-session-manager/commit/e26e395100f1960b87694d0a48fbd693832dfce9)。本机安装的 39 个包文件与该 TGZ 一致。封装 4.1.6 时逐项比对了 19 个运行文件。17 个完全相同，`dist/index.js` 仅修改入口版本，`dist/logging-core.js` 仅修改日志头版本。既有快捷键、日志行为和主题保持不变。

下表记录 [GitHub Actions 第 19 次运行](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49565353021) 对 **4.1.6-beta.3** 的检查。各平台均通过架构核对、源码重建和离线安装卸载。

| 系统 / Platform | 核心脚本 / Core | 模拟界面 / Simulated UI | XTerm 5.5.0 |
| --- | --- | --- | --- |
| [Windows x64](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49565353021/job/152615925097) | 36/36 | 5/5 | 9/9 |
| [Ubuntu x64](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49565353021/job/152615925033) | 36/36 | 5/5 | 9/9 |
| [macOS 26 Intel](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49565353021/job/152615924457) | 36/36 | 5/5 | 9/9 |
| [macOS 15 Apple Silicon](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49565353021/job/152615925007) | 36/36 | 5/5 | 9/9 |

四台测试机与本机生成的验收包 SHA-256 均为 `34e475360b2ea6febeefe62e6b62f3c7f549ac0684e29eeea78e0886e9ca13c1`。该值只适用于 beta.3。正式版本请核对对应发行附件中的 SHA256SUMS.txt。

## 验证边界

专项回归涵盖 SSH 会话目录隔离、日志设置保存失败、时间戳切换、部分写入回滚、批量连接确认、旧串口配置和本地路径。浏览器测试使用模拟宿主，包含中英文、八套主题、128 组日志布局和 48 组临界宽度检查。自动化未覆盖实际 SSH 网络、物理串口、云盘同步或所有系统快捷键冲突。其他 Linux 发行版、原生 macOS 和 Linux 桌面操作仍需实机验证。

### Historical beta.3 checks

The four CI jobs above tested beta.3. Their archives matched that local candidate byte for byte. The preliminary build from beta.3 was superseded by the release based on beta.6. Use the release checksums for the stable package.

Automated checks cover isolated installation and removal, profile and log isolation, failed saves, timestamps, serial profile migration, batch confirmation, both languages and eight themes. Browser tests use a simulated host. Native macOS and Linux support remains experimental. Live SSH, physical serial devices and cloud storage require separate testing.

[安装与回退 / Installation](INSTALL.md) · [兼容说明 / Compatibility](COMPATIBILITY.md) · [隐私 / Privacy](../PRIVACY.md)
