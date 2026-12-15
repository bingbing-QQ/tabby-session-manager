# 4.1.6 跨平台开发交接

2026-12-15。正式基线为 4.1.5，开发分支为 `codex/cross-platform`，当前测试版为 `4.1.6-beta.3`。目标宿主为 Tabby 1.0.238。Windows 是实机验收平台。macOS 与 Linux 在实机验收前标注实验性支持。

## 这一版的改动

- `src/shared/desktop-paths.js` 解析本机绝对路径、用户主目录、Linux XDG 和便携目录。自定义配置与系统默认配置隔离。同步过来的异系统路径无效时，需在本机重新选择。保留 Windows 原有映射路径。
- `src/logger/logging-core.js` 和 `logging-settings.js` 按原始会话 ID 选择日志目录。备用文件保留旧小写 ID，同时记录精确 ID。旧记录有歧义时放弃自动匹配。显式清空目录后使用默认目录。单会话的自动日志开关优先于全局默认值。
- 目录、自动记录、命令记录、分组折叠、时间戳恢复及设置页的常规和外观选项共用 `timestamp-config.js` 中按配置对象区分的队列。保存失败时先回滚再处理下一项。已有日志继续写入原文件，新窗口读取已提交的配置。命令记录只在启用保存成功后开始。时间戳仍从下一条新行生效。
- `src/suite-features.methods` 兼容旧串口 `device` 字段，传给宿主时转换为 `port`。批量连接逐项复核生产确认要求。批量和单项编辑共享写入队列，保存失败时只撤回仍与本次写入相同的字段。
- macOS 默认快捷键为 ⌘+⌥+S。Windows 和 Linux 保持 Ctrl+Alt+S。端口诊断优先确认本地绑定结果，系统工具或权限不足时允许缺少进程详情。

## 复验

使用 Node.js 24 和 npm 11。维护源码在 `src/`。提交前检查生成的 `dist/` 和摘要，不手工编辑生成文件。只有确认源码改动后才运行候选版封存命令。复验已有提交时，可跳过封存并用 `git diff --exit-code -- dist` 检查重建结果。

```sh
node scripts/build.cjs
node scripts/seal-local-candidate.cjs
node scripts/check-desktop.cjs
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install playwright install chromium
```

设置环境变量 `TABBY_USE_PACKAGED_XTERM=1`、`TABBY_UI_BROWSER=chromium` 后运行 `node scripts/verify-ui.cjs`。本机使用 Edge 时将浏览器改为 `msedge`，清除前一变量并将 `TABBY_TERMINAL_BUNDLE` 指向 Tabby 自带的 `tabby-terminal/dist/index.js`。核对解析器结果为 PASS。

重点回归位于 `verification/log-directory-isolation.cjs`、`suite-settings.cjs`、`serial-profile.cjs` 和 `desktop-paths.cjs`。核心脚本由 `scripts/verify.cjs` 自动收集。界面测试使用模拟宿主，解析器在 Node 中运行。两者均不能代替原生验收。

## 发布前

1. 对照[自动化记录](https://github.com/bingbing-QQ/tabby-session-manager/actions/workflows/verify.yml)核对同一提交的 Windows、Ubuntu、Intel Mac 和 Apple Silicon 任务、实际架构、包摘要及安装卸载结果。排队和取消均不计通过。
2. 在 Windows 备份插件、配置和映射后安装同一份 TGZ。重启 Tabby，核对已有会话和目录、快捷键、双语主题、测试连接、窗口日志、时间戳、浏览与文件夹操作。记录维护者对本版的验收结果和未覆盖项目。
3. 通过后将原包保存在本地 `artifacts/accepted-candidate/`，更新稳定版清单、锁文件、验收来源、候选包哈希和发布文档。保留原始候选摘要。构建后执行 `node scripts/seal-stable-release.cjs`，只允许入口横幅与日志头中的版本号变化。重复自动化验证。
4. 单独核对发布授权、npm 账号、版本可用性和目标提交。正式包、主分支、标签和发行页须对应相同版本。公开仓库和安装包不得包含真实配置、用户日志或本机备份。
