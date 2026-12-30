# Iron Front v0.60 — Solomon Islands Expansion

Serve the repository as static files, for example with `python3 -m http.server 8000`, then open `http://localhost:8000/`. The game loads Three.js 0.170.0 and PeerJS 1.5.5 from their CDNs. The game source lives in the root HTML and ES modules. The legacy nested ZIP is obsolete.

See [the changelog](CHANGELOG.md) for recruitment costs, combat rules and the map. The original terrain texture credits are in [terrain/CREDITS.md](terrain/CREDITS.md).

## Local verification

The browser harness runs Chromium with WebGL and a touch-enabled 390 × 720 viewport. Install Python Playwright, Chromium on PATH, and a local copy of Three.js 0.170.0. Set `THREE_JS` to the path of `three.module.js` if it is outside `node_modules/three/build`.

```sh
for f in *.js tests/*.js; do node --input-type=module --check < "$f" || exit 1; done
python3 tests/browser.py
for suite in expansion nepal miniatures pacific touch pacific-touch network nepal-network pacific-network balance; do
  python3 tests/browser.py --"$suite" || exit 1
done
```

The harness injects test access only into the local browser response. Network tests use two WebGL pages with the production order handlers over BroadcastChannel. They exercise game state and turn handoff independently of public signaling and NAT traversal. The balance harness accelerates AI matches by skipping animation delays. The gameplay suites also run actual animation and turn timers.

## Online state

The host owns the complete simulation. Guest orders include the acting unit ID, turn, phase and current revision. Both players need the same version. The host resolves orders with the same rule functions used locally. Only the host advances wildlife, spends movement and rolls dice for online actions.

`snapshot()` is a full battle record. `guestView()` strips concealed locations, hidden obstacles and associated animation records for transmission. A redacted slot retains its roster identity to keep legacy index references valid. Client-hosted play cannot hide guest state from someone inspecting the host process. There is no persistence service or campaign economy in this release.
