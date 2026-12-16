# 兼容与验证 / Compatibility

## 4.1.6

2026 年 12 月 16 日，维护者在 Windows 的 Tabby 1.0.238 上实测并确认 4.1.6-beta.6 通过验收。macOS 和 Linux 暂为实验性支持。

本版要求 Tabby 1.0.238 或更高版本。macOS 和 Linux 上的原生快捷键、文件管理器和实际设备仍需实机验证。详见[4.1.6 验证记录](VALIDATION-v4.1.6.md)。

“会话信息 → 查看”会生成截至点击时已收到的输出快照，后续内容继续写入原日志。4.1.6 减少了分段输出和软换行造成的重复处理。即使已出现命令提示符，准备快照仍可能需要等待。用时取决于积压的输出量、磁盘速度和系统查看器。若提示无法打开，请检查系统临时目录是否可写，以及 `.log` 或 `.txt` 文件是否关联了查看器。若等待期间发生重连或切换了录制文件，请重新选择窗口再查看。

[时间戳](TIMESTAMPS.md)总开关默认关闭，每次开启都覆盖所有 SSH 会话。随后可按会话禁用。关闭总开关会清除例外，保留自定义格式。时间戳设置与自动日志开关分别控制。

- Windows 和 Linux 默认使用 `Ctrl+Alt+S` 显示或隐藏会话管理器，macOS 使用 `⌘+⌥+S`。自定义快捷键以 Tabby 设置为准。
- 日志目录支持本机绝对路径和 `~/TabbyLogs`。跨系统同步后，请重新选择无效路径。串口会话使用 `COM3`、`/dev/cu.usbserial` 或 `/dev/ttyUSB0` 等设备名，本地会话支持工作目录。
- 端口检查保留 Windows 排除范围查询。macOS 和 Linux 可分别借助 `lsof` 和 `ss` 补充占用进程信息。工具缺失或权限不足时，仍显示可确认的本地绑定结果。

日志设置保存期间，新连接使用上次保存成功的目录和自动记录选项。已经打开的日志继续写入原文件。会话 ID 及 SSH 用户名区分大小写。如果旧目录映射存在歧义，请在日志设置中重新选择该会话的目录。单会话“关闭自动日志”的优先级高于目录和默认开关。

配置目录优先采用有效的绝对路径 `TABBY_CONFIG_DIRECTORY`。未指定时，日志备用映射文件 `tabby-session-log-manager.json` 使用下表中的目录。插件目录请以 Tabby 实际打开的位置为准。

| 系统 / Platform | 标准映射目录 / Standard mapping folder | 串口示例 / Serial example |
| --- | --- | --- |
| Windows | `%APPDATA%\Tabby` | `COM3` |
| macOS | `~/Library/Application Support/tabby` | `/dev/cu.usbserial` |
| Linux | `$XDG_CONFIG_HOME/tabby` 或 `~/.config/tabby` | `/dev/ttyUSB0` |

标准配置兼容主目录中的旧映射，独立自定义配置目录不读取该旧文件。Windows 支持带盘符的绝对路径和 UNC 路径，macOS 与 Linux 使用以单个 `/` 开头的绝对路径。跨系统复制配置不会转换盘符或设备名。串口需要本机有对应设备及访问权限。

### English

Version 4.1.6 requires Tabby 1.0.238 or later. On December 16, 2026, the maintainer tested and accepted 4.1.6-beta.6 in Tabby 1.0.238 on Windows. Support for macOS and Linux is experimental. Native shortcuts, file managers and physical devices on these systems still need testing. See the [validation notes](VALIDATION-v4.1.6.md).

**Session Info → View** opens a snapshot of output received up to the click. Later output continues to the original file. Version 4.1.6 reduces repeated work on fragmented output and soft wraps. The logger may still be processing earlier output when the shell prompt returns. Opening time depends on the remaining output, disk speed and the system viewer. If the system cannot open the snapshot, check that the temporary directory is writable and a default viewer is set for `.log` or `.txt` files. If the session reconnects or the recording file changes during preparation, select the window again and retry.

