# Tabby Session Suite

[中文](README.md) · [Installation and upgrades](docs/INSTALL.md) · [Timestamps](docs/TIMESTAMPS.md) · [Changelog](CHANGELOG.md)

Manage profiles and folders in the Tabby sidebar, control SSH logging per window, check port forwarding and choose from eight themes. Open **Settings → Session Suite** for General, Logging and Appearance settings. The interface supports English and Simplified Chinese.

## 4.1.6-beta.3 for Windows, macOS and Linux

This beta targets Windows for native acceptance. Support for macOS and Linux is experimental. [Automated desktop checks](https://github.com/bingbing-QQ/tabby-session-manager/actions/workflows/verify.yml?query=branch%3Acodex%2Fcross-platform) cover builds, isolated installs, simulated UI and terminal parsing. Native Tabby acceptance is pending.

- Toggle the sidebar with `Ctrl+Alt+S` on Windows and Linux or `⌘+⌥+S` on macOS. Custom Tabby shortcuts take precedence.
- Use a local absolute log path or `~/TabbyLogs`. After syncing settings, reselect any directory that is invalid on the current system. Serial profiles use device names such as `COM3`, `/dev/cu.usbserial` or `/dev/ttyUSB0`. Local profiles support working directories.
- Windows retains excluded port checks. On macOS and Linux, `lsof` and `ss` respectively can identify local port owners. Available bind results remain visible if tools or permissions are missing.

## Features from 4.1.5

**Timestamps for selected profiles.** Under Logging, turn on the switch beside Timestamp and select Enabled in the desired profile's row. The global switch defaults to on. Each profile defaults to Disabled until configured. A log using the default format looks like this.

```text
[2026-12-15 14:32:08] Connected
[2026-12-15 14:32:11] Ready
```

All enabled profiles share one format. [Custom formats](docs/TIMESTAMP-FORMAT.md) can include milliseconds, weekdays and time zone offsets. A successful save affects new lines. Existing lines and the line in progress keep their original formatting.

**Browse logs and manage folders in one row.** Click Browse or the log count to expand or collapse a profile's logs. The folder icon inside the path field selects a directory. The toolbar icon opens it. Long filenames stay on one line, with the full name available on hover. Background reads preserve unsaved path edits and keyboard focus.

**Recovery and saving.** After resolving a storage error, resume logging to append at the end of the original file. Failed import and profile saves roll back their changes. Import duplicate detection respects SSH username case.

## Installation

Quit Tabby, back up the configuration and plugin directory, then run this command from the actual user plugin root. Replace the sample path with the location of the downloaded archive.

```powershell
# Windows PowerShell
npm.cmd install "D:\Downloads\tabby-session-manager-4.1.6-beta.3.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

```sh
# macOS / Linux
npm install "$HOME/Downloads/tabby-session-manager-4.1.6-beta.3.tgz" --save-exact --ignore-scripts --no-audit --no-fund
```

Avoid loading duplicate plugins or the former standalone logger. See [installation and rollback to 4.1.5](docs/INSTALL.md).

## Features

- Use Tabby's native editor, manage favorites and recent connections, switch windows, perform bulk operations and undo deletions.
- Start, stop, resume and view logs independently for multiple SSH windows, even with identical names. Generated logs use `date-time_session-name_short-ID.log` and exclusive file creation.
- Filter and sort filenames. Choose All Directory Logs to find older logs after renaming a profile. Listing files reads metadata only. Viewing an online-only file may download it.
- Check forwarding rules for chosen windows or profiles, import and export profiles, and create and restore safe backups.
- Adjust the sidebar font from 11 to 22 px, pin the panel or use auto-hide, and optionally synchronize the Tabby interface and terminal colors. Restore original colors before disabling or uninstalling.

The XTerm mirror introduced in 4.1.4 continues to handle Unicode, screen clears, full-screen programs and repeated output. Each View action opens a fresh snapshot. See the [changelog](CHANGELOG.md) for earlier changes.

## Validation and privacy

The minimum declared Tabby version is 1.0.238. See [compatibility](docs/COMPATIBILITY.md) and the [previous Windows release report](docs/VALIDATION-v4.1.5.md).

New installations enable automatic logging by default and leave command recording off. Logs are local plaintext files. The plugin has no automatic log deletion, log upload or telemetry. Optional command recording can capture passwords or tokens. Protect your configuration, logs and credentials. See [privacy](PRIVACY.md).

## Build from source

```sh
node scripts/build.cjs
node scripts/verify.cjs
```

Tabby supplies Angular and host modules. For UI checks run `npm ci`, `npx playwright install chromium` and `npm run test:ui`. Windows can use Edge if Playwright Chromium is missing.

## License and provenance

Bingbing (bingbing-QQ) maintains this independent community plugin under Apache-2.0. Applicable upstream and historical MIT notices are retained. The previous implementation was inspected for compatibility before the rewrite. See [LICENSE](LICENSE), [NOTICE](NOTICE), [third-party notices](THIRD_PARTY_NOTICES.md) and [reimplementation notes](docs/REIMPLEMENTATION.md).

Tabby does not officially endorse this community plugin.
