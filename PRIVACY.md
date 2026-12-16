# 隐私与日志 / Privacy and logging

适用于 4.1.6。本插件没有内置遥测或日志上传功能。Tabby、系统及云盘客户端各自管理网络和同步行为。

## 本机数据

会话数据和偏好通过 Tabby 配置服务保存。配置键 sessionManager、autoSessionLogger、日志设置页 ID session-log-manager 及原有日志映射路径保持兼容。用户名、主机、目录和备注可能出现在导出文件中。

新安装默认开启自动日志，默认关闭命令输入记录。请在首次连接前核对日志设置。输出即使不包含键盘输入，也可能显示令牌、连接串、个人信息或其他秘密。启用输入记录还可能记录密码输入，不能视作合规审计或实际执行证明。

日志以明文写入所选目录。插件尝试以 `0600` 权限创建新日志，Windows 上的访问权限由系统和目录 ACL 控制。插件不额外加密、轮转或清理日志。同名窗口使用独立短 ID 文件名并以独占创建方式避免覆盖已有文件。

时间戳默认关闭，使用本机首次收到该行内容时的时间。每次开启总开关都对全部 SSH 会话生效，可按会话 ID 单独禁用。关闭总开关会清除例外，保留格式和历史日志。安全备份可包含时间戳设置、自定义格式及其中的字面文字。

## 查看日志时的临时文件

“会话信息 → 查看”会在系统临时目录生成一份明文快照，交给系统默认查看器打开。快照可能包含与原日志相同的敏感信息，包括终端重绘前短暂显示的内容。正在记录时，快照以点击时已收到的输出为界。后续内容继续写入原文件。

插件会在约 30 分钟后尝试清理该临时副本。以后再次查看日志时，也会尝试清理超过 24 小时的旧快照。应用提前退出、文件仍被占用或权限不足时，副本可能保留。清理只针对临时快照，原日志由用户管理。

## 凭据与删除

新密码通过可用的 Tabby 原生凭据服务保存。本插件不会在安全备份中导出密码、私钥内容或完整原始 Profile JSON。原生编辑器和降级编辑器的边界见兼容说明。

为避免删除副本导致同目标 SSH 会话丢失共享密码，插件在运行时包装原生 SSH provider 的删除回调。仍有同主机/端口/用户名配置，或无法判断共享状态时，会保留凭据。插件左侧的删除/撤销逻辑也保留凭据。删除会话不等于清除所有已保存密码，彻底清理应在原生凭据管理中核对。

## 端口检查

端口检查按需运行。Windows 可通过 netsh、PowerShell 和 netstat 读取排除范围与监听信息。macOS 和 Linux 可分别通过 lsof 和 ss 查询所选已占用端口的进程信息。权限不足或工具不可用时，进程详情可能缺失。检查可能短暂绑定本地端口，不访问远端业务，不终止进程，不修改系统设置。

导出的检查报告可能包含会话名称、监听和目标地址、进程名称/PID、窗口信息和错误代码，请脱敏后分享。

## English

Version 4.1.6 has no built-in telemetry or log upload. Logs and exported connection data are local plaintext and may contain secrets. New installations enable automatic output logging. Input recording defaults to off but can capture sensitive input when enabled. The plugin requests mode `0600` for new logs. Windows access depends on system and directory ACLs. The plugin does not encrypt or automatically delete original logs. Removing a profile does not guarantee credential erasure because shared-credential protection intentionally retains secrets in some cases.

Timestamps default to off and use the local time when the first part of each line arrives. Enabling the master switch applies timestamps to all SSH sessions. Exceptions are saved by profile ID. Turning the switch off clears exceptions and preserves the format and existing logs. Safe backups can contain timestamp settings and literal text in custom formats.

**Session Info → View** creates a plaintext snapshot in the system temporary directory for the default viewer. It can contain the same sensitive information as the original log, including text displayed briefly before a screen redraw. For an active recording, the snapshot covers output received up to the click. Later output continues to the original file. The plugin tries to remove temporary copies after about 30 minutes and checks for snapshots older than 24 hours on subsequent views. Copies may remain if the app exits early, a file is in use or permissions prevent removal.

On-demand forwarding checks may briefly bind a local port. Windows can query excluded ranges and listeners. macOS and Linux may use lsof and ss respectively to identify the owners of selected occupied ports when permitted. Reports may include names, addresses and process IDs. Redact them before sharing. Safe backups may contain serial device paths and local working directories. See [mapping locations](docs/COMPATIBILITY.md).


安全备份可能包含串口设备名和本地工作目录。备用映射存储位置详见[兼容说明](docs/COMPATIBILITY.md)。


## 云同步目录

日志列表只枚举目录并读取文件元数据，不为分类自动读取旧日志内容。主动“查看”会交由系统打开单个文件，云同步客户端可能因此下载该文件；新日志正常写入所选目录后也可能由该客户端上传。插件不控制 OneDrive 的始终保留、本地缓存或其他同步策略。按文件名匹配存在同名或改名歧义，可用“目录全部日志”访问完整文件列表。
