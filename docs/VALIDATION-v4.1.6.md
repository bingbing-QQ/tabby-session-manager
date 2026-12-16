# 4.1.6 验证记录 / Validation

## 4.1.6-beta.4

2026-12-16。总开关改为默认关闭，每次打开时所有会话启用，允许逐会话调整。回归范围包含新建和临时会话、重复切换、半行、格式保留、保存失败、重连、备份恢复及中英文主题。旧版实机验收不沿用到本版。

The beta.4 master switch defaults to off and enables all SSH sessions on each activation. Test coverage includes profile exceptions, switching during recording, persistence failures and restoration. Earlier native acceptance applies only to the earlier build.

## 历史记录 / Previous build

2026-12-15，目标宿主 Tabby 1.0.238。维护者在 Windows 原生 Tabby 中试用了 4.1.6-beta.3，反馈未发现问题。macOS 和 Linux 暂为实验性支持。

## 验收版本和正式构建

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

## English

The maintainer tested 4.1.6-beta.3 in native Tabby on Windows and reported no issues. The four CI jobs above tested that candidate. Their archives matched the local candidate byte for byte. The 4.1.6 build retained 17 identical runtime files and changed only the version labels in the other two. Use the release checksums for the stable package.

Automated checks cover isolated installation and removal, profile and log isolation, failed saves, timestamps, serial profile migration, batch confirmation, both languages and eight themes. Browser tests use a simulated host. Native macOS and Linux support remains experimental. Live SSH, physical serial devices and cloud storage require separate testing.

[安装与回退 / Installation](INSTALL.md) · [兼容说明 / Compatibility](COMPATIBILITY.md) · [隐私 / Privacy](../PRIVACY.md)
