import {
  flightPathAngle, formatAltitude, formatBaro, formatHeading,
  headingTicks, horizon, speedSource, tapeTicks,
} from './scales.js';
import { isStandard } from './adsb.js';

export const WIDTH = 760;
export const HEIGHT = 700;

const SKY = '#1f6fb8';
const GROUND = '#7a4e2a';
const TAPE = '#1b2127';
const INK = '#f4f6f8';
const DIM = '#8b98a5';
const TARGET = '#e878f0';
const FAIL = '#ffb000';
const FONT = '"B612 Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace';

const ATT = { x: 150, y: 70, w: 420, h: 480 };
const SPD = { x: 30, y: 70, w: 100, h: 480 };
const ALT = { x: 590, y: 70, w: 110, h: 480 };
const HDG = { x: 150, y: 580, w: 420, h: 60 };
const PX_PER_DEGREE = 12;

export function drawPfd(ctx, state) {
  ctx.fillStyle = '#0b0e11';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textBaseline = 'middle';

  const fpa = flightPathAngle(state.verticalSpeed, state.gs);
  drawAttitude(ctx, state, fpa);
  drawSpeed(ctx, state);
  drawAltitude(ctx, state);
  drawVerticalSpeed(ctx, state);
  drawHeading(ctx, state);
}

function text(ctx, value, x, y, { size = 18, colour = INK, align = 'left', weight = 400 } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function line(ctx, x1, y1, x2, y2, colour = INK, width = 2) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function clipped(ctx, box, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.translate(box.x, box.y);
  draw();
  ctx.restore();
}

function failed(ctx, box, label) {
  ctx.strokeStyle = FAIL;
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x + 1, box.y + 1, box.w - 2, box.h - 2);
  text(ctx, label, box.x + box.w / 2, box.y + box.h / 2, {
    size: 26, colour: FAIL, align: 'center', weight: 700,
  });
}

function drawAttitude(ctx, state, fpa) {
  const view = horizon(state.roll, fpa, PX_PER_DEGREE);
  if (!view) {
    ctx.fillStyle = TAPE;
    ctx.fillRect(ATT.x, ATT.y, ATT.w, ATT.h);
    failed(ctx, ATT, 'ATT');
    return;
  }

  clipped(ctx, ATT, () => {
    ctx.translate(ATT.w / 2, ATT.h / 2);
    ctx.save();
    ctx.rotate(view.rotation);
    ctx.translate(0, view.offset);
    ctx.fillStyle = SKY;
    ctx.fillRect(-600, -1500, 1200, 1500);
    ctx.fillStyle = GROUND;
    ctx.fillRect(-600, 0, 1200, 1500);
    line(ctx, -600, 0, 600, 0);
    ctx.restore();

    // The ladder stays inside the bank scale
    ctx.save();
    ctx.beginPath();
    ctx.rect(-140, -185, 280, 370);
    ctx.clip();
    ctx.rotate(view.rotation);
    ctx.translate(0, view.offset);
    for (let degrees = -20; degrees <= 20; degrees += 2.5) {
      if (degrees === 0) continue;
      const y = -degrees * PX_PER_DEGREE;
      const half = degrees % 10 === 0 ? 60 : degrees % 5 === 0 ? 34 : 14;
      line(ctx, -half, y, half, y);
      if (degrees % 10 === 0) {
        text(ctx, Math.abs(degrees), -half - 10, y, { size: 16, align: 'right' });
        text(ctx, Math.abs(degrees), half + 10, y, { size: 16 });
      }
    }
    ctx.restore();

    drawBankScale(ctx, view.rotation);

    // Fixed aircraft symbol
    for (const [colour, width] of [['#000', 10], ['#ffd60a', 5]]) {
      line(ctx, -150, 0, -70, 0, colour, width);
      line(ctx, -72, 0, -72, 16, colour, width);
      line(ctx, 150, 0, 70, 0, colour, width);
      line(ctx, 72, 0, 72, 16, colour, width);
    }
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(-4, -4, 8, 8);
  });

  if (fpa === null) {
    text(ctx, 'FPA ---', ATT.x + 12, ATT.y + ATT.h - 20, { size: 16, colour: FAIL });
  } else {
    const sign = fpa < -0.05 ? '-' : '+';
    text(ctx, `FPA ${sign}${Math.abs(fpa).toFixed(1)}°`, ATT.x + 12, ATT.y + ATT.h - 20, { size: 16 });
  }
}

function drawBankScale(ctx, rotation) {
  const r = 200;
  for (const mark of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    const a = ((mark - 90) * Math.PI) / 180;
    const length = mark % 30 === 0 ? 18 : 10;
    line(ctx, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * (r + length), Math.sin(a) * (r + length));
  }
  ctx.save();
  ctx.rotate(rotation);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(0, -r + 2);
  ctx.lineTo(-10, -r + 20);
  ctx.lineTo(10, -r + 20);
  ctx.fill();
  ctx.restore();
}

