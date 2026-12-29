export const SAMPLE_FIELDS = [
  'alt_baro', 'gs', 'ias', 'mach', 'roll', 'mag_heading', 'baro_rate', 'geom_rate',
  'squawk', 'nav_qnh', 'nav_altitude_mcp',
];

export const pick = (object, keys) =>
  Object.fromEntries(keys.filter((k) => object[k] !== undefined).map((k) => [k, object[k]]));
