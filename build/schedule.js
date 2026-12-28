"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseAlarms = parseAlarms;
exports.dueAlarms = dueAlarms;
function parseAlarms(value) {
    const rows = JSON.parse(String(value));
    if (!Array.isArray(rows) || rows.length > 32)
        throw new Error('Invalid alarm list');
    return rows.map(a => {
        if (!a || typeof a !== 'object' || typeof a.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time) ||
            !Array.isArray(a.days) || !a.days.length || !a.days.every((d) => Number.isInteger(d) && Number(d) >= 0 && Number(d) <= 6) ||
            typeof a.station !== 'string' || !a.station.trim() || a.station.length > 200 || typeof a.enabled !== 'boolean')
            throw new Error('Invalid alarm');
        return { time: a.time, days: [...new Set(a.days)], station: a.station.trim(), enabled: a.enabled };
    });
}
function dueAlarms(alarms, now) {
    const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    return alarms.filter(a => a.enabled && a.time === time && a.days.includes(now.getDay()));
}
