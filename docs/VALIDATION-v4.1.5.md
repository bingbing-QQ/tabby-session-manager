# 4.1.5 验证记录 / Validation

2026-12-15，Windows，目标宿主 Tabby 1.0.238。

维护者确认已在原生 Tabby 中实际使用并验收 4.1.5-beta.6。正式版构建核对了验收包、候选摘要、锁文件和 18 个运行文件。其中 16 个文件的内容完全相同，另外两个文件只更新了入口横幅和日志头的版本号。

## 正式构建验证

| 范围 | 结果 |
| --- | --- |
| 核心脚本 | 33 项通过，涵盖会话、导入导出、备份、日志、主题、转发诊断和发布检查 |
| 界面 | 五组浏览器套件通过，使用真实组件和模拟宿主 |
| 时间戳和布局 | 64 组时间戳界面、128 组自适应布局、48 组临界宽度检查通过，覆盖中英文和八套主题 |
| 解析器 | 本机 XTerm 5.5.0 的 9 组场景通过，包含 write、fsync、close 故障后的恢复 |
| 日志与会话异常 | 包含 13 组日志恢复检查和 18 组会话持久化检查 |

## 关键回归

- 写入失败后恢复时保留现有文件字节，等待旧写入、解析和句柄清理，再按文件实际末尾追加。正常停止与继续、半行、重复错误、重连及多窗口隔离均有验证。
- 导入失败按宿主分配的 ID 撤回会话与关联标记。会话编辑和生产连接确认等操作保存失败后恢复旧值。SSH 用户名大小写保留。
- 后台扫描与慢速浏览不会自动提交目录草稿或抢走焦点。主保存失败时回滚，备用记录失败时保留已生效的新目录并显示双语提示。未生成日志时打开配置目录。
- 时间戳只影响保存成功后开始的新行。日志列表使用单行文件名、省略提示和自适应工具栏。

## 验证边界

维护者反馈和自动化证据分别记录。真实 XTerm 测试在 Node 中运行。文件系统异常使用隔离测试数据模拟，无法还原存储故障本身已经破坏的内容。未进行所有网络、云同步、长时间 SSH 负载或其他操作系统组合的原生自动化验收。

The maintainer accepted 4.1.5-beta.6 in Tabby. The stable build preserves all 18 runtime files apart from two version labels. All 33 core checks, five browser suites and nine real XTerm parser scenarios passed. Browser tests use a simulated host. Native long-running SSH workloads and every storage or network environment are outside the automated coverage.
