// Records one aircraft so it can be replayed later.
//   npm run record -- <icao hex> <minutes> <title>
import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { pick, SAMPLE_FIELDS } from './fields.mjs';

const [hex, minutes = '10', ...title] = process.argv.slice(2);
if (!/^[0-9a-f]{6}$/i.test(hex ?? '')) {
  console.error('Usage: npm run record -- <icao hex> <minutes> <title>');
  process.exit(2);
}

const samples = [];
let aircraft = null;
const until = Date.now() + Number(minutes) * 60_000;

while (Date.now() < until) {
  try {
    const response = await fetch(`https://api.adsb.lol/v2/hex/${hex}`);
    if (!response.ok) throw new Error(`adsb.lol answered ${response.status}`);
    const { now, ac } = await response.json();
    if (ac[0]) {
      aircraft ??= pick(ac[0], ['hex', 'flight', 't']);
      const time = Math.round(now / 100 - (ac[0].seen ?? 0) * 10) / 10;
      if (time > (samples.at(-1)?.time ?? 0)) samples.push({ time, ...pick(ac[0], SAMPLE_FIELDS) });
    }
    process.stdout.write(`\r${samples.length} samples`);
  } catch (error) {
    console.error(`\n${error.message}, retrying`);
  }
  await sleep(6000);
}

if (!samples.length) {
  console.error('\nNo data received for that aircraft');
  process.exit(1);
}
const file = `recordings/${hex.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`;
await writeFile(file, JSON.stringify({ title: title.join(' ') || 'recorded flight', aircraft, samples }));
console.log(`\nSaved ${file}`);
