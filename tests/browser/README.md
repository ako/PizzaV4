# Browser tests

One file per user story in `stories/`, whole journeys in `journeys/`, axe on every screen in `quality/`.

The tests need the running app. Start it at ten times normal speed, with a fresh seed and with the switch for the error page:

```bash
./mxcli run --local --watch --detach -p GitPizza.mpr --constant Simulation.SpeedFactor=10 --constant Simulation.ResetOnStartup=true --constant Web.FailureTest=true
```

```bash
cd tests/browser && npm ci && FAILURE_TEST=true npm test
```

| Variable | Meaning |
|---|---|
| `SPEED_FACTOR` | The speed the app runs at, default 10. Tests that need another speed are skipped. Run once more with the app and this variable at 1: pictures of every order status, rollback in time, exact times. |
| `FAILURE_TEST=true` | The app has `Web.FailureTest=true`, so `/p/order/fail-on-purpose` fails on the server (US-282) |
| `ALONE=true` | Also the test of the reset message, which disturbs every other open page: `ALONE=true npm test -- US-270 --workers=1` |
| `APP_URL`, `DATABASE_URL`, `RUNTIME_LOG` | Where the app is, when it is not the local default |

## Pixel comparison

`expectLikePrototype(page, name, width)` compares a page with a picture of the prototype in `reference/`. At most 0.025 % of
the pixels may differ; a higher limit has its reason next to it. What is live by nature (order numbers, clocks, kitchen figures) is hidden
in both pictures; `support/prototype-pages.js` lists it per page. Differences land in `results/differences/`: prototype, app, difference.

To take the reference pictures again, serve the folder `08-prototype/customer` of the specification on port 9100 and run `npm run capture`.

Do not change model or theme while tests run: the hot reload replaces pages under a running test.
