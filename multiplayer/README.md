For Render Free use the production entrypoint in ../RENDER.md. The instructions below for server.py are for local development.

# Billionaire multiplayer prototype
All balances are fictional virtual points. No real money, wagers, payments or chat.

## Test on a computer
Install Python 3. Run `python multiplayer/server.py` from the Android project directory. Open http://127.0.0.1:8004 in two browser profiles (or a regular and private window). Choose **Play Online with Someone** in both. The original video plays before the server starts question 1. To test an automated opponent, join in only one window and wait 15 seconds. Cancel the other queue first.

## Android
Build the original Gradle Android project as before. Host the Python server behind an HTTPS reverse proxy with a valid certificate, forwarding `/api/multiplayer` to port 8004; run a single server process. Set window.MATCH_ORIGIN in app/src/main/assets/game/match-config.js before packaging. Do not enter credentials or personal information. This project does not include a deployed server or APK. The server listens on loopback by default. The server is a development prototype, not a hardened public service.

## Rules
First valid locked answer received by server decides the question. Correct earns tier value; incorrect awards it to opponent. Both then see the answer for 2.5 seconds. A 45-second timeout gives neither points. Ties between humans award neither points. Four personal lifelines do not pause shared timer; if another player answers, the popup closes. Each automated answer has an independent 50% correctness chance, with a random response time of 6–18 seconds. Completing an automated opponent match always awards the human the combined virtual points, regardless of scores. Quitting an automated match awards nothing. Explicit quit forfeits immediately; disconnection forfeits after 20 seconds when the other player next polls. Winners receive both scores; local vault records payout once per match ID.

## Limitations
Active sessions are in memory. All-time standings and spent tickets persist in SQLite. Local vault is not a secure competitive ledger. Existing solo question bank is shipped in the app, so determined players can look up answers. The saved display name is shared with opponents and on the leaderboard. No accounts or chat are included. Before public release add persistent server storage, abuse/rate limits, deployment security, and an online-only question bank; test on actual devices and real network conditions. Lifeline popups reuse original theme but are simplified. Polling can introduce network latency; first server-received answer wins, not necessarily earliest physical tap. No Android build or UI device test was performed here.

## Automated tests
`python -m unittest discover -s multiplayer -v` and `node tests/validate.cjs`.

## Spotlight edition
The local stage illustration displays when the original background is unavailable. The Android project includes WebView support for the new SVG artwork. See the root README for the controls and verification commands.
