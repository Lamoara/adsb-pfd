import { normalise } from '../src/adsb.js';

// A320 climbing out of Barajas, as adsb.lol sends it.
export const RAW = Object.freeze({
  hex: '3420cc', flight: 'IBE0979 ', t: 'A320', squawk: '2625',
  alt_baro: 4725, gs: 190, ias: 155, mach: 0.26, roll: -1.23, mag_heading: 142,
  baro_rate: 1792, nav_qnh: 1027.2, nav_altitude_mcp: 24000, seen: 0,
});

export const sample = (overrides = {}, time = 100) => ({ ...normalise(RAW, time), ...overrides });

// What Track.at() hands to the display.
export const flying = (overrides = {}) => ({ ...sample(), freshness: 'fresh', ...overrides });
