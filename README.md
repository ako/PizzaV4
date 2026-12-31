# Git Pizza MxDev

A Mendix 11.18.0 web shop for a developer-themed pizza kitchen: guests browse the menu, configure pizzas, check out,
"pay" and follow their order live. Payment, kitchen, couriers and order traffic are simulated.

- User stories: <https://mxbench.mecowhy.dev/stories.html>
- Clickable prototype (visual reference): <https://gitpizza.mecowhy.dev>

## Run

```bash
./mxcli run --local --setup --ensure-db -p GitPizza.mpr
./mxcli run --local --watch -p GitPizza.mpr
```

The app is then served on <http://localhost:8080>. `mxcli` itself is not committed; `.claude/bootstrap-mxcli.sh` fetches it.

## Where things are

| Folder | What |
|---|---|
| `mdlsource/` | The model as scripts, in the order they run: `0x` domain, `1x` business logic, `2x` web logic, `30`/`4xx` pages, `90` security |
| `ui/` | The pages in a short notation; `tools/uigen/uigen.py` turns `ui/03-home.ui` into `mdlsource/403-home.mdl` |
| `customwidgets/gitpizza-kit/` | The few widgets of this project: buttons with real HTML, dialogs and timers |
| `theme/web/` | The CSS of the prototype and `gitpizza.js` |
| `javasource/` | Seed loader, clock of the simulator and row locks |
| `tests/*.test.mdl` | Unit tests of the business rules |
| `tests/browser/` | Browser tests per user story, journeys, and accessibility; see its [README](tests/browser/README.md) |
| `docs/` | [Delivery notes](docs/delivery-notes.md), [operations](docs/operations.md) and the project brain |

## Test

```bash
./mxcli test tests/ -p GitPizza.mpr --local
```

```bash
cd tests/browser && npm ci && npm test
```
