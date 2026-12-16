# Changelog / 版本记录

## 4.1.6

[GitHub 正式版 / Release](https://github.com/bingbing-QQ/tabby-session-manager/releases/tag/v4.1.6) · [npm](https://www.npmjs.com/package/tabby-session-manager/v/4.1.6) · [安装与回退 / Installation and rollback](docs/INSTALL.md)

### SSH 日志 / SSH logging

- 修复持续输出时点击“会话信息 → 查看”可能在 5 秒后误报同步失败的问题。快照保留点击前已收到的输出，后续内容继续写入原日志。准备期间同一窗口只打开一份快照。
- 减少对分段输出、软换行和重绘内容的重复处理，缩短提示符出现后查看日志的等待时间。保留中间重绘及对应的时间戳。
- 时间戳默认关闭。每次开启总开关都为所有 SSH 会话启用时间戳，之后可单独调整。关闭总开关会清除例外，保留自定义格式。已保存的更改从下一条新行生效。

**Session Info → View** now captures the output received up to the click, even when processing takes longer than five seconds. Each window prepares one snapshot at a time. Later output continues to the original file. The logger reduces repeated work on fragmented output and soft wraps while preserving intermediate redraws and their timestamps.

Timestamps default to off. Each time you enable the master switch, all SSH sessions get timestamps. You can then adjust individual profiles. Turning the switch off clears exceptions and preserves the custom format. Saved changes apply to new lines.

### 跨平台改动 / Cross-platform changes

- 增加 macOS 和 Linux 实验性支持。适配系统配置目录、便携目录、Linux XDG、主目录缩写 `~/` 和 Unicode 文件名。macOS 默认使用 `⌘+⌥+S` 显示或隐藏会话管理器。
- 支持不同系统的串口设备名和本地工作目录。端口检查可通过 macOS 的 `lsof` 或 Linux 的 `ss` 补充占用进程信息。
- 修复同名会话串用日志目录的问题。保存期间的新连接沿用已保存的设置，原窗口继续写入原日志。
- 修复编辑器焦点跳转、旧串口配置选错设备、批量连接遗漏生产确认和批量修改失败后部分字段未恢复的问题。

Version 4.1.6 adds experimental macOS and Linux support, platform-specific configuration and serial paths, portable log paths and Unicode filename matching. On macOS, press `⌘+⌥+S` to toggle the sidebar. Local port checks can use `lsof` on macOS or `ss` on Linux. SSH profiles with the same name keep their own log directories. New connections honor the last saved settings while a save is pending. Other fixes cover editor focus, legacy serial devices, production confirmation and recovery from partial batch saves.

[4.1.6 验证记录 / Validation](docs/VALIDATION-v4.1.6.md)

### 4.1.6 测试版历史 / Prerelease history

### 4.1.6-beta.6

- 缩短大量输出结束、出现命令提示符后查看日志的等待时间。对于分段到达的内容、自动换行和控制序列，XTerm 镜像在滚动历史稳定时只重新读取可能变化的区域。
- 按接收顺序处理各段输出，保留中间重绘及其时间戳。沿用 beta.5 的快照规则，查看时只收录点击前已收到的输出，后续内容继续写入原日志。

Opening a log after the shell prompt returns is faster when a burst of output arrives in fragments, wraps across lines or includes control sequences. When scrollback is stable, the XTerm mirror rereads only the part of the screen that may have changed. It still processes each fragment in order, preserving intermediate redraws and their timestamps. As in beta.5, a snapshot covers output received up to the click. Later output continues to the original log.

### 4.1.6-beta.5

- 修复持续输出时点击“会话信息 → 查看”可能在 5 秒后误报 `FLUSH_FAILED` 的问题。插件等待处理点击前已收到的输出并生成独立快照，后续输出继续写入原日志。
- 同一窗口准备快照期间显示“正在准备日志”并阻止重复查看。连接或录制文件发生变化时，取消旧请求。日志写入或同步、生成快照和调用系统查看器失败时分别提示原因。
- 保留 beta.4 的时间戳总开关、单会话例外和自定义格式。查看快照不会改变这些设置。

Viewing an active log in Session Info now waits for output received up to the click, even when processing takes longer than five seconds. Later output continues to the original log. “Preparing log” indicates a pending request. Duplicate requests for that window are suppressed, and changing the connection or recording file cancels the pending view. Separate messages identify write or sync errors, snapshot creation failures and viewer errors. Timestamp behavior is unchanged from beta.4.

### 4.1.6-beta.4

- 时间戳总开关默认关闭。每次打开都为全部 SSH 会话启用时间戳，包括已连接的窗口、临时会话和新会话。可按会话单独关闭或重新打开。关闭总开关会禁用全部会话并清除例外。
- 切换保留自定义格式和原有日志。新规则从保存成功后的下一行生效。旧配置未保存总开关时默认关闭。备份按会话保存实际状态。

Timestamps default to off. Each time the master switch is enabled, all SSH sessions start with timestamps on. Individual profiles can opt out and back in. Turning the switch off clears exceptions. Existing lines and custom formats are preserved. Configurations without a saved master switch start off.

### 4.1.6-beta.3

- SSH 日志目录优先按会话 ID 匹配，区分用户名大小写，防止同名会话误用旧目录。日志设置正在保存时，新窗口沿用上次保存成功的设置。
- 旧串口配置只有 `device` 时，连接和原生编辑器使用已保存的设备名。取消编辑保留原配置。
- 批量连接前逐项复核生产确认要求。批量保存部分失败时撤回本次字段修改，保留其他编辑。
- 跨平台测试增加 Apple Silicon，并检查实际运行架构。

- SSH log directories use the profile ID first and respect username case. New windows keep the last saved logging settings while a change is pending.
- Opening or editing a legacy serial profile honors its saved device. Canceling the editor leaves the profile unchanged.
- Batch connections recheck production confirmation for each target. Partial save failures roll back fields changed by the batch and preserve unrelated edits.
- Desktop checks now include Apple Silicon and verify the runner architecture.

### 4.1.6-beta.2

修复编辑框刚打开时，延迟的默认聚焦可能抢走串口设备或工作目录输入的问题。保留当前字段的焦点，关闭弹窗时尊重新窗口已经选定的输入框。新增输入内容、会话名称和保存结果检查。

The editor preserves a field selected immediately after opening. Delayed focus restoration also respects a newly focused control. Regression tests check the entered path, unchanged profile name and saved options.

### 4.1.6-beta.1 · 跨平台测试 / Cross-platform beta

4.1.6-beta.1 是面向 Windows、macOS 和 Linux 的内部测试版。[三系统自动化测试](https://github.com/bingbing-QQ/tabby-session-manager/actions/workflows/verify.yml?query=branch%3Acodex%2Fcross-platform)覆盖构建、隔离安装、模拟界面和终端解析。当时尚未完成原生 Tabby 桌面验收。

- Windows 和 Linux 默认使用 `Ctrl+Alt+S` 显示或隐藏会话管理器，macOS 使用 `⌘+⌥+S`。自定义快捷键以 Tabby 设置为准。
- 日志目录支持本机绝对路径和 `~/TabbyLogs`。跨系统同步后，请重新选择无效路径。串口会话使用 `COM3`、`/dev/cu.usbserial` 或 `/dev/ttyUSB0` 等设备名，本地会话支持工作目录。
- 端口检查保留 Windows 排除范围查询。macOS 和 Linux 可分别借助 `lsof` 和 `ss` 补充占用进程信息。工具缺失或权限不足时，仍显示可确认的本地绑定结果。

The first beta targeted Windows, macOS and Linux. [Automated desktop checks](https://github.com/bingbing-QQ/tabby-session-manager/actions/workflows/verify.yml?query=branch%3Acodex%2Fcross-platform) cover builds, isolated installs, simulated UI and terminal parsing. Native Tabby acceptance was pending at this stage.

- Toggle the sidebar with `Ctrl+Alt+S` on Windows and Linux or `⌘+⌥+S` on macOS. Custom Tabby shortcuts take precedence.
- Use a local absolute log path or `~/TabbyLogs`. After syncing settings, reselect any directory that is invalid on the current system. Serial profiles use device names such as `COM3`, `/dev/cu.usbserial` or `/dev/ttyUSB0`. Local profiles support working directories.
- Windows retains excluded port checks. On macOS and Linux, `lsof` and `ss` respectively can identify local port owners. Available bind results remain visible if tools or permissions are missing.

## 4.1.5

- 新增逐会话 SSH 输出时间戳，提供全局开关、自定义格式和实时预览。保存成功后从后续新行生效，旧行与未完成的行保留原设置。安全备份支持恢复时间戳选项。
- 会话与日志工具栏随窗口宽度调整。会话行的“浏览”和数量按钮可展开或收起日志。路径框内图标用于选择目录，工具栏图标用于打开目录。长文件名单行显示，悬停查看完整名称。
- 写入、同步或关闭日志出错后，继续记录时从原文件末尾追加。未生成日志文件时，窗口的“日志目录”直接打开配置目录。
- 后台扫描保留目录编辑焦点。主配置保存失败回滚，备用路径记录更新失败时保留已生效的新目录并提示。
- 改进 SSH 连接状态与重连判断。失败的导入、会话编辑和生产连接确认设置会撤回本次修改。导入去重保留 SSH 用户名大小写。

Version 4.1.5 adds per-profile SSH log timestamps, custom formats, live previews and backup support. Profile rows and log controls fit the available width. Browse expands logs, and folder icons select or open the directory. Recovery after an I/O error appends to the existing file. Background reads preserve active edits. Failed imports and profile saves roll back their changes. SSH username matching respects case, and connection status handles more host session variants.

### 4.1.5 prerelease history / 测试版历史

The entries below describe each local build at the time of testing. See the [4.1.5 validation record](docs/VALIDATION-v4.1.5.md) for the final scope.

### 4.1.5-beta.6 — 2026-12-15 (local test build)

- Protect existing log bytes when resuming after an I/O error; wait for the old writer and recover by appending instead of replacing from an incomplete mirror.
- Roll back imported profiles using actual host-generated IDs, and restore failed profile/confirmation edits without discarding unrelated concurrent changes.
- Preserve SSH username case during import deduplication.
- Update asynchronously loaded logs without committing an unfinished directory edit or taking its input focus.
- Keep the committed directory visible if only supplemental mapping persistence fails, with a bilingual warning; preserve rollback when primary saving fails.
- Open the configured directory directly when a connected session has no log file yet.
- Add regression coverage for all seven findings while retaining existing timestamp, import/export, theme and responsive-layout checks.

### 4.1.5-beta.5 — 2026-12-15 (local test build)

- Correct the per-profile Browse action to expand/collapse logs, with expanded state and action tooltips, without changing the configured directory.
- Retain directory selection in an accessible folder button inside the path field; leave the default-directory Browse and expanded-panel Open Folder actions unchanged.
- Keep the log-count toggle, adaptive five-column rows, compact toolbars, single-line filenames and timestamp behavior.
- Add direct click/keyboard regression coverage so Browse behavior is verified from the user's actual entry point.

### 4.1.5-beta.4 — 2026-12-15 (local test build)

- Fit profile rows and expanded log content to the available width, replacing beta.3's fixed minimum width and horizontal scrolling.
- Place Reload, Expand all and Collapse all together; keep filtering, sorting, folder access and directory scope together in the log toolbar.
- Replace the long Open Folder button with an accessible icon and bilingual tooltip.
- Remove the duplicate directory path above expanded logs; retain the profile's directory input and folder target.
- Preserve timestamp behavior, directory editing, log operations and theme support. The user reports basic timestamp checks passed; full native acceptance remains pending.

### 4.1.5-beta.3 — 2026-12-15 (local test build)

- Keep all five per-profile logging columns on a single row at every settings width; remove the narrow-layout profile stacking rule.
- Scroll each group table horizontally when needed, keeping its header and rows aligned without overflowing the settings page.
- Preserve directory editing, timestamp controls, log expansion, nested groups, bilingual labels and theme styles.
- Retain the global timestamp switch and all beta.2 behavior; native acceptance and publication remain pending.

### 4.1.5-beta.2 — 2026-12-15 (local test build)

- Restore the global Timestamp switch on the right of its heading, with Chinese/English labels and existing theme styles.
- Preserve per-profile choices while globally disabled; missing global settings default to enabled for beta.1 compatibility.
- Apply global changes only after successful save and to subsequent new lines; preserve existing partial lines and queued output.
- Include the global switch in safe backups and transactional rollback; imports cannot re-enable a target whose global switch is explicitly off.
- Keep all beta.1 features and baseline fixes. Native acceptance and publication remain pending.

### 4.1.5-beta.1 — 2026-12-15 (local test build)

- Add per-profile output timestamps, validated custom formats, live preview, bilingual settings and eight-theme support.
- Preserve existing line prefixes through live changes, stop/resume, redraws, multiple windows and mirror fallback.
- Fix sshSession-only connection state and replacement-session reconnect waits.
- Retry post-publish registry visibility with bounded read-only queries; never repeat uploads.
- Add automated regressions and development handoff; no native acceptance or publication claimed.

## 4.1.4

- 修复同一 `session.output$` 数据块内进入、输出并退出 alternate buffer 时，只观察到最终 normal buffer 而漏掉全屏内容的问题；现在会流式识别 `?47`、`?1047`、`?1049` 的 `h/l` 切换，并在切换前后建立独立镜像写入边界。
- 切换识别状态跨输出事件和 64 KiB Unicode 安全分块保持，同时支持 C1 CSI、多参数私有模式，并排除 OSC、DCS、SOS、PM、APC 字符串中的伪切换序列。
- 同时监测 normal 与 alternate buffer 的 `onTrim`；alternate 滚屏裁剪、订阅不可用或镜像异常时，在合并不完整屏幕前保留已确认正文并永久切换为 ANSI 清理后的串行 append-only 回退。
- 新增同块 enter/content/exit、跨事件控制序列、64 KiB 边界、alternate trim、永久回退和控制码不泄漏回归；25 个非 UI 验证脚本与五组浏览器模拟已通过。
- 以已验收的同核心候选运行时晋升为 `4.1.4 / latest` 正式发布包；除入口横幅与日志头版本外，15 个运行文件的语义保持不变。生成发布包不等于已经上传 npm。

Fixes lost full-screen output when an alternate-buffer enter/content/exit sequence arrives in one output event, adds streaming cross-event transition boundaries and alternate trim detection, and permanently falls back before merging an incomplete screen. The accepted runtime is promoted to the 4.1.4 release package; package generation does not by itself mean npm publication.

## 4.1.3-local.18

- 会话输出恢复以 `session.output$` 为顺序来源，优先送入独立 XTerm 解析镜像；每次最多写入 64 Ki 字符，并避免在 Unicode 代理对中间分块。
- 清屏/复位识别状态跨输出事件和 64 Ki 分块保持；normal 与 alternate buffer 分别跟踪，按同文出现次数差分，既合并重绘又保留真实重复行。
- 镜像按需动态扩展 scrollback，绝不调用 `mirror.clear()`；若扩容失败、镜像写入失败、buffer 合并失败或 `onTrim` 检测到意外裁剪，先固化已确认正文，再在同一日志永久切换为串行 UTF-8 追加回退。
- 回退模式跨停止/恢复保持 append-only；停止期间输出不会在恢复后补写，恢复后仅追加新输出。
- 完全移除 `local.15/16` 的启动时间窗口、750 ms 缓冲和任意重复子串删除，避免长提示符或真实重复内容导致正常命令被误删。
- 活动日志“查看”依次等待解析链、有序文件写入和 fsync，然后创建唯一临时快照；设置页查看现有文件也只在点击时读取源文件并创建新快照，目录枚举仍只读元数据。
- 回归测试覆盖 Unicode 安全分块、跨事件/分块清屏、动态 scrollback、裁剪检测、双 buffer occurrence 差分、镜像失败回退、回退模式停止/恢复、立即查看、同名窗口和重连。

Uses a surrogate-safe XTerm mirror with persistent VT boundary parsing, dynamically grows scrollback without clearing it, and preserves confirmed text through a permanent serialized append-only fallback on trim or mirror failure. Stop/resume stays append-only, while View waits for parsing and fsync before opening a fresh snapshot.

## 4.1.3-local.16

- 将日志主输入从底层 `session.output$` 改为 Tabby 终端 Tab 的规范 `tab.output$`，与实际送入终端前端显示的数据保持同一来源和顺序；仅为兼容无该接口的旧宿主保留底层回退。
- 启动输出先短暂缓冲，再跨数据块边界识别并折叠重复片段，修复 `local.15` 因实际重放分块不同而无法去掉 Windows 登录横幅重复的问题。
- 用户输入前缓冲启动文本；一旦产生输入，立即完成启动日志写入，之后所有输出按实际次数原样记录，不对正常命令输出做去重。
- 查看活动日志前增加输出安静窗口并刷新启动缓冲、写入队列和文件描述符，避免终端已经显示但日志查看仍停留在旧磁盘快照。
- 回归测试改为使用 Tabby 终端级输出流，并覆盖不同数据块边界的启动重放、活动查看、用户输入后重复输出和重连。

Moves recording to Tabby's canonical terminal-tab output stream, collapses startup replays across chunk boundaries, and waits for displayed output to settle before opening the flushed log.

## 4.1.3-local.15

- 抑制连接启动五秒内、用户尚未输入前由终端输出流重放的相同初始文本块，避免 Windows 登录横幅等内容在纯文本日志开头重复；用户开始输入后不做内容去重，保留后续真实重复输出。
- 当前窗口“查看”日志前等待插件写入队列排空，并通过文件描述符同步到磁盘，再交给 Windows 打开，避免活动日志在记事本中显示为打开瞬间的旧内容。
- 查看过程中如果窗口已经重连或切换到新会话，拒绝打开旧会话文件，保持窗口、会话键和日志路径一一对应。
- 新增活动日志查看前刷新、启动重放去重、用户输入后重复内容保留和同名多窗口精确文件绑定测试。

Suppresses duplicated startup output replays while preserving intentional later repeats, and flushes the exact active window log to disk before opening it.

## 4.1.3-local.14

- 移除顶部标题策略及其标题监听；Tabby 顶部标题恢复由 Tabby、远程终端和用户自定义标题按原生逻辑管理，重命名会话时仍会同步当前已打开窗口名称。
- 移除脱敏诊断导出、日志保留天数、目录容量限制和立即清理日志功能；已有旧配置键保留但不再读取或执行。
- 日志设置中的“SSH 会话日志文件夹”改名为“会话日志管理”，删除标题下方说明文字和展开日志区域中的文件名匹配说明文字。
- 日志目录继续使用只读元数据枚举，不读取日志正文或主动下载 OneDrive 在线文件；用户点击查看时交给 Windows 打开，按系统规则下载在线文件。
- “目录全部日志”同时显示 `.log` 和 `.txt` 文本文档；新日志仍直接写入用户选择的普通目录，由 Windows/OneDrive 自行完成同步上传。

Removes title-policy, diagnostics export and automatic retention/cleanup controls; simplifies logging copy and preserves Windows/OneDrive Files On-Demand behavior with metadata-only listing and explicit-open hydration.

## 4.1.3-local.13

- 修复 Tabby 启动阶段配置服务尚未就绪时提前读取 Profile/分组，导致每次启动出现“会话列表暂不可用”红色误报的问题。
- 首次会话刷新现在等待 `ConfigService.ready$`；不提供该事件的兼容宿主仅在配置数组已可用时刷新，并保证初始化只执行一次。
- Profile/分组服务暂时读取失败时继续回退到 `config.yaml` 数据，只记录内部诊断和控制台警告，不再占用主界面状态栏；服务恢复后清除内部错误状态。
- 新增启动时序、无红色通知、配置回退和恢复清错回归测试。

Fixes the persistent red startup warning by waiting for Tabby's configuration readiness before the first session refresh. Temporary profile/group service failures now use saved configuration and diagnostics without showing a misleading status-bar error.

## 4.1.3-local.12

- 保持本地测试版本通道：预发布版本固定使用 npm `next`，正式发布守卫拒绝任何 `local`、`beta` 或 `rc` 版本进入 `latest`。
- 修正发布候选元数据、动态版本文案和验收状态；新增 `candidate:seal` 统一生成运行时完整性清单，并明确保持“未正式验收、未发布”。
- 新增 lockfile 和 Git 本地基线，提高构建复现与变更追踪能力。
- Profile/分组读取失败现在显示错误并保留安全回退；目录批量展开/折叠保存失败会回滚。
- 重命名 Profile 时迁移日志目录的旧名称和旧连接键映射，保存失败时同步回滚。
- 删除重复连接健康轮询；保留一秒健康检查和事件订阅。
- 弹窗支持 Escape、焦点圈定与关闭后焦点恢复；上下文菜单支持标准 menu/menuitem 角色和方向键、Home、End、Escape 操作。
- 新增顶部标题策略：固定显示会话名称，或允许远程 OSC 动态标题；Tabby 自定义标题不被覆盖。
- 新增日志保留天数、每目录容量限制和二次确认手动清理；跳过最近五分钟修改的日志，保护正在记录的会话。
- 新增脱敏诊断 JSON 导出，不包含 Profile 名称、主机、用户名、密码、密钥、日志路径或日志正文。
- 八套主题改为只维护 `src/shared/palettes.json` 一个数据源，构建时嵌入主界面运行文件。

Local test candidate with prerelease-safe publishing, reproducible dependency metadata, visible configuration failures, migrated logging aliases, keyboard-accessible dialogs and menus, title policy, guarded log retention, redacted diagnostics, and a single theme data source. It remains unpublished and awaits native Tabby acceptance.

## 4.1.3-local.1

- 常规增加“会话断开提醒”和双击识别延迟设置，支持中英文。
- 断开提醒使用单一状态弹窗，显示全部 SSH 窗口状态，并为每个窗口提供重新连接按钮。
- 浮动模式改为 Tabby 最左侧固定窄条，优化展开响应。
- 修正日志文件头版本标识和发布文档版本信息。

Adds optional session disconnect alerts, configurable double-click recognition delay and a responsive fixed floating rail. The single status dialog lists all SSH windows with per-window reconnect actions.

## 4.1.2

双击会话名称建立连接；单击名称在约 500 毫秒判别后展开或收起窗口列表，双击取消待执行的展开动作。左侧箭头立即展开或收起。每个 SSH 窗口新增重新连接、关闭按钮，与记录和查看并列；使用原生重连和关闭确认，分屏操作针对选定终端。支持中英文，保留既有配置、主题与日志功能。

Double-click a session name to connect. A single click toggles window rows after an approximately 500 ms recognition interval; double-click cancels that toggle. The arrow toggles immediately. Each SSH window adds Reconnect and Close beside logging actions, using native reconnection and close confirmation with targeted split-pane handling. Existing settings, themes and logging remain supported.


## 4.1.1

- 日志目录异步读取文件名、大小和时间，不再为分类自动读取旧日志文件头，避免该操作触发云端日志下载。
- 日志按文件名匹配；同名、改名或无法匹配的历史日志可使用“目录全部日志”。每次显示 100 条，可继续加载。主动查看仅联机文件仍可能触发对应文件下载。
- 同一会话的已开窗口默认折叠；手动展开在当前批次保留，全部关闭后重置。
- 常规增加 11–22 px 字体大小，中英文同步，列表行高与虚拟列表高度随之调整。
- 八套主题适配顶部标签栏，当前标签使用底色和边框高亮，取消当前标签横线及序号/名称间的装饰竖线。
- 保留会话、日志路径、凭据保护、主题、原生编辑、转发诊断和现有设置。
- 维护者报告本地测试通过；自动化覆盖模拟云端文件、设置、列表及八套主题，真实 OneDrive 验证来自维护者反馈。

Uses asynchronous metadata-only log listing, adds filename/all-directory browsing, collapsed window rows and adjustable sidebar font size, and refines all eight themed tab strips. Preserves existing settings and recording behavior.


## 4.1.0

- Tabby 设置入口统一命名为“会话管理套件 / Session Suite”，保留原设置页 ID，仍只注册一个设置入口。
- 设置页分为“常规 / General”“日志 / Logging”“外观 / Appearance”，共用原有配置。
- 常规提供语言、固定/浮动、面板宽度和会话信息展开状态；外观提供八套主题、主界面和终端同步、恢复原配色。
- 保留已恢复的日志布局、原生新建会话、所有日志功能和其他会话管理功能；不更改已有配置键和日志数据。
- 19 项验证与四组浏览器检查覆盖中英文、三个页签、共享设置、保存失败回退和窄窗口。维护者已报告实机与原生插件库安装正常。

Unifies the existing settings entry as Session Suite with General, Logging and Appearance tabs, preserving configuration and behavior.

## 4.0.4

- 日志设置页先显示内容，再分批统计日志，避免统计异常阻断页面显示。
- 显式导入 Buffer，兼容未提供全局 Buffer 的加载环境。
- 同一目录每轮统计只读取一次；不可读文件、单个会话或映射错误被隔离并显示，关闭页面后取消剩余任务。
- 保留 4.0.3 日志布局和原生新建会话、既有设置和日志文件。
- 新增缺少全局 Buffer、文件读取失败、映射异常及关闭取消的验证；实机复验待完成。

Shows logging settings before deferred file scans and isolates initialization/read errors instead of leaving a blank page.

## 4.0.3

- 逐项恢复旧版日志页面的布局：标题图标与说明、相连的路径输入和浏览按钮、固定比例会话列、日志数量按钮、展开区路径和右侧筛选工具、文件列表和底部说明。
- 会话显示实际日志文件数；刷新目录时重新读取，不以筛选结果代替总数量。
- 保留 4.0.2 原生新建会话、双语、主题、日志引擎和所有既有设置。
- 模拟宿主布局与功能检查通过；实际 Tabby 显示需用户确认。

Restores the earlier logging settings structure and file-count controls while preserving native session creation and saved configuration.

## 4.0.2

- 新建会话使用 Tabby 原生会话编辑页面；保留原生协议模板选择和完整设置。
- 从分组菜单新建时预选实际分组 ID；从顶部新建时分组留空，不继承模板分组。
- 允许用户在原生页面修改分组；取消不创建记录，保存失败保留草稿重试。
- 保留 4.0.1 日志布局和既有功能与设置；原生页面的翻译由 Tabby 自身控制。

New sessions use the native Tabby editor, preselecting the context group or leaving the root group empty.

## 4.0.1

- 恢复日志设置的分区布局、分组目录树和紧凑日志列表。
- 日志筛选和排序放回展开的列表；按钮保持完整横排，适配中英文和窄窗口。
- 保留自动日志、命令记录、路径映射、日志文件格式和全部既有设置。
- 浏览器模拟宿主检查覆盖八套主题和中英文；本版本等待原生 Tabby 实机复验。

Restores the structured logging settings layout and responsive controls without changing the logging engine or saved configuration.

## 4.0.0

- 以已完成试用的重写版本为基础整理发布。维护者反馈在原 Tabby 环境验证后未发现问题。
- 替换原会话管理实现、日志引擎、日志设置页和主界面样式；原两个插件不是运行时依赖或隐藏回退。
- 保留会话和文件夹、收藏、最近记录独立清理、窗口编号和焦点、日志控制、路径设置、八套主题与双语、数据管理、批量操作及端口检查。
- 保留配置键、Profile ID、设置页 ID、日志映射位置、历史日志和备份/端口文件格式。
- 增加可独立构建的维护源码、验证入口、第三方许可证和来源说明。
- 本次从 4.0.0-rc.1 转为 4.0.0 只更新版本标识和发布材料，没有新增功能或改动运行逻辑。

Maintainer-tested rewritten release, preserving features and stored configuration. Compared with the accepted release candidate, this preparation changes version labels and release materials only. It does not itself upload to GitHub or publish npm.

## 3.6.0

新增流动玻璃和现代渐变，形成八套主题。

## 3.5.2

最近记录移除/清空独立于保存会话删除。

## 3.5.1

端口检查“查看”改为独立详情弹窗。

## 3.5.0

新增可选择对象的端口转发运行/本地绑定检查。

