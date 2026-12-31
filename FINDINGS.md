# Findings

Surprises, tool behaviour and decisions worth knowing, newest last. Each entry says how it was verified.

## Bootstrap (2026-12-31)

- Project: Mendix 11.18.0, mxcli nightly-20261230, no theme preset (the prototype's CSS is the theme).
- Quality baseline of the empty app: 93.3/100 (Security 96, Quality 88, Architecture 99, Performance 100, Naming 99, Design 70), 27 pre-existing lint findings, 0 `mx check` errors. Verified with `mxcli verify --update-baseline`; stored in `verify-baseline/`.
- The local (unlicensed) runtime allows six sessions at a time. A seventh visitor gets HTTP 402 and an empty page. `mxcli run clear-sessions` frees them; the browser tests end their session after every test.

## Platform

- `/xas/` action `logout` ends a guest session; `mx.logout()` also reloads the page. Tests go to `about:blank` first, or the next live update opens a new session.
- Two requests that change the same object fail with "modified by someone else" (optimistic locking). `Orders.LockOrder` and `Sales.LockCart` take the row lock and return the newest version. After such a call the caller's own object is stale: unit tests read it again.
- When the platform cannot make a session it shows its own sign-in window, also without any login page. `_gitpizza-app.scss` hides it; `gitpizza.js` opens the error page. Found by the test of US-289.
- `$1` in the replacement of the `replaceAll` expression is not a group reference but text.
- `mx check` does not compile Java. Only a build does.
- A click action whose nanoflow argument is `empty` for an enumeration makes the button disabled, without a message.
- OQL: `Source` is reserved (`o."Source" AS origin`), and not equal is `!=`.
- "Close page" on the first page of a visit does nothing, so pages navigate instead.

## Tools

- `mxcli test --local` that is killed halfway leaves its module `MxTest` and its after-startup flow in the model, and its runtime on port 8081. Drop the module, set `DemoData.StartApp` back and stop the two processes. Verified by running the tests again afterwards.
- `run --watch` can serve an old browser bundle after many changes, and its reload disturbs a test that is running. Stop the app, run the scripts, start it.
- Order numbers are given out again after a reset, so a log has the same number more than once; tests read only what follows the last `RESET end`.

## Found by the tests

- A lookup without digits crashed (unit test of US-133). The retry sheet charged the first card again (US-106). Every error number could be listed by a visitor (report, SEC007). The menu tabs had a list between tab list and tabs (axe).
- The browser suite sometimes failed on two tests of US-288 when run with three workers: the runtime log showed "Maximum number of sessions exceeded". They pass on their own and with two workers. The unlicensed runtime is the limit, not the app.
- An order waits up to six minutes for a courier at normal speed when all four are on the road; the picture test of US-122 waits for that.
- Waiting for the app with a fixed number of seconds let 102 tests run against a closed port. Wait until port 8080 answers.

## Tools, final checks

- `mxcli exec` with an `mdl 1;` header refuses to change where a flow ends when the stored flow was not drawn by mxcli. `mxcli layout flows <name>` first, then exec.
- `mxcli report` reads view and Java entry points poorly: flows called from Java count as unused (QUAL004); `.claude/lint-config.yaml` names them.
- The runtime warns about "request state of 101 objects" (threshold 100) on some pages; the measured times are in `docs/delivery-notes.md`.
- A test that passes four times out of five is a finding: US-247 used `Math.round` for a duration that the specification rounds up. The tolerance hid it most of the time.