function drawTape(ctx, box, value, scale, side) {
  ctx.fillStyle = TAPE;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  clipped(ctx, box, () => {
    for (const tick of tapeTicks(value, { ...scale, height: box.h })) {
      const edge = side === 'left' ? box.w : 0;
      const inward = side === 'left' ? -1 : 1;
      line(ctx, edge, tick.y, edge + inward * (tick.labelled ? 16 : 9), tick.y);
      if (tick.labelled) {
        text(ctx, tick.value, edge + inward * 24, tick.y, {
          size: 18, align: side === 'left' ? 'right' : 'left',
        });
      }
    }
  });
}

function readout(ctx, box, value) {
  const y = box.y + box.h / 2;
  ctx.fillStyle = '#000';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(box.x - 6, y - 24, box.w + 12, 48);
  ctx.strokeRect(box.x - 6, y - 24, box.w + 12, 48);
  text(ctx, value, box.x + box.w / 2, y + 1, { size: 30, align: 'center', weight: 700 });
}

function drawSpeed(ctx, state) {
  const { label, value } = speedSource(state);
  text(ctx, label, SPD.x + SPD.w / 2, 48, {
    size: 18, align: 'center', colour: label === 'GS' ? FAIL : DIM,
  });
  if (value === null) {
    failed(ctx, SPD, 'SPD');
  } else {
    drawTape(ctx, SPD, value, { step: 10, labelEvery: 20, pxPerUnit: 4, min: 0 }, 'left');
    readout(ctx, SPD, Math.round(value));
  }
  text(ctx, state.mach === null ? '' : `M ${state.mach.toFixed(3)}`, SPD.x + SPD.w / 2, 572, {
    size: 17, align: 'center',
  });
}

function drawAltitude(ctx, state) {
  const centre = ALT.x + ALT.w / 2;
  if (state.selectedAltitude !== null) {
    text(ctx, Math.round(state.selectedAltitude / 100) * 100, centre, 48, {
      size: 20, align: 'center', colour: TARGET,
    });
  }
  if (state.altitude === null) {
    failed(ctx, ALT, state.onGround ? 'GND' : 'ALT');
    return;
  }
  const pxPerUnit = 0.5;
  drawTape(ctx, ALT, state.altitude, { step: 100, labelEvery: 200, pxPerUnit }, 'right');
  if (state.selectedAltitude !== null) {
    const y = ALT.h / 2 - (state.selectedAltitude - state.altitude) * pxPerUnit;
    clipped(ctx, ALT, () => line(ctx, 3, y - 18, 3, y + 18, TARGET, 6));
  }
  readout(ctx, ALT, formatAltitude(state.altitude));
  text(ctx, formatBaro(state.qnh, isStandard(state.qnh)), centre, 572, {
    size: 17, align: 'center', colour: '#4fd8ff',
  });
}

function drawVerticalSpeed(ctx, state) {
  const x = ALT.x + ALT.w + 14;
  const mid = ALT.y + ALT.h / 2;
  const pxPerFpm = 0.05;
  for (const v of [-4000, -2000, 0, 2000, 4000]) {
    line(ctx, x, mid - v * pxPerFpm, x + 8, mid - v * pxPerFpm, DIM);
    text(ctx, Math.abs(v / 1000), x + 14, mid - v * pxPerFpm, { size: 14, colour: DIM });
  }
  if (state.verticalSpeed === null) {
    text(ctx, 'V/S', x + 4, ALT.y + 12, { size: 14, colour: FAIL });
    return;
  }
  const v = Math.max(-4500, Math.min(4500, state.verticalSpeed));
  line(ctx, x + 4, mid, x + 4, mid - v * pxPerFpm, '#5be37d', 6);
  text(ctx, `${v > 0 ? '+' : ''}${Math.round(state.verticalSpeed / 50) * 50}`, WIDTH - 8, 600, {
    size: 17, align: 'right', colour: '#5be37d',
  });
  text(ctx, 'FT/MIN', WIDTH - 8, 620, { size: 12, align: 'right', colour: DIM });
}

function drawHeading(ctx, state) {
  if (state.heading === null) {
    failed(ctx, HDG, 'HDG');
    return;
  }
  ctx.fillStyle = TAPE;
  ctx.fillRect(HDG.x, HDG.y, HDG.w, HDG.h);
  clipped(ctx, HDG, () => {
    for (const tick of headingTicks(state.heading, { pxPerDegree: 8, width: HDG.w })) {
      line(ctx, tick.x, 0, tick.x, tick.labelled ? 14 : 8);
      if (tick.labelled) text(ctx, tick.label, tick.x, 34, { size: 17, align: 'center' });
    }
  });
  const x = HDG.x + HDG.w / 2;
  ctx.fillStyle = '#000';
  ctx.fillRect(x - 36, HDG.y + 14, 72, 42);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 36, HDG.y + 14, 72, 42);
  text(ctx, formatHeading(state.heading), x, HDG.y + 36, { size: 26, align: 'center', weight: 700 });
  text(ctx, 'MAG', HDG.x + HDG.w / 2, 660, { size: 13, align: 'center', colour: DIM });
}
