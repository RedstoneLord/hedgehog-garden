# Native simulation kernels

The game rules, player actions, and canonical save schema remain in the JavaScript
domain modules. The C++20 kernels accelerate costly numerical work without
owning game state.

- `navigation.cpp`: terrain classification, river and road proximity, grid
  pathfinding, fenced-garden pathfinding, custom-road movement speed.
- `logistics.cpp`: index reservations and incoming cargo across freight jobs.
- `power.cpp`: connected electrical networks, consumer assignment, generator
  dispatch, overload protection, energy storage.
- `src/native-engine.js`: checked inputs, marshaling through typed arrays, result
  decoding, and JavaScript fallbacks when WebAssembly is unavailable or the
  current configuration does not match the compiled engine.

Build the embedded module after modifying the C++ sources or their world
configuration:

```sh
npm run build:engine
npm test
npm run build
node scripts/standalone.mjs dist/play.html
```

This requires Clang with the wasm32 target and a compatible `wasm-ld`.
Override the executable paths with `CXX` and `WASM_LD` if necessary. The generated
`src/native-engine.generated.js` is kept alongside the source and should be
committed with it so ordinary browser and Android builds do not require a C++
compiler or a network download.

## Simulation ownership

The live simulation runs in an inline Web Worker. It retains its private state
and advances it in place. Player actions still go through the synchronous
`act` entry point. If an action or save-slot switch changes the canonical state
during a pending tick, the old reply is discarded and the worker receives the
new state before continuing. Worker failure or timeout recovers through
`advance`; only one tick request can be in flight.

Historical worker-statistics buckets are immutable except for the newest
bucket. Snapshots send only the changed suffix and retention boundary; the
main thread reconstructs the full history before saving. Animation paths are
transferred separately rather than added to the save format.

A second worker may run estate assignment forecasts independently. It simulates
private copies and must not advance the live garden.

The inline worker and embedded WebAssembly module also work in a standalone
HTML build: neither requires loading a separate script or WASM file. Android's
WebView content security policy permits blob workers and WASM compilation
without enabling general JavaScript eval or external network resources.

## Verification

- `npm test`: simulation, native kernel, worker state, motion, history, fallback,
  and save compatibility tests.
- Disable WebAssembly to exercise the JavaScript fallback:
  `node --import 'data:text/javascript,globalThis.WebAssembly%3Dundefined' --test --test-isolation=none`.
- Compare two copies of the same imported estate using a fixed timestamp and
  seed. Advance both with the same tick size and compare complete state, not
  only currency totals. Keep the original save read-only.
- For browser performance, measure the same estate, viewport and interval
  before and after changes. Track game-time advancement as well as FPS, frame
  duration, long main-thread tasks, and save writes.

The development comparison on 12 December 2026 used an imported estate with
59 hedgehogs, 8 robots, 125 plants, 13 workshops, 5 stalls, 51 roads, and 13,189
historical work-statistics buckets. The optimized mutable C++/WASM-backed
simulation and the previous JavaScript implementation produced identical state
at each of 500 fixed 85 ms ticks and again after 100 timed ticks. The final mean tick time on the test machine was
3.16 ms versus 8.02 ms for the previous JavaScript implementation; measured
over the last 100 ticks. The source save's checksum was unchanged.

The 10-second offline standalone browser runs gave the following indicative
results. Mobile is a 390 × 844 emulated viewport with 4× CPU throttling, not a
physical Android device; desktop is 1280 × 800.

| Environment | Before FPS | After FPS | Before game time | After game time |
|---|---:|---:|---:|---:|
| Desktop | 25 | 58 | 8.76 s | 9.94 s |
| Mobile, 4× CPU | 2 | 32 | 1.76 s | 10.00 s |

These measurements describe this estate and test machine rather than guaranteed
frame rates on every device. A separate browser smoke test served the
standalone under the actual Android content-security policy and emulated its
native save bridge: WASM ran in the simulation worker, foreground pause/resume
and reload preserved the garden, and no CSP violations or script errors were
reported. This is not a physical-device APK test.

No release version has been changed by the development benchmark.
