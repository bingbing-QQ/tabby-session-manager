# 安装、升级与回退 / Installation and rollback

[中文首页](../README.md) · [English README](../README.en.md)

## 4.1.6-beta.1 本地安装 / Local installation

本测试版尚未公开发布。使用 Tabby 的“打开插件目录”确认实际用户插件根目录，便携或自定义安装的路径可能不同。完全退出 Tabby，备份配置、插件目录和日志目录映射。避免重复加载旧内置副本或独立日志插件。在实际插件根目录运行对应系统的命令，替换为安装包的实际路径。

This beta has not been publicly released. Use Tabby's Open Plugins Folder action to find the actual user plugin root, especially for portable or custom installations. Quit Tabby and back up its configuration, plugin folder and path mappings. Avoid loading duplicate copies or the former standalone logger. Run the command for your platform from that root, replacing the sample path.

```powershell
# Windows PowerShell
npm.cmd install "D:\Downloads\tabby-session-manager-4.1.6-beta.1.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install "$HOME/Downloads/tabby-session-manager-4.1.6-beta.1.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

重新打开 Tabby，在 **设置 → 会话管理套件 → 日志** 检查默认目录和各会话目录。跨系统同步时，重新选择当前系统无法识别的路径。详见[时间戳设置](TIMESTAMPS.md)和[兼容说明](COMPATIBILITY.md)。

Reopen Tabby and check the default and profile directories in **Settings → Session Suite → Logging**. After syncing, reselect incompatible paths. See [timestamps](TIMESTAMPS.md) and [compatibility](COMPATIBILITY.md).

## 回退至 4.1.5 / Roll back to 4.1.5

如已同步主题，请在“外观”中选择“恢复同步前的主题与配色”。完全退出 Tabby，在同一插件根目录运行下方命令，或恢复先前备份。请保留配置、凭据与日志。4.1.5 的验收范围是 Windows，其他系统优先恢复本机已验证的备份。使用 `~/` 的新路径请先换成本机绝对路径。

If theme sync is active, choose Restore Original Theme and Colors under Appearance. Quit Tabby, then use the command below from the same plugin root or restore your backup. Keep configuration, credentials and logs. The previous release targeted Windows. On other systems prefer a known working backup. Convert any new `~/` paths to absolute paths before rolling back.

```powershell
# Windows PowerShell
npm.cmd install tabby-session-manager@4.1.5 --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install tabby-session-manager@4.1.5 --save-exact --ignore-scripts --no-audit --no-fund
```

也可以使用本地 `tabby-session-manager-4.1.5.tgz` 替换上方安装示例中的测试包。若使用 4.1.5 安装 ZIP，解压后确认 `node_modules/tabby-session-manager/package.json` 和 `node_modules/tabby-session-manager/dist/index.js` 直接存在。源码 ZIP 供开发用。

You can also substitute a local `tabby-session-manager-4.1.5.tgz` in the installation example. For a 4.1.5 installation ZIP, check that `package.json` and `dist/index.js` sit directly inside `node_modules/tabby-session-manager`. The source ZIP is for development.

## 配置和日志 / Settings and logs

升级保留现有配置键、设置入口、日志路径以及历史文件。新安装默认启用自动日志，关闭命令输入记录。请留意日志占用空间，插件没有自动清理功能。

日志列表仅读取文件信息。“查看”会读取相应日志并打开独立临时快照，在线占位文件可能由系统下载。云盘目录中的文件同步由云盘客户端管理。详见[隐私说明](../PRIVACY.md)。

日志采用 XTerm 镜像解析。镜像不可用或缓冲区意外裁剪时，记录器会在原文件末尾追加去除 ANSI 控制序列的输出。全屏重绘时可能保留中间状态。遇到磁盘写入错误，请先解决空间或权限问题，再继续记录。恢复时会保留文件中已有字节，无法还原故障本身已经损坏的内容。

New installations enable automatic logging and leave command recording off. Log listings use metadata only. View opens a fresh snapshot and may download a cloud file. Fix storage errors before resuming. Recovery appends at the end of the file and preserves existing bytes but cannot repair prior damage.
