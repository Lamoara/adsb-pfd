import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AlertMonitor, COLOURS } from '../src/alerts.js';
import { flying } from './helpers.js';

// Feeds a sequence of states and returns the alert ids after each one.
function run(states) {
  const monitor = new AlertMonitor();
  return states.map((s) => monitor.update(flying(s)).map((a) => a.id));
}

test('normal flight raises nothing', () => {
  assert.deepEqual(run([{}]), [[]]);
});

test('[PFD-ALR-001] warnings come before cautions and cautions before advisories', () => {
  const alerts = new AlertMonitor().update(flying({ ias: 280, roll: 40, squawk: '7700' }));
  assert.deepEqual(alerts.map((a) => a.level), ['warning', 'caution', 'advisory']);
});

test('[PFD-ALR-001] each level has its own colour', () => {
  assert.equal(new Set(Object.values(COLOURS)).size, 3);
});

test('[PFD-ALR-002] the three emergency codes raise a warning', () => {
  for (const squawk of ['7500', '7600', '7700']) {
    const [alert] = new AlertMonitor().update(flying({ squawk }));
    assert.equal(alert.level, 'warning');
    assert.ok(alert.text.startsWith(squawk));
  }
  assert.deepEqual(run([{ squawk: '7000' }, { squawk: null }]), [[], []]);
});

test('[PFD-ALR-003] bank angle alerts above 35 and clears at 33, both sides', () => {
  assert.deepEqual(
    run([{ roll: 35 }, { roll: 35.1 }, { roll: 34 }, { roll: 33 }, { roll: 34 }, { roll: -36 }]),
    [[], ['bank'], ['bank'], [], [], ['bank']],
  );
});

test('[PFD-ALR-004] no deviation alert while climbing to the selected altitude', () => {
  assert.deepEqual(
    run([5000, 7000, 9000].map((altitude) => ({ altitude, selectedAltitude: 10000 }))),
    [[], [], []],
  );
});

test('[PFD-ALR-004] alerts when leaving an altitude already reached', () => {
  const at = (altitude) => ({ altitude, selectedAltitude: 10000 });
  assert.deepEqual(
    run([9950, 10300, 10301, 10250, 10200].map(at)),
    [[], [], ['altitude'], ['altitude'], []],
  );
});

test('[PFD-ALR-004] selecting a new altitude starts over', () => {
  assert.deepEqual(
    run([
      { altitude: 10000, selectedAltitude: 10000 },
      { altitude: 10000, selectedAltitude: 5000 },
      { altitude: 8000, selectedAltitude: 5000 },
    ]),
    [[], [], []],
  );
});

test('[PFD-ALR-005] speed advisory only below 10,000 ft', () => {
  assert.deepEqual(
    run([
      { ias: 255, altitude: 8000 },
      { ias: 256, altitude: 8000 },
      { ias: 252, altitude: 8000 },
      { ias: 250, altitude: 8000 },
      { ias: 290, altitude: 10000 },
    ]),
    [[], ['speed'], ['speed'], [], []],
  );
});

test('[PFD-ALR-006] stale and lost data raise a caution', () => {
  const text = (freshness) => new AlertMonitor().update(flying({ freshness }))[0].text;
  assert.equal(text('stale'), 'DATA STALE');
  assert.equal(text('invalid'), 'DATA LOST');
});

test('[PFD-ALR-007] missing values never raise an alert by themselves', () => {
  assert.deepEqual(
    run([{ roll: null, ias: null, altitude: null, selectedAltitude: null }]),
    [[]],
  );
});
