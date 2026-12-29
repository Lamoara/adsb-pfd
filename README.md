# adsb-pfd

A primary flight display in the browser, driven by real aircraft. It shows the
attitude, speed, altitude and heading that airliners broadcast over ADS-B,
live around Madrid-Barajas or from recorded flights.

**[Open the demo](https://lamoara.github.io/adsb-pfd/)** (recorded flights)

![Display during a real flight](docs/screenshot.png)

> **En español:** pantalla de vuelo principal (PFD) en JavaScript con datos
> reales de aviones. Cada requisito está documentado y enlazado a sus tests
> unitarios, y la matriz de trazabilidad y el informe de pruebas se generan
> en Excel y Word.

It is a personal project to practise unit testing of an HMI against written
requirements. It is not certified software and not for navigation.

## Run it

Node.js 22 or later, with no dependencies to install.

```bash
npm start
```

Open <http://localhost:8080>. The local server is needed for live traffic,
because adsb.lol does not accept requests from other web pages. Without a key
it allows 500 requests a day, about 50 minutes of live display. Set
`ADSB_API_KEY` if you have one.

## What the data gives, and what it does not

- **Pitch is not transmitted.** The horizon moves with flight path angle,
  calculated from vertical speed and ground speed, and is labelled FPA.
- **Altitude is always referenced to 1013.25 hPa.** The display corrects it
  with the QNH the crew has selected, which many aircraft do transmit.
- **Airspeed and roll are optional.** Without airspeed the tape shows ground
  speed labelled GS. Without roll there is an ATT flag, never a level horizon.
- **A position arrives every few seconds.** The display interpolates between
  samples, and marks the data as stale when they stop.

## Requirements and tests

[docs/requirements.md](docs/requirements.md) has the requirements and
[docs/design.md](docs/design.md) explains how the code is split. Each test
names what it checks:

```js
test('[PFD-ALR-003] bank angle alerts above 35 and clears at 33, both sides', () => {
```

```bash
npm test
npm run test:coverage
```

[req-trace](https://github.com/Lamoara/req-trace) links both and writes the
[traceability matrix](docs/reports/traceability-matrix.xlsx) (Excel) and the
[test report](docs/reports/test-report.docx) (Word):

```bash
npm run test:junit
req-trace docs/requirements.md test-results.xml --project adsb-pfd --xlsx matrix.xlsx --docx report.docx
```

## Way of working

Each change has an issue, a branch and a pull request. `main` always passes
the tests, and versions are tagged (`v0.1.0`, `v1.0.0`).

## Data

Flight data from [adsb.lol](https://www.adsb.lol), under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The files in `recordings/` keep that license. The code is MIT.
