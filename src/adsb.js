// Turns one aircraft record from adsb.lol (readsb format) into the state the
// display works with. Anything missing or implausible becomes null, never 0:
// a zero on an instrument looks like a valid reading.

const LIMITS = {
  altitude: [-1500, 60000],
  ias: [0, 500],
  gs: [0, 800],
  mach: [0, 1],
  roll: [-90, 90],
  heading: [0, 360],
  verticalSpeed: [-10000, 10000],
  qnh: [900, 1085],
  selectedAltitude: [0, 60000],
};

const STANDARD_QNH = 1013.25;
const FEET_PER_HPA = 27.3;

function inRange(value, [min, max]) {
  return typeof value === 'number' && value >= min && value <= max ? value : null;
}

// ADS-B sends the altimeter setting in 0.8 hPa steps, so a crew flying on
// standard pressure shows up as 1012.8 or 1013.6 instead of 1013.25.
export function isStandard(qnh) {
  return qnh === null || Math.abs(qnh - STANDARD_QNH) < 0.5;
}

// alt_baro is always referenced to 1013.25 hPa. Correct it with the setting
// the crew selected to get what their own altimeter reads.
export function indicatedAltitude(pressureAltitude, qnh) {
  if (pressureAltitude === null) return null;
  if (isStandard(qnh)) return pressureAltitude;
  return pressureAltitude + (qnh - STANDARD_QNH) * FEET_PER_HPA;
}

export function normalise(raw, receivedAt) {
  const onGround = raw.alt_baro === 'ground';
  const qnh = inRange(raw.nav_qnh, LIMITS.qnh);
  const pressureAltitude = inRange(raw.alt_baro, LIMITS.altitude);

  return {
    time: receivedAt - (raw.seen ?? 0),
    hex: raw.hex,
    callsign: raw.flight?.trim() || raw.hex,
    type: raw.t ?? null,
    squawk: raw.squawk ?? null,
    onGround,
    altitude: indicatedAltitude(pressureAltitude, qnh),
    pressureAltitude,
    qnh,
    ias: inRange(raw.ias, LIMITS.ias),
    gs: inRange(raw.gs, LIMITS.gs),
    mach: inRange(raw.mach, LIMITS.mach),
    roll: inRange(raw.roll, LIMITS.roll),
    heading: inRange(raw.mag_heading, LIMITS.heading),
    verticalSpeed:
      inRange(raw.baro_rate, LIMITS.verticalSpeed) ??
      inRange(raw.geom_rate, LIMITS.verticalSpeed),
    selectedAltitude: inRange(raw.nav_altitude_mcp, LIMITS.selectedAltitude),
  };
}
