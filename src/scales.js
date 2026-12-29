// Geometry and text of the instruments, kept apart from the canvas so it can
// be tested without a browser.

const FT_PER_MIN_TO_KT = 60 / 6076.12;

export function flightPathAngle(verticalSpeed, groundSpeed) {
  if (verticalSpeed === null || groundSpeed === null || groundSpeed < 30) return null;
  return (Math.atan2(verticalSpeed * FT_PER_MIN_TO_KT, groundSpeed) * 180) / Math.PI;
}

// How the horizon has to move on screen. The aircraft symbol is fixed, so the
// horizon turns against the roll and drops when the aircraft climbs.
export function horizon(roll, pitch, pxPerDegree) {
  if (roll === null) return null;
  return { rotation: (-roll * Math.PI) / 180, offset: (pitch ?? 0) * pxPerDegree };
}

// Marks visible on a tape centred on value. y grows downwards, as in canvas.
export function tapeTicks(value, { step, labelEvery, pxPerUnit, height, min = -Infinity }) {
  const half = height / 2 / pxPerUnit;
  const ticks = [];
  for (let n = Math.ceil((value - half) / step); n * step <= value + half; n++) {
    const mark = n * step;
    if (mark < min) continue;
    ticks.push({
      value: mark,
      y: height / 2 - (mark - value) * pxPerUnit,
      labelled: mark % labelEvery === 0,
    });
  }
  return ticks;
}

export function headingTicks(heading, { pxPerDegree, width }) {
  const half = width / 2 / pxPerDegree;
  const ticks = [];
  for (let n = Math.ceil((heading - half) / 5); n * 5 <= heading + half; n++) {
    ticks.push({
      label: formatHeading(n * 5),
      x: width / 2 + (n * 5 - heading) * pxPerDegree,
      labelled: n % 2 === 0,
    });
  }
  return ticks;
}

export function formatHeading(heading) {
  if (heading === null) return '---';
  const whole = ((Math.round(heading) % 360) + 360) % 360;
  return String(whole === 0 ? 360 : whole).padStart(3, '0');
}

export function formatAltitude(altitude) {
  return altitude === null ? '-----' : String(Math.round(altitude / 10) * 10);
}

// IAS is optional in ADS-B. Ground speed is a different quantity, so when it
// has to stand in for IAS the label says so.
export function speedSource(state) {
  if (state.ias !== null) return { label: 'IAS', value: state.ias };
  if (state.gs !== null) return { label: 'GS', value: state.gs };
  return { label: 'SPD', value: null };
}

export function formatBaro(qnh, standard) {
  return standard ? 'STD' : `QNH ${Math.round(qnh)}`;
}
