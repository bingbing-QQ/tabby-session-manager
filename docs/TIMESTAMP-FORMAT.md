# 时间戳自定义格式 / Custom timestamp format

[时间戳设置 / Timestamp settings](TIMESTAMPS.md)

时间戳只写入日志文件，终端显示不变。所有启用时间戳的会话共用同一个格式。总开关默认关闭。每次开启后所有会话都启用时间戳，可再单独禁用或启用。

“默认格式”是 `YYYY-MM-DD HH:mm:ss`，使用本机本地时间、24 小时制。实际日志前缀为 `[2026-12-15 14:32:08] `，外层方括号和后续空格由插件自动添加。

自定义格式支持下表中的 Moment 风格标记。插件使用自己的格式解析器，不执行脚本。`strftime` 的 `%Y`、Java 的 `yyyy` 和未列出的 Moment 标记不受支持。

## 支持的标记

| 标记 | 含义 | 示例 |
| --- | --- | --- |
| `YYYY` / `YY` | 年 / 年后两位 | `2026` / `26` |
| `Q` / `Qo` | 季度 / 英文序数 | `4` / `4th` |
| `M` / `MM` | 月 / 补零月份 | `1` / `01` |
| `MMM` / `MMMM` / `Mo` | 英文月缩写 / 英文全名 / 序数 | `Jan` / `January` / `1st` |
| `D` / `DD` / `Do` | 日 / 补零日期 / 序数 | `5` / `05` / `5th` |
| `DDD` / `DDDD` / `DDDo` | 年内第几日 / 三位补零 / 序数 | `60` / `060` / `60th` |
| `d` / `do` | 星期数字（周日为 0）/ 序数 | `2` / `2nd` |
| `dd` / `ddd` / `dddd` | 英文星期名的前两个字母 / 缩写 / 全名 | `Tu` / `Tue` / `Tuesday` |
| `E` | ISO 星期（周一 1，周日 7）| `2` |
| `W` / `WW` / `Wo` | ISO 周数 / 补零 / 序数 | `1` / `01` / `1st` |
| `GGGG` / `GG` | ISO 周所属年 / 后两位 | `2026` / `26` |
| `H` / `HH` | 24 小时（0–23）/ 补零 | `2` / `02` |
| `h` / `hh` | 12 小时（1–12）/ 补零 | `2` / `02` |
| `k` / `kk` | 小时（1–24，午夜为 24）/ 补零 | `24` |
| `m` / `mm` | 分 / 补零 | `3` / `03` |
| `s` / `ss` | 秒 / 补零 | `8` / `08` |
| `S` / `SS` / `SSS` | 秒的小数部分，1 / 2 / 3 位 | 毫秒 `123` → `1` / `12` / `123` |
| `A` / `a` | 上午下午 | `PM` / `pm` |
| `Z` / `ZZ` | 该时间的本地 UTC 偏移 | `+08:00` / `+0800` |
| `X` / `x` | Unix 秒 / Unix 毫秒 | `1797316328` / `1797316328123` |

月份、星期、序数和 AM/PM 始终使用英文，不随界面语言切换，防止同一日志的格式因界面语言变化而变化。`M` 是月份，`m` 是分钟。`D` 是日期，`d` 是星期。

## 自定义文字、分隔符与示例

- `/ - : . _`、空格和中文文字可直接输入。
- 英文字母字面量放在方括号内，例如 `[local]`、`[T]`。单个字符也可用反斜杠转义。
- 用 `\[`、`\]`、`\\` 输出字面量方括号或反斜杠。字面量括号不嵌套。
- 自定义输入只定义方括号内的时间内容，插件仍会自动添加最外层方括号。

| 自定义格式 | 日志前缀示例 |
| --- | --- |
| `HH:mm:ss` | `[14:32:08] ` |
| `YYYY/MM/DD HH:mm:ss.SSS` | `[2026/12/15 14:32:08.123] ` |
| `DD-MM-YYYY hh:mm:ss A` | `[15-12-2026 02:32:08 PM] ` |
| `YYYY-MM-DD[T]HH:mm:ss.SSSZ` | `[2026-12-15T14:32:08.123+08:00] ` |
| `YYYY年M月D日 HH:mm:ss` | `[2026年12月15日 14:32:08] ` |
| `[local] YYYY-MM-DD HH:mm:ss` | `[local 2026-12-15 14:32:08] ` |

`Z`/`ZZ` 显示本地偏移，不会把时间转换成 UTC。不要把 `[Z]` 字面量追加到本地时间来冒充 UTC。`X`/`x` 表示与时区无关的 Unix 时间。

## 校验与故障处理

输入必须包含至少一个受支持的标记，最长 256 个 UTF-16 代码单元。拒绝空格式、未知英文字母标记、不配对括号、结尾孤立反斜杠、换行和控制字符。`MMMMM`、`SSSS` 等未列出的重复标记无效，毫秒不提供虚假的微秒精度。

有效格式在设置界面显示预览。配置文件若被手工修改为无效格式，记录器安全回退默认格式，不会因为格式异常中断正文记录。界面会显示格式错误，并保留之前保存的有效设置。

插件使用本机收到输出时的本地时间。夏令时回拨或手动调整电脑时钟可能导致显示时间不递增。需要区分重复时段时，可加入 `Z` 或使用 `x`。

## English summary

The default is local `YYYY-MM-DD HH:mm:ss`. The logger adds outer brackets and a trailing space. Custom formats support exactly the tokens listed above, plus literal text in `[brackets]`, backslash escapes, punctuation, spaces and Chinese text. English month/weekday names are stable across UI languages. `Z`/`ZZ` display the actual local offset without converting the time to UTC. `X`/`x` are timezone-independent Unix seconds/milliseconds.

Validation rejects empty/oversized patterns (maximum 256 UTF-16 code units), control characters, unsupported tokens, malformed literals/escapes and patterns without a date/time token. The UI rejects invalid saves. The recorder falls back to the default if externally edited configuration is invalid. No user code is evaluated. Use the documented Moment-style tokens. Java date patterns and `strftime` directives are unsupported.
