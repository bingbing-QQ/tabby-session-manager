# Tabby 会话管理套件

[English](README.en.md) · [安装与升级](docs/INSTALL.md) · [时间戳设置](docs/TIMESTAMPS.md) · [更新记录](CHANGELOG.md)

在 Tabby 侧栏管理会话和分组，按窗口控制 SSH 日志，检查端口转发，切换八套主题。打开 **设置 → 会话管理套件**，可以在“常规”“日志”和“外观”三个页签中调整设置。界面支持简体中文和英文。

## 4.1.6-beta.6 跨平台测试版

大量输出结束、命令提示符已经出现时，从“会话信息”查看日志有时仍要等很久。本版减少了处理分段输出、自动换行和终端重绘时的重复工作，缩短准备日志的等待时间。Windows 为主要验收平台，macOS 和 Linux 暂为实验性支持。

- Windows 和 Linux 默认使用 `Ctrl+Alt+S` 显示或隐藏会话管理器，macOS 使用 `⌘+⌥+S`。自定义快捷键以 Tabby 设置为准。
- 日志目录支持本机绝对路径和 `~/TabbyLogs`。跨系统同步后，请重新选择无效路径。串口会话使用 `COM3`、`/dev/cu.usbserial` 或 `/dev/ttyUSB0` 等设备名，本地会话支持工作目录。
- 端口检查保留 Windows 排除范围查询。macOS 和 Linux 可分别借助 `lsof` 和 `ss` 补充占用进程信息。工具缺失或权限不足时，仍显示可确认的本地绑定结果。

## SSH 日志

**边记录边查看。** 在“会话信息”中点击“查看”，插件会为当前窗口生成独立快照，内容截至点击时已收到的输出。准备期间显示“正在准备日志”，同一窗口的重复点击不会再打开一份。后续输出继续写入原日志。要看新内容，等准备完成后再点一次“查看”。

**一键开启或关闭所有会话的时间戳。** 在“日志”中打开“时间戳”右侧的总开关，所有 SSH 会话都会启用时间戳。你可以在每个会话右侧单独禁用或重新启用。总开关默认关闭。关掉后所有会话都不带时间戳，再次开启会清除之前的单会话例外。默认日志示例如下。

```text
[2026-12-15 14:32:08] Connected
[2026-12-15 14:32:11] Ready
```

所有启用的会话共用一种格式。可[自定义格式](docs/TIMESTAMP-FORMAT.md)，加入毫秒、星期或时区偏移。保存成功后从下一条新行生效，已经开始的行和历史内容保留原格式。

**在同一行浏览日志和管理目录。** 点击会话右侧的“浏览”或日志数量展开、收起列表。路径框里的文件夹图标可选择保存目录，列表工具栏的文件夹图标可打开目录。长文件名单行显示，悬停可见完整名称。后台读取日志时保留正在编辑的路径和焦点。

**保护已有日志与会话设置。** 写入出错后，解决存储问题再点“继续记录”，插件会从原文件末尾追加。导入或编辑保存失败时会撤回本次修改。导入去重区分 SSH 用户名大小写。

## 安装与升级

在 Tabby 中打开插件目录，记下路径。完全退出 Tabby 后，备份配置、插件目录和日志目录映射。在插件根目录运行对应系统的命令。以下示例使用本地安装包，请将路径替换为实际位置。

```powershell
# Windows PowerShell
npm.cmd install "D:\Downloads\tabby-session-manager-4.1.6-beta.6.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install "$HOME/Downloads/tabby-session-manager-4.1.6-beta.6.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

请避免重复加载同名旧插件或独立日志插件。详见[安装与回退至 4.1.5](docs/INSTALL.md)。

## 常用功能

- 使用 Tabby 原生编辑器新建或编辑会话，管理收藏和最近连接，切换窗口，批量操作或撤销删除。
- 为同名 SSH 会话的不同窗口独立开始、停止、继续和查看日志。自动生成的文件名采用 `日期时间_会话名_短ID.log`，创建新文件时避免覆盖已有文件。
- 按文件名筛选、排序和切换日志范围。找不到改名前的旧日志时，可选择“目录全部日志”。列表只读取文件信息，主动“查看”在线文件可能触发下载。
- 选择会话或窗口检查端口转发，导入和导出会话，创建和恢复安全备份。
- 在 11–22 px 之间调整侧栏字体，切换固定和浮动模式，选择是否同步 Tabby 主界面与终端配色。禁用或卸载前可恢复同步前的主题与配色。

4.1.4 引入的 XTerm 镜像解析仍处理 Unicode、清屏、全屏程序和重复输出。更多历史变更见[版本记录](CHANGELOG.md)。

## 验证与数据行为

声明的最低 Tabby 版本为 1.0.238。详见[兼容说明](docs/COMPATIBILITY.md)和[4.1.6 验证记录](docs/VALIDATION-v4.1.6.md)。

新安装默认开启自动日志，命令输入记录默认关闭。日志是本地明文文件，插件不自动清理日志，也不内置日志上传或遥测。启用输入记录可能写入密码或令牌，请妥善保管配置、日志和凭据。详见[隐私说明](PRIVACY.md)。

## 从源码构建

```sh
node scripts/build.cjs
node scripts/verify.cjs
```

Tabby 提供 Angular 和宿主模块。运行 `npm ci` 和 `npx playwright install chromium` 后，将环境变量 `TABBY_USE_PACKAGED_XTERM` 设为 `1`，再运行 `npm run test:ui` 检查界面和 XTerm 解析。Windows 缺少 Playwright Chromium 时可使用本机 Edge。

## 许可与来源

采用 Apache-2.0 许可，由 Bingbing（bingbing-QQ）维护，保留适用的上游和历史 MIT 声明。重写前曾查阅旧实现以确认兼容行为。详见 [LICENSE](LICENSE)、[NOTICE](NOTICE)、[第三方声明](THIRD_PARTY_NOTICES.md)和[重写说明](docs/REIMPLEMENTATION.md)。

本项目由社区独立维护，未获 Tabby 官方背书。
