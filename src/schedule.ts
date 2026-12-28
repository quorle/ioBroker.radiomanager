export interface Alarm { time: string; days: number[]; station: string; enabled: boolean }
export function parseAlarms(value: unknown): Alarm[] {
    const rows: unknown = JSON.parse(String(value));
    if (!Array.isArray(rows) || rows.length > 32) throw new Error('Invalid alarm list');
    return rows.map(a => {
        if (!a || typeof a !== 'object' || typeof a.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time) ||
            !Array.isArray(a.days) || !a.days.length || !a.days.every((d: unknown) => Number.isInteger(d) && Number(d)>=0 && Number(d)<=6) ||
            typeof a.station !== 'string' || !a.station.trim() || a.station.length>200 || typeof a.enabled !== 'boolean') throw new Error('Invalid alarm');
        return {time:a.time,days:[...new Set<number>(a.days)],station:a.station.trim(),enabled:a.enabled};
    });
}
export function dueAlarms(alarms: Alarm[], now: Date): Alarm[] {
    const time = String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    return alarms.filter(a=>a.enabled && a.time===time && a.days.includes(now.getDay()));
}
