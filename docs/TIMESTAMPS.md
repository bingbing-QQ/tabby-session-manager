# 日志时间戳 / Log timestamps

[格式参考 / Format reference](TIMESTAMP-FORMAT.md) · [安装说明 / Installation](INSTALL.md)

## 设置时间戳

打开 **设置 → 会话管理套件 → 日志**。

1. 保持“时间戳”标题右侧的总开关开启。关闭总开关时，插件会保留各会话的选择和格式。
2. 选择“默认格式”或“自定义”。默认采用本机时间 `YYYY-MM-DD HH:mm:ss`。输入自定义格式时可实时预览，离开输入框后保存。无效格式不会覆盖已生效的设置。
3. 在“会话日志管理”中展开分组，把需要时间戳的 SSH 会话设为“启用”。未配置的会话默认禁用。所有已启用会话共享上面的格式。

时间戳只写入日志，终端显示不变。已经停止记录的窗口需要另外开始或继续记录。

## 运行中切换

假设收到 `first` 后尚未换行，此时启用时间戳并成功保存，随后又收到 ` continued` 和下一行 `second`。日志会显示为

```text
first continued
[2026-12-15 14:32:08] second
```

- 时间取自本机首次收到该行内容的时刻。已排队的输出、未完成的行和历史行保留原设置。空行不加前缀，终端软换行不会生成第二个时间戳。
- 同一个会话的多个窗口共用开关和格式，分别保存文件和记录状态。暂停后继续写入原文件，暂停期间的输出不会补记。重连时按已保存设置开始新的记录。
- 会话改名且 ID 不变时保留开关。复制或普通导入创建的会话默认禁用。恢复安全备份时，插件按新会话 ID 恢复各自的选项。目标已启用任一会话、已配置自定义格式或已明确关闭总开关时，保留目标全局设置。
- 命令审计使用自己的时间字段。即使启用了输出时间戳，也不会为审计行重复加前缀。

## 目录与浏览

| 操作位置 | 作用 |
| --- | --- |
| “默认日志文件夹”旁的“浏览” | 选择未单独指定目录的会话使用的文件夹 |
| 会话路径框内的文件夹图标 | 为该会话选择日志文件夹 |
| 会话右侧的“浏览”或日志数量 | 展开或收起日志列表，数量为零时也能展开 |
| 展开后的工具栏文件夹图标 | 打开当前日志文件夹 |
| “目录全部日志” | 查找同目录中的 `.log` 与 `.txt` 文件，包括会话改名前的日志 |

后台读取不会自动提交尚未输入完的目录。若提示“日志目录已保存并生效，但备用路径记录更新失败”，新目录已经生效。主配置保存失败时则保留原设置。

## English guide

Open **Settings → Session Suite → Logging**. Leave the global switch beside Timestamp on, choose the default local `YYYY-MM-DD HH:mm:ss` or a [custom format](TIMESTAMP-FORMAT.md), then select Enabled for each SSH profile you want to timestamp. Profiles default to Disabled and share one format. Turning off the global switch preserves your choices. Custom patterns preview as you type and save when you leave the field. An invalid pattern leaves the previous settings active.

Timestamps affect log files only. They do not start a stopped recording. The local clock supplies the time when a line first arrives. After a successful change, new lines use the new settings. The example above shows a line already in progress finishing without a prefix. Queued output and historical lines retain their previous settings. Blank lines, soft wraps and command audit entries do not receive extra prefixes.

Windows of the same profile share timestamp settings but maintain independent files and recording state. Resume continues the same file without replaying paused output. A reconnect uses the configured logging settings for the new connection. Renaming a profile preserves its selection when the ID is unchanged. Copies and ordinary imports default to Disabled. Safe backup restoration maps selections to the new profile IDs and respects existing global choices.

Browse beside Default Log Folder selects the default directory. The icon inside a profile's path field selects its own folder. Click the profile's Browse button or log count to expand or collapse the list. The toolbar icon opens the folder. Choose All Directory Logs to find older `.log` or `.txt` files after renaming a profile.

Background reads preserve edits in progress. If only the backup path record fails to update, the new directory remains active and a warning explains the failure. If the main save fails, the previous directory stays active.