[Timestamps](TIMESTAMPS.md) default to off. Each time you enable the master switch, timestamps apply to all SSH sessions. You can then disable them for individual profiles. Turning the switch off clears exceptions and keeps the custom format. Automatic logging has a separate switch.

- Toggle the sidebar with `Ctrl+Alt+S` on Windows and Linux or `⌘+⌥+S` on macOS. Custom Tabby shortcuts take precedence.
- Use a local absolute log path or `~/TabbyLogs`. After syncing settings, reselect any directory that is invalid on the current system. Serial profiles use device names such as `COM3`, `/dev/cu.usbserial` or `/dev/ttyUSB0`. Local profiles support working directories.
- Windows retains excluded port checks. On macOS and Linux, `lsof` and `ss` respectively can identify local port owners. Available bind results remain visible if tools or permissions are missing.

While a save is pending, new connections use the last saved directory and automatic logging preferences. Existing logs stay in their original files. Profile IDs and SSH usernames are case-sensitive. Reselect the directory if a legacy mapping is ambiguous. Disabling automatic logging for a profile overrides its directory and the global default.

An absolute `TABBY_CONFIG_DIRECTORY` overrides the standard mapping folder above. Standard installations retain support for the legacy home mapping. Separate custom directories skip that file. Use Windows drive or UNC paths on Windows, and absolute paths starting with a single `/` on macOS and Linux. Device names and drive letters are not translated when syncing. Serial access requires local hardware and permissions. Locate the plugin root through Tabby.

## 4.1.5 正式版历史 / Previous stable release

目标环境为 Windows 上的 Tabby 1.0.238。插件清单声明的最低版本为 `1.0.238`。其他系统和更新的宿主版本尚未全面验证。主题同步、共享凭据保护与原生编辑器依赖 Tabby 接口。端口检查仅报告所选规则的检查结果，不自动修改系统或隧道。

维护者已在原生 Tabby 中使用并验收 4.1.5-beta.6。4.1.5 的 18 个运行文件与该候选版核对后，只有入口横幅与日志头中的版本文字发生变化。

| 自动化范围 | 主要覆盖内容 |
| --- | --- |
| 33 项核心脚本 | 会话和分组、导入导出、备份、保存失败回滚、日志管理、时间戳与转发诊断 |
| 5 组浏览器套件 | 实际插件组件与模拟宿主，中英文、八套主题、64 组时间戳界面及 176 组布局检查 |
| 9 组 XTerm 5.5.0 解析场景 | 运行中切换、Unicode、清屏、全屏缓冲区、重绘与写入、同步、关闭异常后的恢复 |

XTerm 在 Node 中运行，磁盘异常使用合成日志模拟。OneDrive 占位文件检查覆盖了目录扫描期间不读取正文的行为。完整原生界面自动化、真实 OneDrive 同步、长时间 SSH 负载、反复断线和所有转发组合仍需按实际环境验证。

### 4.1.5 in English

The target for 4.1.5 was Tabby 1.0.238 on Windows. The package declares `1.0.238` as its minimum host version. Other platforms and newer hosts have limited coverage. Theme synchronization, shared credential handling and native editing depend on Tabby APIs. Forwarding checks report results without changing tunnels or system settings.

The maintainer accepted 4.1.5-beta.6 in native Tabby. Across 18 runtime files, 4.1.5 changes only the version labels in the entry banner and log header.

Automated coverage includes 33 core scripts, five browser suites with a simulated host, and nine XTerm 5.5.0 parser scenarios in Node. UI checks cover both languages, eight themes, 64 timestamp combinations and 176 layout combinations. I/O failures and cloud placeholders use test fixtures. Full native UI automation, live OneDrive synchronization, extended SSH workloads, repeated network outages and all forwarding combinations remain outside this coverage.

[4.1.5 验证记录 / Validation](VALIDATION-v4.1.5.md) · [隐私 / Privacy](../PRIVACY.md) · [安装与回退 / Installation and rollback](INSTALL.md)
