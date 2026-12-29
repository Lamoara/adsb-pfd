import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  flightPathAngle, formatAltitude, formatBaro, formatHeading,
  headingTicks, horizon, speedSource, tapeTicks,
} from '../src/scales.js';
import { flying } from './helpers.js';

test('[PFD-ATT-001] the horizon turns against the roll', () => {
  assert.ok(horizon(30, 0, 12).rotation < 0, 'right bank turns the horizon anticlockwise');
  assert.ok(horizon(-30, 0, 12).rotation > 0);
  assert.equal(horizon(180, 0, 12).rotation, -Math.PI);
});

test('[PFD-ATT-001] the horizon drops in a climb', () => {
  assert.equal(horizon(0, 5, 12).offset, 60);
  assert.equal(horizon(0, -3, 12).offset, -36);
});

test('[PFD-ATT-002] a 700 ft/min descent at 132 kt is a 3 degree path', () => {
  assert.ok(Math.abs(flightPathAngle(-700, 132) + 3) < 0.05);
  assert.equal(flightPathAngle(0, 250), 0);
});

test('[PFD-ATT-002] no path angle without data or when nearly stopped', () => {
  assert.equal(flightPathAngle(null, 250), null);
  assert.equal(flightPathAngle(500, null), null);
  assert.equal(flightPathAngle(500, 29), null);
});

test('[PFD-ATT-003] no horizon without roll, instead of a level one', () => {
  assert.equal(horizon(null, 2, 12), null);
});

test('[PFD-SPD-001] shows IAS and falls back to a labelled ground speed', () => {
  assert.deepEqual(speedSource(flying()), { label: 'IAS', value: 155 });
  assert.deepEqual(speedSource(flying({ ias: null })), { label: 'GS', value: 190 });
  assert.deepEqual(speedSource(flying({ ias: null, gs: null })), { label: 'SPD', value: null });
});

test('[PFD-SPD-002] the tape is centred on the value and grows upwards', () => {
  const ticks = tapeTicks(150, { step: 10, labelEvery: 20, pxPerUnit: 4, height: 480 });
  const y = (value) => ticks.find((t) => t.value === value).y;
  assert.equal(y(150), 240);
  assert.equal(y(160), 200);
  assert.equal(ticks.at(0).value, 90);
  assert.equal(ticks.at(-1).value, 210);
  assert.deepEqual(ticks.filter((t) => t.labelled).map((t) => t.value), [100, 120, 140, 160, 180, 200]);
});

test('[PFD-SPD-002] the speed tape has no marks below zero', () => {
  const ticks = tapeTicks(20, { step: 10, labelEvery: 20, pxPerUnit: 4, height: 480, min: 0 });
  assert.equal(ticks[0].value, 0);
});

test('[PFD-ALT-002] the altimeter setting reads STD or QNH', () => {
  assert.equal(formatBaro(1012.8, true), 'STD');
  assert.equal(formatBaro(1027.2, false), 'QNH 1027');
});

test('[PFD-ALT-003] altitude reads to 10 ft, with dashes when missing', () => {
  assert.equal(formatAltitude(5106), '5110');
  assert.equal(formatAltitude(-34), '-30');
  assert.equal(formatAltitude(-4), '0');
  assert.equal(formatAltitude(null), '-----');
});

test('[PFD-HDG-001] north reads 360 and headings have three digits', () => {
  assert.equal(formatHeading(0), '360');
  assert.equal(formatHeading(359.6), '360');
  assert.equal(formatHeading(5), '005');
  assert.equal(formatHeading(-10), '350');
  assert.equal(formatHeading(null), '---');
});

test('[PFD-HDG-001] the heading scale carries on across north', () => {
  const labels = headingTicks(0, { pxPerDegree: 8, width: 420 }).filter((t) => t.labelled);
  assert.deepEqual(labels.map((t) => t.label), ['340', '350', '360', '010', '020']);
  assert.equal(labels[2].x, 210);
});
