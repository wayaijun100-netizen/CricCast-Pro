# CricCast Pro 2.4.1 · Padne Broadcast

This edition of CricCast follows [Star of Padne](https://cricheroes.com/tournament/2332674/star-of-padne-arts&sports-club-thanveer-ali-memorial-cricket-tournament/matches/live-matches). The organizer has sole control of the schedule, scoring and results. This branch has no match editor, run buttons, local points controls or score-changing hotkeys. CricCast draws its own graphics from published figures.

![CricCast Pro 2.4.1 showing the Current tab and the scorebar for the Malabar GS Pedena match](docs/CricCast-Studio.png)

[Download the Windows x64 installer](https://github.com/wayaijun100-netizen/CricCast-Pro/releases/download/v2.4.1-padne/CricCast-Pro-2.4.1-Padne-Broadcast-x64.exe) · [View the broadcast gallery](#broadcast-gallery)

This is the unsigned Padne tournament edition. After upgrading, refresh the vMix browser input once to load the new graphics.

## On match day

1. Close the older app and install the Windows x64 build on the operator PC. Keep this PC connected to the internet. Connect both PCs to the same trusted local network and allow the app through the private network firewall.
2. In **Output**, choose the Ethernet address and your CricCast theme. Click **Copy vMix URL**. On the streaming PC choose **Add Input → Web Browser**, paste the address ending in `/padne-live` and set **1920 × 1080**. The stadium background is only on the operator monitor. The browser source is transparent.
3. **Match day** checks for new live matches roughly every 13 seconds and for upcoming and past matches about once per minute. Use the refresh button for an earlier check. **Show live** selects an active match. **Find by link** accepts a modern-edge link or the numeric match ID. An archived link opens the scorecard. A match must be published by the organizer to supply live figures. No scheduled time switches the output.
4. The monitor marked **Preview only** stays private. The **Current** tab offers a recorded scorebar test between games. **Show** sends the chosen graphic to vMix. **Return to score** restores the connected game, which continues updating while a result is displayed. **Clear all** hides the output. Check your vMix preview before taking the input to air.
5. Select **Hold graphics** to switch to a ten-second display. Use **Output → Automatic effects** for animated fours, sixes and wickets. Each new scoring delivery can trigger one effect. Returning to an earlier score or reconnecting the browser does not replay an old effect. If several balls arrive together, only the latest can trigger.
6. **Results** includes both innings. Select **Scorecard** to browse batting and bowling figures, match lineups and individual player cards. **Leaders** ranks the completed scorecards. Team results are counts of matches played and wins. **Squads** shows all published roster entries. A tournament squad can include players outside the match lineup.

### Broadcast graphics

Each tab has 12 positions. Click a tile or press the key printed on it. Unavailable graphics stay disabled in their usual positions. The program monitor shows the graphic sent to the browser source.

| Tab | When to use it |
| --- | --- |
| Quick | Before play, show the latest result, award, comparison, toss or tournament highlights. After connecting, show either batter, the bowler, partnership, rate or chase, recent deliveries, last wicket, a player, batting or bowling card, intro or result. |
| Current | Select a published live match, show current batters together or individually, show the bowler and select manual player cards from either squad or the full tournament. |
| Match | With a match connected, show the toss, venue, innings summary, team lists, last over, bowling analysis, fall of wickets, extras and boundaries. Lineups fall back to a labeled tournament squad when the playing list is unavailable. |
| Cup | Show tournament totals, team wins, team scores, individual scores, top run scorers and wicket takers, bowling figures, dot balls, fours, sixes, results and fixtures. |
| Replay | Pick a finished match and show its result, player award, comparison, toss, batting, bowling, wickets or extras for either innings. |

The server pushes each scorecard update and graphics command to the desk and vMix over the local network. A fallback checks for updates when the stream is unavailable. The desk and viewers share one upstream scorecard request at a time.

### Reading the scorebar

**Batting** on the left and **Bowling** on the right each show the team’s full name and short code. The two crests follow the same order. When the organizer updates the innings, both sides switch automatically. The middle strip shows the run rate, chase equation, break or result. Saved Compact layouts show two stacked **BAT** and **BOWL** rows.

Use **Match day → Current → Test scorebar** to check the layout privately between matches.

### Current and player cards

Choose **Match day → Current → Show live**. The app never switches on a scheduled time. If a game is missing, use **Find by link** and its ticker URL. **Scoreboard** or **Esc** restores the score after a card.

- The three current player buttons show the striker, non-striker and bowler. **Batters** shows both batters together.
- **Team 1** and **Team 2** follow the organizer’s team order across innings. **All teams** searches every published squad. Choose **Card** to show an individual with available tournament totals. The adjacent **Bat** and **Bowl** buttons show performances from the connected game. Missing statistics stay blank.
- **Test scorebar** shows a recorded 50/4 delivery only on the operator monitor while disconnected. **Results → Scorecard → Final bar** puts a finished game’s scorebar on air with a FINAL label.

### Position the scorebar

Choose **Position** above the monitor or **Output → Move scoreboard**. Drag the scorebar in the private preview, use arrow keys for 1 px adjustments, hold Shift for 10 px, or type X and Y offsets. Positive values move right and down. **Apply position** saves the offsets on the operator PC. **Reset** followed by **Apply position** restores the original location. Player cards, event effects and full-screen graphics keep their positions.

### Broadcast shortcuts

Click the keyboard icon to remap any of the 12 positions. Click a position, then press a letter, number, minus or equals. Assigning an existing key swaps two positions. This mapping stays in the operator profile and applies to every tab. Use **Reset keys** to restore the defaults.


| Key | Output |
| --- | --- |
| 1–9, 0, −, = | Take a graphic from the visible tab, left to right |
| F6 | Player performance |
| F7 | Bowler |
| F8 | Partnership |
| F9 | Batting card |
| F10 | Match introduction |
| Escape | Return to score |
| Space | Hide or show |
| Ctrl + Shift + X | Clear all |

## Broadcast gallery

The studio monitor shows how the graphics look over a stadium background. The vMix browser source sends the graphics with a transparent background.

| Current batting pair | Scoreboard position |
| --- | --- |
| [![Two live batter cards using recorded match data](docs/padne/Current-batters.png)](docs/padne/Current-batters.png) | [![Private placement preview](docs/padne/Position.png)](docs/padne/Position.png) |

| Match comparison | Tournament totals |
| --- | --- |
| [![Replay with a six-stat comparison](docs/padne/Match-comparison.png)](docs/padne/Match-comparison.png) | [![Tournament totals and the Cup tab](docs/padne/Cup-totals.png)](docs/padne/Cup-totals.png) |

| Player of the match | Match lineup |
| --- | --- |
| [![Yassar Arafath’s player card alongside the semifinal scorecard](docs/Match-centre.png)](docs/Match-centre.png) | [![SPU Payyanur’s nine-player semifinal lineup](docs/padne/Match-lineup.png)](docs/padne/Match-lineup.png) |
| **Tournament leaders** | **Match result** |
| [![Top eight run scorers in the Neon Strike theme](docs/Tournament.png)](docs/Tournament.png) | [![Town Madakkara beat SPU Payyanur by seven runs](docs/padne/Match-result.png)](docs/padne/Match-result.png) |

[Open the transparent 1920 × 1080 scorebar](docs/padne/Live-scorebar.png) with both team names from a recorded Malabar GS Pedena vs Thakwa Cricketers match.

## Published data

The app calculates rankings from completed scorecards. These figures can differ from official standings and exclude games without the relevant published details. Projected totals appear only when supplied by CricHeroes.

The included snapshot contains [11 match results](docs/padne/Padne-Fixtures.csv), 22 innings and [14 teams with 123 listed players](docs/padne/Padne-Rosters.csv). It includes the semifinal between Town Madakkara and SPU Payyanur. Further completed matches are saved as they become available. Player portraits are fetched when available and initials cover missing photos. No sample scores are substituted for missing data.

The scorebar position, selected theme, match link ID, LAN selection and display preferences are kept in `broadcast.json`. The previous manual database stays untouched. Previously imported Padne branding can be read from that workspace. Temporary cards clear on restart.

This is an unofficial integration with public CricHeroes pages. The Windows operator PC needs the built-in curl.exe. Active scorecard checks normally start about two seconds apart. Slow responses and retries can increase this interval. The site may report late or change format. A successful check does not guarantee that the organizer has entered the latest ball. A failed connection clears the live graphic after 45 seconds without a successful read. Confirm broadcast rights for the score data and photos with the organizer.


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
