> 下文保留截至 4.1.5 的重写记录。4.1.6 的跨平台支持范围和测试结果见[兼容说明](COMPATIBILITY.md)与[验证记录](VALIDATION-v4.1.6.md)。

# 重写范围与证据

本记录涵盖截至 4.1.5 的实现。稳定回退版本需以用户已安装的正式版本为准。

## 替换范围

- 原 SessionManagerService 的 130 个方法/构造入口在新源码中重新实现，包括生命周期、会话/目录操作、解析器、数据读写、主界面和菜单。维护源码位于 src/session-replacement.methods、src/session-ui.methods。
- 原日志引擎由 src/logger/logging-core.js 替换；日志设置页由 logging-settings.js 替换；logging.js 是新的 Tabby/Angular 接入层。
- 原主界面 CSS 由 src/session.css 替换。八套确认的主题颜色是兼容数据，保持原参数；不声称这些色值是独占设计。
- 后续追加的功能方法保存在 src/suite-features.methods；双语、宿主主题同步、对比度、共享凭据保护和转发检查保存在 src/shared/。它们属于最初归档之后的后续开发，继续使用新的基础实现。
- 构建仅读取 src，不读取原归档、work/review、原 logging.js 或任何 Manus 服务。发布包不夹带旧运行代码作为回退。

## 验证与限制

原会话类中 117 个非短小实现的规范化方法指纹与新实现均不同。原始代码不随指纹清单分发。指纹差异只能作为替换核对，不能单独证明独创性，也不能把重命名/排版差异当作重写依据。本次实际编写了新的方法实现、日志状态模型、设置渲染和样式。

4.1.5 自动化包含 33 项核心脚本、五组 Windows Edge 模拟宿主套件和九组 XTerm 解析测试。4.1.4 日志验证覆盖 64 KiB 字符安全分块、跨事件/分块 clear/reset、跨事件 alternate-buffer 切换、C1 CSI 与控制字符串排除、动态 normal scrollback、normal/alternate `onTrim` 观测、normal/alternate occurrence 差分、镜像失败或裁剪后同文件 append-only 回退、回退模式停止/恢复、停止期间排除、解析和 fsync 后新快照、同名窗口与重连。

运行实现不会调用 `mirror.clear()`；无法创建镜像、扩容/写入/合并失败、无法监测 alternate 裁剪或检测到 normal/alternate 意外裁剪时，会在合并不完整屏幕前保留已确认 transcript，并在该日志余下生命周期（包括停止/恢复）使用串行 UTF-8 append-only 回退。回退保留 ANSI 清理后的可打印输出流，不模拟二维光标覆盖，因此全屏重绘的中间状态可能保留。

维护者已在 Tabby 中实际使用并验收 4.1.5-beta.6。4.1.5 对应运行文件仅修改插件版本横幅和日志头版本。自动化仍不能代表真实 Tabby 1.0.238、真实 ConPTY/SSH、全屏程序、OneDrive 和权限环境的所有组合。当前包 `private=false`、`publishConfig.tag=latest`；生成发布包与实际上传 npm 是两个独立状态。

## 数据兼容

| 项目 | 处理 |
| --- | --- |
| sessionManager / autoSessionLogger | 保持配置键与原有默认设置；不重置语言、主题或路径 |
| Profile ID、目录 ID | 不批量重建，编辑/移动/撤销按唯一 ID |
| session-log-manager 设置页 ID | 保留 |
| 日志目录映射 | 保留原 APPDATA/Tabby/tabby-session-log-manager.json 与主目录映射位置；新映射写入采用临时文件加重命名 |
| 旧日志 | 按文件名中的会话标记或名称匹配，支持查看目录全部日志，列表不读取正文 |
| 日志文件 | 保留日期时间_会话名_短ID，独占创建，重连新文件、同次连接续写 |
| 备份 | 保留 schemaVersion 1/2 和密码/私钥排除边界 |
| 端口规则交换 | 保留 tabby-session-manager-port-forwarding 格式、schemaVersion 1 |
| 自动日志/输入记录 | 保留原默认值和已有偏好；自动日志默认开启，输入记录默认关闭 |

## 来源和许可

最早归档由维护者说明为 Manus 生成。新实现旨在脱离该运行实现，不表示能删除历史声明或第三方许可；旧日志模块 MIT 声明及 Tabby、StyleKit MIT 通知保留。后续新代码采用项目 Apache-2.0 声明。

由于实现者已经接触旧代码，本次不宣称严格 clean-room（洁净室）开发，也不出具无侵权证明。AI 重写同样不能自动证明代码完全原创。发布前仍应保留来源资料并完成实际宿主验收。


