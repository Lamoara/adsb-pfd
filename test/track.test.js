import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lerpHeading, Track } from '../src/track.js';
import { sample } from './helpers.js';

test('[PFD-TRK-001] interpolates between two samples', () => {
  const track = new Track([
    sample({ altitude: 1000, roll: 0 }, 100),
    sample({ altitude: 1200, roll: 10 }, 104),
  ]);
  const state = track.at(101);
  assert.equal(state.altitude, 1050);
  assert.equal(state.roll, 2.5);
});

test('[PFD-TRK-001] a value missing in the next sample is held, not faded to zero', () => {
  const track = new Track([sample({ ias: 155 }, 100), sample({ ias: null }, 103)]);
  assert.equal(track.at(102).ias, 155);
  assert.equal(track.at(103).ias, null);
});

test('[PFD-TRK-002] heading turns the short way through north', () => {
  assert.equal(lerpHeading(350, 10, 0.5), 0);
  assert.equal(lerpHeading(10, 350, 0.5), 0);
  assert.equal(lerpHeading(350, 10, 0.75), 5);
  assert.equal(lerpHeading(90, 180, 0.5), 135);
});

test('[PFD-TRK-003] does not interpolate across a gap longer than 13 s', () => {
  const track = new Track([sample({ altitude: 1000 }, 100), sample({ altitude: 3000 }, 114)]);
  assert.equal(track.at(107).altitude, 1000);
  assert.equal(track.at(114).altitude, 3000);
});

test('[PFD-DATA-005] data goes stale after 13 s and invalid after 30 s', () => {
  const track = new Track([sample({}, 100)]);
  assert.equal(track.at(113).freshness, 'fresh');
  assert.equal(track.at(113.1).freshness, 'stale');
  assert.equal(track.at(130).freshness, 'stale');
  assert.equal(track.at(130.1).freshness, 'invalid');
});

test('[PFD-DATA-005] invalid data is removed from the display', () => {
  const state = new Track([sample({}, 100)]).at(131);
  for (const key of ['altitude', 'ias', 'gs', 'roll', 'heading', 'verticalSpeed', 'selectedAltitude']) {
    assert.equal(state[key], null, key);
  }
  assert.equal(state.callsign, 'IBE0979');
});

test('[PFD-TRK-004] ignores repeated and out of order samples', () => {
  const track = new Track([sample({}, 100), sample({}, 103)]);
  track.push(sample({ altitude: 9 }, 103));
  track.push(sample({ altitude: 9 }, 101));
  assert.equal(track.samples.length, 2);
});

test('[PFD-TRK-004] keeps only the most recent samples when limited', () => {
  const track = new Track([], { keep: 2 });
  for (const time of [1, 2, 3]) track.push(sample({}, time));
  assert.deepEqual(track.samples.map((s) => s.time), [2, 3]);
});

test('returns nothing before the first sample or when empty', () => {
  assert.equal(new Track().at(5), null);
  assert.equal(new Track([sample({}, 100)]).at(99), null);
});
