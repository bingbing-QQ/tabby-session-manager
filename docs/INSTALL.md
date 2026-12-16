# 安装、升级与回退 / Installation and rollback

[中文首页](../README.md) · [English README](../README.en.md)

## 安装或升级至 4.1.6-beta.6 / Install or upgrade to 4.1.6-beta.6

最低 Tabby 版本为 1.0.238。本轮测试版未发布至 npm，macOS 和 Linux 暂为实验性支持。

使用 Tabby 的“打开插件目录”确认实际用户插件根目录，便携或自定义安装的路径可能不同。完全退出 Tabby，备份配置、插件目录和日志目录映射。避免重复加载旧内置副本或独立日志插件。在实际插件根目录中选择下列一种安装方式。

Requires Tabby 1.0.238 or later. This beta is distributed as a local archive. Support for macOS and Linux is experimental.

Use Tabby's Open Plugins Folder action to find the actual user plugin root, especially for portable or custom installations. Quit Tabby and back up its configuration, plugin folder and path mappings. Avoid loading duplicate copies or the former standalone logger. Choose one installation method below and work from the actual plugin root.

### 本地 TGZ / Local TGZ

把示例路径替换为本地安装包的实际位置。安装后请保留该包，npm 可能在后续安装其他插件时再次读取它。

Replace the example path with the local archive path. Keep the archive in place because npm may refer to it when you install other plugins.

