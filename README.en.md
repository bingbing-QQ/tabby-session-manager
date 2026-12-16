# Tabby Session Suite

[中文](README.md) · [Installation and upgrades](docs/INSTALL.md) · [Timestamps](docs/TIMESTAMPS.md) · [Changelog](CHANGELOG.md)

Manage profiles and folders in the Tabby sidebar, control SSH logging per window, check port forwarding and choose from eight themes. Open **Settings → Session Suite** for General, Logging and Appearance settings. The interface supports English and Simplified Chinese.

## 4.1.6 stable release

View an SSH log during continuous output or as soon as the prompt returns. Version 4.1.6 fixes a false sync error when queued output took longer than five seconds to process. It also reduces repeated work on fragmented output and wrapped lines.

Requires Tabby 1.0.238 or later. Windows is the primary test platform. Support for macOS and Linux is experimental.

- Toggle the sidebar with `Ctrl+Alt+S` on Windows and Linux or `⌘+⌥+S` on macOS. Custom Tabby shortcuts take precedence.
- Use a local absolute log path or `~/TabbyLogs`. After syncing settings, reselect any directory that is invalid on the current system. Serial profiles use device names such as `COM3`, `/dev/cu.usbserial` or `/dev/ttyUSB0`. Local profiles support working directories.
- Windows retains excluded port checks. On macOS and Linux, `lsof` and `ss` respectively can identify local port owners. Available bind results remain visible if tools or permissions are missing.

## SSH logging

**View a log while recording.** Click **View** in **Session Info** to open a separate snapshot of the output received in that window up to the click. While “Preparing log” is visible, repeated clicks for that window do not open additional copies. Later output continues to the original log. Click **View** again after preparation finishes to see newer output.

**Set timestamps.** The Timestamp switch under Logging defaults to off. Each time you turn it on, timestamps apply to all SSH sessions, including active windows, temporary connections and new profiles. You can disable or re-enable timestamps per profile. Windows of the same profile share this setting. Turning the switch off disables timestamps everywhere and clears exceptions. To resume a stopped recording, use **Resume** separately. The default format looks like this.

```text
[2026-12-15 14:32:08] Connected
[2026-12-15 14:32:11] Ready
```

All enabled profiles share one format. [Custom formats](docs/TIMESTAMP-FORMAT.md) can include milliseconds, weekdays and time zone offsets. A successful save affects new lines. Existing lines and the line in progress keep their original formatting.

**Browse logs and manage folders in one row.** Click Browse or the log count to expand or collapse a profile's logs. The folder icon inside the path field selects a directory. The toolbar icon opens it. Long filenames stay on one line, with the full name available on hover. Background reads preserve unsaved path edits and keyboard focus.

**Recovery and saving.** After resolving a storage error, resume logging to append at the end of the original file. Failed import and profile saves roll back their changes. Import duplicate detection respects SSH username case.

## Installation

Search for `session-manager` in **Settings → Plugins** in Tabby. To install version 4.1.6, use [npm](https://www.npmjs.com/package/tabby-session-manager/v/4.1.6) or download the TGZ or installation ZIP from the [GitHub release](https://github.com/bingbing-QQ/tabby-session-manager/releases/tag/v4.1.6).

For npm, locate the plugin folder in Tabby. Quit Tabby, back up your configuration, plugins and log directory mappings, then run the command for your system from the user plugin root.

```powershell
# Windows PowerShell
npm.cmd install tabby-session-manager@4.1.6 --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install tabby-session-manager@4.1.6 --save-exact --ignore-scripts --no-audit --no-fund
```

Restart Tabby and check that only one copy of Session Suite loads. Avoid loading the former standalone logger alongside it. See [offline installation and rollback to 4.1.5](docs/INSTALL.md).

## Features

- Use Tabby's native editor, manage favorites and recent connections, switch windows, perform bulk operations and undo deletions.
- Start, stop, resume and view logs independently for multiple SSH windows, even with identical names. Generated logs use `date-time_session-name_short-ID.log` and exclusive file creation.
- Filter and sort filenames. Choose All Directory Logs to find older logs after renaming a profile. Listing files reads metadata only. Viewing an online-only file may download it.
- Check forwarding rules for chosen windows or profiles, import and export profiles, and create and restore safe backups.
- Adjust the sidebar font from 11 to 22 px, pin the panel or use auto-hide, and optionally synchronize the Tabby interface and terminal colors. Restore original colors before disabling or uninstalling.

The XTerm mirror introduced in 4.1.4 continues to handle Unicode, screen clears, full-screen programs and repeated output. See the [changelog](CHANGELOG.md) for earlier changes.

## Validation and privacy

On December 16, 2026, the maintainer tested and accepted 4.1.6-beta.6 in Tabby 1.0.238 on Windows. See [compatibility](docs/COMPATIBILITY.md) and the [4.1.6 validation report](docs/VALIDATION-v4.1.6.md).

New installations enable automatic logging by default and leave command recording off. Logs are local plaintext files. The plugin has no automatic log deletion, log upload or telemetry. Optional command recording can capture passwords or tokens. Protect your configuration, logs and credentials. See [privacy](PRIVACY.md).

## Build from source

```sh
node scripts/build.cjs
node scripts/verify.cjs
```

Tabby supplies Angular and host modules. Run `npm ci` and `npx playwright install chromium`. Set the environment variable `TABBY_USE_PACKAGED_XTERM` to `1`, then run `npm run test:ui` to check the UI and XTerm parser. Windows can use Edge if Playwright Chromium is missing.

## License and provenance

Bingbing (bingbing-QQ) maintains this independent community plugin under Apache-2.0. Applicable upstream and historical MIT notices are retained. The previous implementation was inspected for compatibility before the rewrite. See [LICENSE](LICENSE), [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.md) and [reimplementation notes](docs/REIMPLEMENTATION.md).

Tabby does not officially endorse this community plugin.
