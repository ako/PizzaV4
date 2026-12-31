# Findings

Surprises, tool behaviour and decisions worth knowing, newest last. Each entry says how it was verified.

## Bootstrap (2026-12-31)

- Project: Mendix 11.18.0, mxcli nightly-20261230, no theme preset (the prototype's CSS is the theme).
- Quality baseline of the empty app: 93.3/100 (Security 96, Quality 88, Architecture 99, Performance 100, Naming 99, Design 70), 27 pre-existing lint findings, 0 `mx check` errors. Verified with `mxcli verify --update-baseline`; stored in `verify-baseline/`.
- The local (unlicensed) runtime allows six sessions at a time. A seventh visitor gets HTTP 402 and an empty page. `mxcli run clear-sessions` frees them; the browser tests end their session after every test.
