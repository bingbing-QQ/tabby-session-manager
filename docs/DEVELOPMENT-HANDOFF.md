# 4.1.6 开发交接

2026-12-16。维护者在 Windows 的 Tabby 1.0.238 中实测并确认 [4.1.6-beta.6](https://github.com/bingbing-QQ/tabby-session-manager/commit/f7604a2d3e37e68fa31553fcb6a9aa519de2836b) 通过验收。4.1.6 正式包以该版本为基础。此前以 beta.3 准备的同名包已废弃。macOS 和 Linux 保持实验性支持。

- 验收 TGZ 的 SHA-256 为 `6c3217afead1c8c4897b5f4e6128008e217f244b64338ba5d81bd80942045003`。本机安装的 40 个文件均与包内原始字节一致。源码重建得到同一 TGZ。正式运行文件中 17 个逐字节相同，另两个只改入口横幅和日志头的版本号。
- 运行时行为沿用 beta.4 的时间戳规则、beta.5 的快照边界和 beta.6 的增量处理。注意查看时的文件同步、临时副本及系统查看器属于不同环节。故障复测应分别核对，再比对行号、时间戳和文件字节。
- 维护源码在 `src/`。使用 Node.js 24、npm 11，运行 `node scripts/build.cjs`、`git diff --exit-code -- dist`、`node scripts/check-desktop.cjs`，按下文的通用环境准备界面测试。用户配置、日志、原始验收包及联网发布证明均保留在仓库之外或忽略目录。
- 后续维护从正式 [v4.1.6](https://github.com/bingbing-QQ/tabby-session-manager/tree/v4.1.6) 和最新 main 核对。仓库保留的是封包阶段的发布检查初始值，`published: false` 只描述封包时点。线上版本以 npm 和 GitHub 发行记录为准。参阅[验证记录](VALIDATION-v4.1.6.md)与[发布流程](PUBLISHING.md)。

## 4.1.6-beta.6 开发记录

2026-12-16。用户在 beta.5 上发现，SSH 测试输出已停止并返回提示符，“会话信息 → 查看”仍长时间显示“正在准备日志”。本版在 beta.5 的点击快照基础上改善分段到达、软换行及包含终端控制序列的性能。保留 beta.4 时间戳策略。当前为本地测试版，正式基线仍为 4.1.5。

## 复现与修复

- 先输入测试命令，再生成 776 批、每批 20 行的带序号文本。每批在第一行中部和最后一个 CR、LF 之间断开，结束时发回提示符，立刻查看。旧版仅优化整行 CRLF 和有限的屏幕状态，遇到分片时经常反复扫描全部历史行。终端已经显示提示符时，日志队列可能仍有大量未处理数据。截图无法确定原始 SSH 分包方式，回放采用合成数据。
- `src/logger/logging-core.js` 的 `queueMirrorText` 将未开始的写入放入有界队列。每组最多 512 个片段和 65,536 个 UTF-16 代码单元，超大输入单独分块。查看、调整尺寸、命令注记和持久化都会截断当前组。每个片段保留自己的时间戳和重绘结果。`writeMirrorBatch` 在 XTerm 写入回调中处理下一帧，交由解析器调度时间片。同步回调改用微任务，防止递归堆栈增长。
- `readTerminalWindow` 从屏幕与滚动历史相交的完整逻辑行开始读取。仅当历史缓冲区和边界行对象保持不变、屏幕尾部与已有记录一致时才增量更新。软换行会合并，半行延续时保留原时间戳。重绘、重排、清屏或缺少可靠边界时，回到完整屏幕比对。追加遇到已保存的行被修改时，废弃原追加位置。镜像失效后，尚未写完的片段按顺序进入追加模式。
- `verification/browser/timestamp-xterm.cjs` 第 10 组检查半行、分片、命令注记、窄窗口、外观控制、时间戳开关及两次查看的边界。用读取行数的上限捕获重复全量扫描，避免依赖测试主机速度。`verification/live-log-view.cjs` 还检查组内镜像失效的降级路径。

## 复验 beta.6

执行 `node scripts/build.cjs`、`node scripts/seal-local-candidate.cjs`、`node scripts/verify.cjs`，依下文配置本机 XTerm 或锁定的 npm 解析器并执行 `node scripts/verify-ui.cjs`。用 `node scripts/prepare-local-candidate.cjs --destination <新目录>` 离线验证测试包。详见[本版验证记录](VALIDATION-v4.1.6.md)。原生 SSH 和系统文件关联仍须独立验收。保留原版和新版 TGZ 以供离线安装及回退。

## 4.1.6-beta.5 查看超时历史

2026-12-16。本次沿用 beta.4 的时间戳总开关规则，修复活动 SSH 会话持续输出时点击“查看”误报 `FLUSH_FAILED`。当前仅准备本地测试版，正式发布基线仍为 4.1.5。需要单独验收 beta.5。

### 活动日志查看

- **复现条件**  旧版将整个输出队列的解析、写入和同步与 5 秒定时器竞速。突发 6,880 行时，健康的队列也会超时。等待队列排空后原文件内容完整。单次 XTerm 写入丢失回调仍有独立的超时和降级保护。
- **点击边界**  `src/logger/logging-core.js` 中的 `viewSessionLog` 调用 `persistRecording`，同步将检查点插入当前记录队列。后续输出排在检查点之后。镜像模式保留该时刻的不可变文本，追加模式按已同步的字节长度读取。生成副本和调用系统查看器都在队列之外。设置页浏览历史文件仍走磁盘复制。
- **并发和错误**  同一连接同时只准备一个副本。停止、重连、关闭、重新录制和恢复后应丢弃失效请求。真实同步失败、临时副本失败、系统打开失败分别返回 `FLUSH_FAILED`、`SNAPSHOT_FAILED`、`OPEN_FAILED`。后两种失败不会改变录制状态。
- **吞吐量**  普通 CRLF 整行可在时间戳前缀一致且屏幕允许追加时合批，单批最多 64 Ki 个字符。增量写入按已经保存的行数追加。控制序列、软换行、重排、命令注记和备用屏幕需要重新核对屏幕内容。局部滚动区不能合批，否则固定行上的中间帧可能被覆盖。请保留 `verification/browser/timestamp-xterm.cjs` 对 X、Y 两次输出的断言。
- **界面**  `src/suite-features.methods` 和 `src/session-ui.methods` 在会话信息、打开的窗口和会话日志弹窗共用按连接区分的等待状态。提示由 `src/shared/locales.json` 提供。等待期间仍可切换窗口、停止记录或打开目录。

### 复验 beta.5

在 Node.js 24 下执行 `node scripts/build.cjs` 和 `node scripts/seal-local-candidate.cjs`，用 `node verification/live-log-view.cjs` 单测超时、快照边界、失败恢复和连接更换。再执行 `node scripts/verify.cjs`、下文的界面验证及 `node scripts/prepare-local-candidate.cjs --destination <新目录>`。参见[本版验证记录](VALIDATION-v4.1.6.md)。安装时先关闭 Tabby，备份插件和配置，并保留之前的本地 TGZ 以便回退。实际 SSH 和系统查看器的验收结果须另行记录。

## 4.1.6-beta.4 时间戳开关历史

2026-12-16。本次测试版取代 4.1.6-beta.3 和由它生成的未发布 4.1.6 封包。发布基线仍为 4.1.5。新行为需要独立验收，不能复用旧版验收和封包证明。

- `src/logger/logging-core.js` 将总开关默认值改为 false。`src/logger/timestamp.js` 的 `isTimestampEnabled` 由日志记录和设置界面共用。只有总开关明确开启，保存的 SSH 会话、临时窗口和新会话才默认带时间戳。会话 ID 对应的 false 表示本次全开后的例外。
- `timestamp-config.js` 将总开关和清除单会话例外放在一次保存中。逐项修改只更新对应 ID。总开关关闭时，`logging-settings.js` 禁用单项控件，同时阻止排队中的旧操作写回。保存失败后恢复原值。切换不改变自定义格式，也不启动或停止原有记录任务。
- 安全备份写入各 SSH 会话的实际状态。空白配置恢复使用原始总开关和新会话 ID。合并到有 SSH 会话的配置保留目标开关和格式。普通导入和复制跟随总开关。旧配置未写入总开关时默认关闭，开关首次打开重置旧例外。
- 回归测试位于 `verification/timestamp-*.cjs`、`suite-settings.cjs` 和 `verification/browser/log-settings.cjs`。修改源码后执行 `node scripts/build.cjs`、`node scripts/seal-local-candidate.cjs` 再运行下文的复验。验收前不得执行正式发布。

## 4.1.6-beta.3 与原封包历史

2026-12-15。4.1.6 从已验收的 4.1.6-beta.3 构建，上一正式版本为 4.1.5。维护者在 Windows 的 Tabby 1.0.238 上试用后反馈未发现问题。macOS 与 Linux 为实验性支持。详见[验证记录](VALIDATION-v4.1.6.md)。

## 这一版的改动

- `src/shared/desktop-paths.js` 解析本机绝对路径、用户主目录、Linux XDG 和便携目录。自定义配置与系统默认配置隔离。同步过来的异系统路径无效时，需在本机重新选择。保留 Windows 原有映射路径。
- `src/logger/logging-core.js` 和 `logging-settings.js` 按原始会话 ID 选择日志目录。备用文件保留旧小写 ID，同时记录精确 ID。旧记录有歧义时放弃自动匹配。显式清空目录后使用默认目录。单会话的自动日志开关优先于全局默认值。
- 目录、自动记录、命令记录、分组折叠、时间戳恢复及设置页的常规和外观选项共用 `timestamp-config.js` 中按配置对象区分的队列。保存失败时先回滚再处理下一项。已有日志继续写入原文件，新窗口读取已提交的配置。命令记录只在启用保存成功后开始。时间戳仍从下一条新行生效。
- `src/suite-features.methods` 兼容旧串口 `device` 字段，传给宿主时转换为 `port`。批量连接逐项复核生产确认要求。批量和单项编辑共享写入队列，保存失败时只撤回仍与本次写入相同的字段。
- macOS 默认快捷键为 ⌘+⌥+S。Windows 和 Linux 保持 Ctrl+Alt+S。端口诊断优先确认本地绑定结果，系统工具或权限不足时允许缺少进程详情。

## 旧版复验流程和通用环境

使用 Node.js 24 和 npm 11。维护源码在 `src/`。下面的检查适用于公开源码。正式构建已封存，重新构建后核对差异即可。保留 `verified-candidate.json` 中的验收版摘要。

```sh
node scripts/build.cjs
git diff --exit-code -- dist
node scripts/check-desktop.cjs
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install playwright install chromium
```

设置环境变量 `TABBY_USE_PACKAGED_XTERM=1`、`TABBY_UI_BROWSER=chromium` 后运行 `node scripts/verify-ui.cjs`。本机使用 Edge 时将浏览器改为 `msedge`，清除前一变量并将 `TABBY_TERMINAL_BUNDLE` 指向 Tabby 自带的 `tabby-terminal/dist/index.js`。核对解析器结果为 PASS。

重点回归位于 `verification/log-directory-isolation.cjs`、`suite-settings.cjs`、`serial-profile.cjs` 和 `desktop-paths.cjs`。核心脚本由 `scripts/verify.cjs` 自动收集。界面测试使用模拟宿主，解析器在 Node 中运行。两者均不能代替原生验收。

## beta.3 与旧正式封包交接

1. 跨平台测试分支为 `codex/cross-platform`。验收构建是 `e26e395`，[第 19 次运行](https://github.com/bingbing-QQ/tabby-session-manager/actions/runs/49565353021)的四台测试机生成了同一份 TGZ。
2. 正式版保留验收包的全部运行逻辑，仅替换了两个版本标识。自动化运行中的浏览器页面均使用模拟宿主。Windows 原生验收来自维护者对测试版的实际使用反馈。
3. 在正式版源码上，`check-desktop.cjs` 会打包、核验安装包清单、在临时目录逐文件验证离线安装并卸载。正式发布另行校验维护者保留的原始候选包。详见[发布流程](PUBLISHING.md)。
4. 线上状态以 npm 和 GitHub 查询结果为准。本地封存不代表已上传。用户配置、日志、备份、验收包与在线准备凭证都不应提交到仓库。
