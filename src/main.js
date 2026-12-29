import { normalise } from './adsb.js';
import { AlertMonitor, COLOURS } from './alerts.js';
import { drawPfd, HEIGHT, WIDTH } from './pfd.js';
import { Track } from './track.js';

const POLL_MS = 6000; // adsb.lol allows about 12 requests per minute
const LIVE_DELAY = 7; // seconds behind real time, to have two samples to interpolate

const $ = (id) => document.getElementById(id);
const canvas = $('pfd');
const ctx = canvas.getContext('2d');
const scale = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = WIDTH * scale;
canvas.height = HEIGHT * scale;
ctx.scale(scale, scale);

let track = new Track();
let monitor = new AlertMonitor();
let mode = 'replay';
let clock = 0;
let playing = true;
let recording = null;
let poll = null;
let selected = null;
let shownAlerts = '';

const EMPTY = normalise({}, 0);

function show(state) {
  drawPfd(ctx, state);
  const alerts = state === EMPTY ? [] : monitor.update(state);
  const key = JSON.stringify(alerts);
  if (key === shownAlerts) return;
  shownAlerts = key;
  $('alerts').replaceChildren(
    ...alerts.map(({ level, text }) => {
      const item = document.createElement('li');
      item.textContent = text;
      item.style.color = COLOURS[level];
      return item;
    }),
  );
}

function setTrack(next, title) {
  track = next;
  monitor = new AlertMonitor();
  shownAlerts = '';
  $('title').textContent = title;
}

// --- Replay ---------------------------------------------------------------

async function loadRecording(file) {
  recording = await (await fetch(`recordings/${file}`)).json();
  if (mode === 'replay') startReplay();
}

function startReplay() {
  const samples = recording.samples.map((s) => normalise({ ...recording.aircraft, ...s }, s.time));
  setTrack(new Track(samples), `${samples[0].callsign} · ${samples[0].type} · ${recording.title}`);
  clock = track.start;
  $('position').max = track.end - track.start;
}

function clockText(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// --- Live -----------------------------------------------------------------

async function pollAircraft() {
  try {
    const response = await fetch('api/aircraft');
    if (!response.ok) throw new Error(await response.text());
    const { now, ac } = await response.json();
    const flying = ac.filter((a) => typeof a.alt_baro === 'number' && a.roll !== undefined);
    if (mode !== 'live') return;
    listAircraft(flying, now / 1000);
    const raw = ac.find((a) => a.hex === selected);
    if (raw) track.push(normalise(raw, now / 1000));
    $('status').textContent = `${flying.length} aircraft within 50 NM of Madrid-Barajas`;
  } catch (error) {
    $('status').textContent = `No live data: ${error.message}. Retrying.`;
  }
}

function listAircraft(aircraft, now) {
  aircraft.sort((a, b) => a.alt_baro - b.alt_baro);
  $('aircraft').replaceChildren(
    ...aircraft.map((raw) => {
      const state = normalise(raw, now);
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', raw.hex === selected);
      for (const value of [state.callsign, state.type ?? '', `${Math.round(state.altitude / 100) * 100} ft`]) {
        const cell = document.createElement('span');
        cell.textContent = value;
        button.append(cell);
      }
      button.onclick = () => {
        selected = raw.hex;
        setTrack(new Track([state], { keep: 60 }), `${state.callsign} · ${state.type ?? 'unknown type'} · live`);
        listAircraft(aircraft, now);
      };
      const item = document.createElement('li');
      item.append(button);
      return item;
    }),
  );
}

// --- Page -----------------------------------------------------------------

function setMode(next) {
  mode = next;
  clearInterval(poll);
  $('replay').hidden = mode !== 'replay';
  $('live').hidden = mode !== 'live';
  $('mode-replay').setAttribute('aria-pressed', mode === 'replay');
  $('mode-live').setAttribute('aria-pressed', mode === 'live');
  if (mode === 'live') {
    selected = null;
    setTrack(new Track(), 'Pick an aircraft');
    pollAircraft();
    poll = setInterval(pollAircraft, POLL_MS);
  } else if (recording) {
    startReplay();
  }
}

let last = performance.now();
function frame(now) {
  const elapsed = (now - last) / 1000;
  last = now;
  if (mode === 'replay') {
    if (playing && track.samples.length) {
      clock = Math.min(clock + elapsed * Number($('rate').value), track.end);
    }
    $('position').value = clock - track.start;
    $('time').textContent = `${clockText(clock - track.start)} / ${clockText(track.end - track.start)}`;
    show(track.at(clock) ?? EMPTY);
  } else {
    // A track that has just been picked has nothing 7 s old yet
    const time = Date.now() / 1000 - LIVE_DELAY;
    show(track.at(Math.max(time, track.start)) ?? EMPTY);
  }
  requestAnimationFrame(frame);
}

$('mode-replay').onclick = () => setMode('replay');
$('mode-live').onclick = () => setMode('live');
$('play').onclick = () => {
  if (clock >= track.end) clock = track.start;
  else playing = !playing;
  $('play').textContent = playing ? 'Pause' : 'Play';
};
$('position').oninput = (event) => {
  clock = track.start + Number(event.target.value);
  monitor = new AlertMonitor();
};
$('recording').onchange = (event) => loadRecording(event.target.value);

// adsb.lol does not allow cross-origin requests, so live mode needs
// server.mjs. On a static host (GitHub Pages) only the replays work.
fetch('api/health')
  .then((r) => { if (!r.ok) throw new Error(); })
  .catch(() => {
    $('mode-live').disabled = true;
    $('mode-live').title = 'Live traffic needs the local server: npm start';
  });

setMode('replay');
loadRecording($('recording').value);
requestAnimationFrame(frame);
