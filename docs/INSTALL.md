# 安装、升级与回退 / Installation and rollback

[中文首页](../README.md) · [English README](../README.en.md)

## 安装 4.1.5

1. 在 Tabby 中使用“打开插件目录”确认实际路径。Windows 默认路径通常是 `%APPDATA%\tabby\plugins`，便携版或自定义目录可能不同。
2. 完全退出 Tabby，备份配置文件、插件目录和日志目录映射。若有同名旧内置插件，将其备份到扫描范围之外。避免同时启用旧的独立日志插件。
3. 在实际用户插件根目录打开 PowerShell，选择下方一种安装方式。
4. 重新打开 Tabby，进入 **设置 → 会话管理套件 → 日志**，确认原有目录和会话仍在。需要时间戳时，按[时间戳说明](TIMESTAMPS.md)逐个启用会话。

### 本地 tgz

将示例路径替换为实际下载位置。

```powershell
npm.cmd install "D:\Downloads\tabby-session-manager-4.1.5.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

### 安装 ZIP

解压 `tabby-session-manager-4.1.5.zip`，把其中的 `tabby-session-manager` 文件夹放在插件根目录的 `node_modules` 下。检查下列文件是否直接存在，避免多套一层文件夹。

```text
node_modules/tabby-session-manager/package.json
node_modules/tabby-session-manager/dist/index.js
```

`tabby-session-manager-4.1.5-source.zip` 供开发和复现构建使用。请使用 tgz 或安装 ZIP 安装插件。

### 在线安装

npm 注册表提供 4.1.5 后，可指定版本安装。Tabby 插件列表的搜索索引可能稍后才更新。

```powershell
npm.cmd install tabby-session-manager@4.1.5 --save-exact --registry=https://registry.npmjs.org/ --ignore-scripts --no-audit --no-fund
```

## 配置和日志

升级保留现有配置键、设置入口、日志路径以及历史文件。新安装默认启用自动日志，关闭命令输入记录。请留意日志占用空间，插件没有自动清理功能。

日志列表仅读取文件信息。“查看”会读取相应日志并打开独立临时快照，在线占位文件可能由系统下载。云盘目录中的文件同步由云盘客户端管理。详见[隐私说明](../PRIVACY.md)。

日志采用 XTerm 镜像解析。镜像不可用或缓冲区意外裁剪时，记录器会在原文件末尾追加去除 ANSI 控制序列的输出。全屏重绘时可能保留中间状态。遇到磁盘写入错误，请先解决空间或权限问题，再继续记录。恢复时会保留文件中已有字节，无法还原故障本身已经损坏的内容。

## 回退至 4.1.4

如已同步主题，先在“外观”中选择“恢复同步前的主题与配色”。完全退出 Tabby，在同一用户插件根目录执行以下命令，或使用升级前备份。保留配置、凭据和日志文件。4.1.4 不使用新版时间戳设置，既有日志中的时间戳文字会保留。

```powershell
npm.cmd install tabby-session-manager@4.1.4 --save-exact --registry=https://registry.npmjs.org/ --ignore-scripts --no-audit --no-fund
```

## English instructions

1. Use Tabby's Open Plugins Folder action to locate the actual user plugin root. The usual Windows path is `%APPDATA%\tabby\plugins`. Quit Tabby and back up the configuration, plugin directory and log path mappings. Move duplicate built-in copies out of scanned folders and avoid running the old standalone logger alongside this plugin.
2. From that root, run the local tgz command above, replacing the sample path. Alternatively, unpack the installation ZIP under `node_modules` and check the two paths shown above. The source ZIP is for development. Use the online 4.1.5 command once npm lists the version.
3. Reopen Tabby and check **Settings → Session Suite → Logging**. Existing paths and logs are retained. Set up [timestamps](TIMESTAMPS.md) per profile. New installations enable automatic logging, with command recording off. Manage disk usage manually.
4. Log listings use metadata only. View opens a fresh snapshot and may download an online-only file. Cloud sync follows the storage provider's settings. If a disk write fails, resolve the cause before resuming. The recorder appends at the end of the file and preserves existing bytes. It cannot recover data already damaged by the original failure.
5. To roll back, choose Restore Original Theme and Colors under Appearance if synchronization was active. Quit Tabby and use the 4.1.4 command above or restore your backup. Keep configuration, credentials and logs. Existing log text remains readable, including any recorded timestamps.
