**Android server configured** — https://who-wants-to-be-a-billionaire-multiplayer.onrender.com is already set for Android. Local browser games use the local server. Re-run CONNECT_RENDER.bat only when changing the Android server.

**Android release kit** — Start with [Play_Store/START_HERE.md](Play_Store/START_HERE.md).

# Billionaire multiplayer
Extract the entire ZIP. On Windows with Python 3 installed, run START_GAME.bat and keep the console open. Alternatively run python multiplayer/server.py here and open http://127.0.0.1:8004/online.html in two separate browser profiles.

Click Play Online with Someone. The elapsed timer and Cancel Queuing replace the button. Cancellation immediately restores it. The game starts the intro at the 15-second threshold if no opponent is found. If the server is unavailable the game uses the packaged questions and an on-device opponent. On a slow network a final server check can take up to 850 ms. This fallback applies to matchmaking, not an active human match.

Use RENDER.md for remote multiplayer. No server is deployed by this ZIP.

## Lifelines and all-time standings
Update both the client and the Python server. The Vault sells one of each extra for 500,000,000 virtual points each. Cancelling the queue keeps the purchase. Once a match is assigned, extras belong to that match only, even if unused. Steal transfers a chosen available standard charge. Double Dip protects the first wrong lock on the current question. The clock and opponent continue.

The leaderboard shows the top 100 and your own rank by cumulative server payouts, before purchases. It includes matches completed through the server, including automatic opponents. Offline matches and older device-only history cannot be imported as verified payouts. The saved Vault name is public on the leaderboard and in matches. Saving, opening standings or joining syncs it. Names can repeat. Rankings stay attached to each browser profile or installation. Clearing storage creates a new identity.

Update the server and client together. Keep the existing rankings database and browser/app data. The names table is added automatically. Prior players show as Player until they sync. Device rankings use individual scores, including points gained from opponent misses. Vault credit is the combined prize for a win and zero otherwise. Older records lack the individual score and appear after scored matches.

For Render persistence use MONGODB_URI as described in RENDER.md. Keep a persistent SQLite database only in local development. There is no account recovery. Client-side tickets and wallets need server-side verification before competitive public deployment.

## Spotlight edition
The lobby retains the original background URL and includes local stage artwork for offline use. The trophy, light effects and icons are bundled. The original intro movie, question bank, sounds and multiplayer rules remain in place.

- Select a choice with A, B, C or D. Press Enter to lock it in after using a letter key. Escape clears your choice or closes a dialog.
- Use the waveform button in the header to reduce animations. The game also respects the device's reduced-motion setting. The original intro movie and match clock are independent of this setting.
- Gold marks your rounds, cyan marks the opponent's rounds. Select Review rounds at the end for correct answers and a breakdown of awards. The latest 50 matches retain detailed round data locally. Older summaries remain available.
- Tap the question value during a round to open the ladder. Select a ladder tier on the Money Ladder page to see the maximum combined score through that question. Select an included lifeline in the Vault to learn what it does. Filter history by outcome or load more entries.
- An Android back press cancels an active queue or opens the quit confirmation during play. Closing a match page may forfeit the match. The server removes inactive session data after an hour when new players join. The permanent leaderboard is stored separately.

## Checks
Run these from the project directory with Node and Python 3 installed.

    node tests/validate.cjs
    node tests/queue.cjs
    node tests/extras.cjs
    node tests/history.cjs
    node tests/spotlight.cjs
    python -m unittest discover -s multiplayer -v

For an HTTP check, run the server in a separate terminal, then run the following command.

    node tests/http-queue.cjs http://127.0.0.1:8004/api/multiplayer
