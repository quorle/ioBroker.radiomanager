# ioBroker.radiomanager

Radio management for ioBroker using existing Alexa2 instances and Radio Browser.

**Development preview — not production ready.**

## Features
- Dynamic discovery of TuneIn-capable Alexa2 devices and groups
- React admin tab with German/English and light/dark/system appearance
- Radio Browser search, manual TuneIn queries, favorites and recent requests
- Volume, stop, per-device names and enable switches
- Persistent sleep deadline and weekly radio alarms

## Installation
After CI and integration tests pass, use the ioBroker Admin GitHub URL installation with https://github.com/quorle/ioBroker.radiomanager. Create an instance and open the RadioManager tab. Alexa2 must already be configured.

## States
`catalog.query` searches Radio Browser; `catalog.results` returns JSON. `favorites` is a JSON string array. Under `devices.*`, write `station`, `volume`, `stop`, `sleepMinutes`, `enabled`, `displayName` or `alarms` with ack=false. Alarms use server local time, Sunday=0, e.g. [{"time":"07:00","days":[1,2,3,4,5],"station":"Bayern 3","enabled":true}].

## Limitations
Radio Browser results are not verified TuneIn IDs. Recent requests are not confirmed playback history. Multiroom control is experimental and disabled by default. Sleep deadlines are checked on polling; alarms can be missed while offline and duplicate after restart. Admin integration is not yet verified.

## Development
npm install; npm test; npm run lint; npm run test:integration.
Repository checker: https://github.com/ioBroker/ioBroker.repochecker

MIT — quorle.


## Alpha 0.6.1

Development baseline: state-based radio control. The Device Manager integration has been removed; the Admin tab remains available for testing. VIS-2 widgets are not yet included. Install only the verified prebuilt release branch, not main.
