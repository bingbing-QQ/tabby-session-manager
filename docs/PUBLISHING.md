# 4.1.6 候选版

当前候选版的构建、测试和晋级要求见[开发交接](DEVELOPMENT-HANDOFF.md)。执行正式封包前，必须单独记录该候选版的维护者验收结果。请勿套用下方旧版脚本和验收记录。

# 4.1.5 发布流程（历史记录）

本版的稳定版本号为 `4.1.5`，npm 通道为 `latest`。维护者已在 Tabby 中使用并验收 `4.1.5-beta.6`。本地准备不改变 npm 或 GitHub 的发布状态。

## 构建和检查

使用 Node.js 24 与 npm 11，在项目根目录执行以下命令。

```powershell
node scripts/build.cjs
node scripts/verify.cjs
npm.cmd pack --dry-run --ignore-scripts
```

浏览器验证还需要 Microsoft Edge 和项目指定的 Playwright。设置 `TABBY_TERMINAL_BUNDLE` 指向本机 Tabby 内置的 `tabby-terminal/dist/index.js`，然后执行 `npm.cmd run test:ui`。若输出中有 SKIP，请检查路径。完整发布验证包括真实 XTerm 解析场景。

公开源码可重建运行文件并执行上述检查。受控发布另需维护者资料中的原始验收包，保存在 `artifacts/accepted-candidate/`。验收包不会随用户安装包、公开源码或 GitHub 源码批次分发。其 SHA-256 和原始摘要分别记录在 `release-readiness.json`、`verified-candidate.json`。该版本已完成稳定版封存，后续重建无需再次封存。

## 发布准备

1. 在维护者资料根目录执行 `.\Publish-4.1.5.ps1 -Step Check` 核对资料。建议先同步并验证 GitHub 目标提交，再创建对应标签和发行草稿。网页上传源码时保持目录结构，核对旧版多余文件。
2. npm 账号需要是包维护者 `bingbing77`。如需重新登录，执行下方命令，按提示完成浏览器验证。
3. 执行 `.\Publish-4.1.5.ps1 -Step Prepare`。脚本核对账号、维护权限、目标版本和最新版本，执行核心验证、封包、清单核对、隔离安装和卸载，然后比对 GitHub 附件与待发布包。在线准备证明有效期为 24 小时。

```powershell
npm.cmd login --auth-type=web --registry=https://registry.npmjs.org/
npm.cmd whoami --registry=https://registry.npmjs.org/
```

## 公开发布与回查

维护者决定公开发布且 Prepare 完成后，单独执行 `.\Publish-4.1.5.ps1 -Step Publish`。脚本重新验证证明与包内容，检查目标版本仍可用，并使用确认的 tgz 进行一次上传。请勿直接执行 `npm publish .`。

上传后如果查询仍在等待或结果不明，先只读核对确切版本和 latest，避免重复发布。

```powershell
npm.cmd view tabby-session-manager@4.1.5 version --registry=https://registry.npmjs.org/ --prefer-online
npm.cmd view tabby-session-manager@latest version --registry=https://registry.npmjs.org/ --prefer-online
```

两次回查符合预期后核对 GitHub 说明、标签、三个下载包及 SHA-256 清单，再发布 GitHub 草稿。最后检查 Tabby 插件索引和实际安装版本。索引可能晚于 npm 更新。
