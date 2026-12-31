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
- **Unlicensed runtime.** Six visitors at a time.

## Quality score

`./mxcli report` gives 95.4 of 100 with `.claude/lint-config.yaml`. That file turns off the rules that do not fit this project, each with its reason; without it the score is 38.9, because of naming prefixes, closed tables without access rules and wide entities. The first run, before any fix, gave 16.

## The error page

Start the app with `--constant Web.FailureTest=true` and open `/p/order/fail-on-purpose`.
