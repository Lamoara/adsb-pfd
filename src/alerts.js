// Crew alerts. Levels follow the usual cockpit convention:
// warning (act now), caution (be aware, act soon), advisory (be aware).

export const LEVELS = ['warning', 'caution', 'advisory'];

export const COLOURS = { warning: '#ff3b30', caution: '#ffb000', advisory: '#4fd8ff' };

const SQUAWKS = { 7500: 'UNLAWFUL INTERFERENCE', 7600: 'RADIO FAILURE', 7700: 'EMERGENCY' };

const BANK = { on: 35, off: 33 };
const SPEED = { limit: 250, on: 255, off: 250, below: 10000 };
const ALTITUDE = { capture: 100, on: 300, off: 200 };

// Different on/off limits stop an alert flickering when a value sits on the
// threshold.
function hysteresis(active, value, { on, off }) {
  return active ? value > off : value > on;
}

export class AlertMonitor {
  #active = new Set();
  #captured = null; // selected altitude the aircraft has already levelled at

  update(state) {
    const alerts = [];
    const raise = (id, level, text) => alerts.push({ id, level, text });

    if (SQUAWKS[state.squawk]) {
      raise('squawk', 'warning', `${state.squawk} ${SQUAWKS[state.squawk]}`);
    }
    if (state.freshness !== 'fresh') {
      raise('data', 'caution', state.freshness === 'stale' ? 'DATA STALE' : 'DATA LOST');
    }
    if (state.roll !== null && this.#check('bank', Math.abs(state.roll), BANK)) {
      raise('bank', 'caution', 'BANK ANGLE');
    }
    if (this.#altitudeDeviation(state)) {
      raise('altitude', 'caution', 'ALTITUDE DEVIATION');
    }
    if (
      state.ias !== null &&
      state.altitude !== null &&
      state.altitude < SPEED.below &&
      this.#check('speed', state.ias, SPEED)
    ) {
      raise('speed', 'advisory', `ABOVE ${SPEED.limit} KT`);
    }

    this.#active = new Set(alerts.map((a) => a.id));
    return alerts.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  }

  #check(id, value, limits) {
    return hysteresis(this.#active.has(id), value, limits);
  }

  // Only meaningful once the aircraft has reached the selected altitude;
  // before that, being far from it is just a climb or a descent.
  #altitudeDeviation({ altitude, selectedAltitude }) {
    if (altitude === null || selectedAltitude === null) {
      this.#captured = null;
      return false;
    }
    const error = Math.abs(altitude - selectedAltitude);
    if (this.#captured !== selectedAltitude) {
      this.#captured = error <= ALTITUDE.capture ? selectedAltitude : null;
      return false;
    }
    return this.#check('altitude', error, ALTITUDE);
  }
}
