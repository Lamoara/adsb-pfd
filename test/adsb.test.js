import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indicatedAltitude, isStandard, normalise } from '../src/adsb.js';
import { RAW } from './helpers.js';

test('[PFD-DATA-001] maps an adsb.lol record to the display state', () => {
  const state = normalise(RAW, 100);
  assert.equal(state.callsign, 'IBE0979');
  assert.equal(state.ias, 155);
  assert.equal(state.heading, 142);
  assert.equal(state.selectedAltitude, 24000);
});

test('[PFD-DATA-001] takes the message age off the timestamp', () => {
  assert.equal(normalise({ ...RAW, seen: 1.5 }, 100).time, 98.5);
});

test('[PFD-DATA-002] missing fields are null, not zero', () => {
  const state = normalise({ hex: 'abc123' }, 100);
  for (const key of ['altitude', 'ias', 'gs', 'mach', 'roll', 'heading', 'verticalSpeed', 'qnh']) {
    assert.equal(state[key], null, key);
  }
  assert.equal(state.callsign, 'abc123');
});

test('[PFD-DATA-002] a real zero is kept', () => {
  const state = normalise({ ...RAW, roll: 0, baro_rate: 0, alt_baro: 0, nav_qnh: undefined }, 100);
  assert.equal(state.roll, 0);
  assert.equal(state.verticalSpeed, 0);
  assert.equal(state.altitude, 0);
});

test('[PFD-DATA-003] values are accepted up to the limit and rejected beyond it', () => {
  const cases = [
    ['ias', 'ias', 500, 501],
    ['gs', 'gs', 800, 801],
    ['roll', 'roll', -90, -91],
    ['alt_baro', 'pressureAltitude', 60000, 60001],
    ['alt_baro', 'pressureAltitude', -1500, -1501],
    ['mag_heading', 'heading', 360, 361],
    ['baro_rate', 'verticalSpeed', -10000, -10001],
  ];
  for (const [field, key, good, bad] of cases) {
    assert.equal(normalise({ ...RAW, [field]: good }, 0)[key], good, `${field}=${good}`);
    assert.equal(normalise({ ...RAW, [field]: bad }, 0)[key], null, `${field}=${bad}`);
  }
});

test('[PFD-DATA-003] rejects NaN and numbers sent as text', () => {
  assert.equal(normalise({ ...RAW, ias: NaN }, 0).ias, null);
  assert.equal(normalise({ ...RAW, ias: '155' }, 0).ias, null);
});

test('[PFD-DATA-004] an aircraft on the ground has no altitude', () => {
  const state = normalise({ ...RAW, alt_baro: 'ground' }, 100);
  assert.equal(state.onGround, true);
  assert.equal(state.altitude, null);
});

test('[PFD-ALT-001] altitude is corrected with the QNH set by the crew', () => {
  // 1027.2 is 13.95 hPa above standard, about 381 ft
  assert.equal(Math.round(indicatedAltitude(4725, 1027.2)), 5106);
  assert.ok(indicatedAltitude(4725, 1000) < 4725);
});

test('[PFD-ALT-001] pressure altitude is used as is on standard setting', () => {
  assert.equal(indicatedAltitude(37000, 1012.8), 37000);
  assert.equal(indicatedAltitude(37000, 1013.6), 37000);
  assert.equal(indicatedAltitude(37000, null), 37000);
});

test('[PFD-ALT-002] the 0.8 hPa steps next to 1013.25 count as standard', () => {
  assert.equal(isStandard(1012.8), true);
  assert.equal(isStandard(1013.6), true);
  assert.equal(isStandard(1012), false);
  assert.equal(isStandard(1014.4), false);
});

test('[PFD-VS-001] uses the barometric rate, then the geometric one', () => {
  assert.equal(normalise({ ...RAW, geom_rate: 1500 }, 0).verticalSpeed, 1792);
  assert.equal(normalise({ ...RAW, baro_rate: undefined, geom_rate: 1500 }, 0).verticalSpeed, 1500);
});
