# Design

```
adsb.lol --> server.mjs --> adsb.js --> track.js --> pfd.js (canvas)
             recordings/ -->                    \--> alerts.js (list)
```

| Module | Does | Tested |
|---|---|---|
| `src/adsb.js` | Turns a raw record into units and values the display trusts | yes |
| `src/track.js` | Keeps the history, interpolates, measures data age | yes |
| `src/scales.js` | Geometry and text of the instruments | yes |
| `src/alerts.js` | Decides which alerts are active | yes |
| `src/pfd.js` | Draws on the canvas | by inspection |
| `src/main.js` | Page controls and animation loop | by inspection |
| `server.mjs` | Static files and proxy to adsb.lol | by inspection |

## Decisions

**Logic and drawing are separate.** Everything that can be wrong in a
dangerous way (a sign, a limit, a missing value) is in modules that never touch
the page, so it can be tested with plain Node. `pfd.js` only places what they
return.

**Unavailable is `null`.** Zero is a valid roll and a valid vertical speed. If
a missing value became zero, the display would show level flight with no data
behind it.

**Alerts have two limits.** Bank angle appears above 35 degrees and clears at
33. With one limit it would flicker while the value sits on it.

**Altitude deviation waits for capture.** An aircraft climbing to FL240 is far
from its selected altitude for minutes and nothing is wrong. The alert only
arms once it has been within 100 ft.

**Live mode runs 7 s late.** Samples arrive every 6 s, so staying one behind
means there are always two to interpolate between, instead of guessing ahead.

## Known limits

- Altitude deviation also triggers on approach if the crew leaves the last
  cleared altitude selected while following the glide path. ADS-B does carry
  the autopilot mode, but not for every aircraft.
- The speed advisory uses the QNH-corrected altitude and knows nothing about
  exemptions given by ATC.
