# Delivery notes

All 111 user stories of the 12 epics are built, for Mendix 11.18.0. No Marketplace modules besides Atlas Core, which `mxcli new` adds.

## Decisions

These are also staged for the project brain (`./mxcli brain capture`); promoting them there is for a person.

- **Who wins.** Look and visible text follow the prototype. `ui-copy.md` is used for states the prototype does not show. The specification wins on behaviour.
- **Pages never read orders.** Microflows give them view objects such as `Web.OrderView`. Tables without access rules are closed on purpose: under Production security nobody can reach them.
- **Orders are changed under a row lock.** Simulator and visitor change the same orders; `Orders.LockOrder` returns the newest version and everybody works on that.
- **Amounts change in one place**, `Sales.RecalculateCart`. It does not commit; its caller does.
- **Pages are generated** from `ui/*.ui` with `tools/uigen/uigen.py`. The files `mdlsource/4xx` are output.
- **No workflow.** No person does a step of the order process, the simulator does, so there is no task to assign. The kitchen figures come from the view entity `Orders.CompletedOrder`.

## Where the app differs from the prototype

| Where | What | Why |
|---|---|---|
| Home | "Values shown are an example." is gone | The figures are real |
| Home, tracking | Kitchen figures, log and courier position are live | The comparison hides them or gives them a fixed height |
| Menu | A button opens the dietary filter | US-033; the prototype has none |
| Menu on a phone | The cart bar is hidden while the cart is empty | The prototype means to do so, but a style rule prevents it |
| Lookup | The paragraph "Prototype example" is gone | It explains the prototype |
| Error pages | The trace shows the address that was asked for | Specification E-04 |
| Checkout | Messages in the summary lead to their field | US-284 |
| Tracking | Time per stage and the first address line are in a tooltip and in text for screen readers | US-122 and US-126 ask for them, the prototype has no place for them |

## Known issues

- **Contrast.** Five colour pairs of the prototype are below 4.5 : 1 (`tests/browser/quality/accessibility.spec.js` lists them). One of them, comments and log times, is accepted by the design system. The others are kept because the pages must look exactly like the prototype.
- **Names.** Some buttons have a plain accessible name that does not contain their themed text ("Open the menu" for `git checkout menu`), as the design asks. Voice control users have to say the plain name.
- **Rapid use of the lookup** is limited per session, not per network address.
- **Unlicensed runtime.** Six visitors at a time. A seventh sees the error page. For the browser tests: use two workers (`--workers=2`).

## Quality score

`./mxcli report` gives 95.4 of 100 with `.claude/lint-config.yaml`. That file turns off the rules that do not fit this project, each with its reason; without it the score is 38.9, because of naming prefixes, closed tables without access rules and wide entities. The first run, before any fix, gave 16.

## Tests

| What | Result |
|---|---|
| Unit tests (`mxcli test`) | 70 of 70 |
| Browser tests at speed 10, one run, two workers | 284 passed, 17 skipped, 1 failed (see below) |
| Browser tests that need normal speed | passed, in two runs |
| Reset while a visitor is in the shop (`ALONE=true`) | passed |
| Microflows reached by the browser tests | 93 % (194 of 208); 5 more run at start or on a schedule |

The skipped tests need normal speed or the app to themselves; they are in the third and fourth row.
The failed test (US-247) expected a trip of 172 / 10 seconds to be rounded to 17; the specification rounds up, to 18, and so does the app. With the right number it passed six times in a row. The whole run was not repeated after that.
The nine microflows not reached build the demo data. They run from Java when the app starts, which the report cannot see.

The pictures are compared pixel by pixel. A picture passes when at most 0.025 % of its pixels differ visibly. A shift of one pixel and a small colour difference (60 in total over red, green and blue) do not count, because the edges of letters are smoothed differently. The size of the pictures is not checked by itself. Order numbers, hashes and times get fixed values first; live figures are hidden or get a fixed height.

`mxcli verify` passes with 19 accepted lint findings (5 warnings, 14 info; `verify-baseline/lint.json`).

## Performance

Measured with `tests/browser/quality/measure.js` and `./mxcli report performance`, with 20,000 extra orders in the database, three warm runs (median). The machine has 4 cores.

| Step | Browser | Server | Database |
|---|---|---|---|
| Home page | 925 ms | 459 ms | 34 ms |
| Menu | 570 ms | 161 ms | 39 ms |
| Search | 373 ms | 126 ms | 31 ms |
| Configurator | 590 ms | 443 ms | 76 ms |
| Choose a size | 386 ms | 244 ms | 32 ms |
| Add to the cart | 264 ms | 147 ms | 44 ms |
| Checkout | 432 ms | 125 ms | 28 ms |
| Place the order | 289 ms | 249 ms | 41 ms |
| Tracking | 305 ms | 196 ms | 52 ms |
| Receipt | 269 ms | 106 ms | 28 ms |
| Find an order | 954 ms | 92 ms | 15 ms |

The configurator runs the most queries (249 to open, 189 for a choice). They are small, but it is the first place to look if the menu grows.

## The error page

Start the app with `--constant Web.FailureTest=true` and open `/p/order/fail-on-purpose`.
