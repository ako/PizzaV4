# Operations

## Start and stop

```bash
./mxcli run --local --watch --detach -p GitPizza.mpr
```

```bash
./mxcli run stop -p GitPizza.mpr
```

The app is on <http://127.0.0.1:8080>, the server log in `.mxcli/runtime.log`. An empty database is filled at the first start.

## Constants

| Constant | Default | Meaning |
|---|---|---|
| `Simulation.SpeedFactor` | 1 | 1, 2, 5 or 10 times normal speed; any other value counts as 1, with a warning in the log |
| `Simulation.ResetOnStartup` | false | Puts the demo data back when the app starts |
| `Web.FailureTest` | false | `/p/order/fail-on-purpose` fails on the server, to try the error page. Leave it off in production |

Add for example `--constant Simulation.SpeedFactor=10` to the start command.

## What runs by itself

- The simulator ticks every second or two: payments, ovens, couriers, other customers (log node `Simulation`).
- `DemoData` puts the demo back every night at 04:00 store time and removes old simulated orders every fifteen minutes.
- `Web.LookupCleanup` removes failed searches after an hour and error numbers after thirty days.

## When something goes wrong

- A visitor with an error has a number such as `ERR-20261231-062642-DAE0`. Search for it in the log; the cause is on the lines before it.
- The page stays empty and the log speaks of a licence: a runtime without a licence serves six sessions. `./mxcli run clear-sessions -p GitPizza.mpr` frees them.
- Sessions of visitors end after ten minutes without a request (Mendix default). A page that is open keeps its session alive.
