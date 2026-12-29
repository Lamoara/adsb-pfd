# Recordings

Two flights at Madrid-Barajas on 29 December 2026, one sample every 6 s, with
the field names adsb.lol uses. `tools/record.mjs` makes files in this format.

| File | Flight | Aircraft |
|---|---|---|
| `take-off.json` | IB0445 | A319 |
| `landing.json` | RYR4DV | B738 |

Both have a gap of about 18 s, where the request limit was reached. It is left
in because it shows how the display reacts: DATA STALE.

Data from [adsb.lol](https://www.adsb.lol), Open Database License 1.0.
