# ioBroker.radiomanager

[Deutsch](README_DE.md) | English

**0.6.1 Alpha — development preview, not production ready.**

Radio control via existing Alexa2 instances. Station discovery uses Radio Browser; playback uses TuneIn through Alexa2.

## Requirements
- Node.js >=22.19.0, js-controller >=7.2.5, Admin >=8.1.0.
- Configured Alexa2 instance with TuneIn-capable devices.
- Internet access for station discovery and Alexa playback.

## Installation
In Admin, enable expert mode, select installation from a custom URL and enter:
`https://github.com/quorle/ioBroker.radiomanager/tree/release`
Use the prebuilt release branch only after CI succeeds. Do not install main: building on the target host may consume significant resources. Create or retain the RadioManager instance and open its Admin sidebar tab. Refresh the browser after updating.

## Configuration
Country filters Radio Browser results (default DE). Experimental multiroom enables group commands; successful playback is not guaranteed. Devices are discovered automatically. Device Manager integration has been removed.

## Operation
Select a device in the Admin tab, search for a station or enter a TuneIn station name manually, then play. Favorites store station names; recent requests are not verified playback history. Volume, stop, sleep timer and weekly alarms are available per device.

## Data points
Prefix all paths with the actual instance, e.g. radiomanager.0. Write commands with ack=false. Read-only feedback must not be overwritten.

| Path | Type | Access | Purpose |
|---|---|---|---|
| info.connection | boolean | R | Adapter connection |
| catalog.query | string | RW | Station search |
| catalog.results | JSON string | R | Search results |
| catalog.error | string | R | Search error |
| favorites | JSON string | RW | Array of station names |
| recent | JSON string | R | Recent requests |
| devices.*.station | string | RW | TuneIn query |
| devices.*.volume | number | RW | Volume percent |
| devices.*.stop | boolean | RW | Stop command |
| devices.*.sleepMinutes | number | RW | Timer minutes; 0 cancels |
| devices.*.sleepUntil | number | R | Sleep deadline |
| devices.*.enabled | boolean | RW | Enable control |
| devices.*.displayName | string | RW | Custom label |
| devices.*.alarms | JSON string | RW | Weekly alarms |
| devices.*.name / title / artist / album / artwork / provider / error | string | R | Device and playback feedback |
| devices.*.playing / reachable / group | boolean | R | Status |

Alarm example: `[{"time":"07:00","days":[1,2,3,4,5],"station":"Bayern 3","enabled":true}]`. Times use server local time; Sunday=0. In Blockly use the control-state block (ack=false), not update-state, to submit commands.

## VIS-2
Use standard visualization widgets bound to the data points above. Custom widgets are not planned.

## Troubleshooting
If station search fails, write a search term to catalog.query with ack=false and inspect catalog.results and catalog.error. If this succeeds but the UI fails, investigate browser console, installed UI version and session permissions. Do not disable authentication to work around HTTP 403. If no devices appear, check Alexa2 and TuneIn availability. Check RadioManager logs and CI before reporting issues.

## Limitations
Radio Browser results are not verified TuneIn IDs; duplicate station names are possible. Multiroom is experimental. Alarms can be missed while offline or repeated after restart. Sleep deadlines are checked on polling. Admin browser integration is not fully verified.

## Development
Run `npm ci`, `npm run check`, `npm test`, `npm run lint`, and `npm run test:integration`. CI builds and verifies the installable package before publishing the release branch.

## Changelog
### 0.6.2 (2026-12-30)

- Fix the remaining ioBroker adapter-checker findings and complete all 11 Admin translations.
- Add standard ioBroker package tests and Node.js 22, 24 and 26 test coverage on Linux and Windows.
- Prepare the first npm publication through the ioBroker Developer Portal.
- Keep a precompiled installation package for systems with limited resources.

### 0.6.1 (Alpha)

- State-based control and repository compliance improvements.

### 0.3.0

- Added the original device manager integration (subsequently removed).

### 0.2.1

- Added prebuilt installation packages so ioBroker does not compile the UI on the target machine.

### 0.2.0

- Added the Material UI dashboard and playback metadata.

Earlier release notes: [CHANGELOG_OLD.md](CHANGELOG_OLD.md).

## License

Copyright (c) 2026 quorle <quorle12@gmail.com>

MIT — [LICENSE](LICENSE)
