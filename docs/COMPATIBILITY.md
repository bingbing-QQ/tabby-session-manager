# 兼容与验证 / Compatibility

## 4.1.5

目标环境为 Windows 上的 Tabby 1.0.238。插件清单声明的最低版本为 `1.0.238`。其他系统和更新的宿主版本尚未全面验证。主题同步、共享凭据保护与原生编辑器依赖 Tabby 接口。端口检查仅报告所选规则的检查结果，不自动修改系统或隧道。

维护者已在原生 Tabby 中使用并验收 4.1.5-beta.6。4.1.5 的 18 个运行文件与该候选版核对后，只有入口横幅与日志头中的版本文字发生变化。

| 自动化范围 | 主要覆盖内容 |
| --- | --- |
| 33 项核心脚本 | 会话和分组、导入导出、备份、保存失败回滚、日志管理、时间戳与转发诊断 |
| 5 组浏览器套件 | 实际插件组件与模拟宿主，中英文、八套主题、64 组时间戳界面及 176 组布局检查 |
| 9 组 XTerm 5.5.0 解析场景 | 运行中切换、Unicode、清屏、全屏缓冲区、重绘与写入、同步、关闭异常后的恢复 |

XTerm 在 Node 中运行，磁盘异常使用合成日志模拟。OneDrive 占位文件检查覆盖了目录扫描期间不读取正文的行为。完整原生界面自动化、真实 OneDrive 同步、长时间 SSH 负载、反复断线和所有转发组合仍需按实际环境验证。

## English

The target is Tabby 1.0.238 on Windows. The package declares `1.0.238` as its minimum host version. Other platforms and newer hosts have limited coverage. Theme synchronization, shared credential handling and native editing depend on Tabby APIs. Forwarding checks report results without changing tunnels or system settings.

The maintainer accepted 4.1.5-beta.6 in native Tabby. Across 18 runtime files, 4.1.5 changes only the version labels in the entry banner and log header.

Automated coverage includes 33 core scripts, five browser suites with a simulated host, and nine XTerm 5.5.0 parser scenarios in Node. UI checks cover both languages, eight themes, 64 timestamp combinations and 176 layout combinations. I/O failures and cloud placeholders use test fixtures. Full native UI automation, live OneDrive synchronization, extended SSH workloads, repeated network outages and all forwarding combinations remain outside this coverage.

[验证记录 / Validation](VALIDATION-v4.1.5.md) · [隐私 / Privacy](../PRIVACY.md) · [安装与回退 / Installation and rollback](INSTALL.md)
