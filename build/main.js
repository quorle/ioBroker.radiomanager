"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const dm_utils_1 = require("@iobroker/dm-utils");
const utils = __importStar(require("@iobroker/adapter-core"));
const discovery_1 = require("./discovery");
const schedule_1 = require("./schedule");
class RadioDeviceManagement extends dm_utils_1.DeviceManagement {
    async loadDevices(context) {
        const devices = await this.adapter.radioDevices();
        context.setTotalDevices(devices.length);
        for (const device of devices) {
            context.addDevice({
                id: device.id,
                name: device.name,
                icon: 'node',
                hasDetails: true,
                actions: [{
                        id: 'stop', icon: 'stop', title: 'Stop',
                        handler: async () => {
                            await this.adapter.setStateAsync(device.id + '.stop', { val: true, ack: false });
                            return { refresh: 'devices' };
                        }
                    }]
            });
        }
    }
    async getDeviceDetails(id) {
        const devices = await this.adapter.radioDevices();
        if (!devices.some(d => d.id === id))
            throw new Error('Unknown radio device');
        const read = async (key) => String((await this.adapter.getStateAsync(id + '.' + key))?.val ?? '');
        return {
            id,
            schema: { type: 'panel', items: {
                    title: { type: 'staticText', text: await read('title'), sm: 12 },
                    artist: { type: 'staticText', text: await read('artist'), sm: 12 },
                    provider: { type: 'staticText', text: await read('provider'), sm: 12 }
                } }
        };
    }
}
class RadioManager extends utils.Adapter {
    async radioDevices() {
        return Promise.all([...this.roots].map(async (root) => {
            const id = 'devices.' + root.replace(/\./g, '_');
            const name = String((await this.getStateAsync(id + '.displayName'))?.val || root);
            return { id, name };
        }));
    }
    roots = new Set();
    timer;
    busy = false;
    alarmMinute = new Map();
    constructor(options = {}) {
        super({ ...options, name: 'radiomanager' });
        new RadioDeviceManagement(this);
        this.on('ready', () => void this.ready().catch(e => this.log.error(String(e))));
        this.on('stateChange', (id, state) => {
            if (id.startsWith('alexa2.')) {
                if (state?.ack)
                    void this.refresh().catch(e => this.log.warn(String(e)));
                return;
            }
            if (state && !state.ack)
                void this.command(id, state.val).catch(e => this.log.error(String(e)));
        });
        this.on('unload', callback => { if (this.timer)
            clearInterval(this.timer); callback(); });
    }
    async field(id, type, role, write = false) {
        await this.setObjectNotExistsAsync(id, { type: 'state', common: { name: id.split('.').pop(), type, role, read: true, write }, native: {} });
    }
    async ready() {
        await this.field('info.connection', 'boolean', 'indicator.connected');
        await this.field('catalog.query', 'string', 'text', true);
        await this.field('catalog.results', 'string', 'json');
        await this.field('catalog.error', 'string', 'text');
        await this.field('favorites', 'string', 'json', true);
        await this.field('recent', 'string', 'json');
        for (const key of ['favorites', 'recent'])
            if (!(await this.getStateAsync(key))?.val)
                await this.setStateAsync(key, { val: '[]', ack: true });
        await this.subscribeStatesAsync('*');
        for (const key of ['currentTitle', 'currentArtist', 'currentAlbum', 'mainArtUrl', 'miniArtUrl', 'currentState', 'providerName'])
            await this.subscribeForeignStatesAsync('alexa2.*.Echo-Devices.*.Player.' + key);
        await this.refresh();
        this.timer = setInterval(() => void this.refresh().catch(e => this.log.warn(String(e))), 15000);
    }
    async refresh() {
        if (this.busy)
            return;
        this.busy = true;
        try {
            const objects = await this.getForeignObjectsAsync('alexa2.*.Echo-Devices.*.Music-Provider.TuneIn', 'state');
            this.roots = new Set(Object.keys(objects).map(discovery_1.deviceRoot).filter((x) => !!x));
            let connected = false;
            for (const root of this.roots) {
                const base = 'devices.' + root.replace(/\./g, '_');
                const read = async (s) => (await this.getForeignStateAsync(root + '.' + s))?.val;
                const name = String(await read('Info.name') ?? root);
                const group = await read('Info.isMultiroomDevice') === true;
                await this.setObjectNotExistsAsync(base, { type: 'channel', common: { name }, native: { root } });
                for (const key of ['name', 'station', 'title', 'provider', 'error', 'artist', 'album', 'artwork'])
                    await this.field(base + '.' + key, 'string', 'text', key === 'station');
                for (const key of ['group', 'playing', 'reachable', 'stop'])
                    await this.field(base + '.' + key, 'boolean', key === 'stop' ? 'button' : 'indicator', key === 'stop');
                await this.field(base + '.enabled', 'boolean', 'switch.enable', true);
                await this.field(base + '.displayName', 'string', 'text', true);
                await this.field(base + '.alarms', 'string', 'json', true);
                if ((await this.getStateAsync(base + '.enabled'))?.val == null)
                    await this.setStateAsync(base + '.enabled', { val: true, ack: true });
                if ((await this.getStateAsync(base + '.displayName'))?.val == null)
                    await this.setStateAsync(base + '.displayName', { val: name, ack: true });
                if ((await this.getStateAsync(base + '.alarms'))?.val == null)
                    await this.setStateAsync(base + '.alarms', { val: '[]', ack: true });
                await this.field(base + '.volume', 'number', 'level.volume', true);
                await this.field(base + '.sleepMinutes', 'number', 'level', true);
                await this.field(base + '.sleepUntil', 'number', 'value.time');
                const deadline = Number((await this.getStateAsync(base + '.sleepUntil'))?.val || 0);
                if (deadline > 0 && deadline <= Date.now()) {
                    await this.setStateAsync(base + '.sleepUntil', { val: 0, ack: true });
                    await this.setStateAsync(base + '.sleepMinutes', { val: 0, ack: true });
                    if (await read('Player.currentState') === true && (0, discovery_1.isTuneIn)(String(await read('Player.providerName') ?? '')))
                        await this.command(this.namespace + '.' + base + '.stop', true);
                }
                const volume = await read('Player.volume');
                if (typeof volume === 'number')
                    await this.setStateChangedAsync(base + '.volume', { val: volume, ack: true });
                const reachable = await read('Player.reachable') === true;
                const provider = String(await read('Player.providerName') ?? '');
                const values = { name, group, reachable, provider, artist: String(await read('Player.currentArtist') ?? ''), album: String(await read('Player.currentAlbum') ?? ''), artwork: String(await read('Player.mainArtUrl') || await read('Player.miniArtUrl') || ''), title: String(await read('Player.currentTitle') ?? ''), playing: (0, discovery_1.isTuneIn)(provider) && await read('Player.currentState') === true };
                for (const [key, val] of Object.entries(values))
                    await this.setStateChangedAsync(base + '.' + key, { val, ack: true });
                const now = new Date();
                const minute = now.toISOString().slice(0, 16);
                if (reachable && (await this.getStateAsync(base + '.enabled'))?.val === true && this.alarmMinute.get(root) !== minute) {
                    try {
                        const due = (0, schedule_1.dueAlarms)((0, schedule_1.parseAlarms)((await this.getStateAsync(base + '.alarms'))?.val ?? '[]'), now);
                        if (due.length) {
                            this.alarmMinute.set(root, minute);
                            await this.command(this.namespace + '.' + base + '.station', due[0].station);
                        }
                    }
                    catch (e) {
                        this.log.warn(String(e));
                    }
                }
                const instance = root.split('.').slice(0, 2).join('.');
                connected ||= (await this.getForeignStateAsync(instance + '.info.connection'))?.val === true;
            }
            await this.setStateChangedAsync('info.connection', { val: connected, ack: true });
        }
        finally {
            this.busy = false;
        }
    }
    async command(id, value) {
        const local = id.slice(this.namespace.length + 1);
        if (local === 'favorites') {
            try {
                const list = JSON.parse(String(value));
                if (!Array.isArray(list) || list.length > 200 || !list.every(x => typeof x === 'string' && x.trim() && x.length <= 200))
                    throw new Error('Invalid favorites');
                await this.setStateAsync(local, { val: JSON.stringify([...new Set(list)]), ack: true });
            }
            catch (e) {
                await this.setStateAsync('catalog.error', { val: String(e), ack: true });
            }
            return;
        }
        if (local === 'catalog.query' && typeof value === 'string') {
            await this.setStateAsync(local, { val: value, ack: true });
            try {
                const query = value.trim();
                if (!query || query.length > 120)
                    throw new Error('Enter 1–120 characters');
                const url = new URL('https://de1.api.radio-browser.info/json/stations/search');
                url.searchParams.set('name', query);
                url.searchParams.set('limit', '50');
                url.searchParams.set('hidebroken', 'true');
                const country = String(this.config.country ?? 'DE');
                if (/^[A-Z]{2}$/.test(country))
                    url.searchParams.set('countrycode', country);
                const response = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'ioBroker.radiomanager/0.1.0' } });
                if (!response.ok)
                    throw new Error('Catalog HTTP ' + response.status);
                const rows = await response.json();
                await this.setStateAsync('catalog.results', { val: JSON.stringify(rows.map(r => ({ id: r.stationuuid, name: r.name, country: r.countrycode, tags: r.tags, tuneInQuery: r.name }))), ack: true });
                await this.setStateAsync('catalog.error', { val: '', ack: true });
            }
            catch (e) {
                await this.setStateAsync('catalog.error', { val: String(e), ack: true });
            }
            return;
        }
        for (const root of this.roots) {
            const base = 'devices.' + root.replace(/\./g, '_');
            if (!['station', 'stop', 'volume', 'sleepMinutes', 'enabled', 'displayName', 'alarms'].some(k => local === base + '.' + k))
                continue;
            try {
                if (local.endsWith('.enabled') || local.endsWith('.displayName') || local.endsWith('.alarms')) {
                    if (local.endsWith('.enabled') && typeof value !== 'boolean')
                        throw new Error('Invalid enabled value');
                    if (local.endsWith('.displayName') && (typeof value !== 'string' || value.length > 100))
                        throw new Error('Invalid display name');
                    if (local.endsWith('.alarms'))
                        value = JSON.stringify((0, schedule_1.parseAlarms)(value));
                    await this.setStateAsync(local, { val: value, ack: true });
                    return;
                }
                if ((await this.getStateAsync(base + '.enabled'))?.val === false)
                    throw new Error('Device disabled');
                const group = (await this.getForeignStateAsync(root + '.Info.isMultiroomDevice'))?.val === true;
                if (group && !this.config.experimentalMultiroom)
                    throw new Error('Multiroom control is experimental and disabled');
                if (local.endsWith('.volume')) {
                    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)
                        throw new Error('Volume must be 0–100');
                    await this.setForeignStateAsync(root + '.Player.volume', { val: Math.round(value), ack: false });
                }
                else if (local.endsWith('.sleepMinutes')) {
                    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1440)
                        throw new Error('Sleep timer must be 0–1440 minutes');
                    await this.setStateAsync(base + '.sleepUntil', { val: value > 0 ? Date.now() + value * 60000 : 0, ack: true });
                }
                else if (local.endsWith('.station')) {
                    if (typeof value !== 'string' || !value.trim() || value.length > 200)
                        throw new Error('Invalid station name');
                    const station = value.trim();
                    await this.setForeignStateAsync(root + '.Music-Provider.TuneIn', { val: station, ack: false });
                    const recent = JSON.parse(String((await this.getStateAsync('recent'))?.val || '[]'));
                    await this.setStateAsync('recent', { val: JSON.stringify([station, ...recent.filter(x => x !== station)].slice(0, 30)), ack: true });
                }
                else if (value === true) {
                    await this.setForeignStateAsync(root + '.Player.controlStop', { val: true, ack: false });
                }
                await this.setStateAsync(local, { val: local.endsWith('.stop') ? false : value, ack: true });
                await this.setStateAsync(base + '.error', { val: 'Command submitted; playback not yet verified', ack: true });
            }
            catch (e) {
                await this.setStateAsync(base + '.error', { val: String(e), ack: true });
            }
            return;
        }
    }
}
if (require.main !== module)
    module.exports = (options) => new RadioManager(options);
else
    new RadioManager();