```powershell
# Windows PowerShell
npm.cmd install "D:\Downloads\tabby-session-manager-4.1.6-beta.6.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install "$HOME/Downloads/tabby-session-manager-4.1.6-beta.6.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

### 手动安装 ZIP / Manual ZIP

使用安装 ZIP 时，将原插件文件夹移到插件目录以外备份，再把解压出的 `tabby-session-manager` 文件夹放入 `node_modules`。确认以下两个文件直接存在。源码 ZIP 仅供开发使用。原来使用 npm 管理插件时，建议仍通过 npm 升级，以便同步依赖和锁文件。

For a manual installation, back up the old plugin folder outside the plugin root. Extract the installation ZIP and place the `tabby-session-manager` folder under `node_modules`. Check both paths below. The source ZIP is for development. For an npm-managed installation, use npm to keep dependencies and lockfiles in sync.

```text
node_modules/tabby-session-manager/package.json
node_modules/tabby-session-manager/dist/index.js
```

### 检查设置 / Check settings

旧配置没有明确保存总开关时，升级后时间戳默认关闭。要在所有会话中启用时间戳，请打开总开关，然后单独禁用不需要的会话。自定义格式保留。

If the old configuration has no saved master switch, timestamps start off. Enable them globally, then disable individual profiles as needed. Custom formats are retained.

重新打开 Tabby，在 **设置 → 会话管理套件 → 日志** 检查默认目录和各会话目录。跨系统同步时，重新选择当前系统无法识别的路径。详见[时间戳设置](TIMESTAMPS.md)和[兼容说明](COMPATIBILITY.md)。

Reopen Tabby and check the default and profile directories in **Settings → Session Suite → Logging**. After syncing, reselect incompatible paths. See [timestamps](TIMESTAMPS.md) and [compatibility](COMPATIBILITY.md).

### 检查日志查看功能 / Check active log viewing

从 beta.4 或 beta.5 升级无需重设时间戳。在开启日志记录的测试 SSH 窗口中，使用带序号的测试输出检查两种情况。

1. 缩窄窗口，让长行自动换行。大量输出结束、命令提示符出现后，立即点击 **会话信息 → 查看**。记录从点击到打开的用时，检查行号是否连续，最后一行和提示符是否完整。
2. 持续输出时再点 **查看**。出现“正在准备日志”时请等待。确认原日志继续增长。再次查看时应能看到后续输出，第一份快照内容应保持不变。

Timestamp settings carry over from beta.4 and beta.5. Use numbered test output in an SSH window with recording enabled.

1. Narrow the window so long lines wrap. As soon as the shell prompt returns after a burst of output, click **Session Info → View**. Note how long it takes to open. Check the line numbers, the last line and the prompt.
2. Click **View** during continuous output. Wait while “Preparing log” is visible. Check that the original log continues to grow. Click **View** again to see the later output and confirm the first snapshot stays unchanged.

### 回退至 beta.5 / Return to beta.5

完全退出 Tabby，恢复 beta.5 的插件目录备份，或在上面的 TGZ 安装命令中改用本地 `tabby-session-manager-4.1.6-beta.5.tgz`。请保留日志和配置。回退后，处理分段输出、自动换行或重绘时仍可能积压，导致提示符出现后查看日志需要较长时间。

Quit Tabby and restore your beta.5 plugin folder backup, or use your local `tabby-session-manager-4.1.6-beta.5.tgz` in the installation command above. Keep your logs and settings. In beta.5, fragmented output, wrapped lines or redraws can still delay log viewing after the prompt returns.

### 回退至 beta.4 / Return to beta.4

如需回退，完全退出 Tabby，恢复升级前备份的插件目录，或在上面的 TGZ 安装命令中改用本地 `tabby-session-manager-4.1.6-beta.4.tgz`。请保留日志和配置。回退后，持续输出时查看日志仍可能遇到原来的超时。

Quit Tabby and restore the plugin folder you backed up before upgrading, or use your local `tabby-session-manager-4.1.6-beta.4.tgz` in the installation command above. Keep your logs and settings. Returning to beta.4 also brings back the potential timeout during sustained output.

## 回退至 4.1.5 / Roll back to 4.1.5

回退前，将使用 `~/` 的日志目录改为本机绝对路径。如已同步主题，请在“外观”中选择“恢复同步前的主题与配色”。完全退出 Tabby，在同一插件根目录运行下方命令，或恢复先前备份。请保留配置、凭据与日志。4.1.5 的验收范围是 Windows，其他系统优先恢复本机已验证的备份。

Before rolling back, convert any `~/` log paths to absolute paths. If theme sync is active, choose Restore Original Theme and Colors under Appearance. Quit Tabby, then use the command below from the same plugin root or restore your backup. Keep configuration, credentials and logs. The previous release targeted Windows. On other systems prefer a known working backup.

```powershell
# Windows PowerShell
npm.cmd install tabby-session-manager@4.1.5 --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install tabby-session-manager@4.1.5 --save-exact --ignore-scripts --no-audit --no-fund
```

也可以使用本地 `tabby-session-manager-4.1.5.tgz` 替换上方 TGZ 安装示例中的测试包。若使用 4.1.5 安装 ZIP，解压后确认 `node_modules/tabby-session-manager/package.json` 和 `node_modules/tabby-session-manager/dist/index.js` 直接存在。源码 ZIP 供开发用。

You can also substitute a local `tabby-session-manager-4.1.5.tgz` in the installation example. For a 4.1.5 installation ZIP, check that `package.json` and `dist/index.js` sit directly inside `node_modules/tabby-session-manager`. The source ZIP is for development.

## 配置和日志 / Settings and logs

升级保留现有配置键、设置入口、日志路径以及历史文件。新安装默认启用自动日志，关闭命令输入记录。请留意日志占用空间，插件没有自动清理功能。

日志列表仅读取文件信息。“查看”会读取相应日志并打开独立临时快照，在线占位文件可能由系统下载。云盘目录中的文件同步由云盘客户端管理。详见[隐私说明](../PRIVACY.md)。

日志采用 XTerm 镜像解析。镜像不可用或缓冲区意外裁剪时，记录器会在原文件末尾追加去除 ANSI 控制序列的输出。全屏重绘时可能保留中间状态。遇到磁盘写入错误，请先解决空间或权限问题，再继续记录。恢复时会保留文件中已有字节，无法还原故障本身已经损坏的内容。

New installations enable automatic logging and leave command recording off. Log listings use metadata only. View opens a fresh snapshot and may download a cloud file. Fix storage errors before resuming. Recovery appends at the end of the file and preserves existing bytes but cannot repair prior damage.
