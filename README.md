# CricCast Pro 1.0

Score a cricket match on one PC and send animated, transparent overlays to a second PC running vMix Pro.

[Operator guide and shortcut reference](docs/CricCast-Guide.pdf)

![CricCast Pro studio](docs/CricCast-Studio.png)

## Windows setup

Install the x64 application on the scoring PC. In **Outputs**, copy the Live URL for your Ethernet adapter. On the streaming PC, use **Add Input → Web Browser** in vMix with that URL and a 1920 × 1080 canvas. Turn on the overlay channel and rehearse a demo match before going live.

The Windows desktop build uses Electron 39.2.7 x64, NSIS 3.11 and a local Node server. The UI, generated artwork, roster portraits, fonts and display engine are local. The three themes reuse one graphics system with different colors and lighting. The Chromium preview stadium is illustrative. No real match feed or external scoring API is included.

## Run from source

Use Node 22.16+ or 24. In pro/ run `node --test tests.cjs`, then `node server.js`. There are no additional dependencies for this browser-based development mode. Open the printed URL on the same computer. It contains a private operator token, so do not share it. Use the Outputs screen for the vMix URLs. CRICDATA changes the data directory. PORT defaults to 5050. Stop with Ctrl+C. To run in Electron, invoke Electron with the pro folder as the app.

## Build an unsigned Windows installer on Linux

Use Node 24, Python 3, NSIS 3.11, unzip, curl and full 7-Zip with the NSIS plugin. Run all commands from this folder. Work in a clean copy with no real operator data in pro/data. The included Windows build was built from an official Electron release archive verified against published SHA-256 data.

    npm ci --prefix dep
    mkdir -p win out
    curl -fL https://github.com/electron/electron/releases/download/v39.2.7/electron-v39.2.7-win32-x64.zip -o runtime.zip
    echo "3464537fa4be6b7b073f1c9b694ac2eb1f632d6ec36f6eeac9e00d8a279f188c  runtime.zip" | sha256sum -c -
    unzip -q runtime.zip -d win
    node dep/brand.mjs
    bash build.sh

The NSIS script excludes the unbranded executable and default app. The original icon vector and compiled icon are included. To regenerate the Lucide icon bundle use `dep/node_modules/.bin/esbuild dep/icons.js --bundle --minify --outfile=pro/web/icons.js`. Third-party notices for Lucide, Inter and Barlow Condensed accompany the app. Electron runtime license files are installed alongside the Windows executable. Review dependencies and sign the application with your own certificate before wider distribution.

## Implementation

- pro/web/engine.js replays delivery records to derive batter, bowler, partnership, target and event data. The last innings is editable.
- pro/web/app.js handles the operator desk. pro/web/art.js and art.css implement 16:9 output. pro/web/output.js handles event-stream reconnects and timing.
- pro/server.js runs an HTTP listener on all IPv4 interfaces. Administrative calls require loopback and a per-launch token. Read-only browser sources use server-sent events. Use a trusted private network and private firewall scope. Media is stored as PNG by SHA-256 digest. JSON saves use a temporary file and rename with five recent snapshots.
- pro/desktop.js launches a sandboxed browser window and does not enable renderer Node access. Normal desktop data is under the Electron userData directory.

## Operational scope

Manual limited-overs scoring. Treat custom local rules, exceptional dismissals, revised targets, competition points and net run rate as subject to official confirmation. Rosters are shared across fixtures. The super over is a separate match. There is no official DLS algorithm, camera return, vMix tally or direct switching API. Browser connections only show attached readers. Use the combined live feed unless you specifically need independent inputs. Backup restores replace the workspace. Keep regular external exports and do not import untrusted JSON.

## Checks performed

12 automated scoring tests, all 64 graphic cues rendered on the example fixture, headless Chromium LAN-address read-only client, media imports, shortcut conflict and profile round trip, scoring through a chase, backups and reconnect. The packaged app was smoke-tested on Linux Electron. Installer contents were extracted and checked against the build. Windows installation, hardware acceleration, live vMix rendering, performance and audio playback need local validation.
