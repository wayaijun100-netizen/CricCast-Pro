# CricCast Pro 2.0.6 · Star of Padne

## CricHeroes Live

1. Install on the operator PC and open **CricHeroes** in the top bar. The first selection is [Universal Padne vs Strikers Udinoor](https://webticker.cricheroes.com/modern-edge/29044167/). This match has finished. The published result is Universal Padne 80/2, Strikers Udinoor 58/7.
2. Paste the next organizer-supplied modern-edge ticker link or match ID. Select **Connect match**, then verify both teams and match status. The app checks the public Padne tournament listings for that ID. It waits if the scorecard is unavailable. Starting times never trigger a switch.
3. On the same trusted LAN, select the Ethernet address in the vMix Pro section, then **Copy vMix URL**. Use **Add Input → Web Browser** in vMix at 1920 × 1080. The address ends in `/padne-live` and stays the same across match changes. The sample stadium appears only on the studio monitor.
4. Choose the CricCast theme in **Themes**. Use **Squads** for the seven published tournament lists. **Batting lineup** and **Fielding lineup** use the match selection when supplied and label the fallback tournament squad. Player IDs distinguish players with the same name. Local team branding and player photos take priority. Initials fill missing portraits.
5. **Player card** offers performances from both innings. Striker, non-striker, bowler, partnership and scorecards follow the published game. **Auto effects** is off by default. Turn it on to animate a newly observed four, six or wicket. Several deliveries can arrive together and only the newest is considered. Use F2, F3 or F4 for manual effects, F6 for player selection, Escape to return to score and Space to hide or show. These defaults follow your remapped shortcuts when the CricHeroes desk has focus.

### Source and availability

The ticker URL identifies the match. CricCast reads the [public Padne scorecard and team pages](https://cricheroes.com/tournament/2332674/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament/matches/live-matches) and draws its own overlays. This is an unofficial integration. It does not write to the organizer’s account, receive private controls or change local manual scoring records. Check permission to broadcast the published data and player images.

The operator PC needs internet access and the Windows system curl.exe. Public pages can lag, change format or become unavailable. While the monitor or browser source is open, live checks run about every ten seconds. The displayed age tracks successful reads, not the age of the last delivery. If reads fail, the live score clears after 45 seconds without a successful read. Use the separate manual `/live` source if needed. Close the app only after taking the input off air.

[Squad snapshot with player IDs](docs/padne/Padne-Rosters.csv) · 75 roster entries, seven teams. The CricHeroes desk refreshes the squad directory and looks up published portraits on demand.

## Manual Padne Cup workspace

The **Padne Cup** button opens the original editable [fixture snapshot](docs/padne/Padne-Fixtures.csv). Its five six-over fixtures and initial roster are separate from the automatic source. Verify the playing order, match length and lineup before manual scoring. Existing saved matches and tournament edits are preserved.


Verify local playing conditions and qualification rules in Settings. The custom league uses editable defaults of two points for a win, one for a tie, two qualifiers, no automatic powerplay or bowler limit, and six balls per over. Team codes and colours are local presentation choices. Use **Teams → Squad → Player names** to verify the playing side before scoring. Universal Padne had two published names, so nine open slots are provided. Registered lists may differ from actual playing sides.

# CricCast Pro 2.0

Score a cricket match on one PC and send animated, transparent overlays to a second PC running vMix Pro.

[Operator guide and shortcut reference](docs/CricCast-Guide.pdf)

![CricCast Pro studio](docs/CricCast-Studio.png)

## Tournament workflow

1. Create teams in the team library. Choose **Tournaments → New tournament** and set your venue, playing rules and qualification format. Each registered team has an independent copy of the players and logos. You can use global sponsors or copy selected placements for this event.
2. Try eight teams, two groups and two qualifiers per group. Select Random draw or drag the registered teams into their groups. Generate 12 group fixtures and set their start times. You can register late arrivals and generate missing pairs before knockouts.
3. Choose **Fixtures → Start match**, confirm the toss and score in Studio. Official result handles walkovers, abandoned games and tie-breaks. A ruling preserves delivered balls. Record a Super Over separately, then assign the original fixture its official winner.
4. Use **Bracket → Review next step** to confirm both semifinals and then the final. Check ties with officials. Approved rounds lock earlier scores and pairings. You can roll back a completely unplayed round. Confirm champions and awards, then archive the competition. The player award suggestion values each run at one point, each wicket at 20 and each fielding dismissal at 10.
5. **Broadcast** previews group draws, tables, leaders, player spotlights, qualifying teams, knockouts, finalists, awards and champions. Use Alt + Left or Right to select a cue, T to take it, and Escape to clear. Use /live or /fullscreen on your streaming PC. The other browser inputs retain their existing routes.

Other formats include straight knockout with byes, direct semifinals, single and double leagues, a league with qualifier and eliminator playoffs, and manual league fixtures followed by knockouts. A league-only event crowns its top-ranked team. A tie on points and NRR requires an operator decision. Previously saved groups remain accessible in Matches and Stats.

## Custom matches and session restore

- **Matches → Custom match** works with an empty team library. Type team names, choose existing teams or leave both names blank. Set overs and squad size. Schedule the game or continue straight to toss settings.
- **Teams → Add team** accepts just a team name. Short codes are automatic. Leave the player list empty to use numbered slots. Choose the correct squad size before starting, as it affects wickets.
- **Teams → Player names** lets you paste names later, one per line. Use the existing slot order to keep runs, wickets and photos with the right people. For registered squads use **Tournaments → Teams → Squad → Player names**.
- **Tournaments → Teams → New team** creates and registers a team. Venues are optional. Short custom formats work even when the previous powerplay was longer than the match.
- Errors and confirmations stay inside the app to keep text fields responsive.
- Close the desktop window and choose **Save & exit**. Reopening restores the score, active page, tournament tab, held graphics and supported drafts, including match, fixture and player forms. Timed graphics expire on schedule. Confirmations and file selections are not replayed.
- Find the local data folder under **Settings → Backup & restore**. Saved scores are in studio.json and uploaded assets are in media. Export a backup before installing. Closing the app disconnects live outputs until it restarts.

## Custom tournament fixtures

Open **Tournaments → your tournament → Fixtures**.

- Choose **Use custom schedule** to play a shorter group or league schedule. Existing games stay in place. Switching back restores the full round-robin requirement.
- Select **Add fixture** to choose opponents from the same group. Tick **Add another fixture after saving** to enter several games in sequence.
- Use **Edit** to change teams, swap sides, rename a fixture or change its venue, overs and local start time. Upcoming matches are shown in time order on the broadcast graphic and in the CSV. Timed schedules use team codes on air and full team names in the CSV.
- Remove an individual scheduled group or league game or use **Clear unplayed**. Both ask for confirmation. Live games and recorded results are protected by these controls.
- In a shortened group or league tournament, give every active team a match and settle each result before **Review progression**. You can adjust knockout seeds and byes before approval. To redraw a completely unplayed round, use **Bracket → Roll back pending round**.

![Tournament desk](docs/Tournament.png)

## Animation and performance

All three themes animate the scorebar, player reveals, tables, charts and event graphics. The default is Ultra. If your streaming PC drops frames, change **Themes → Effects** to Balanced or Lite and rehearse again. Operator and streaming PCs both render graphics locally. See the latest release for a video preview.

## Standalone matches and earlier groups

- **Teams and Matches** now have Archive, Restore and Delete. Use Archive finished to hide completed matches in the selected tournament, excluding the active match. A team linked to a saved fixture stays available to its scorecard, even when archived. Deleting a match removes its contributions from the tables. Removing the active match clears the browser feeds.
- **Matches → Schedule group** creates a single round robin for selected teams. Reuse one tournament name across groups. Open each fixture and confirm the toss before scoring. Check the group tables under Stats.
- **Stats → Schedule knockouts** previews the next round for 2, 4 or 8 qualifiers. A single group uses high versus low seeds. Paired groups cross their qualifiers. Review official tie-breaks manually and recheck the bracket after deleting or correcting results.
- **Graphics → Tournament player** shows the selected player's games, runs, high score, strike rate and wickets. Stats and CSV exports include all stages, individual group tables and fielding credits. Record the fielder when scoring a catch, run out or stumping. The playing squad is shared, so keep each player in the same roster slot for the tournament.

![Match centre](docs/Match-centre.png)

## Windows setup

[Download the latest release](https://github.com/wayaijun100-netizen/CricCast-Pro/releases/latest). Export a backup in Settings before updating and close the old app. Use the same Windows account. Refresh your existing vMix browser inputs. Version 2.0 saves a one-time copy of the older studio file as studio.json.before-2.0 before writing changes. Keep your external export for rollback. Earlier releases cannot interpret managed tournaments.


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
- pro/web/app.js handles the operator desk. pro/web/hub.js and cups.js handle tournament administration and progression. pro/web/art.js, art.css and motion.css implement 16:9 output. pro/web/output.js handles event-stream reconnects and timing.
- pro/server.js runs an HTTP listener on all IPv4 interfaces. Administrative calls require loopback and a per-launch token. Read-only browser sources use server-sent events. Use a trusted private network and private firewall scope. Media is stored as PNG by SHA-256 digest. JSON saves use a temporary file and rename with five recent snapshots.
- pro/desktop.js launches a sandboxed browser window and does not enable renderer Node access. Normal desktop data is under the Electron userData directory.

## Operational scope

Manual limited-overs scoring. Treat custom local rules, exceptional dismissals, revised targets, competition points and net run rate as subject to official confirmation. Rosters are shared across fixtures within a managed tournament. The super over is a separate match. There is no official DLS algorithm, camera return, vMix tally or direct switching API. Browser connections only show attached readers. Use the combined live feed unless you specifically need independent inputs. Backup restores replace the workspace. Keep regular external exports and do not import untrusted JSON.

## Checks performed

26 automated scoring and tournament tests, all 68 graphic cues rendered on the example fixture, headless Chromium LAN-address read-only client, media imports, shortcut conflict and profile round trip, scoring through a chase, backups and reconnect. The packaged app was smoke-tested on Linux Electron. Installer contents were extracted and checked against the build. Windows installation, hardware acceleration, live vMix rendering, performance and audio playback need local validation.
