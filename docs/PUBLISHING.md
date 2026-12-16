# 4.1.6 正式发布流程

使用维护者已验收的 4.1.6-beta.6 和[发布检查](RELEASE_CHECKLIST.md)。本版此前基于 beta.3 生成的同名附件和上线准备记录已作废。请核对 TGZ 摘要及来源提交。

1. 在独立的发布目录保留原始验收包 `artifacts/accepted-candidate/tabby-session-manager-4.1.6-beta.6.tgz`，检查 SHA-256 与 `release-readiness.json` 一致。保留 `verified-candidate.json`。正式包封存时只允许两个运行文件的版本标识变化。
2. 从最终提交重建，在 Windows 本机和 GitHub Actions 上运行核心检查、隔离安装和界面测试。检查 XTerm 结果为 PASS。维护者原生验收单独记录。
3. 在线准备使用 `node scripts/prepare-npm-release.cjs`。该步骤核对账户、权限、现有版本和受控包，再使用 `node scripts/check-release.cjs` 核查。已填写的在线证明仅在本次发布目录保留，有效期为 24 小时。摘要须与离线产物一致。
4. 确认目标版本尚未发布并取得发布授权后，仅对该包执行一次 `node scripts/publish-verified-release.cjs --confirm 4.1.6`。按 npm 官方提示完成双重认证。遇到超时或返回不明确先回查注册表的指定版本、latest 和完整性值。
5. 核对 main、v4.1.6 和发行附件源码指向同一提交。确认公开 npm 包与 TGZ 相同。上传安装 ZIP、源码 ZIP、TGZ 和 SHA256SUMS.txt，核对后将 GitHub Release 设为最新正式版。另查 Tabby 插件搜索索引，索引可能延迟更新。

## 4.1.6-beta.6（历史记录）

2026-12-16。本轮准备本地测试包，复验分段输出、自动换行和终端重绘对日志查看速度及内容的影响。保留测试包、运行文件摘要和[验证记录](VALIDATION-v4.1.6.md)。按[发布检查](RELEASE_CHECKLIST.md)核对本版的实机结果，记录维护者验收结论后再准备正式版。此前的验收、封包与在线证明仅供历史核对。

## 4.1.6-beta.5（历史记录）

2026-12-16。本轮针对持续输出时“会话信息 → 查看”超时的问题生成新的本地测试包。保留测试包、运行文件摘要和本次验证结果。正式封包前，先按[发布检查](RELEASE_CHECKLIST.md)核对维护者对 beta.5 的实机验收，再从实际验收过的包重新准备正式版。此前的 4.1.6 包和在线准备证明仅供历史核对。

## 4.1.6-beta.4（历史记录）

2026-12-16。时间戳规则已更新，原 4.1.6 封包已被取代。需要重新确认本版原生验收，再从新候选包生成正式包。详见[开发交接](DEVELOPMENT-HANDOFF.md)。

# 4.1.6 发布流程（旧封包历史）

Windows 维护者已验收 4.1.6-beta.3，正式构建与验收包的差异见[验证记录](VALIDATION-v4.1.6.md)。构建与离线复验见[开发交接](DEVELOPMENT-HANDOFF.md)。对外说明须保留 macOS 和 Linux 实验性支持及实际测试范围。

1. 在与待发布提交一致的独立维护目录进行在线准备。将原始验收包保留在 `release-readiness.json` 指定的本地路径。脚本会核实其 SHA-256 和全部运行文件。公开源码中不附带原始包。
2. 用已获维护权限的 npm 账户执行 `node scripts/prepare-npm-release.cjs`。它只检查账户、维护权限、版本占用、构建及隔离安装，不上传。保持在线证明和 `artifacts/npm-release/` 目录配套，证明有效期为 24 小时。请勿把已填入本机证明的 `stable-publication.json` 提交到仓库。
3. 执行 `node scripts/check-release.cjs`，核对本次 TGZ 与拟上传附件的 SHA-256。核实分支、提交与版本标签目标。确认公开发布后执行 `node scripts/publish-verified-release.cjs --confirm 4.1.6`，脚本只上传已校验的 TGZ。
4. 如上传结果不明确，先回查 npm 的指定版本、latest 和 tarball 完整性。核实主分支、标签、GitHub Release 和下载附件指向同一构建。避免重复发布。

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
