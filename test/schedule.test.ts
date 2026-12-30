import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAlarms, dueAlarms } from '../src/schedule';

void test('valid weekday alarm', () => {
 const alarms = parseAlarms(JSON.stringify([{time:'07:00',days:[1],station:'Radio',enabled:true}]));
 assert.equal(dueAlarms(alarms,new Date(2026,11,28,7,0)).length,1);
 assert.equal(dueAlarms(alarms,new Date(2026,11,29,7,0)).length,0);
});
void test('rejects invalid time', () => assert.throws(()=>parseAlarms('[{"time":"25:00"}]')));
void test('disabled alarm never fires', () => assert.equal(dueAlarms([{time:'07:00',days:[1],station:'Radio',enabled:false}],new Date(2026,11,28,7,0)).length,0));
