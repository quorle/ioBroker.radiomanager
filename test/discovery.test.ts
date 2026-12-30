import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deviceRoot, isTuneIn } from '../src/discovery';

void test('discovers arbitrary instances and devices', () => assert.equal(deviceRoot('alexa2.7.Echo-Devices.example.Music-Provider.TuneIn'),'alexa2.7.Echo-Devices.example'));
void test('rejects unrelated states', () => assert.equal(deviceRoot('other.0.Music-Provider.TuneIn'),undefined));
void test('recognizes provider variants', () => {
 assert.ok(isTuneIn('TuneIn-Liveradio'));
 assert.ok(isTuneIn('TuneIn Live Radio'));
 assert.ok(!isTuneIn('Amazon Music'));
});
